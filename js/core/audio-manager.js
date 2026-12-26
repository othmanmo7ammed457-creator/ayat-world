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

  function ensureAudioCtx() {
    if (!_ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) _ctx = new AC();
    }
    if (_ctx && _ctx.state === 'suspended') {
      _ctx.resume().catch(() => {});
    }
    return _ctx;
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

  // مؤثرات صوتية لطيفة غير مزعجة وتتوقف فوراً عند تشغيل أي تلاوة قرآنية
  function playChime(type) {
    const s = settings();
    if (!s.soundEnabled || _recPlaying) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = Math.min(0.22, (Number(s.volume) || 0.8) * 0.22);
    const notes = type === 'win'
      ? [523.25, 659.25, 783.99, 1046.5]
      : type === 'good'
        ? [523.25, 659.25, 783.99]
        : type === 'soft'
          ? [392.0, 440.0]
          : [480.0];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.3);
    });
  }

  function pickPhrase(isRetry) {
    const list = isRetry ? PHRASES_RETRY : PHRASES_SUCCESS;
    _phraseIdx = (_phraseIdx + 1) % list.length;
    return list[_phraseIdx];
  }

  function speakEncouragement(customText, isRetry) {
    const text = customText || pickPhrase(Boolean(isRetry));
    const s = settings();
    if (!s.soundEnabled || !s.encouragementSpeech || _recPlaying) return text;
    try {
      if (global.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
        const arVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar'));
        if (arVoice) u.voice = arVoice;
        u.lang = arVoice ? arVoice.lang : 'ar-SA';
        u.rate = 1.02;
        u.pitch = 1.12;
        u.volume = Math.max(0.2, Math.min(1, Number(s.volume) || 0.8));
        global.speechSynthesis.speak(u);
      }
    } catch (_e) {}
    return text;
  }

  global.RNAudio = {
    isReciting: () => _recPlaying,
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
