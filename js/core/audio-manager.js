/* ==========================================================================
   مدير الصوت والتلاوة المعتمدة — عزل صارم بين التلاوة والمؤثرات التشجيعية
   ========================================================================== */
(function (global) {
  'use strict';

  const PHRASES_SUCCESS = [
    'برافو يا بطل!',
    'أحسنت، أنت تتقدم!',
    'الله ينور عليك!',
    'عاش يا شاطر!',
    'ما شاء الله، ممتاز!',
    'مغامرة جديدة في انتظارك!'
  ];

  const PHRASES_RETRY = [
    'محاولة جميلة، نجرب مرة تانية!',
    'قريب جداً، حاول بهدوء مرة أخرى!'
  ];

  let _ctx = null;
  let _voicesCache = [];
  let _cloudTtsBlocked = false;
  let _gestureUnlocked = false;
  let _speakTimer = 0;
  let _sfxCache = {};
  let _recAudio = new Audio();
  let _recPlaying = false;
  let _localObjectUrl = null;
  let _ayahQueue = [];
  let _queueIndex = 0;
  let _onReciteChange = null;
  let _phraseIdx = 0;

  _recAudio.addEventListener('play', () => {
    _recPlaying = true;
    cancelSpeech();
    if (_onReciteChange) _onReciteChange({ playing: true, index: _queueIndex, total: _ayahQueue.length });
  });
  _recAudio.addEventListener('pause', () => {
    _recPlaying = false;
    if (_onReciteChange) _onReciteChange({ playing: false, index: _queueIndex, total: _ayahQueue.length });
  });
  _recAudio.addEventListener('ended', () => {
    if (_ayahQueue.length && _queueIndex + 1 < _ayahQueue.length && !_localObjectUrl) {
      _queueIndex += 1;
      playQueueItem();
    } else {
      _recPlaying = false;
      if (_onReciteChange) _onReciteChange({ playing: false, ended: true, index: _queueIndex, total: _ayahQueue.length });
    }
  });
  _recAudio.addEventListener('error', () => {
    _recPlaying = false;
    if (_onReciteChange) _onReciteChange({ playing: false, error: 'تعذر تحميل ملف التلاوة من المصدر الحالي، يمكنك اختيار ملف صوتي محلي من جهازك.', index: _queueIndex, total: _ayahQueue.length });
  });

  function refreshVoices() {
    try {
      if (global.speechSynthesis && typeof global.speechSynthesis.getVoices === 'function') {
        const list = global.speechSynthesis.getVoices() || [];
        if (list.length) _voicesCache = list;
      }
    } catch (_e) {}
    return _voicesCache;
  }

  if (global.speechSynthesis) {
    refreshVoices();
    if ('onvoiceschanged' in global.speechSynthesis) {
      global.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    }
  }

  function ensureAudioCtx() {
    if (!_ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) {
        try { _ctx = new AC(); } catch (_e) {}
      }
    }
    if (_ctx && _ctx.state === 'suspended') {
      _ctx.resume().catch(() => {});
    }
    return _ctx;
  }

  function unlockAudio() {
    const ctx = ensureAudioCtx();
    if (ctx && !_gestureUnlocked) {
      _gestureUnlocked = true;
      try {
        // Silent 1-sample pulse unlocks Web Audio hardware on Safari/Chrome/Mobile cleanly
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch (_e) {}
    }
    refreshVoices();
    return ctx;
  }

  if (typeof global.addEventListener === 'function') {
    const onGesture = () => unlockAudio();
    global.addEventListener('pointerdown', onGesture, { passive: true, capture: true });
    global.addEventListener('touchstart', onGesture, { passive: true, capture: true });
    global.addEventListener('keydown', onGesture, { passive: true, capture: true });
  }

  function settings() {
    return global.RNStorage ? global.RNStorage.getState().settings : { soundEnabled: true, encouragementSpeech: true, volume: 0.8 };
  }

  function cancelSpeech() {
    try {
      if (global.speechSynthesis && global.speechSynthesis.speaking) {
        global.speechSynthesis.cancel();
      }
    } catch (_e) {}
  }

  function stopRecitation() {
    try {
      _recAudio.pause();
      _recAudio.currentTime = 0;
    } catch (_e) {}
    _recPlaying = false;
  }

  function playQueueItem() {
    if (!_ayahQueue.length) return;
    const item = _ayahQueue[_queueIndex];
    const url = global.RNQuran.getTrustedAudioUrl(item.surahNumber, item.ayahNumber);
    _recAudio.volume = Math.max(0, Math.min(1, Number(settings().volume) || 0.8));
    _recAudio.src = url;
    _recAudio.play().catch(() => {
      if (_onReciteChange) _onReciteChange({ playing: false, error: 'اضغط تشغيل للاستماع للتلاوة أو اختر ملفاً صوتياً من الجهاز.' });
    });
  }

  function startRecitationQueue(surahNumber, ayahNumbers, cb) {
    _onReciteChange = cb || _onReciteChange;
    if (_localObjectUrl) {
      _recAudio.volume = Math.max(0, Math.min(1, Number(settings().volume) || 0.8));
      _recAudio.src = _localObjectUrl;
      _recAudio.play().catch(() => {});
      return;
    }
    _ayahQueue = (ayahNumbers || [1]).map((n) => ({ surahNumber: Number(surahNumber), ayahNumber: Number(n) }));
    _queueIndex = 0;
    playQueueItem();
  }

  function loadLocalRecitationFile(file, cb) {
    if (!file) return;
    _onReciteChange = cb || _onReciteChange;
    if (_localObjectUrl) URL.revokeObjectURL(_localObjectUrl);
    _localObjectUrl = URL.createObjectURL(file);
    _ayahQueue = [];
    _recAudio.src = _localObjectUrl;
    _recAudio.volume = Math.max(0, Math.min(1, Number(settings().volume) || 0.8));
    _recAudio.play().catch(() => {});
  }

  function clearLocalFile() {
    if (_localObjectUrl) {
      URL.revokeObjectURL(_localObjectUrl);
      _localObjectUrl = null;
    }
  }

  function togglePauseRecitation() {
    if (_recPlaying) _recAudio.pause();
    else if (_recAudio.src) _recAudio.play().catch(() => {});
  }

  function replayRecitation() {
    if (_recAudio.src) {
      _recAudio.currentTime = 0;
      _recAudio.play().catch(() => {});
    }
  }

  function nextRecitationSegment() {
    if (_ayahQueue.length && _queueIndex + 1 < _ayahQueue.length) {
      _queueIndex += 1;
      playQueueItem();
    }
  }

  function setRecitationVolume(v) {
    const val = Math.max(0, Math.min(1, Number(v)));
    _recAudio.volume = val;
    const st = global.RNStorage.getState();
    st.settings.volume = val;
    global.RNStorage.saveState();
  }

  function playSfxFile(kind) {
    const s = settings();
    if (!s.soundEnabled || _recPlaying) return false;
    const map = {
      click: 'assets/audio/letters/sfx-click.mp3',
      tick: 'assets/audio/letters/sfx-click.mp3',
      good: 'assets/audio/letters/sfx-correct.mp3',
      correct: 'assets/audio/letters/sfx-correct.mp3',
      bad: 'assets/audio/letters/sfx-wrong.mp3',
      wrong: 'assets/audio/letters/sfx-wrong.mp3',
      soft: 'assets/audio/letters/sfx-wrong.mp3',
      win: 'assets/audio/letters/sfx-win.mp3'
    };
    const url = map[kind];
    if (!url) return false;
    try {
      let a = _sfxCache[url];
      if (!a) {
        a = new Audio(url);
        a.preload = 'auto';
        _sfxCache[url] = a;
      } else {
        a.currentTime = 0;
      }
      a.volume = Math.max(0.15, Math.min(1, Number(s.volume) || 0.85));
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      return true;
    } catch (_e) {
      return false;
    }
  }

  // مؤثرات صوتية لطيفة غير مزعجة وتتوقف فوراً عند تشغيل أي تلاوة قرآنية
  function playChime(type) {
    const s = settings();
    if (!s.soundEnabled || _recPlaying) return;
    if (type === 'win' || type === 'good' || type === 'bad') {
      playSfxFile(type);
    }
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const triggerNotes = () => {
      const now = ctx.currentTime;
      const vol = Math.min(0.24, (Number(s.volume) || 0.85) * 0.24);
      const notes = type === 'win'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'good'
          ? [523.25, 659.25, 783.99]
          : (type === 'soft' || type === 'bad')
            ? [320.0, 230.0]
            : [540.0];

      notes.forEach((freq, i) => {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = (type === 'soft' || type === 'bad') ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.08);
          gain.gain.setValueAtTime(0.001, now + i * 0.08);
          gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.08 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.08);
          osc.stop(now + i * 0.08 + 0.3);
        } catch (_e) {}
      });
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(triggerNotes).catch(() => {});
    } else {
      triggerNotes();
    }
  }

  function pickPhrase(isRetry) {
    const list = isRetry ? PHRASES_RETRY : PHRASES_SUCCESS;
    _phraseIdx = (_phraseIdx + 1) % list.length;
    return list[_phraseIdx];
  }

  function pickVoiceForLang(prefix) {
    const voices = refreshVoices();
    const pfx = String(prefix || 'ar').toLowerCase();
    return (
      voices.find((v) => v.localService && v.lang && v.lang.toLowerCase().startsWith(pfx)) ||
      (!_cloudTtsBlocked ? voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(pfx)) : null) ||
      null
    );
  }

  function speakSafe(text, opts) {
    const cfg = opts || {};
    const prefix = String(cfg.langPrefix || 'ar').toLowerCase();
    const fallback = typeof cfg.onFallback === 'function' ? cfg.onFallback : null;
    const s = settings();
    if (!s.soundEnabled || _recPlaying) return false;
    if (!global.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      if (fallback) fallback();
      return false;
    }

    const chosenVoice = pickVoiceForLang(prefix);
    // If browser has NO local voice for Arabic and cloud Online TTS already proved unresponsive, fallback immediately!
    if (!chosenVoice && _cloudTtsBlocked) {
      if (fallback) fallback();
      return false;
    }
    if (chosenVoice && !chosenVoice.localService && _cloudTtsBlocked) {
      if (fallback) fallback();
      return false;
    }

    clearTimeout(_speakTimer);
    const issueUtterance = () => {
      try {
        if (global.speechSynthesis.paused) global.speechSynthesis.resume();
        const u = new SpeechSynthesisUtterance(String(text || ''));
        if (chosenVoice) {
          u.voice = chosenVoice;
          u.lang = chosenVoice.lang;
        } else {
          u.lang = prefix === 'en' ? 'en-US' : 'ar-SA';
        }
        u.rate = cfg.rate || 0.98;
        u.pitch = cfg.pitch || 1.08;
        u.volume = Math.max(0.25, Math.min(1, Number(s.volume) || 0.9));

        let settled = false;
        const guard = setTimeout(() => {
          if (settled) return;
          settled = true;
          if (!chosenVoice || !chosenVoice.localService) {
            _cloudTtsBlocked = true;
          }
          try { global.speechSynthesis.cancel(); } catch (_e) {}
          if (fallback) fallback();
        }, 380);

        u.onstart = () => {
          settled = true;
          clearTimeout(guard);
        };
        u.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(guard);
          if (!chosenVoice || !chosenVoice.localService) _cloudTtsBlocked = true;
          if (fallback) fallback();
        };
        global.speechSynthesis.speak(u);
      } catch (_e) {
        if (fallback) fallback();
      }
    };

    try {
      if (global.speechSynthesis.speaking || global.speechSynthesis.pending) {
        global.speechSynthesis.cancel();
        _speakTimer = setTimeout(issueUtterance, 45);
      } else {
        issueUtterance();
      }
      return true;
    } catch (_e) {
      if (fallback) fallback();
      return false;
    }
  }

  function speakEncouragement(customText, isRetry) {
    const text = customText || pickPhrase(Boolean(isRetry));
    const s = settings();
    if (!s.soundEnabled || !s.encouragementSpeech || _recPlaying) return text;
    speakSafe(text, {
      langPrefix: 'ar',
      rate: 1.02,
      pitch: 1.12,
      onFallback: () => playChime(isRetry ? 'soft' : 'good')
    });
    return text;
  }

  global.RNAudio = {
    isReciting: () => _recPlaying,
    unlockAudio,
    ensureAudioCtx,
    playSfxFile,
    speakSafe,
    startRecitationQueue,
    loadLocalRecitationFile,
    clearLocalFile,
    togglePauseRecitation,
    replayRecitation,
    nextRecitationSegment,
    stopRecitation,
    setRecitationVolume,
    playChime,
    speakEncouragement,
    pickPhrase
  };
})(window);
