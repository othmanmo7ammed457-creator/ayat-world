/**
 * Interactive 3D Educational Game: قطار الآيات 3D
 * Faithfully modeled 3D cartoon train + pink/purple flower carriages + 3D kids,
 * where the student recites memorized Quran ayahs aloud themselves and each recited
 * ayah boards a waiting character onto the train until departure.
 */
(function (global) {
  'use strict';

  const LS_CFG_KEY = 'ayat_quran_train_3d_cfg_v2';

  const TRAIN_PALETTE = {
    boiler: 0x0ea5e9,
    boilerBand: 0xfacc15,
    nose: 0x7c3aed,
    chimney: 0xef4444,
    cab: 0x06b6d4,
    cabRoof: 0xef4444,
    chassis: 0x8b5cf6,
    wheelRim: 0x7c3aed,
    wheelSpoke: 0xf97316,
    cowcatcher: 0xef4444,
    carThemes: [
      { body: 0xff3d94, roof: 0xf43f9b }, // Carriage 1: Vibrant Pink + Pink Roof
      { body: 0x8b5cf6, roof: 0x7c3aed }, // Carriage 2: Vibrant Purple + Purple Roof
      { body: 0xff4fa3, roof: 0xec4899 }, // Carriage 3: Rose Pink
      { body: 0x9333ea, roof: 0x7e22ce }  // Carriage 4: Royal Violet
    ]
  };

  // Faithfully modeled after the 3 cartoon kids in reference artwork
  const CHILD_APPEARANCES = [
    {
      role: 'girl_pink_bow',
      skin: 0xfbe0c8,
      hair: 0x7c3a1a,
      outfit: 'pink_dress',
      dressColor: 0xf472b6,
      bowColor: 0xff4fa3,
      pants: 0xf472b6,
      shoes: 0xf472b6,
      isGirl: true
    },
    {
      role: 'boy_blue_hoodie',
      skin: 0xf9d8be,
      hair: 0x6d3518,
      outfit: 'blue_hoodie',
      shirt: 0x1d7cf2,
      pants: 0x1e3a8a,
      cuff: 0x3b82f6,
      shoes: 0xffffff,
      shoeAccent: 0x2563eb,
      isGirl: false
    },
    {
      role: 'boy_beige_jacket',
      skin: 0xfce1ca,
      hair: 0x85431c,
      outfit: 'beige_jacket',
      shirt: 0xfacc15,
      jacket: 0xdcc29e,
      pants: 0x2563eb,
      cuff: 0x60a5fa,
      shoes: 0xffffff,
      shoeAccent: 0x2563eb,
      isGirl: false
    }
  ];

  const SURAH_NAMES_FALLBACK = [
    'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
    'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
    'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
    'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
    'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
    'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
    'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
    'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
    'التكوير', 'الإنفطار', 'المطففين', 'الإنشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
    'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
    'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
    'المسد', 'الإخلاص', 'الفلق', 'الناس'
  ];

  const SURAH_COUNTS_FALLBACK = [
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98,
    135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
    54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11,
    11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25,
    22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6
  ];

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeArabic(txt) {
    return String(txt || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getSurahListMeta() {
    if (global.RNQuran && typeof global.RNQuran.getAllMeta === 'function') {
      const m = global.RNQuran.getAllMeta();
      if (Array.isArray(m) && m.length === 114) return m;
    }
    if (global.RN_SURAHS_META_BUNDLE && Array.isArray(global.RN_SURAHS_META_BUNDLE.surahs)) {
      return global.RN_SURAHS_META_BUNDLE.surahs;
    }
    return SURAH_NAMES_FALLBACK.map((name, idx) => ({
      number: idx + 1,
      name: `سُورَةُ ${name}`,
      shortName: name,
      ayahCount: SURAH_COUNTS_FALLBACK[idx] || 7
    }));
  }

  function getSurahAyahMax(surahNum) {
    const s = Math.max(1, Math.min(114, Number(surahNum) || 1));
    const list = getSurahListMeta();
    const meta = list.find((m) => Number(m.number) === s);
    return (meta && Number(meta.ayahCount)) || SURAH_COUNTS_FALLBACK[s - 1] || 7;
  }

  function getDefaultCfg() {
    const globalSound = global.RNStorage ? global.RNStorage.getState().settings.soundEnabled !== false : true;
    return {
      surahNum: 112,
      fromAyah: 1,
      toAyah: 4,
      gameMode: 'order',
      passengerCount: 3,
      soundEnabled: globalSound
    };
  }

  function sanitizeCfg(raw) {
    const def = getDefaultCfg();
    const c = raw && typeof raw === 'object' ? raw : {};
    const surahNum = Math.max(1, Math.min(114, Number(c.surahNum) || def.surahNum));
    const maxA = getSurahAyahMax(surahNum);
    const fromAyah = Math.max(1, Math.min(maxA, Number(c.fromAyah) || 1));
    const toAyah = Math.max(fromAyah, Math.min(maxA, Number(c.toAyah) || Math.min(maxA, fromAyah + 3)));
    const gameMode = c.gameMode === 'random' ? 'random' : 'order';
    const passengerCount = Math.max(2, Math.min(8, Number(c.passengerCount) || 3));
    return {
      surahNum,
      fromAyah,
      toAyah,
      gameMode,
      passengerCount,
      soundEnabled: c.soundEnabled !== undefined ? Boolean(c.soundEnabled) : def.soundEnabled
    };
  }

  function loadCfg() {
    try {
      const raw = global.localStorage.getItem(LS_CFG_KEY);
      if (!raw) return getDefaultCfg();
      return sanitizeCfg(JSON.parse(raw));
    } catch (_e) {
      return getDefaultCfg();
    }
  }

  function saveCfg(cfg) {
    try {
      global.localStorage.setItem(LS_CFG_KEY, JSON.stringify(cfg));
    } catch (_e) {}
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /* =========================================================
     Component State (Student Recites From Memory -> Boards Train)
  ========================================================= */
  let _cfg = loadCfg();
  let _mountId = 'lcl-game-host';
  let _screenMode = 'setup'; // 'setup' | 'play' | 'win'
  let _previewOpen = false;
  let _activeCanvasId = '';

  let _roundId = 'qt_init';
  let _stateSeq = 0;
  let _lastAppliedRoundId = '';
  let _lastAppliedSeq = 0;
  let _remoteBound = false;

  let _surahObj = null;
  let _passengers = []; // [{ idx, ayahNumber, ayahText, surahNumber, surahName, platformX, carriageIdx, seatSlot, boarded, appearance }]
  let _targetQueue = [];
  let _stepIdx = 0;
  let _points = 0;
  let _correctCount = 0;
  let _wrongCount = 0;
  let _phase = 'idle'; // 'preview' | 'waiting' | 'boarding' | 'departing' | 'departed'
  let _boardingAnim = null;
  let _departTimer = 0;
  let _roundTimers = [];

  // Voice recitation microphone state (100% student-voiced, ZERO screen ayah playback!)
  let _micActive = false;
  let _recognition = null;
  let _micCooldownUntil = 0;
  let _micStatusText = '';

  // Sound effects (NO Quran ayah audio played from screen!)
  let _ctx = null;
  let _masterGain = null;
  let _sfxPlayCount = 0;
  const _sfxCache = {};

  // 3D WebGL Scene State
  let _scene3d = null;
  let _rafId = 0;
  let _trainRoot = null;
  let _locoObj = null;
  let _carriages = [];
  let _wheelGroups = [];
  let _sideRods = [];
  let _headlightSpot = null;
  let _headlightLensMat = null;
  let _smokeEmitterWorldX = -4.2;
  let _smokePuffs = [];
  let _smokeSpawnAcc = 0;
  let _stationEnv = null;
  let _passengerModels = [];
  let _starsFx = [];

  let _trainX = 0;
  let _trainVel = 0;
  let _wheelAngle = 0;
  let _headlightPower = 0.5;
  let _camPosCurrent = null;
  let _camLookCurrent = null;
  let _camTargetMode = 'overview';
  let _camFocusPos = { x: 0, z: 0 };

  function clearRoundTimers() {
    while (_roundTimers.length) {
      clearTimeout(_roundTimers.pop());
    }
    clearTimeout(_departTimer);
  }

  function scheduleTimer(fn, ms) {
    const id = setTimeout(fn, ms);
    _roundTimers.push(id);
    return id;
  }

  function isRemoteStudent() {
    return Boolean(global.AyatGamesRemote && global.AyatGamesRemote.isStudentMode());
  }

  function isStudentControlBlocked() {
    return Boolean(isRemoteStudent() && !global.AyatGamesRemote.isEnabled());
  }

  /* =========================================================
     Station Sound Effects ONLY (Zero Screen Quran Recitation)
  ========================================================= */
  function getAudioCtx() {
    if (global.RNAudio && typeof global.RNAudio.unlockAudio === 'function') {
      const c = global.RNAudio.unlockAudio();
      if (c) {
        _ctx = c;
        return _ctx;
      }
    }
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!_ctx) _ctx = new AC();
      if (_ctx.state === 'suspended') _ctx.resume().catch(() => {});
      return _ctx;
    } catch (_e) {
      return null;
    }
  }

  function ensureMasterGain(ctx) {
    if (!ctx) return null;
    if (_masterGain && _masterGain.context === ctx) return _masterGain;
    try {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.82, ctx.currentTime);
      g.connect(ctx.destination);
      _masterGain = g;
      return _masterGain;
    } catch (_e) {
      return ctx.destination;
    }
  }

  function playTone(ctx, dest, freq, dur, type, startDelay, peakGain, endFreq) {
    try {
      const t0 = ctx.currentTime + (startDelay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peakGain || 0.14, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (_e) {}
  }

  function playNoiseBurst(ctx, dest, dur, startDelay, filterFreq, gainVal) {
    try {
      const sampleRate = ctx.sampleRate || 22050;
      const len = Math.max(128, Math.floor(sampleRate * dur));
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = filterFreq || 900;
      filt.Q.value = 1.4;
      const g = ctx.createGain();
      const t0 = ctx.currentTime + (startDelay || 0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal || 0.08, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(dest);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (_e) {}
  }

  const TrainSfx = {
    stationReady() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      playTone(ctx, dest, 523.25, 0.22, 'triangle', 0, 0.12);
      playTone(ctx, dest, 659.25, 0.3, 'triangle', 0.16, 0.14);
    },
    footsteps(count) {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      const n = Math.max(2, Math.min(7, Number(count) || 4));
      for (let i = 0; i < n; i++) {
        playTone(ctx, dest, 195 + (i % 2) * 35, 0.075, 'triangle', i * 0.2, 0.08, 95);
      }
    },
    whistle() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      [0, 0.54].forEach((offset, idx) => {
        const dur = idx === 0 ? 0.4 : 0.72;
        playTone(ctx, dest, 349.23, dur, 'triangle', offset, 0.16, 342);
        playTone(ctx, dest, 440.00, dur, 'sine', offset, 0.13, 434);
        playNoiseBurst(ctx, dest, dur, offset, 2100, 0.04);
      });
    },
    chug() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      playNoiseBurst(ctx, dest, 0.11, 0, 760, 0.07);
      playTone(ctx, dest, 120, 0.09, 'triangle', 0, 0.06, 72);
    },
    correct() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      try {
        let a = _sfxCache.correct;
        if (!a) {
          a = new Audio('assets/audio/letters/sfx-correct.mp3');
          a.preload = 'auto';
          _sfxCache.correct = a;
        }
        a.volume = 0.62;
        a.currentTime = 0;
        a.play().catch(() => {});
      } catch (_e) {}
      const ctx = getAudioCtx();
      if (ctx) {
        const dest = ensureMasterGain(ctx);
        playTone(ctx, dest, 523.25, 0.14, 'triangle', 0, 0.12);
        playTone(ctx, dest, 659.25, 0.16, 'triangle', 0.09, 0.13);
        playTone(ctx, dest, 783.99, 0.24, 'triangle', 0.18, 0.14);
      }
    },
    wrong() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (ctx) {
        const dest = ensureMasterGain(ctx);
        playTone(ctx, dest, 320, 0.14, 'sine', 0, 0.1, 275);
        playTone(ctx, dest, 260, 0.18, 'sine', 0.12, 0.1, 230);
      }
    },
    winFanfare() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      try {
        let a = _sfxCache.win;
        if (!a) {
          a = new Audio('assets/audio/letters/sfx-win.mp3');
          a.preload = 'auto';
          _sfxCache.win = a;
        }
        a.volume = 0.6;
        a.currentTime = 0;
        a.play().catch(() => {});
      } catch (_e) {}
    }
  };

  /* =========================================================
     Student Live Microphone Recitation Detector (ar-SA)
  ========================================================= */
  function stopMicRecognition() {
    _micActive = false;
    _micStatusText = '';
    if (_recognition) {
      try { _recognition.onend = null; _recognition.abort(); } catch (_e) {}
      _recognition = null;
    }
    updateMicUi();
  }

  function updateMicUi() {
    const btn = document.getElementById('qt-mic-toggle-btn');
    const stEl = document.getElementById('qt-mic-status');
    if (btn) {
      btn.classList.toggle('is-active', _micActive);
      btn.textContent = _micActive ? '🎙️ المايك مفتوح (جاري الاستماع)' : '🎤 فتح مايك التسميع';
    }
    if (stEl) {
      stEl.textContent = _micStatusText || (_micActive ? '🎙️ استمع لتسميع الطالب...' : '');
      stEl.classList.toggle('hidden', !_micStatusText && !_micActive);
    }
  }

  function isTranscriptMatchingAyah(spokenNorm, targetAyahText) {
    const tgtNorm = normalizeArabic(targetAyahText);
    const spWords = spokenNorm.split(' ').filter((w) => w.length >= 2);
    if (!spWords.length) return false;
    if (!tgtNorm) return spWords.length >= 2;
    const tgtWords = tgtNorm.split(' ').filter((w) => w.length >= 2);
    if (!tgtWords.length) return spWords.length >= 2;
    let hits = 0;
    for (const tw of tgtWords) {
      if (spWords.some((sw) => sw === tw || (tw.length >= 3 && sw.includes(tw.slice(0, 3))))) {
        hits += 1;
      }
    }
    return hits >= Math.min(2, tgtWords.length) || (hits / tgtWords.length) >= 0.4;
  }

  function startMicRecognition() {
    if (_micActive) {
      stopMicRecognition();
      return;
    }
    const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SR) {
      _micStatusText = 'اضغطي على زر «تم التسميع» بعد قراءة الطالب للآية';
      updateMicUi();
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'ar-SA';
      rec.continuous = true;
      rec.interimResults = true;
      _recognition = rec;
      _micActive = true;
      _micStatusText = '🎙️ جاهز — ليقرأ الطالب الآية بصوته الآن';
      updateMicUi();

      rec.onresult = (ev) => {
        if (!_micActive || _screenMode !== 'play' || _phase !== 'waiting') return;
        const now = Date.now();
        if (now < _micCooldownUntil) return;
        const res = ev.results[ev.results.length - 1];
        if (!res || !res[0]) return;
        const spokenNorm = normalizeArabic(res[0].transcript || '');
        if (!spokenNorm) return;
        _micStatusText = `🗣️ «${spokenNorm.slice(0, 42)}»`;
        updateMicUi();

        const targetP = getNextTargetPassenger();
        if (!targetP) return;
        if ((res.isFinal && spokenNorm.split(' ').length >= 2) || isTranscriptMatchingAyah(spokenNorm, targetP.ayahText)) {
          _micCooldownUntil = now + 2300;
          _micStatusText = '✅ أحسنت! تم تسميع الآية';
          updateMicUi();
          boardPassengerIndex(targetP.idx);
        }
      };

      rec.onerror = () => {
        _micStatusText = 'يمكنك الضغط على «تم التسميع» مباشرة مع الطالب';
        _micActive = false;
        _recognition = null;
        updateMicUi();
      };

      rec.onend = () => {
        if (_micActive && _screenMode === 'play') {
          try { rec.start(); } catch (_e) { _micActive = false; updateMicUi(); }
        }
      };

      rec.start();
    } catch (_e) {
      _micActive = false;
      _micStatusText = 'اضغطي على زر «تم التسميع» مع الطالب';
      updateMicUi();
    }
  }

  /* =========================================================
     3D Textures & Pixar Toy Builders (Faithful to Pictures!)
  ========================================================= */
  function createSignboardTexture(T, titleText) {
    const cv = document.createElement('canvas');
    cv.width = 960;
    cv.height = 210;
    const g = cv.getContext('2d');

    const grad = g.createLinearGradient(0, 0, 960, 210);
    grad.addColorStop(0, '#ff3d94');
    grad.addColorStop(0.5, '#0ea5e9');
    grad.addColorStop(1, '#8b5cf6');
    g.fillStyle = grad;
    g.fillRect(0, 0, 960, 210);

    g.fillStyle = '#ffffff';
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 12;
    g.beginPath();
    if (g.roundRect) g.roundRect(16, 16, 928, 178, 34);
    else g.rect(16, 16, 928, 178);
    g.fill();
    g.stroke();

    g.direction = 'rtl';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#831843';
    g.font = '900 72px "Cairo", "Amiri", "Tahoma", sans-serif';
    g.fillText(titleText, 480, 108);

    const tex = new T.CanvasTexture(cv);
    tex.encoding = T.sRGBEncoding || 3001;
    tex.needsUpdate = true;
    return tex;
  }

  function createClockFaceTexture(T) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const g = cv.getContext('2d');
    g.fillStyle = '#fffbeb';
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 14;
    g.strokeStyle = '#d97706';
    g.stroke();
    g.fillStyle = '#1e293b';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.arc(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92, i % 3 === 0 ? 7 : 4, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new T.CanvasTexture(cv);
    tex.encoding = T.sRGBEncoding || 3001;
    tex.needsUpdate = true;
    return tex;
  }

  function buildCartoonWheel(T, radius, thickness, tireHex, spokeHex, hubHex) {
    const grp = new T.Group();
    const tireMat = new T.MeshStandardMaterial({ color: tireHex, roughness: 0.34, metalness: 0.05 });
    const spokeMat = new T.MeshStandardMaterial({ color: spokeHex, roughness: 0.32 });
    const hubMat = new T.MeshStandardMaterial({ color: hubHex, roughness: 0.25, metalness: 0.14 });

    // Outer smooth purple tire
    const tire = new T.Mesh(new T.CylinderGeometry(radius, radius, thickness, 26), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;

    // Bright orange spoked center disc
    const inner = new T.Mesh(new T.CylinderGeometry(radius * 0.72, radius * 0.72, thickness + 0.02, 22), spokeMat);
    inner.rotation.x = Math.PI / 2;
    grp.add(tire, inner);

    for (let s = 0; s < 3; s++) {
      const bar = new T.Mesh(new T.BoxGeometry(radius * 1.42, radius * 0.12, thickness + 0.04), tireMat);
      bar.rotation.z = (s * Math.PI) / 3;
      grp.add(bar);
    }

    const hub = new T.Mesh(new T.CylinderGeometry(radius * 0.28, radius * 0.28, thickness + 0.08, 16), hubMat);
    hub.rotation.x = Math.PI / 2;
    grp.add(hub);
    return grp;
  }

  // Embossed 3D Yellow Daisy Flower with Pink Center (matches carriages & skirt flowers!)
  function buildYellowDaisyFlower3D(T, scale, petalHex, centerHex) {
    const fg = new T.Group();
    const petalMat = new T.MeshStandardMaterial({ color: petalHex || 0xfde047, roughness: 0.26 });
    const centerMat = new T.MeshStandardMaterial({ color: centerHex || 0xf472b6, roughness: 0.28 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), petalMat);
      petal.scale.set(1, 1, 0.52);
      petal.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0);
      fg.add(petal);
    }
    const core = new T.Mesh(new T.SphereGeometry(0.105, 12, 10), centerMat);
    core.scale.set(1, 1, 0.6);
    core.position.z = 0.03;
    fg.add(core);
    if (scale) fg.scale.setScalar(scale);
    return fg;
  }

  /* =========================================================
     Faithful 3D Locomotive (Matches Reference Toy Image!)
  ========================================================= */
  function buildLocomotive(T) {
    const d = TRAIN_PALETTE;
    const root = new T.Group();
    const wheels = [];
    const crankRods = [];

    const matBoiler = new T.MeshStandardMaterial({ color: d.boiler, roughness: 0.26, metalness: 0.06 });
    const matBand = new T.MeshStandardMaterial({ color: d.boilerBand, roughness: 0.25, metalness: 0.12 });
    const matNose = new T.MeshStandardMaterial({ color: d.nose, roughness: 0.28 });
    const matChimney = new T.MeshStandardMaterial({ color: d.chimney, roughness: 0.28 });
    const matCab = new T.MeshStandardMaterial({ color: d.cab, roughness: 0.28 });
    const matRoof = new T.MeshStandardMaterial({ color: d.cabRoof, roughness: 0.28 });
    const matChassis = new T.MeshStandardMaterial({ color: d.chassis, roughness: 0.32 });
    const matCow = new T.MeshStandardMaterial({ color: d.cowcatcher, roughness: 0.34 });
    const matDark = new T.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });

    // Purple rounded chassis rail deck
    const baseDeck = new T.Mesh(new T.BoxGeometry(4.48, 0.36, 1.98), matChassis);
    baseDeck.position.set(0.12, 0.68, 0);
    baseDeck.castShadow = true;
    baseDeck.receiveShadow = true;
    root.add(baseDeck);

    // Front red slatted cowcatcher grille at -X
    const cowBody = new T.Mesh(new T.ConeGeometry(0.96, 0.94, 4), matCow);
    cowBody.rotation.set(0, Math.PI / 4, Math.PI / 2.2);
    cowBody.scale.set(0.68, 0.96, 1.16);
    cowBody.position.set(-2.24, 0.42, 0);
    cowBody.castShadow = true;
    root.add(cowBody);
    for (let s = -2; s <= 2; s++) {
      const slat = new T.Mesh(new T.BoxGeometry(0.66, 0.48, 0.08), matDark);
      slat.position.set(-2.3, 0.38, s * 0.24);
      slat.rotation.z = -0.32;
      root.add(slat);
    }

    // Vibrant Sky-Blue Boiler Barrel + Yellow Nose Rim + Gold Bands + Purple Cap
    const boiler = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 2.26, 26), matBoiler);
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(-0.78, 1.56, 0);
    boiler.castShadow = true;
    root.add(boiler);

    const frontFace = new T.Mesh(new T.CylinderGeometry(0.83, 0.83, 0.28, 26), matBand);
    frontFace.rotation.z = Math.PI / 2;
    frontFace.position.set(-1.9, 1.56, 0);
    root.add(frontFace);

    [-1.15, -0.3].forEach((bx) => {
      const band = new T.Mesh(new T.CylinderGeometry(0.825, 0.825, 0.14, 26), matBand);
      band.rotation.z = Math.PI / 2;
      band.position.set(bx, 1.56, 0);
      root.add(band);
    });

    const noseCap = new T.Mesh(new T.SphereGeometry(0.42, 18, 14), matNose);
    noseCap.scale.set(0.7, 1, 1);
    noseCap.position.set(-2.08, 1.52, 0);
    root.add(noseCap);

    // Glowing Headlight Lens
    const lampHousing = new T.Mesh(new T.CylinderGeometry(0.18, 0.2, 0.26, 16), matBand);
    lampHousing.rotation.z = Math.PI / 2;
    lampHousing.position.set(-1.95, 2.3, 0);
    const lensMat = new T.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.6 });
    _headlightLensMat = lensMat;
    const lampLens = new T.Mesh(new T.CircleGeometry(0.15, 16), lensMat);
    lampLens.rotation.y = -Math.PI / 2;
    lampLens.position.set(-2.09, 2.3, 0);
    root.add(lampHousing, lampLens);

    const spot = new T.SpotLight(0xfef08a, 0.7, 18, Math.PI / 5.5, 0.55);
    spot.position.set(-2.08, 2.3, 0);
    const spotTgt = new T.Object3D();
    spotTgt.position.set(-10.5, 0.5, 0);
    root.add(spot, spotTgt);
    spot.target = spotTgt;
    _headlightSpot = spot;

    // Red Flared Smokestack + Thick Yellow Lip + Gold Steam Dome
    const stackNeck = new T.Mesh(new T.CylinderGeometry(0.34, 0.21, 0.84, 20), matChimney);
    stackNeck.position.set(-1.46, 2.66, 0);
    stackNeck.castShadow = true;
    const stackLip = new T.Mesh(new T.TorusGeometry(0.34, 0.085, 12, 24), matBand);
    stackLip.rotation.x = Math.PI / 2;
    stackLip.position.set(-1.46, 3.08, 0);
    const dome = new T.Mesh(new T.SphereGeometry(0.3, 18, 14), matBand);
    dome.scale.set(1, 1.15, 1);
    dome.position.set(-0.56, 2.44, 0);
    root.add(stackNeck, stackLip, dome);

    // Hollow Teal Cab so Beige-Jacket Driver Kid is clearly visible waving inside the Golden Window!
    const cabBack = new T.Mesh(new T.BoxGeometry(1.98, 2.08, 0.18), matCab);
    cabBack.position.set(1.22, 1.88, -0.86);
    cabBack.castShadow = true;
    const cabSideL = new T.Mesh(new T.BoxGeometry(0.42, 2.08, 1.9), matCab);
    cabSideL.position.set(0.44, 1.88, 0);
    cabSideL.castShadow = true;
    const cabSideR = new T.Mesh(new T.BoxGeometry(0.42, 2.08, 1.9), matCab);
    cabSideR.position.set(2.0, 1.88, 0);
    cabSideR.castShadow = true;
    const cabApron = new T.Mesh(new T.BoxGeometry(1.2, 0.78, 0.18), matCab);
    cabApron.position.set(1.22, 1.24, 0.86);
    const cabHeader = new T.Mesh(new T.BoxGeometry(1.2, 0.34, 0.18), matCab);
    cabHeader.position.set(1.22, 2.75, 0.86);
    const cabInterior = new T.Mesh(
      new T.PlaneGeometry(1.5, 1.5),
      new T.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.14 })
    );
    cabInterior.position.set(1.22, 2.0, -0.75);
    root.add(cabBack, cabSideL, cabSideR, cabApron, cabHeader, cabInterior);

    const roof = new T.Mesh(new T.BoxGeometry(2.3, 0.24, 2.2), matRoof);
    roof.position.set(1.22, 2.98, 0);
    roof.castShadow = true;
    const roofCrown = new T.Mesh(new T.CylinderGeometry(1.06, 1.06, 2.24, 18, 1, false, 0, Math.PI), matRoof);
    roofCrown.rotation.z = Math.PI / 2;
    roofCrown.scale.set(0.28, 1, 1);
    roofCrown.position.set(1.22, 3.05, 0);
    root.add(roof, roofCrown);

    // Thick Golden-Yellow Cab Window Frame around the open window aperture
    const cabWinTop = new T.Mesh(new T.BoxGeometry(1.24, 0.14, 0.14), matBand);
    cabWinTop.position.set(1.22, 2.58, 0.92);
    const cabWinBot = new T.Mesh(new T.BoxGeometry(1.24, 0.14, 0.14), matBand);
    cabWinBot.position.set(1.22, 1.62, 0.92);
    const cabWinL = new T.Mesh(new T.BoxGeometry(0.14, 1.04, 0.14), matBand);
    cabWinL.position.set(0.67, 2.1, 0.92);
    const cabWinR = new T.Mesh(new T.BoxGeometry(0.14, 1.04, 0.14), matBand);
    cabWinR.position.set(1.77, 2.1, 0.92);
    root.add(cabWinTop, cabWinBot, cabWinL, cabWinR);

    // Beige-Jacket Boy leaning cheerfully inside the open Teal Cab Window!
    const driver = buildCartoonChild(T, CHILD_APPEARANCES[2]);
    driver.rig.scale.setScalar(0.76);
    driver.rig.position.set(1.22, 1.05, 0.36);
    root.add(driver.rig);
    driver.parts.headGroup.rotation.y = 0.16;

    // Rear Yellow Coupling Bar
    const coupler = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.56, 10), matBand);
    coupler.rotation.z = Math.PI / 2;
    coupler.position.set(2.44, 0.66, 0);
    root.add(coupler);

    // 3 Pairs of Purple-Rim / Orange-Dish Wheels + Yellow Connecting Side Rod
    const wheelSpecs = [
      { x: -1.42, r: 0.44 },
      { x: 0.14,  r: 0.58 },
      { x: 1.54,  r: 0.68 }
    ];
    wheelSpecs.forEach((ws) => {
      [0.96, -0.96].forEach((wz) => {
        const w = buildCartoonWheel(T, ws.r, 0.22, d.wheelRim, d.wheelSpoke, d.nose);
        w.position.set(ws.x, ws.r + 0.08, wz);
        root.add(w);
        wheels.push({ mesh: w, r: ws.r });
      });
    });

    [1.12, -1.12].forEach((rz) => {
      const rod = new T.Mesh(new T.BoxGeometry(1.64, 0.15, 0.08), matBand);
      rod.position.set(0.84, 0.72, rz);
      root.add(rod);
      crankRods.push({ mesh: rod, baseX: 0.84, baseY: 0.72 });
    });

    return { root, wheels, crankRods, driver, chimneyLocalX: -1.46, chimneyLocalY: 3.24 };
  }

  /* =========================================================
     Pink & Purple Flower Carriages (Matches Reference Image!)
  ========================================================= */
  function buildCarriage(T, carIdx) {
    const d = TRAIN_PALETTE;
    const theme = d.carThemes[carIdx % d.carThemes.length];
    const grp = new T.Group();
    const wheels = [];

    const matBody = new T.MeshStandardMaterial({ color: theme.body, roughness: 0.26 });
    const matRoof = new T.MeshStandardMaterial({ color: theme.roof, roughness: 0.28 });
    const matTrim = new T.MeshStandardMaterial({ color: d.boilerBand, roughness: 0.25 });
    const matChassis = new T.MeshStandardMaterial({ color: d.chassis, roughness: 0.34 });
    const matInterior = new T.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.12 });

    // Undercarriage & Yellow Coupling Bars
    const deck = new T.Mesh(new T.BoxGeometry(2.86, 0.28, 1.88), matChassis);
    deck.position.set(0, 0.56, 0);
    deck.castShadow = true;
    grp.add(deck);

    [-1.56, 1.56].forEach((cx) => {
      const hook = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.38, 10), matTrim);
      hook.rotation.z = Math.PI / 2;
      hook.position.set(cx, 0.56, 0);
      grp.add(hook);
    });

    // Main Coach Walls framing ONE large iconic central yellow window (exact reference look!)
    const floor = new T.Mesh(new T.BoxGeometry(2.74, 0.12, 1.76), matTrim);
    floor.position.set(0, 0.72, 0);
    const backWall = new T.Mesh(new T.BoxGeometry(2.74, 1.78, 0.18), matBody);
    backWall.position.set(0, 1.62, -0.82);
    backWall.castShadow = true;
    const sideLeft = new T.Mesh(new T.BoxGeometry(0.68, 1.78, 1.82), matBody);
    sideLeft.position.set(-1.04, 1.62, 0);
    sideLeft.castShadow = true;
    const sideRight = new T.Mesh(new T.BoxGeometry(0.68, 1.78, 1.82), matBody);
    sideRight.position.set(1.04, 1.62, 0);
    sideRight.castShadow = true;

    const lowerApron = new T.Mesh(new T.BoxGeometry(1.44, 0.76, 0.18), matBody);
    lowerApron.position.set(0, 1.1, 0.82);
    const topApron = new T.Mesh(new T.BoxGeometry(1.44, 0.22, 0.18), matBody);
    topApron.position.set(0, 2.4, 0.82);
    const backGlow = new T.Mesh(new T.PlaneGeometry(2.3, 1.48), matInterior);
    backGlow.position.set(0, 1.64, -0.71);
    grp.add(floor, backWall, sideLeft, sideRight, lowerApron, topApron, backGlow);

    // Thick Golden-Yellow Arched Window Frame (center of carriage face)
    const winTrimTop = new T.Mesh(new T.BoxGeometry(1.48, 0.14, 0.14), matTrim);
    winTrimTop.position.set(0, 2.31, 0.88);
    const winTrimBot = new T.Mesh(new T.BoxGeometry(1.48, 0.14, 0.14), matTrim);
    winTrimBot.position.set(0, 1.42, 0.88);
    const winTrimL = new T.Mesh(new T.BoxGeometry(0.14, 0.96, 0.14), matTrim);
    winTrimL.position.set(-0.67, 1.86, 0.88);
    const winTrimR = new T.Mesh(new T.BoxGeometry(0.14, 0.96, 0.14), matTrim);
    winTrimR.position.set(0.67, 1.86, 0.88);
    grp.add(winTrimTop, winTrimBot, winTrimL, winTrimR);

    // Signature Cute Yellow Flower Emblem with Pink Center directly below the window!
    const flowerBadge = buildYellowDaisyFlower3D(T, 1.05, 0xfde047, 0xff3d94);
    flowerBadge.position.set(0, 1.04, 0.94);
    grp.add(flowerBadge);

    // Curved Plush Toy Roof matching the Carriage Color!
    const roof = new T.Mesh(new T.BoxGeometry(2.98, 0.22, 2.04), matRoof);
    roof.position.set(0, 2.58, 0);
    roof.castShadow = true;
    const roofDome = new T.Mesh(new T.CylinderGeometry(0.92, 0.92, 2.9, 16, 1, false, 0, Math.PI), matRoof);
    roofDome.rotation.z = Math.PI / 2;
    roofDome.scale.set(0.26, 1, 1);
    roofDome.position.set(0, 2.66, 0);
    grp.add(roof, roofDome);

    // Interior Window Seats for waving boarded passengers
    const seatSlots = [-0.28, 0.28];
    seatSlots.forEach((sx) => {
      const seat = new T.Mesh(new T.BoxGeometry(0.46, 0.22, 0.56), matTrim);
      seat.position.set(sx, 0.98, 0.16);
      grp.add(seat);
    });

    // Two pairs of Purple-Rim / Orange-Spoked Wheels
    [-0.86, 0.86].forEach((wx) => {
      [0.92, -0.92].forEach((wz) => {
        const w = buildCartoonWheel(T, 0.44, 0.2, d.wheelRim, d.wheelSpoke, d.nose);
        w.position.set(wx, 0.52, wz);
        grp.add(w);
        wheels.push({ mesh: w, r: 0.44 });
      });
    });

    return { group: grp, wheels, seatSlots, seatedChildren: [] };
  }

  /* =========================================================
     Pixar-Style 3D Animated Children (Exact Image Outfits!)
  ========================================================= */
  function buildCartoonChild(T, app) {
    const a = app || CHILD_APPEARANCES[0];
    const rig = new T.Group();
    const skinMat = new T.MeshStandardMaterial({ color: a.skin, roughness: 0.45 });
    const hairMat = new T.MeshStandardMaterial({ color: a.hair, roughness: 0.5 });

    // Legs & Chunky Sneakers / Mary-Jane Bow Shoes
    function buildLeg(side) {
      const leg = new T.Group();
      leg.position.set(side * 0.145, 0.54, 0);
      if (a.outfit === 'pink_dress') {
        const legSkin = new T.Mesh(new T.CylinderGeometry(0.075, 0.068, 0.3, 12), skinMat);
        legSkin.position.y = -0.14;
        const sockMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
        const sock = new T.Mesh(new T.CylinderGeometry(0.088, 0.08, 0.18, 12), sockMat);
        sock.position.y = -0.34;
        const ruffle = new T.Mesh(new T.TorusGeometry(0.088, 0.025, 8, 14), sockMat);
        ruffle.rotation.x = Math.PI / 2;
        ruffle.position.y = -0.25;
        const shoeMat = new T.MeshStandardMaterial({ color: a.shoes, roughness: 0.3 });
        const shoe = new T.Mesh(new T.SphereGeometry(0.125, 12, 10), shoeMat);
        shoe.scale.set(0.95, 0.65, 1.38);
        shoe.position.set(0, -0.46, 0.05);
        leg.add(legSkin, sock, ruffle, shoe);
      } else {
        const pantsMat = new T.MeshStandardMaterial({ color: a.pants, roughness: 0.45 });
        const cuffMat = new T.MeshStandardMaterial({ color: a.cuff || a.pants, roughness: 0.45 });
        const legJeans = new T.Mesh(new T.CylinderGeometry(0.105, 0.092, 0.38, 12), pantsMat);
        legJeans.position.y = -0.18;
        legJeans.castShadow = true;
        const cuff = new T.Mesh(new T.CylinderGeometry(0.106, 0.104, 0.09, 12), cuffMat);
        cuff.position.y = -0.38;
        const shoeWhite = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32 });
        const shoeStripe = new T.MeshStandardMaterial({ color: a.shoeAccent || 0x2563eb, roughness: 0.32 });
        const sneaker = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), shoeWhite);
        sneaker.scale.set(0.95, 0.66, 1.42);
        sneaker.position.set(0, -0.47, 0.05);
        const stripe = new T.Mesh(new T.BoxGeometry(0.22, 0.06, 0.16), shoeStripe);
        stripe.position.set(0, -0.46, 0.06);
        leg.add(legJeans, cuff, sneaker, stripe);
      }
      return leg;
    }
    const legL = buildLeg(-1);
    const legR = buildLeg(1);

    // Character-Specific Torso Outfit!
    const torso = new T.Group();
    torso.position.y = 0.82;
    let sleeveHex = a.shirt || 0xf472b6;

    if (a.outfit === 'pink_dress') {
      sleeveHex = a.dressColor;
      const dressMat = new T.MeshStandardMaterial({ color: a.dressColor, roughness: 0.34 });
      const whiteMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
      const bowMat = new T.MeshStandardMaterial({ color: a.bowColor, roughness: 0.28 });

      const bodice = new T.Mesh(new T.CylinderGeometry(0.22, 0.2, 0.38, 16), dressMat);
      bodice.position.y = 0.12;
      bodice.castShadow = true;

      // White Peter Pan Collar
      [-0.1, 0.1].forEach((cx) => {
        const col = new T.Mesh(new T.SphereGeometry(0.105, 10, 8), whiteMat);
        col.scale.set(1.25, 0.32, 0.9);
        col.position.set(cx, 0.3, 0.14);
        torso.add(col);
      });

      // Flared Pink Daisy Skirt!
      const skirt = new T.Mesh(new T.CylinderGeometry(0.21, 0.48, 0.48, 22), dressMat);
      skirt.position.y = -0.26;
      skirt.castShadow = true;
      const skirtStripe = new T.Mesh(new T.TorusGeometry(0.455, 0.024, 8, 24), whiteMat);
      skirtStripe.rotation.x = Math.PI / 2;
      skirtStripe.position.y = -0.45;
      torso.add(bodice, skirt, skirtStripe);

      // Cute 5-petal white daisy flowers on front skirt
      [-0.2, 0.02, 0.22].forEach((fx, fi) => {
        const daisy = buildYellowDaisyFlower3D(T, 0.48, 0xffffff, 0xfbbf24);
        daisy.position.set(fx, -0.3 + (fi === 1 ? -0.04 : 0.02), 0.39);
        daisy.rotation.x = -0.45;
        torso.add(daisy);
      });

      // Satin Waist Belt + 3D Pink Satin Bow
      const belt = new T.Mesh(new T.TorusGeometry(0.21, 0.038, 8, 18), bowMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = -0.03;
      const bLeft = new T.Mesh(new T.ConeGeometry(0.08, 0.13, 8), bowMat);
      bLeft.rotation.z = -Math.PI / 2;
      bLeft.position.set(-0.08, -0.03, 0.23);
      const bRight = new T.Mesh(new T.ConeGeometry(0.08, 0.13, 8), bowMat);
      bRight.rotation.z = Math.PI / 2;
      bRight.position.set(0.08, -0.03, 0.23);
      const bKnot = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), bowMat);
      bKnot.position.set(0, -0.03, 0.25);
      torso.add(belt, bLeft, bRight, bKnot);
    } else if (a.outfit === 'beige_jacket') {
      sleeveHex = a.jacket;
      const teeMat = new T.MeshStandardMaterial({ color: a.shirt, roughness: 0.4 });
      const jackMat = new T.MeshStandardMaterial({ color: a.jacket, roughness: 0.45 });
      const pocketMat = new T.MeshStandardMaterial({ color: 0xcab08c, roughness: 0.45 });

      const innerTee = new T.Mesh(new T.CylinderGeometry(0.235, 0.26, 0.58, 16), teeMat);
      innerTee.castShadow = true;
      // Open beige jacket panels leaving yellow t-shirt center visible!
      const backShell = new T.Mesh(new T.CylinderGeometry(0.25, 0.275, 0.58, 16, 1, false, Math.PI * 0.18, Math.PI * 1.64), jackMat);
      backShell.rotation.y = Math.PI * 0.5;
      backShell.castShadow = true;
      [-0.145, 0.145].forEach((jx) => {
        const panel = new T.Mesh(new T.BoxGeometry(0.14, 0.56, 0.18), jackMat);
        panel.position.set(jx, 0, 0.17);
        const pocket = new T.Mesh(new T.BoxGeometry(0.1, 0.11, 0.04), pocketMat);
        pocket.position.set(jx, 0.1, 0.265);
        torso.add(panel, pocket);
      });
      const collar = new T.Mesh(new T.TorusGeometry(0.17, 0.048, 10, 18), jackMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.27;
      torso.add(innerTee, backShell, collar);
    } else {
      // Blue Pullover Hoodie Boy!
      sleeveHex = a.shirt;
      const hoodMat = new T.MeshStandardMaterial({ color: a.shirt, roughness: 0.4 });
      const darkBlue = new T.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42 });
      const stringMat = new T.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.4 });

      const chest = new T.Mesh(new T.CylinderGeometry(0.25, 0.275, 0.58, 16), hoodMat);
      chest.castShadow = true;
      const hoodCollar = new T.Mesh(new T.TorusGeometry(0.2, 0.065, 10, 20), hoodMat);
      hoodCollar.rotation.x = Math.PI / 2.2;
      hoodCollar.position.set(0, 0.27, -0.02);
      const kangaroo = new T.Mesh(new T.BoxGeometry(0.32, 0.18, 0.09), darkBlue);
      kangaroo.position.set(0, -0.14, 0.24);
      [-0.055, 0.055].forEach((dx) => {
        const ds = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.2, 8), stringMat);
        ds.position.set(dx, 0.14, 0.255);
        torso.add(ds);
      });
      torso.add(chest, hoodCollar, kangaroo);
    }

    // Articulated Arms & Cute Hands
    const sleeveMat = new T.MeshStandardMaterial({ color: sleeveHex, roughness: 0.42 });
    function buildArm(side) {
      const arm = new T.Group();
      arm.position.set(side * 0.3, 1.02, 0);
      if (a.outfit === 'pink_dress') {
        const puff = new T.Mesh(new T.SphereGeometry(0.115, 12, 10), sleeveMat);
        puff.position.set(side * 0.02, -0.04, 0);
        const forearm = new T.Mesh(new T.CylinderGeometry(0.065, 0.058, 0.28, 10), skinMat);
        forearm.position.set(side * 0.04, -0.22, 0);
        forearm.rotation.z = side * -0.16;
        const hand = new T.Mesh(new T.SphereGeometry(0.082, 12, 10), skinMat);
        hand.position.set(side * 0.06, -0.37, 0.02);
        arm.add(puff, forearm, hand);
      } else {
        const sleeve = new T.Mesh(new T.CylinderGeometry(0.085, 0.072, 0.42, 12), sleeveMat);
        sleeve.position.y = -0.2;
        sleeve.rotation.z = side * -0.16;
        sleeve.castShadow = true;
        const hand = new T.Mesh(new T.SphereGeometry(0.085, 12, 10), skinMat);
        hand.position.set(side * 0.04, -0.43, 0.02);
        arm.add(sleeve, hand);
      }
      return arm;
    }
    const armL = buildArm(-1);
    const armR = buildArm(1);

    // Big Expressive Pixar Head + Eyes + Smile
    const headGroup = new T.Group();
    headGroup.position.set(0, 1.4, 0.02);
    const skull = new T.Mesh(new T.SphereGeometry(0.325, 22, 18), skinMat);
    skull.castShadow = true;
    headGroup.add(skull);

    const whiteMat = new T.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new T.MeshBasicMaterial({ color: 0x1e293b });
    const irisMat = new T.MeshBasicMaterial({ color: 0x451a03 });
    [-0.115, 0.115].forEach((ex) => {
      const sclera = new T.Mesh(new T.SphereGeometry(0.072, 12, 12), whiteMat);
      sclera.scale.set(0.95, 1.16, 0.55);
      sclera.position.set(ex, 0.03, 0.275);
      const iris = new T.Mesh(new T.SphereGeometry(0.048, 10, 10), irisMat);
      iris.scale.set(1, 1.12, 0.6);
      iris.position.set(ex, 0.03, 0.298);
      const pupil = new T.Mesh(new T.SphereGeometry(0.027, 8, 8), pupilMat);
      pupil.position.set(ex, 0.03, 0.318);
      const glint = new T.Mesh(new T.SphereGeometry(0.015, 8, 8), whiteMat);
      glint.position.set(ex + 0.016, 0.054, 0.326);
      const brow = new T.Mesh(new T.BoxGeometry(0.092, 0.022, 0.02), hairMat);
      brow.position.set(ex, 0.13, 0.29);
      headGroup.add(sclera, iris, pupil, glint, brow);
    });

    const nose = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), skinMat);
    nose.position.set(0, -0.022, 0.322);
    const cheekMat = new T.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.42 });
    [-0.17, 0.17].forEach((cx) => {
      const ch = new T.Mesh(new T.CircleGeometry(0.048, 12), cheekMat);
      ch.position.set(cx, -0.045, 0.29);
      ch.rotation.y = cx > 0 ? 0.35 : -0.35;
      headGroup.add(ch);
    });
    const smile = new T.Mesh(
      new T.TorusGeometry(0.082, 0.02, 8, 16, Math.PI),
      new T.MeshBasicMaterial({ color: 0xbe123c })
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.095, 0.292);
    headGroup.add(nose, smile);

    // Girl: Long Wavy Chestnut Hair + Pink Headband & BIG Top Right Puffy Bow!
    // Boys: Volumetric Spiky/Tousled Chestnut Hair Tufts!
    if (a.isGirl) {
      const bowMat = new T.MeshStandardMaterial({ color: a.bowColor || 0xff4fa3, roughness: 0.28 });
      const hairCrown = new T.Mesh(new T.SphereGeometry(0.34, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
      hairCrown.rotation.x = -0.25;
      hairCrown.position.set(0, 0.03, -0.03);
      const backCurtain = new T.Mesh(new T.CylinderGeometry(0.32, 0.38, 0.66, 16, 1, false, Math.PI * 0.4, Math.PI * 1.2), hairMat);
      backCurtain.position.set(0, -0.28, -0.1);
      [-0.24, 0.24].forEach((hx) => {
        const curl = new T.Mesh(new T.SphereGeometry(0.14, 12, 10), hairMat);
        curl.scale.set(0.85, 1.5, 0.85);
        curl.position.set(hx, -0.24, 0.04);
        headGroup.add(curl);
      });
      const headband = new T.Mesh(new T.TorusGeometry(0.348, 0.035, 10, 22, Math.PI * 1.1), bowMat);
      headband.rotation.z = -0.12;
      headband.position.set(0, 0.06, 0.02);

      const bigBow = new T.Group();
      bigBow.position.set(-0.18, 0.36, 0.08);
      bigBow.rotation.z = 0.34;
      const bwL = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), bowMat);
      bwL.scale.set(1.25, 0.85, 0.65);
      bwL.position.x = -0.11;
      const bwR = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), bowMat);
      bwR.scale.set(1.25, 0.85, 0.65);
      bwR.position.x = 0.11;
      const bwCenter = new T.Mesh(new T.SphereGeometry(0.065, 10, 8), bowMat);
      bigBow.add(bwL, bwR, bwCenter);
      headGroup.add(hairCrown, backCurtain, headband, bigBow);
    } else {
      const hairBase = new T.Mesh(new T.SphereGeometry(0.342, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
      hairBase.rotation.x = -0.28;
      hairBase.position.set(0, 0.03, -0.02);
      headGroup.add(hairBase);
      // Fluffy layered hair tufts
      [
        [0, 0.33, 0.12, 1.4, 0.9, 1.1],
        [-0.14, 0.29, 0.16, 1.1, 0.85, 1.0],
        [0.14, 0.29, 0.16, 1.1, 0.85, 1.0],
        [0.04, 0.36, -0.02, 1.3, 0.9, 1.1]
      ].forEach(([tx, ty, tz, sx, sy, sz]) => {
        const tuft = new T.Mesh(new T.SphereGeometry(0.125, 10, 10), hairMat);
        tuft.scale.set(sx, sy, sz);
        tuft.position.set(tx, ty, tz);
        headGroup.add(tuft);
      });
    }

    rig.add(legL, legR, torso, armL, armR, headGroup);
    return { rig, parts: { legL, legR, armL, armR, headGroup, torso } };
  }

  /* =========================================================
     3D Train Station Environment (Sunny & Crisp Colors)
  ========================================================= */
  function buildStationEnvironment(T, scene) {
    const ground = new T.Mesh(
      new T.PlaneGeometry(240, 140),
      new T.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const hillMat = new T.MeshLambertMaterial({ color: 0x22c55e });
    [[-24, -22, 14], [0, -26, 18], [24, -21, 15]].forEach(([hx, hz, hr]) => {
      const hill = new T.Mesh(new T.SphereGeometry(hr, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      hill.scale.set(1.3, 0.42, 0.85);
      hill.position.set(hx, 0, hz);
      scene.add(hill);
    });

    // Gravel Ballast + Wooden Sleepers + Steel Rails at Z = -1.2
    const ballast = new T.Mesh(
      new T.BoxGeometry(200, 0.12, 3.05),
      new T.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95 })
    );
    ballast.position.set(0, 0.04, -1.2);
    scene.add(ballast);

    const sleeperMat = new T.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const railMat = new T.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
    for (let sx = -76; sx <= 76; sx += 1.05) {
      const tie = new T.Mesh(new T.BoxGeometry(0.32, 0.09, 2.35), sleeperMat);
      tie.position.set(sx, 0.08, -1.2);
      scene.add(tie);
    }
    [-1.92, -0.48].forEach((rz) => {
      const rail = new T.Mesh(new T.BoxGeometry(200, 0.11, 0.11), railMat);
      rail.position.set(0, 0.13, rz);
      scene.add(rail);
    });

    // Station Boarding Platform with warm contrast & soft rose edge stripe
    const platform = new T.Mesh(
      new T.BoxGeometry(23.5, 0.44, 4.15),
      new T.MeshStandardMaterial({ color: 0xf4d598, roughness: 0.88 })
    );
    platform.position.set(0, 0.21, 3.22);
    platform.receiveShadow = true;
    scene.add(platform);

    const safetyStripe = new T.Mesh(
      new T.BoxGeometry(23.5, 0.455, 0.24),
      new T.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 })
    );
    safetyStripe.position.set(0, 0.215, 1.24);
    scene.add(safetyStripe);

    // Station Signboard Canopy Behind Track
    const pillarMat = new T.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.36 });
    const canopyMat = new T.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.32 });
    const goldMat = new T.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3 });

    [-6.2, 6.2].forEach((px) => {
      const post = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 4.5, 14), pillarMat);
      post.position.set(px, 2.25, -4.3);
      const cap = new T.Mesh(new T.CylinderGeometry(0.32, 0.28, 0.32, 14), goldMat);
      cap.position.set(px, 4.48, -4.3);
      scene.add(post, cap);
    });

    const canopyBeam = new T.Mesh(new T.BoxGeometry(14.4, 0.38, 2.2), canopyMat);
    canopyBeam.position.set(0, 4.58, -4.3);
    scene.add(canopyBeam);

    const signTex = createSignboardTexture(T, 'قطار الآيات — أكاديمية آيات');
    const signFrame = new T.Mesh(new T.BoxGeometry(8.6, 1.84, 0.24), goldMat);
    signFrame.position.set(0, 5.46, -4.18);
    const signFace = new T.Mesh(new T.PlaneGeometry(8.2, 1.6), new T.MeshBasicMaterial({ map: signTex }));
    signFace.position.set(0, 5.46, -4.04);
    scene.add(signFrame, signFace);

    // Ticking Station Clock
    const clockGroup = new T.Group();
    clockGroup.position.set(-8.1, 3.85, -3.5);
    const clockPost = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 3.85, 12), new T.MeshStandardMaterial({ color: 0x334155 }));
    clockPost.position.y = -1.92;
    const clockBody = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 0.34, 24), goldMat);
    clockBody.rotation.x = Math.PI / 2;
    const clockFace = new T.Mesh(new T.CircleGeometry(0.68, 24), new T.MeshBasicMaterial({ map: createClockFaceTexture(T) }));
    clockFace.position.z = 0.18;
    const hourHand = new T.Mesh(new T.BoxGeometry(0.06, 0.34, 0.04), new T.MeshBasicMaterial({ color: 0x1e293b }));
    hourHand.geometry.translate(0, 0.14, 0);
    hourHand.position.z = 0.21;
    const secHand = new T.Mesh(new T.BoxGeometry(0.035, 0.52, 0.04), new T.MeshBasicMaterial({ color: 0xef4444 }));
    secHand.geometry.translate(0, 0.22, 0);
    secHand.position.z = 0.22;
    clockGroup.add(clockPost, clockBody, clockFace, hourHand, secHand);
    scene.add(clockGroup);

    // Cartoon Trees
    let treeMat = null;
    try {
      const tTex = new T.TextureLoader().load('assets/images/tree-cartoon.png?v=20261231t');
      tTex.encoding = T.sRGBEncoding || 3001;
      treeMat = new T.MeshBasicMaterial({ map: tTex, transparent: true, alphaTest: 0.14, side: T.DoubleSide });
    } catch (_e) {}

    [-11.8, -8.8, 8.8, 11.8].forEach((tx, idx) => {
      if (treeMat) {
        const sp = new T.Mesh(new T.PlaneGeometry(3.5, 4.4), treeMat);
        sp.position.set(tx, 2.1, -6.4 - (idx % 2) * 1.4);
        scene.add(sp);
      }
    });

    const clouds = [];
    const cloudMat = new T.MeshLambertMaterial({ color: 0xffffff });
    [[-12, 8.2, -16], [-3.5, 9.1, -18], [5.5, 8.4, -17], [12.5, 7.9, -15]].forEach(([cx, cy, cz], ci) => {
      const cg = new T.Group();
      const c1 = new T.Mesh(new T.SphereGeometry(1.1, 10, 10), cloudMat);
      const c2 = new T.Mesh(new T.SphereGeometry(0.82, 10, 10), cloudMat);
      c2.position.set(0.95, -0.1, 0);
      const c3 = new T.Mesh(new T.SphereGeometry(0.76, 10, 10), cloudMat);
      c3.position.set(-0.92, -0.14, 0);
      cg.add(c1, c2, c3);
      cg.position.set(cx, cy, cz);
      scene.add(cg);
      clouds.push({ group: cg, speed: 0.35 + ci * 0.1 });
    });

    return { hourHand, secHand, clouds };
  }

  /* =========================================================
     3D Scene Assembly & Animation Loop
  ========================================================= */
  function dispose3DScene() {
    if (_rafId) {
      global.cancelAnimationFrame(_rafId);
      _rafId = 0;
    }
    if (_scene3d) {
      try {
        _scene3d.scene.traverse((obj) => {
          if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose && m.dispose());
            else if (typeof obj.material.dispose === 'function') obj.material.dispose();
          }
        });
        _scene3d.renderer.dispose();
      } catch (_e) {}
      _scene3d = null;
    }
    _trainRoot = null;
    _locoObj = null;
    _carriages = [];
    _wheelGroups = [];
    _sideRods = [];
    _headlightSpot = null;
    _headlightLensMat = null;
    _smokePuffs = [];
    _stationEnv = null;
    _passengerModels = [];
    _starsFx = [];
    _activeCanvasId = '';
  }

  function buildTrainAndPassengers3D(T, scene) {
    if (_trainRoot) scene.remove(_trainRoot);
    _passengerModels.forEach((pm) => {
      if (pm.rig && pm.rig.parent) pm.rig.parent.remove(pm.rig);
    });
    _passengerModels = [];
    _carriages = [];
    _wheelGroups = [];
    _sideRods = [];

    const count = Math.max(1, _passengers.length);
    // Give each passenger up to 3 their own spacious flower carriage window (matches reference image cleanly!)
    const numCars = count <= 3 ? Math.max(2, count) : Math.min(4, Math.ceil(count / 2));

    _trainRoot = new T.Group();
    const locoHalf = 2.25;
    const carStep = 3.06;
    const totalLen = 4.5 + numCars * carStep;
    const locoX = -totalLen * 0.5 + locoHalf + 0.35;

    _locoObj = buildLocomotive(T);
    _locoObj.root.scale.setScalar(1.12);
    _locoObj.root.position.set(locoX - 0.18, 0, -1.2);
    _trainRoot.add(_locoObj.root);
    _wheelGroups.push(..._locoObj.wheels);
    _sideRods.push(..._locoObj.crankRods);
    _smokeEmitterWorldX = (locoX - 0.18) + _locoObj.chimneyLocalX * 1.12;

    for (let c = 0; c < numCars; c++) {
      const carBuilt = buildCarriage(T, c);
      const carX = locoX + 2.38 + 1.54 + c * carStep;
      carBuilt.group.position.set(carX, 0, -1.2);
      _trainRoot.add(carBuilt.group);
      _wheelGroups.push(...carBuilt.wheels);
      _carriages.push({ ...carBuilt, localX: carX });
    }

    _trainX = 0;
    _trainVel = 0;
    _trainRoot.position.x = _trainX;
    scene.add(_trainRoot);

    const span = Math.min(12.8, Math.max(5.2, (count - 1) * 2.75));
    const ringMatBase = new T.MeshBasicMaterial({ color: 0xff3d94, side: T.DoubleSide, transparent: true, opacity: 0.72 });

    _passengers.forEach((p, idx) => {
      const carIdx = Math.min(numCars - 1, Math.floor((idx * numCars) / count));
      p.carriageIdx = carIdx;
      p.seatSlot = _carriages[carIdx].seatedChildren.length % 2;
      _carriages[carIdx].seatedChildren.push(idx);

      const frac = count === 1 ? 0.5 : idx / (count - 1);
      const px = span * 0.5 - frac * span;
      const pz = 3.12 + (idx % 2) * 0.34;
      const py = 0.44;
      p.platformX = px;
      p.platformZ = pz;

      const chBuilt = buildCartoonChild(T, p.appearance);
      chBuilt.rig.scale.setScalar(1.06);
      chBuilt.rig.position.set(px, py, pz);
      chBuilt.rig.traverse((node) => { node.userData.passengerIdx = idx; });
      chBuilt.rig.userData.passengerIdx = idx;

      const ringMat = ringMatBase.clone();
      const ring = new T.Mesh(new T.RingGeometry(0.42, 0.56, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.02, 0);
      ring.userData.passengerIdx = idx;
      chBuilt.rig.add(ring);

      scene.add(chBuilt.rig);
      _passengerModels.push({
        idx,
        rig: chBuilt.rig,
        parts: chBuilt.parts,
        ringMat,
        ring,
        baseX: px,
        baseY: py,
        baseZ: pz,
        shakeT: 0,
        phaseOffset: idx * 1.4
      });
    });
  }

  function spawnCelebrationStars(x, y, z) {
    if (!_scene3d) return;
    const { T, scene } = _scene3d;
    const cols = [0xfde047, 0xff3d94, 0x38bdf8, 0x34d399];
    for (let i = 0; i < 12; i++) {
      const mesh = new T.Mesh(
        new T.OctahedronGeometry(0.18, 0),
        new T.MeshBasicMaterial({ color: cols[i % cols.length] })
      );
      mesh.position.set(x, y + 1.6, z);
      scene.add(mesh);
      const ang = (Math.PI * 2 * i) / 12;
      _starsFx.push({
        mesh,
        vx: Math.cos(ang) * (2.2 + (i % 3) * 0.6),
        vy: 3.1 + (i % 4) * 0.7,
        vz: Math.sin(ang) * 1.8,
        life: 0.9
      });
    }
  }

  function init3DScene(canvasId, isPreviewMode) {
    dispose3DScene();
    const canvas = document.getElementById(canvasId);
    const T = global.THREE;
    if (!canvas || !T) return;
    _activeCanvasId = canvasId;

    const w = Math.max(300, canvas.clientWidth || 760);
    const h = Math.max(240, canvas.clientHeight || 400);

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const maxDpr = global.innerWidth <= 768 ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding || 3001;

    const scene = new T.Scene();
    scene.background = new T.Color(0xbce8ff);
    scene.fog = new T.Fog(0xdbeafe, 26, 92);

    const aspect = w / h;
    const camZ = aspect < 1.35 ? 17.6 : 13.8;
    const camera = new T.PerspectiveCamera(42, aspect, 0.1, 160);
    _camPosCurrent = { x: 0, y: 5.8, z: camZ + 1.8 };
    _camLookCurrent = { x: 0, y: 1.75, z: 0.15 };
    camera.position.set(_camPosCurrent.x, _camPosCurrent.y, _camPosCurrent.z);
    camera.lookAt(_camLookCurrent.x, _camLookCurrent.y, _camLookCurrent.z);

    // Rich balanced lighting so toy colors pop vividly without glare washout
    const hemi = new T.HemisphereLight(0xf8fafc, 0x22c55e, 0.65);
    scene.add(hemi);

    const sunLight = new T.DirectionalLight(0xfffbeb, 0.66);
    sunLight.position.set(10, 16, 14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 48;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    scene.add(sunLight);

    const fillLight = new T.DirectionalLight(0xfce7f3, 0.28);
    fillLight.position.set(-10, 6, 8);
    scene.add(fillLight);

    _stationEnv = buildStationEnvironment(T, scene);
    buildTrainAndPassengers3D(T, scene);

    _scene3d = { T, renderer, scene, camera, canvas };
    _camTargetMode = isPreviewMode ? 'preview' : 'overview';

    // Direct 3D clicking on any waiting child boards them when clicked!
    if (!isPreviewMode) {
      const raycaster = new T.Raycaster();
      const pointer = new T.Vector2();
      canvas.addEventListener('click', (ev) => {
        if (!_scene3d || _screenMode !== 'play' || _phase !== 'waiting') return;
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const activeRigs = _passengerModels.filter((pm) => !_passengers[pm.idx]?.boarded).map((pm) => pm.rig);
        const hits = raycaster.intersectObjects(activeRigs, true);
        if (hits.length) {
          let obj = hits[0].object;
          while (obj && obj.userData && obj.userData.passengerIdx === undefined && obj.parent) {
            obj = obj.parent;
          }
          const idx = obj && obj.userData ? obj.userData.passengerIdx : undefined;
          if (idx !== undefined && _passengers[idx] && !_passengers[idx].boarded) {
            boardPassengerIndex(idx);
          }
        }
      });
    }

    let chugAcc = 0;
    let lastT = performance.now();

    const animate = (now) => {
      if (!_scene3d) return;
      if (document.hidden) {
        lastT = now;
        _rafId = global.requestAnimationFrame(animate);
        return;
      }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const sec = now * 0.001;

      const curW = Math.max(300, canvas.clientWidth);
      const curH = Math.max(240, canvas.clientHeight);
      const curDpr = renderer.getPixelRatio();
      if (canvas.width !== Math.round(curW * curDpr) || canvas.height !== Math.round(curH * curDpr)) {
        renderer.setSize(curW, curH, false);
        camera.aspect = curW / curH;
        camera.updateProjectionMatrix();
      }

      if (_stationEnv) {
        for (const cg of _stationEnv.clouds) {
          cg.group.position.x += cg.speed * dt;
          if (cg.group.position.x > 20) cg.group.position.x = -20;
        }
        if (_stationEnv.secHand) _stationEnv.secHand.rotation.z = -sec * 0.65;
        if (_stationEnv.hourHand) _stationEnv.hourHand.rotation.z = -sec * 0.05;
      }

      const targetGlow = _phase === 'departing' || _phase === 'departed' ? 2.2 : 0.6;
      _headlightPower += (targetGlow - _headlightPower) * Math.min(1, dt * 4);
      if (_headlightSpot) _headlightSpot.intensity = _headlightPower;
      if (_headlightLensMat) _headlightLensMat.emissiveIntensity = _headlightPower * 0.7;

      if (_phase === 'departing') {
        const targetVel = _departTimer ? 8.8 : 0;
        _trainVel += (targetVel - _trainVel) * Math.min(1, dt * 1.25);
        _trainX -= _trainVel * dt;
        if (_trainRoot) _trainRoot.position.x = _trainX;
        if (_trainVel > 0.35) {
          chugAcc += _trainVel * dt;
          if (chugAcc > 1.85) {
            chugAcc = 0;
            TrainSfx.chug();
          }
        }
      } else if (_trainRoot) {
        _trainRoot.position.y = Math.sin(sec * 18) * 0.008;
      }

      const spinVel = _trainVel;
      _wheelAngle += spinVel * dt * 2.1;
      for (const w of _wheelGroups) {
        w.mesh.rotation.z += (spinVel * dt) / Math.max(0.2, w.r);
      }
      for (const cr of _sideRods) {
        cr.mesh.position.x = cr.baseX + Math.cos(_wheelAngle) * 0.18;
        cr.mesh.position.y = cr.baseY + Math.sin(_wheelAngle) * 0.14;
      }

      if (_locoObj && _locoObj.driver) {
        _locoObj.driver.parts.armL.rotation.z = -2.25 + Math.sin(sec * 5.2) * 0.32;
        _locoObj.driver.parts.headGroup.rotation.z = Math.sin(sec * 2.4) * 0.07;
      }

      // Billowing White Steam Puffs from Smokestack
      const smokeRate = _trainVel > 0.5 ? 0.11 : 0.28;
      _smokeSpawnAcc += dt;
      if (_smokeSpawnAcc >= smokeRate && _trainRoot && _locoObj) {
        _smokeSpawnAcc = 0;
        const puff = new T.Mesh(
          new T.SphereGeometry(0.32, 12, 10),
          new T.MeshLambertMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 })
        );
        puff.position.set(
          _trainX + _smokeEmitterWorldX,
          _locoObj.chimneyLocalY * 1.12 + 0.08,
          -1.2 + (Math.random() - 0.5) * 0.12
        );
        scene.add(puff);
        _smokePuffs.push({
          mesh: puff,
          vy: _trainVel > 0.5 ? 1.7 : 1.15,
          vx: _trainVel > 0.5 ? 1.4 : 0.42,
          life: 1.55
        });
      }
      for (let i = _smokePuffs.length - 1; i >= 0; i--) {
        const sp = _smokePuffs[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          scene.remove(sp.mesh);
          sp.mesh.geometry.dispose();
          sp.mesh.material.dispose();
          _smokePuffs.splice(i, 1);
        } else {
          sp.mesh.position.y += sp.vy * dt;
          sp.mesh.position.x += sp.vx * dt;
          const growth = 1 + (1.55 - sp.life) * 1.45;
          sp.mesh.scale.setScalar(growth);
          sp.mesh.material.opacity = Math.max(0, (sp.life / 1.55) * 0.78);
        }
      }

      // Animate Standing, Walking-To-Train & Seated Waving Children!
      for (const pm of _passengerModels) {
        const pass = _passengers[pm.idx];
        const parts = pm.parts;
        if (!pass) continue;

        if (_boardingAnim && _boardingAnim.idx === pm.idx) {
          const b = _boardingAnim;
          b.t = Math.min(1, b.t + dt * 0.85);
          const t = b.t;
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const cx = b.startX + (b.doorX - b.startX) * ease;
          const cz = b.startZ + (b.doorZ - b.startZ) * ease;
          const cy = b.startY + (b.doorY - b.startY) * ease + Math.abs(Math.sin(t * Math.PI * 6)) * 0.08;
          pm.rig.position.set(cx, cy, cz);
          pm.rig.rotation.y = Math.atan2(b.doorX - b.startX, b.doorZ - b.startZ);
          const stride = Math.sin(t * Math.PI * 10);
          parts.legL.rotation.x = stride * 0.55;
          parts.legR.rotation.x = -stride * 0.55;
          parts.armL.rotation.x = -stride * 0.45;
          parts.armR.rotation.x = stride * 0.45;
          pm.ring.visible = false;
          if (b.t >= 1) {
            const car = _carriages[pass.carriageIdx];
            if (car) {
              scene.remove(pm.rig);
              car.group.add(pm.rig);
              const singleOccupant = car.seatedChildren.length === 1;
              const sx = singleOccupant ? 0 : (car.seatSlots[pass.seatSlot % car.seatSlots.length] || 0);
              pm.rig.position.set(sx, 0.78, 0.42);
              pm.rig.scale.setScalar(0.8);
              pm.rig.rotation.y = 0; // Center-framed facing out the big golden carriage window!
            }
            pass.boarded = true;
            _boardingAnim = null;
          }
        } else if (pass.boarded) {
          parts.legL.rotation.x = -1.1;
          parts.legR.rotation.x = -1.1;
          parts.armL.rotation.x = 0;
          parts.armR.rotation.z = 2.15 + Math.sin(sec * 6.2 + pm.phaseOffset) * 0.34;
          parts.headGroup.rotation.y = Math.sin(sec * 2 + pm.phaseOffset) * 0.14;
          pm.ring.visible = false;
        } else {
          const ph = sec * 2.1 + pm.phaseOffset;
          pm.rig.position.set(pm.baseX, pm.baseY + Math.sin(ph) * 0.025, pm.baseZ);
          parts.legL.rotation.x = 0;
          parts.legR.rotation.x = 0;
          parts.armL.rotation.x = 0;
          parts.armR.rotation.z = 2.0 + Math.sin(ph * 1.4) * 0.28; // Cheerful greeting wave!

          if (pm.shakeT > 0) {
            pm.shakeT = Math.max(0, pm.shakeT - dt);
            parts.headGroup.rotation.y = Math.sin(pm.shakeT * 36) * 0.45;
            pm.ringMat.color.setHex(0xef4444);
          } else {
            parts.headGroup.rotation.y = Math.sin(sec * 0.85 + pm.phaseOffset) * 0.2;
            pm.ringMat.color.setHex(0xff3d94);
            pm.ring.scale.setScalar(1 + Math.sin(ph) * 0.05);
          }
        }
      }

      for (let i = _starsFx.length - 1; i >= 0; i--) {
        const sf = _starsFx[i];
        sf.life -= dt;
        if (sf.life <= 0) {
          scene.remove(sf.mesh);
          sf.mesh.geometry.dispose();
          sf.mesh.material.dispose();
          _starsFx.splice(i, 1);
        } else {
          sf.vy -= 8.5 * dt;
          sf.mesh.position.x += sf.vx * dt;
          sf.mesh.position.y += sf.vy * dt;
          sf.mesh.position.z += sf.vz * dt;
          sf.mesh.rotation.y += dt * 7;
          sf.mesh.scale.setScalar(Math.max(0.1, sf.life));
        }
      }

      const aspectNow = Math.max(0.6, curW / curH);
      const baseZ = aspectNow < 1.35 ? 18.8 : 14.8;
      let goalCam = { x: 0, y: 5.35, z: baseZ };
      let goalLook = { x: 0, y: 2.0, z: 0.15 };

      if (_camTargetMode === 'preview') {
        goalCam = { x: Math.sin(sec * 0.45) * 3.8, y: 5.1, z: baseZ - 0.5 };
      } else if (_camTargetMode === 'boarding') {
        goalCam = { x: _camFocusPos.x * 0.65, y: 4.45, z: baseZ * 0.78 };
        goalLook = { x: _camFocusPos.x * 0.75, y: 1.7, z: 0.4 };
      } else if (_camTargetMode === 'depart') {
        goalCam = { x: -3.2, y: 5.8, z: baseZ + 1.2 };
        goalLook = { x: Math.max(-28, _trainX - 2.0), y: 1.75, z: -1.2 };
      }

      _camPosCurrent.x += (goalCam.x - _camPosCurrent.x) * Math.min(1, dt * 3.0);
      _camPosCurrent.y += (goalCam.y - _camPosCurrent.y) * Math.min(1, dt * 3.0);
      _camPosCurrent.z += (goalCam.z - _camPosCurrent.z) * Math.min(1, dt * 3.0);
      _camLookCurrent.x += (goalLook.x - _camLookCurrent.x) * Math.min(1, dt * 3.5);
      _camLookCurrent.y += (goalLook.y - _camLookCurrent.y) * Math.min(1, dt * 3.5);
      _camLookCurrent.z += (goalLook.z - _camLookCurrent.z) * Math.min(1, dt * 3.5);
      camera.position.set(_camPosCurrent.x, _camPosCurrent.y, _camPosCurrent.z);
      camera.lookAt(_camLookCurrent.x, _camLookCurrent.y, _camLookCurrent.z);

      renderer.render(scene, camera);
      _rafId = global.requestAnimationFrame(animate);
    };
    _rafId = global.requestAnimationFrame(animate);
  }

  /* =========================================================
     Recitation Round Planning & Boarding Actions
  ========================================================= */
  async function ensureQuranReady() {
    if (global.RNQuran && typeof global.RNQuran.initQuranLibrary === 'function') {
      await global.RNQuran.initQuranLibrary();
    }
  }

  function buildRoundFromCfg() {
    const sNum = _cfg.surahNum;
    const surah = global.RNQuran ? global.RNQuran.getSurah(sNum) : null;
    const metaList = getSurahListMeta();
    const sMeta = metaList.find((m) => Number(m.number) === sNum) || { number: sNum, name: `سُورَةُ ${SURAH_NAMES_FALLBACK[sNum - 1] || sNum}` };
    _surahObj = surah || { number: sNum, name: sMeta.name, ayahs: [] };

    const maxA = _surahObj.ayahs.length || getSurahAyahMax(sNum);
    const fA = Math.max(1, Math.min(maxA, _cfg.fromAyah));
    const tA = Math.max(fA, Math.min(maxA, _cfg.toAyah));

    let poolAyahs = [];
    if (_surahObj.ayahs.length) {
      poolAyahs = _surahObj.ayahs.slice(fA - 1, tA);
    } else {
      for (let a = fA; a <= tA; a++) {
        poolAyahs.push({ n: a, t: '' });
      }
    }

    const targetCount = Math.min(_cfg.passengerCount, poolAyahs.length);
    const chosenAyahs = _cfg.gameMode === 'random'
      ? shuffle(poolAyahs).slice(0, targetCount)
      : poolAyahs.slice(0, targetCount);

    _passengers = chosenAyahs.map((ay, idx) => ({
      idx,
      ayahNumber: Number(ay.n),
      ayahText: String(ay.t || ''),
      surahNumber: sNum,
      surahName: sMeta.name,
      platformX: 0,
      platformZ: 3.12,
      carriageIdx: 0,
      seatSlot: 0,
      boarded: false,
      appearance: CHILD_APPEARANCES[idx % CHILD_APPEARANCES.length]
    }));

    _targetQueue = chosenAyahs.map((ay) => Number(ay.n));
  }

  function getNextTargetPassenger() {
    const idx = _passengers.findIndex((p) => !p.boarded);
    return idx >= 0 ? _passengers[idx] : null;
  }

  function showTrainBanner(text, isOk) {
    const el = document.getElementById('qt-feedback-banner');
    if (!el) return;
    el.textContent = text;
    el.className = `qt-feedback-banner ${isOk ? 'is-ok' : 'is-try'}`;
    el.classList.remove('hidden');
  }

  function updateHudCounters() {
    const stepEl = document.getElementById('qt-hud-step');
    const ptsEl = document.getElementById('qt-hud-pts');
    const okEl = document.getElementById('qt-hud-ok');
    const fillEl = document.getElementById('qt-progress-fill');
    const tot = Math.max(1, _passengers.length);
    const boardedCount = _passengers.filter((p) => p.boarded).length;
    if (stepEl) stepEl.textContent = `الآية ${Math.min(boardedCount + 1, tot)} من ${tot}`;
    if (ptsEl) ptsEl.textContent = `🏆 النقاط: ${_points}`;
    if (okEl) okEl.textContent = `🚂 ركب القطار: ${boardedCount} / ${tot}`;
    if (fillEl) fillEl.style.width = `${Math.round((boardedCount / tot) * 100)}%`;
  }

  function refreshPassengerCardsUi() {
    const curTarget = getNextTargetPassenger();
    _passengers.forEach((p, idx) => {
      const card = document.querySelector(`[data-qt-pcard="${idx}"]`);
      if (!card) return;
      card.classList.toggle('is-boarded', p.boarded);
      card.classList.toggle('is-next', Boolean(curTarget && curTarget.idx === idx && !p.boarded));
      const selBtn = card.querySelector('[data-qt-pick]');
      if (selBtn) {
        selBtn.disabled = p.boarded || _phase !== 'waiting';
        selBtn.textContent = p.boarded ? '🚂 راكب بالقطار' : '🙋 ركب القطار';
      }
    });
    const recBtn = document.getElementById('qt-recite-board-btn');
    if (recBtn) {
      recBtn.disabled = _phase !== 'waiting' || !curTarget;
    }
  }

  function handleRetryFeedback() {
    if (_screenMode !== 'play' || _phase !== 'waiting') return;
    if (isStudentControlBlocked()) return;
    getAudioCtx();
    _wrongCount += 1;
    const p = getNextTargetPassenger();
    if (p && _passengerModels[p.idx]) _passengerModels[p.idx].shakeT = 0.6;
    TrainSfx.wrong();
    showTrainBanner('💛 حاول مرة أخرى في التسميع', false);
    if (isRemoteStudent() && global.AyatGamesRemote) {
      global.AyatGamesRemote.sendCommand('TRAIN_RETRY', {});
    } else {
      pushRemoteSnapshot('train-retry');
    }
  }

  function boardPassengerIndex(idx, opts) {
    if (_screenMode !== 'play' || _phase !== 'waiting') return;
    if (!(opts && opts.fromRemoteState) && isStudentControlBlocked()) return;
    const p = _passengers[idx];
    if (!p || p.boarded) return;

    getAudioCtx();
    if (isRemoteStudent() && !(opts && opts.fromRemoteState) && global.AyatGamesRemote) {
      global.AyatGamesRemote.sendCommand('TRAIN_RECITE_PASSENGER', { passengerIdx: idx });
    }

    _phase = 'boarding';
    _correctCount += 1;
    _points += 10;
    const pm = _passengerModels[idx];
    const car = _carriages[p.carriageIdx];
    const doorWorldX = car ? car.localX : 0;
    _camFocusPos = { x: (p.platformX + doorWorldX) * 0.5, z: 0.4 };
    _camTargetMode = 'boarding';

    _boardingAnim = {
      idx,
      t: 0,
      startX: pm ? pm.baseX : p.platformX,
      startY: pm ? pm.baseY : 0.44,
      startZ: pm ? pm.baseZ : p.platformZ,
      doorX: doorWorldX,
      doorY: 0.54,
      doorZ: 0.36
    };

    spawnCelebrationStars(pm ? pm.baseX : p.platformX, 0.8, p.platformZ);
    TrainSfx.correct();
    TrainSfx.footsteps(4);
    showTrainBanner(`⭐ أحسنت! ركب مسافر الآية ${p.ayahNumber}`, true);
    refreshPassengerCardsUi();
    pushRemoteSnapshot('train-board-ok', { idx });

    scheduleTimer(() => {
      if (_screenMode !== 'play') return;
      p.boarded = true;
      _stepIdx += 1;
      updateHudCounters();
      const remaining = _passengers.some((x) => !x.boarded);
      if (!remaining) {
        startFinaleDeparture();
      } else {
        _phase = 'waiting';
        _camTargetMode = 'overview';
        refreshPassengerCardsUi();
        pushRemoteSnapshot('train-next');
      }
    }, 1450);
  }

  function startFinaleDeparture() {
    _phase = 'departing';
    stopMicRecognition();
    _camTargetMode = 'depart';
    refreshPassengerCardsUi();
    showTrainBanner('🚂 اكتمل التسميع! انطلق القطار', true);

    scheduleTimer(() => {
      if (_screenMode !== 'play') return;
      TrainSfx.whistle();
      _departTimer = 1;
      spawnCelebrationStars(-4, 2.2, -1.2);
      spawnCelebrationStars(2, 2.2, -1.2);
    }, 520);

    scheduleTimer(() => {
      if (_screenMode !== 'play') return;
      _phase = 'departed';
      TrainSfx.winFanfare();
      _screenMode = 'win';
      render();
      pushRemoteSnapshot('train-win');
    }, 3600);
  }

  async function startNewRound() {
    if (isStudentControlBlocked()) return;
    clearRoundTimers();
    stopMicRecognition();
    getAudioCtx();
    await ensureQuranReady();

    if (isRemoteStudent() && global.AyatGamesRemote) {
      global.AyatGamesRemote.sendCommand('TRAIN_START_ROUND', { cfg: _cfg });
      return;
    }

    buildRoundFromCfg();
    _roundId = 'qt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    _stepIdx = 0;
    _points = 0;
    _correctCount = 0;
    _wrongCount = 0;
    _phase = 'waiting';
    _boardingAnim = null;
    _departTimer = 0;
    _trainX = 0;
    _trainVel = 0;
    _screenMode = 'play';
    _previewOpen = false;

    render();
    TrainSfx.stationReady();
    pushRemoteSnapshot('train-start');
  }

  /* =========================================================
     Clean Minimal RTL UI (Zero Implementation/Marketing Prose)
  ========================================================= */
  function renderSetupView(mount) {
    dispose3DScene();
    stopMicRecognition();
    ensureQuranReady().catch(() => {});

    const surahs = getSurahListMeta();
    const maxAyah = getSurahAyahMax(_cfg.surahNum);
    if (_cfg.fromAyah > maxAyah) _cfg.fromAyah = 1;
    if (_cfg.toAyah > maxAyah) _cfg.toAyah = maxAyah;
    if (_cfg.toAyah < _cfg.fromAyah) _cfg.toAyah = _cfg.fromAyah;
    const stuMode = isRemoteStudent();

    mount.innerHTML = `
      <div class="lcl-root qt-root" dir="rtl">
        <div class="lcl-header">
          <h2 class="lcl-title">🚂 قطار الآيات 3D</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="qt-setup-preview-btn" class="lcl-small-btn">
              ${_previewOpen ? '🔽 إخفاء المعاينة' : '👁️ معاينة القطار'}
            </button>
            <button type="button" id="qt-setup-sound-btn" class="lcl-small-btn">
              ${_cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 صامت'}
            </button>
          </div>
        </div>

        <div id="qt-preview-stage-wrap" class="qt-preview-box ${_previewOpen ? '' : 'hidden'}">
          <canvas id="qt-preview-canvas"></canvas>
        </div>

        <div class="lcl-setup-card qt-setup-card">
          <div class="qt-mode-grid">
            <button type="button" class="qt-mode-card ${_cfg.gameMode === 'order' ? 'is-active' : ''}" data-qt-mode="order">
              <strong>تسميع بالترتيب</strong>
            </button>
            <button type="button" class="qt-mode-card ${_cfg.gameMode === 'random' ? 'is-active' : ''}" data-qt-mode="random">
              <strong>تسميع عشوائي</strong>
            </button>
          </div>

          <div class="lcl-setup-row">
            <div class="lcl-field">
              <label class="lcl-label" for="qt-surah-select">السورة:</label>
              <select id="qt-surah-select" class="lcl-select">
                ${surahs.map((s) => `<option value="${s.number}" ${Number(s.number) === _cfg.surahNum ? 'selected' : ''}>${s.number}. ${esc(s.name)} (${s.ayahCount})</option>`).join('')}
              </select>
            </div>
            <div class="lcl-field">
              <label class="lcl-label" for="qt-from-ayah">من الآية:</label>
              <input id="qt-from-ayah" type="number" min="1" max="${maxAyah}" value="${_cfg.fromAyah}" class="lcl-num-input" />
            </div>
            <div class="lcl-field">
              <label class="lcl-label" for="qt-to-ayah">إلى الآية:</label>
              <input id="qt-to-ayah" type="number" min="${_cfg.fromAyah}" max="${maxAyah}" value="${_cfg.toAyah}" class="lcl-num-input" />
            </div>
            <div class="lcl-field">
              <label class="lcl-label" for="qt-pass-count">عدد الركاب:</label>
              <select id="qt-pass-count" class="lcl-select">
                ${[2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${n === _cfg.passengerCount ? 'selected' : ''}>${n}</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="display:flex;justify-content:center;padding-top:6px;">
            <button type="button" id="qt-start-btn" class="btn-3d" style="padding:14px 40px;font-size:1.15rem;background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 7px 0 #9d174d;color:#fff;">
              🚂 ابدأ
            </button>
          </div>
        </div>
        ${remoteLockHtml()}
      </div>
    `;

    const commitCfg = (renderAgain) => {
      _cfg = sanitizeCfg(_cfg);
      saveCfg(_cfg);
      if (renderAgain) renderSetupView(mount);
      if (!stuMode) pushRemoteSnapshot('train-cfg-update');
    };

    document.getElementById('qt-setup-sound-btn').onclick = () => {
      _cfg.soundEnabled = !_cfg.soundEnabled;
      saveCfg(_cfg);
      renderSetupView(mount);
    };

    document.getElementById('qt-setup-preview-btn').onclick = async () => {
      _previewOpen = !_previewOpen;
      if (_previewOpen) {
        await ensureQuranReady();
        buildRoundFromCfg();
      }
      renderSetupView(mount);
    };

    mount.querySelectorAll('[data-qt-mode]').forEach((btn) => {
      btn.onclick = () => { _cfg.gameMode = btn.dataset.qtMode; commitCfg(true); };
    });

    document.getElementById('qt-surah-select').onchange = (e) => {
      _cfg.surahNum = Number(e.target.value) || 1;
      const mx = getSurahAyahMax(_cfg.surahNum);
      _cfg.fromAyah = 1;
      _cfg.toAyah = Math.min(mx, 4);
      commitCfg(true);
    };
    document.getElementById('qt-from-ayah').onchange = (e) => { _cfg.fromAyah = Number(e.target.value) || 1; commitCfg(true); };
    document.getElementById('qt-to-ayah').onchange = (e) => { _cfg.toAyah = Number(e.target.value) || _cfg.fromAyah; commitCfg(true); };
    document.getElementById('qt-pass-count').onchange = (e) => { _cfg.passengerCount = Number(e.target.value) || 3; commitCfg(true); };
    document.getElementById('qt-start-btn').onclick = startNewRound;

    if (_previewOpen) {
      buildRoundFromCfg();
      global.requestAnimationFrame(() => init3DScene('qt-preview-canvas', true));
    }
  }

  function renderPlayView(mount) {
    const surahs = getSurahListMeta();
    const sMeta = surahs.find((m) => Number(m.number) === _cfg.surahNum) || { name: `سورة ${_cfg.surahNum}` };
    const totalQ = Math.max(1, _passengers.length);
    const boardedCount = _passengers.filter((p) => p.boarded).length;
    const curTarget = getNextTargetPassenger();

    mount.innerHTML = `
      <div class="lcl-root qt-root" dir="rtl">
        <div class="lcl-header">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <button type="button" id="qt-back-setup-btn" class="lcl-small-btn">⚙️ الإعدادات</button>
            <h2 class="lcl-title" style="font-size:1.18rem;">🚂 ${esc(sMeta.name)}</h2>
          </div>
          <div class="lcl-hud-stats">
            <span id="qt-hud-step" class="lcl-stat-badge">الآية ${Math.min(boardedCount + 1, totalQ)} من ${totalQ}</span>
            <span id="qt-hud-pts" class="lcl-stat-badge lcl-stat-badge--gold">🏆 ${_points}</span>
            <span id="qt-hud-ok" class="lcl-stat-badge lcl-stat-badge--ok">🚂 ركب القطار: ${boardedCount} / ${totalQ}</span>
            <button type="button" id="qt-live-sound-btn" class="lcl-small-btn">${_cfg.soundEnabled ? '🔊 الصوت' : '🔇 صامت'}</button>
          </div>
        </div>

        <div class="lcl-progress-outer" role="progressbar" aria-valuemin="0" aria-valuemax="${totalQ}" aria-valuenow="${boardedCount}">
          <div id="qt-progress-fill" class="lcl-progress-fill" style="width:${Math.round((boardedCount / totalQ) * 100)}%;"></div>
        </div>

        <div class="qt-recite-bar">
          <span style="font-weight:900;color:#831843;font-size:0.95rem;">سمّع الآية بصوتك ليركب الراكب القطار</span>
          <button type="button" id="qt-recite-board-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#22c55e,#16a34a);box-shadow:0 4px 0 #15803d;color:#fff;font-size:0.95rem;" ${!curTarget ? 'disabled' : ''}>
            ✅ تم التسميع — اركب القطار
          </button>
          <button type="button" id="qt-mic-toggle-btn" class="lcl-small-btn" style="padding:7px 12px;font-size:0.88rem;">
            ${_micActive ? '🎙️ المايك مفتوح' : '🎤 مايك التسميع'}
          </button>
          <button type="button" id="qt-recite-retry-btn" class="lcl-small-btn" style="padding:7px 11px;font-size:0.85rem;">
            🔁 أعد
          </button>
        </div>

        <div class="qt-scene-box">
          <canvas id="qt-3d-canvas"></canvas>

          <div id="qt-mic-status" class="qt-mic-pill hidden"></div>
          <div id="qt-feedback-banner" class="qt-feedback-banner hidden"></div>
        </div>

        <div class="qt-passengers-tray" role="group" aria-label="الركاب">
          ${_passengers.map((p, idx) => `
            <div class="qt-pass-card ${p.boarded ? 'is-boarded' : ''} ${curTarget && curTarget.idx === idx ? 'is-next' : ''}" data-qt-pcard="${idx}" style="border-top-color:#ff3d94;">
              <div class="qt-pass-card-top">
                <span class="qt-pass-num">الآية ${p.ayahNumber}</span>
              </div>
              <button type="button" class="qt-pass-pick-btn" data-qt-pick="${idx}" ${p.boarded ? 'disabled' : ''}>
                ${p.boarded ? '🚂 راكب بالقطار' : '🙋 ركب القطار'}
              </button>
            </div>
          `).join('')}
        </div>

        ${remoteLockHtml()}
      </div>
    `;

    document.getElementById('qt-back-setup-btn').onclick = () => {
      if (isStudentControlBlocked()) return;
      if (isRemoteStudent() && global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('TRAIN_OPEN_SETUP', {});
        return;
      }
      clearRoundTimers();
      stopMicRecognition();
      dispose3DScene();
      _screenMode = 'setup';
      render();
      pushRemoteSnapshot('train-setup');
    };

    document.getElementById('qt-live-sound-btn').onclick = () => {
      _cfg.soundEnabled = !_cfg.soundEnabled;
      saveCfg(_cfg);
      document.getElementById('qt-live-sound-btn').textContent = _cfg.soundEnabled ? '🔊 الصوت' : '🔇 صامت';
    };

    document.getElementById('qt-recite-board-btn').onclick = () => {
      const nextP = getNextTargetPassenger();
      if (nextP) boardPassengerIndex(nextP.idx);
    };

    document.getElementById('qt-mic-toggle-btn').onclick = () => startMicRecognition();
    document.getElementById('qt-recite-retry-btn').onclick = () => handleRetryFeedback();

    mount.querySelectorAll('[data-qt-pick]').forEach((btn) => {
      btn.onclick = () => boardPassengerIndex(Number(btn.dataset.qtPick));
    });

    updateMicUi();
    global.requestAnimationFrame(() => init3DScene('qt-3d-canvas', false));
  }

  function renderWinView(mount) {
    dispose3DScene();
    stopMicRecognition();
    const sMeta = getSurahListMeta().find((m) => Number(m.number) === _cfg.surahNum);
    mount.innerHTML = `
      <div class="lcl-root qt-root" dir="rtl">
        <div class="lcl-win-card qt-win-card">
          <div class="lcl-win-car-stage">
            <span>🌟</span>
            <img src="assets/images/train-toy-ref.jpg?v=20270101h" alt="قطار الآيات" style="height:96px;width:96px;object-fit:cover;border-radius:20px;border:3px solid #fbbf24;box-shadow:0 10px 22px rgba(219,29,116,0.22);" />
            <span>🚂</span>
          </div>
          <h2 style="margin:0;color:#831843;font-size:1.85rem;font-weight:900;">أحسنت يا بطل!</h2>
          <p style="margin:0;color:#0369a1;font-size:1.05rem;font-weight:900;">
            ${esc(sMeta ? sMeta.name : '')} (${_cfg.fromAyah} - ${_cfg.toAyah}) · 🏆 ${_points}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:8px;">
            <button type="button" id="qt-win-again" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
              🚂 إعادة
            </button>
            <button type="button" id="qt-win-setup" class="btn-3d btn-sm btn-3d--sky">
              ⚙️ الإعدادات
            </button>
          </div>
        </div>
        ${remoteLockHtml()}
      </div>
    `;
    document.getElementById('qt-win-again').onclick = startNewRound;
    document.getElementById('qt-win-setup').onclick = () => {
      if (isStudentControlBlocked()) return;
      if (isRemoteStudent() && global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('TRAIN_OPEN_SETUP', {});
        return;
      }
      _screenMode = 'setup';
      render();
      pushRemoteSnapshot('train-setup');
    };
  }

  /* =========================================================
     Remote Control Sync Helpers
  ========================================================= */
  function remoteLockHtml() {
    if (!isRemoteStudent()) return '';
    return `
      <div id="lcl-remote-lock-overlay" class="lcl-remote-lock-overlay hidden" role="dialog" aria-live="polite">
        <div class="lcl-remote-lock-card">
          <div id="lcl-remote-lock-icon" class="lcl-remote-lock-icon">⏳</div>
          <h3 id="lcl-remote-lock-title">في انتظار سماح المعلمة بالتحكم...</h3>
          <div class="lcl-remote-lock-pulse">🔄 الرابط الثابت</div>
        </div>
      </div>
    `;
  }

  function updateStudentLockOverlay() {
    if (!isRemoteStudent() || !global.AyatGamesRemote) return;
    const st = global.AyatGamesRemote.getStatus();
    const root = document.querySelector(`#${_mountId} .lcl-root`);
    const ov = document.getElementById('lcl-remote-lock-overlay');
    if (root) root.classList.toggle('is-remote-locked', !st.enabled);
    if (ov) ov.classList.toggle('hidden', Boolean(st.enabled));
  }

  function pushRemoteSnapshot(tag, extra) {
    if (isRemoteStudent() || !global.AyatGamesRemote) return;
    _stateSeq += 1;
    global.AyatGamesRemote.publishState({
      activeGame: 'quran-train',
      roundId: _roundId,
      seq: _stateSeq,
      screenMode: _screenMode,
      cfg: _cfg,
      stepIdx: _stepIdx,
      points: _points,
      correctCount: _correctCount,
      wrongCount: _wrongCount,
      passengers: _passengers.map((p) => ({ ...p })),
      targetQueue: _targetQueue.slice(),
      actionTag: tag || 'sync',
      actionMeta: extra || null
    });
  }

  function applyRemoteSnapshot(msg) {
    const s = msg && msg.snapshot;
    if (!s || !isRemoteStudent() || s.activeGame !== 'quran-train') return;
    if (global.AyatGamesScreen && typeof global.AyatGamesScreen.selectGame === 'function') {
      global.AyatGamesScreen.selectGame('quran-train', { fromRemote: true });
    }
    if (s.roundId === _lastAppliedRoundId && Number(s.seq) <= _lastAppliedSeq) return;
    _lastAppliedRoundId = String(s.roundId || '');
    _lastAppliedSeq = Number(s.seq) || 0;

    const prevMode = _screenMode;
    _cfg = sanitizeCfg(s.cfg);
    _roundId = String(s.roundId || _roundId);
    _screenMode = (s.screenMode === 'play' || s.screenMode === 'win') ? s.screenMode : 'setup';
    _stepIdx = Number(s.stepIdx) || 0;
    _points = Number(s.points) || 0;
    _correctCount = Number(s.correctCount) || 0;
    _wrongCount = Number(s.wrongCount) || 0;
    if (Array.isArray(s.passengers)) _passengers = s.passengers.map((p) => ({ ...p }));
    if (Array.isArray(s.targetQueue)) _targetQueue = s.targetQueue.slice();

    if (_screenMode !== prevMode || !_scene3d) {
      if (_screenMode === 'play') _phase = 'waiting';
      render();
    } else if (_screenMode === 'play') {
      updateHudCounters();
      refreshPassengerCardsUi();
    }
    updateStudentLockOverlay();
  }

  function applyRemoteCommand(cmd) {
    if (!cmd || !cmd.type || isRemoteStudent()) return;
    if (!global.AyatGamesRemote || !global.AyatGamesRemote.isEnabled()) return;
    const p = cmd.payload || {};
    if (cmd.type === 'TRAIN_RECITE_PASSENGER') {
      boardPassengerIndex(Number(p.passengerIdx));
    } else if (cmd.type === 'TRAIN_RETRY') {
      handleRetryFeedback();
    } else if (cmd.type === 'TRAIN_START_ROUND') {
      if (p.cfg) {
        _cfg = sanitizeCfg(p.cfg);
        saveCfg(_cfg);
      }
      startNewRound();
    } else if (cmd.type === 'TRAIN_OPEN_SETUP') {
      clearRoundTimers();
      stopMicRecognition();
      dispose3DScene();
      _screenMode = 'setup';
      render();
      pushRemoteSnapshot('train-setup');
    }
  }

  function bindRemoteOnce() {
    if (_remoteBound || !global.AyatGamesRemote) return;
    _remoteBound = true;
    global.AyatGamesRemote.ensureStarted();
    global.AyatGamesRemote.onCommand(applyRemoteCommand);
    global.AyatGamesRemote.onState(applyRemoteSnapshot);
    global.AyatGamesRemote.onStatus(() => updateStudentLockOverlay());
  }

  function render() {
    const mount = document.getElementById(_mountId);
    if (!mount) return;
    if (_screenMode === 'play') renderPlayView(mount);
    else if (_screenMode === 'win') renderWinView(mount);
    else renderSetupView(mount);
    updateStudentLockOverlay();
  }

  function mountInGamesSection(containerId) {
    if (containerId) _mountId = containerId;
    bindRemoteOnce();
    render();
    if (!isRemoteStudent()) pushRemoteSnapshot('train-mount');
  }

  global.addEventListener('ayat:sound-changed', (ev) => {
    const enabled = ev && ev.detail ? Boolean(ev.detail.enabled) : true;
    _cfg.soundEnabled = enabled;
    saveCfg(_cfg);
    const liveBtn = document.getElementById('qt-live-sound-btn');
    if (liveBtn) liveBtn.textContent = _cfg.soundEnabled ? '🔊 الصوت' : '🔇 صامت';
    const setupBtn = document.getElementById('qt-setup-sound-btn');
    if (setupBtn) setupBtn.textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 صامت';
  });

  const api = {
    mountInGamesSection,
    dispose() {
      stopMicRecognition();
      dispose3DScene();
    },
    startNewRound,
    boardNextPassenger() {
      const nextP = getNextTargetPassenger();
      if (nextP) boardPassengerIndex(nextP.idx);
    },
    boardPassengerIndex,
    handleRetryFeedback,
    pushRemoteSnapshot,
    getStateSnapshot() {
      return {
        gameName: 'quran-train-3d',
        mode: _screenMode,
        phase: _phase,
        recitationSource: 'student-self',
        screenAudioPlaysAyah: false,
        cfg: { ..._cfg },
        stepIdx: _stepIdx,
        totalSteps: _passengers.length,
        points: _points,
        correctCount: _correctCount,
        wrongCount: _wrongCount,
        boardedCount: _passengers.filter((p) => p.boarded).length,
        passengers: _passengers.map((p) => ({
          idx: p.idx,
          ayahNumber: p.ayahNumber,
          boarded: p.boarded,
          carriageIdx: p.carriageIdx,
          role: p.appearance && p.appearance.role
        })),
        carriageCount: _carriages.length,
        hasLocomotive: Boolean(_locoObj),
        wheelCount: _wheelGroups.length,
        trainX: _trainX,
        trainVel: _trainVel,
        sfxPlayCount: _sfxPlayCount,
        micActive: _micActive
      };
    }
  };

  global.AyatQuranTrainGame = api;
})(window);
