/**
 * Interactive 3D Educational Game: قطار الآيات 3D
 * Exact right-facing cartoon train artwork + back-view children facing toward the train
 * while waiting to board, boarding one by one as the student recites memorized ayahs aloud.
 */
(function (global) {
  'use strict';

  const LS_CFG_KEY = 'ayat_quran_train_3d_cfg_v3';

  const ASSET_VER = '20270101p';
  const ASSET_BASE_VER = '20270101k';
  const TRAIN_ASSETS = {
    car1Right: `assets/images/train-1car-right.png?v=${ASSET_VER}`,
    car2Right: `assets/images/train-2car-right.png?v=${ASSET_VER}`,
    emptyRight: `assets/images/train-empty-right.png?v=${ASSET_BASE_VER}`,
    fullRight: `assets/images/train-full-right.png?v=${ASSET_BASE_VER}`,
    modPurple: `assets/images/train-car-mod-purple.png?v=20270101m`,
    modPink: `assets/images/train-car-mod-pink.png?v=20270101m`
  };

  // Exact normalized rects inside train-empty-right.png (1234x739, front pointing RIGHT)
  const CORE_SEATS = [
    {
      role: 'boy_beige_jacket',
      backImg: `assets/images/train-kid-front-1.png?v=${ASSET_VER}`,
      seatImg: `assets/images/train-seat-cab.png?v=${ASSET_VER}`,
      cx: 0.5818,
      cy: 0.3992,
      nw: 0.2917,
      nh: 0.3978,
      aspectRatio: 271 / 716
    },
    {
      role: 'girl_pink_bow',
      backImg: `assets/images/train-kid-front-2.png?v=${ASSET_VER}`,
      seatImg: `assets/images/train-seat-pink.png?v=${ASSET_VER}`,
      cx: 0.3290,
      cy: 0.4553,
      nw: 0.2139,
      nh: 0.3559,
      aspectRatio: 309 / 684
    },
    {
      role: 'boy_blue_hoodie',
      backImg: `assets/images/train-kid-front-3.png?v=${ASSET_VER}`,
      seatImg: `assets/images/train-seat-purple.png?v=${ASSET_VER}`,
      cx: 0.1151,
      cy: 0.4553,
      nw: 0.2204,
      nh: 0.3559,
      aspectRatio: 241 / 704
    }
  ];

  // Wheel hub centers in normalized coordinates on 1234x739 right-facing train
  const TRAIN_WHEEL_HUBS = [
    { nx: 0.068, ny: 0.808, r: 0.32 },
    { nx: 0.175, ny: 0.818, r: 0.32 },
    { nx: 0.285, ny: 0.822, r: 0.33 },
    { nx: 0.396, ny: 0.826, r: 0.33 },
    { nx: 0.556, ny: 0.818, r: 0.52 },
    { nx: 0.706, ny: 0.838, r: 0.42 },
    { nx: 0.805, ny: 0.864, r: 0.31 }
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
      toAyah: 3,
      gameMode: 'order',
      soundEnabled: globalSound
    };
  }

  function sanitizeCfg(raw) {
    const def = getDefaultCfg();
    const c = raw && typeof raw === 'object' ? raw : {};
    const surahNum = Math.max(1, Math.min(114, Number(c.surahNum) || def.surahNum));
    const maxA = getSurahAyahMax(surahNum);
    const fromAyah = Math.max(1, Math.min(maxA, Number(c.fromAyah) || 1));
    const toAyah = Math.max(fromAyah, Math.min(maxA, Number(c.toAyah) || Math.min(maxA, fromAyah + 2)));
    const gameMode = c.gameMode === 'random' ? 'random' : 'order';
    const passengerCount = Math.max(1, toAyah - fromAyah + 1);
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
     Component State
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
  let _passengers = []; // [{ idx, ayahNumber, ayahText, surahNumber, surahName, platformX, seatSpec, boarded, role, backImg, seatImg }]
  let _targetQueue = [];
  let _stepIdx = 0;
  let _points = 0;
  let _correctCount = 0;
  let _wrongCount = 0;
  let _phase = 'idle'; // 'preview' | 'waiting' | 'boarding' | 'departing' | 'departed'
  let _boardingAnim = null;
  let _departTimer = 0;
  let _roundTimers = [];

  // Voice mic detection (Student self-recitation)
  let _micActive = false;
  let _recognition = null;
  let _micCooldownUntil = 0;
  let _micStatusText = '';

  // Sound effects ONLY (NO screen Quran ayah audio!)
  let _ctx = null;
  let _masterGain = null;
  let _sfxPlayCount = 0;
  const _sfxCache = {};

  // 3D WebGL Scene Objects
  let _scene3d = null;
  let _rafId = 0;
  let _trainRoot = null;
  let _trainBaseLoaded = false;
  let _trainAssetUsed = 'emptyRight';
  let _trainSpanHalf = 4.55;
  let _smokeOffsetX = 3.22;
  let _texMap = new Map();
  let _wheelSpinOverlay = [];
  let _seatOverlays = []; // [{ passengerIdx, mesh, popT, loaded }]
  let _smokePuffs = [];
  let _smokeSpawnAcc = 0;
  let _stationEnv = null;
  let _passengerModels = []; // [{ idx, group, spriteMesh, ringMat, ring, baseX, baseY, baseZ, shakeT, phaseOffset, loaded }]
  let _starsFx = [];

  let _trainX = 0;
  let _trainVel = 0;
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
      btn.textContent = _micActive ? '🎙️ المايك مفتوح' : '🎤 مايك التسميع';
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
      _micStatusText = 'اضغط على زر «تم التسميع»';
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
      _micStatusText = '🎙️ جاهز لتسميع الطالب...';
      updateMicUi();

      rec.onresult = (ev) => {
        if (!_micActive || _screenMode !== 'play' || _phase !== 'waiting') return;
        const now = Date.now();
        if (now < _micCooldownUntil) return;
        const res = ev.results[ev.results.length - 1];
        if (!res || !res[0]) return;
        const spokenNorm = normalizeArabic(res[0].transcript || '');
        if (!spokenNorm) return;
        _micStatusText = `🗣️ «${spokenNorm.slice(0, 40)}»`;
        updateMicUi();

        const targetP = getNextTargetPassenger();
        if (!targetP) return;
        if ((res.isFinal && spokenNorm.split(' ').length >= 2) || isTranscriptMatchingAyah(spokenNorm, targetP.ayahText)) {
          _micCooldownUntil = now + 2200;
          _micStatusText = '✅ أحسنت!';
          updateMicUi();
          boardPassengerIndex(targetP.idx);
        }
      };

      rec.onerror = () => {
        _micStatusText = 'اضغط على «تم التسميع»';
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
      _micStatusText = 'اضغط على «تم التسميع»';
      updateMicUi();
    }
  }

  /* =========================================================
     3D Textures & Environment Helpers
  ========================================================= */
  function createSignboardTexture(T, titleText) {
    const cv = document.createElement('canvas');
    cv.width = 960;
    cv.height = 190;
    const g = cv.getContext('2d');

    const grad = g.createLinearGradient(0, 0, 960, 190);
    grad.addColorStop(0, '#ff3d94');
    grad.addColorStop(0.5, '#0ea5e9');
    grad.addColorStop(1, '#8b5cf6');
    g.fillStyle = grad;
    g.fillRect(0, 0, 960, 190);

    g.fillStyle = '#ffffff';
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 12;
    g.beginPath();
    if (g.roundRect) g.roundRect(14, 14, 932, 162, 32);
    else g.rect(14, 14, 932, 162);
    g.fill();
    g.stroke();

    if (titleText) {
      g.direction = 'rtl';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#831843';
      g.font = '900 70px "Cairo", "Amiri", "Tahoma", sans-serif';
      g.fillText(titleText, 480, 96);
    }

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

  function loadCachedTex(T, url, onReady) {
    let entry = _texMap.get(url);
    if (!entry) {
      entry = { loaded: false, cbs: [], tex: null };
      const loader = new T.TextureLoader();
      entry.tex = loader.load(url, () => {
        entry.loaded = true;
        entry.cbs.forEach((fn) => fn(entry.tex));
        entry.cbs.length = 0;
      });
      entry.tex.encoding = T.sRGBEncoding || 3001;
      _texMap.set(url, entry);
    }
    if (entry.loaded) {
      if (typeof onReady === 'function') onReady(entry.tex);
    } else if (typeof onReady === 'function') {
      entry.cbs.push(onReady);
    }
    return entry.tex;
  }

  function buildStationEnvironment(T, scene, spanHalf) {
    const ext = Math.max(12, spanHalf || 5);
    const platW = Math.max(22.0, ext * 2 + 10.0);
    const trackMinX = -Math.max(84, Math.ceil(ext) + 34);
    const trackMaxX = Math.max(116, Math.ceil(ext) + 96);
    const trackLen = Math.max(240, trackMaxX - trackMinX + 40);
    const trackMidX = (trackMinX + trackMaxX) * 0.5;

    // Rich green grassy field & soft rolling hills
    const ground = new T.Mesh(
      new T.PlaneGeometry(trackLen + 60, 140),
      new T.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.x = trackMidX;
    ground.receiveShadow = true;
    scene.add(ground);

    const hillMat = new T.MeshLambertMaterial({ color: 0x22c55e });
    [[-24, -22, 14], [0, -26, 18], [24, -21, 15], [46, -24, 16]].forEach(([hx, hz, hr]) => {
      const hill = new T.Mesh(new T.SphereGeometry(hr, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      hill.scale.set(1.3, 0.4, 0.85);
      hill.position.set(hx, 0, hz);
      scene.add(hill);
    });

    // Gravel Ballast + Wooden Sleepers + Steel Rails extending far RIGHT (+X) for departure!
    const ballast = new T.Mesh(
      new T.BoxGeometry(trackLen, 0.12, 2.8),
      new T.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95 })
    );
    ballast.position.set(trackMidX, 0.04, -0.75);
    scene.add(ballast);

    const sleeperMat = new T.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const railMat = new T.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
    for (let sx = trackMinX; sx <= trackMaxX; sx += 1.05) {
      const tie = new T.Mesh(new T.BoxGeometry(0.32, 0.09, 2.15), sleeperMat);
      tie.position.set(sx, 0.08, -0.75);
      scene.add(tie);
    }
    [-1.4, -0.1].forEach((rz) => {
      const rail = new T.Mesh(new T.BoxGeometry(trackLen, 0.1, 0.1), railMat);
      rail.position.set(trackMidX, 0.13, rz);
      scene.add(rail);
    });

    // Station Waiting Platform in foreground (children stand here facing toward the viewer!)
    const platform = new T.Mesh(
      new T.BoxGeometry(platW, 0.42, 4.1),
      new T.MeshStandardMaterial({ color: 0xf4d598, roughness: 0.88 })
    );
    platform.position.set(0, 0.21, 3.05);
    platform.receiveShadow = true;
    scene.add(platform);

    const safetyStripe = new T.Mesh(
      new T.BoxGeometry(platW, 0.435, 0.22),
      new T.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 })
    );
    safetyStripe.position.set(0, 0.215, 1.12);
    scene.add(safetyStripe);

    // Compact Academy Signboard cleanly on Left-Back side (never colliding with right-facing locomotive smoke!)
    const goldMat = new T.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3 });
    const postMat = new T.MeshStandardMaterial({ color: 0xec4899, roughness: 0.35 });
    [-6.6, -2.0].forEach((px) => {
      const post = new T.Mesh(new T.CylinderGeometry(0.14, 0.17, 5.2, 12), postMat);
      post.position.set(px, 2.6, -4.6);
      scene.add(post);
    });
    const signTex = createSignboardTexture(T, '');
    const signFrame = new T.Mesh(new T.BoxGeometry(6.8, 1.48, 0.2), goldMat);
    signFrame.position.set(-4.3, 5.75, -4.5);
    const signFace = new T.Mesh(new T.PlaneGeometry(6.48, 1.24), new T.MeshBasicMaterial({ map: signTex }));
    signFace.position.set(-4.3, 5.75, -4.38);
    scene.add(signFrame, signFace);

    // Station Clock cleanly on far left edge (shifted outward if train is very long)
    const clockX = Math.min(-8.6, -ext - 2.2);
    const clockGroup = new T.Group();
    clockGroup.position.set(clockX, 3.75, -3.6);
    const clockPost = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 3.75, 12), new T.MeshStandardMaterial({ color: 0x334155 }));
    clockPost.position.y = -1.87;
    const clockBody = new T.Mesh(new T.CylinderGeometry(0.74, 0.74, 0.32, 24), goldMat);
    clockBody.rotation.x = Math.PI / 2;
    const clockFace = new T.Mesh(new T.CircleGeometry(0.66, 24), new T.MeshBasicMaterial({ map: createClockFaceTexture(T) }));
    clockFace.position.z = 0.17;
    const hourHand = new T.Mesh(new T.BoxGeometry(0.06, 0.32, 0.04), new T.MeshBasicMaterial({ color: 0x1e293b }));
    hourHand.geometry.translate(0, 0.13, 0);
    hourHand.position.z = 0.2;
    const secHand = new T.Mesh(new T.BoxGeometry(0.035, 0.5, 0.04), new T.MeshBasicMaterial({ color: 0xef4444 }));
    secHand.geometry.translate(0, 0.2, 0);
    secHand.position.z = 0.21;
    clockGroup.add(clockPost, clockBody, clockFace, hourHand, secHand);
    scene.add(clockGroup);

    // Cartoon Trees symmetrically framing track horizon
    let treeMat = null;
    try {
      const tTex = loadCachedTex(T, 'assets/images/tree-cartoon.png?v=20261231t');
      treeMat = new T.MeshBasicMaterial({ map: tTex, transparent: true, alphaTest: 0.14, side: T.DoubleSide });
    } catch (_e) {}

    const treeLeftBase = Math.min(-9.2, -ext - 2.6);
    const treeRightBase = Math.max(8.6, ext + 2.6);
    [treeLeftBase - 2.6, treeLeftBase, treeRightBase, treeRightBase + 2.8].forEach((tx, idx) => {
      if (treeMat) {
        const sp = new T.Mesh(new T.PlaneGeometry(3.4, 4.3), treeMat);
        sp.position.set(tx, 2.05, -6.2 - (idx % 2) * 1.4);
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
     3D Scene Assembly: Exact Train (Facing RIGHT) + Exact Kids (Facing Train!)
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
        _texMap.forEach((entry) => {
          if (entry && entry.tex && typeof entry.tex.dispose === 'function') entry.tex.dispose();
        });
        _texMap.clear();
        _scene3d.renderer.dispose();
      } catch (_e) {}
      _scene3d = null;
    }
    _trainRoot = null;
    _trainBaseLoaded = false;
    _trainAssetUsed = 'emptyRight';
    _trainSpanHalf = 4.55;
    _smokeOffsetX = 3.22;
    _wheelSpinOverlay = [];
    _seatOverlays = [];
    _smokePuffs = [];
    _stationEnv = null;
    _passengerModels = [];
    _starsFx = [];
    _activeCanvasId = '';
  }

  function computeTrainSpanMetrics(count) {
    const TRAIN_H = 5.4;
    const TRAIN_W = TRAIN_H * (1234 / 739);
    const modW = TRAIN_W * (278 / 1234);
    const carStep = modW - 0.14;
    const extraCarsCount = Math.max(0, count - 3);
    let visLeftNx = 0.0;
    let centerShiftX = 0;
    if (count === 1) {
      visLeftNx = 0.464;
      centerShiftX = -((visLeftNx + 1.0) * 0.5 - 0.5) * TRAIN_W;
    } else if (count === 2) {
      visLeftNx = 0.220;
      centerShiftX = -((visLeftNx + 1.0) * 0.5 - 0.5) * TRAIN_W;
    } else if (extraCarsCount > 0) {
      centerShiftX = (extraCarsCount * carStep) / 2;
    }
    const trainRightX = centerShiftX + 0.5 * TRAIN_W;
    const trainLeftX = count >= 4
      ? (centerShiftX - TRAIN_W / 2 - (modW / 2 - 0.12) - (extraCarsCount - 1) * carStep - modW / 2)
      : (centerShiftX + (visLeftNx - 0.5) * TRAIN_W);
    return {
      TRAIN_H,
      TRAIN_W,
      modW,
      carStep,
      extraCarsCount,
      centerShiftX,
      spanHalf: Math.max(4.5, (trainRightX - trainLeftX) * 0.5)
    };
  }

  function buildTrainAndPassengers3D(T, scene) {
    if (_trainRoot) scene.remove(_trainRoot);
    _passengerModels.forEach((pm) => {
      if (pm.group && pm.group.parent) pm.group.parent.remove(pm.group);
    });
    _passengerModels = [];
    _seatOverlays = [];
    _wheelSpinOverlay = [];

    const count = Math.max(1, _passengers.length);
    const {
      TRAIN_H,
      TRAIN_W,
      modW,
      carStep,
      extraCarsCount,
      centerShiftX,
      spanHalf
    } = computeTrainSpanMetrics(count);

    const TRAIN_Y = 0.06 + TRAIN_H / 2; // Bottom touches rails cleanly
    const TRAIN_Z = -0.68;
    // Exact modular car slice inside train-empty-right.png is (0..278, 171..703) -> 278x532
    const modH = TRAIN_H * (532 / 739);
    const modY = TRAIN_Y + (0.5 - (168 + 532 / 2) / 739) * TRAIN_H;

    let baseUrl = TRAIN_ASSETS.emptyRight;
    let hubStartIdx = 0;
    if (count === 1) {
      baseUrl = TRAIN_ASSETS.car1Right;
      _trainAssetUsed = 'car1Right';
      hubStartIdx = 4; // 3 locomotive wheels only
    } else if (count === 2) {
      baseUrl = TRAIN_ASSETS.car2Right;
      _trainAssetUsed = 'car2Right';
      hubStartIdx = 2; // pink car + locomotive wheels
    } else {
      _trainAssetUsed = extraCarsCount > 0 ? 'emptyRight+modular' : 'emptyRight';
    }

    _trainSpanHalf = spanHalf;
    _smokeOffsetX = centerShiftX + 3.22;

    _trainRoot = new T.Group();
    _trainBaseLoaded = false;

    const baseTex = loadCachedTex(T, baseUrl, () => {
      _trainBaseLoaded = true;
    });
    const trainPlane = new T.Mesh(
      new T.PlaneGeometry(TRAIN_W, TRAIN_H),
      new T.MeshBasicMaterial({ map: baseTex, transparent: true, alphaTest: 0.08, side: T.DoubleSide })
    );
    trainPlane.position.set(centerShiftX, TRAIN_Y, TRAIN_Z);
    _trainRoot.add(trainPlane);

    const addWheelOverlay = (wx, wy, r) => {
      const spinGrp = new T.Group();
      spinGrp.position.set(wx, wy, TRAIN_Z + 0.02);
      spinGrp.visible = false;
      const spokeMat = new T.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 });
      for (let k = 0; k < 2; k++) {
        const bar = new T.Mesh(new T.BoxGeometry(r * 1.45, r * 0.16, 0.01), spokeMat);
        bar.rotation.z = (k * Math.PI) / 2;
        spinGrp.add(bar);
      }
      _trainRoot.add(spinGrp);
      _wheelSpinOverlay.push({ group: spinGrp, mat: spokeMat, r });
    };

    // Subtle spoke-spin overlays centered on active visible wheel hubs
    TRAIN_WHEEL_HUBS.slice(hubStartIdx).forEach((wh) => {
      const wx = centerShiftX + (wh.nx - 0.5) * TRAIN_W;
      const wy = TRAIN_Y + (0.5 - wh.ny) * TRAIN_H;
      addWheelOverlay(wx, wy, wh.r);
    });

    // Core compartments (1..3) aligned strictly to base train artwork
    const seatCoords = [];
    const baseSeatCount = Math.min(count, CORE_SEATS.length);
    for (let i = 0; i < baseSeatCount; i++) {
      const cs = CORE_SEATS[i];
      const sx = centerShiftX + (cs.cx - 0.5) * TRAIN_W;
      const sy = TRAIN_Y + (0.5 - cs.cy) * TRAIN_H;
      seatCoords.push({
        wx: sx,
        wy: sy,
        pw: cs.nw * TRAIN_W,
        ph: cs.nh * TRAIN_H,
        seatImg: cs.seatImg
      });
    }

    // Extra modular Pink & Purple Flower Carriages on the LEFT — exact 1 carriage per extra passenger!
    for (let e = 0; e < extraCarsCount; e++) {
      const isPink = e % 2 === 0;
      const modX = centerShiftX - TRAIN_W / 2 - modW / 2 + 0.12 - e * carStep;
      const modTex = loadCachedTex(T, isPink ? TRAIN_ASSETS.modPink : TRAIN_ASSETS.modPurple);
      const modMesh = new T.Mesh(
        new T.PlaneGeometry(modW, modH),
        new T.MeshBasicMaterial({ map: modTex, transparent: true, alphaTest: 0.08, side: T.DoubleSide })
      );
      modMesh.position.set(modX, modY, TRAIN_Z - 0.02 - e * 0.004);
      _trainRoot.add(modMesh);

      const modWheelY = TRAIN_Y + (0.5 - 0.812) * TRAIN_H;
      addWheelOverlay(modX - 0.44, modWheelY, 0.32);
      addWheelOverlay(modX + 0.48, modWheelY, 0.32);

      const seatSpec = CORE_SEATS[isPink ? 1 : 2];
      seatCoords.push({
        wx: modX + ((142 - 139) / 1234) * TRAIN_W,
        wy: TRAIN_Y + (0.5 - CORE_SEATS[2].cy) * TRAIN_H,
        pw: seatSpec.nw * TRAIN_W,
        ph: seatSpec.nh * TRAIN_H,
        seatImg: seatSpec.seatImg
      });
    }

    // Create 1 seated window overlay per passenger/carriage inside _trainRoot (hidden until recited!)
    _passengers.forEach((p, idx) => {
      const sc = seatCoords[idx];
      p.targetSeatX = sc.wx;
      p.targetSeatY = sc.wy;
      const seatObj = { passengerIdx: idx, loaded: false, popT: 0, mesh: null };
      const stTex = loadCachedTex(T, p.seatImg || sc.seatImg, () => {
        seatObj.loaded = true;
      });
      const sm = new T.Mesh(
        new T.PlaneGeometry(sc.pw, sc.ph),
        new T.MeshBasicMaterial({ map: stTex, transparent: true, alphaTest: 0.05, side: T.DoubleSide })
      );
      sm.position.set(sc.wx, sc.wy, TRAIN_Z + 0.03 + (idx * 0.002));
      sm.visible = Boolean(p.boarded);
      _trainRoot.add(sm);
      seatObj.mesh = sm;
      _seatOverlays.push(seatObj);
    });

    _trainX = 0;
    _trainVel = 0;
    _trainRoot.position.x = _trainX;
    scene.add(_trainRoot);

    // Waiting Children on the Foreground Platform — each standing directly aligned with their own carriage!
    const ringMatBase = new T.MeshBasicMaterial({ color: 0xff3d94, side: T.DoubleSide, transparent: true, opacity: 0.72 });

    _passengers.forEach((p, idx) => {
      const px = count <= 3 ? (p.targetSeatX * 0.96) : p.targetSeatX;
      const pz = 2.85 + (idx % 2) * 0.25;
      const py = 0.42;
      p.platformX = px;
      p.platformZ = pz;

      const kidH = p.role === 'girl_pink_bow' ? 2.55 : 2.62;
      const kidW = kidH * (p.aspectRatio || 0.4);
      const grp = new T.Group();
      grp.position.set(px, py, pz);
      grp.userData.passengerIdx = idx;

      const pmObj = {
        idx,
        group: grp,
        spriteMesh: null,
        ringMat: null,
        ring: null,
        baseX: px,
        baseY: py,
        baseZ: pz,
        shakeT: 0,
        phaseOffset: idx * 1.35,
        loaded: false
      };

      const kTex = loadCachedTex(T, p.backImg, () => {
        pmObj.loaded = true;
      });
      const kPlane = new T.Mesh(
        new T.PlaneGeometry(kidW, kidH),
        new T.MeshBasicMaterial({ map: kTex, transparent: true, alphaTest: 0.08, side: T.DoubleSide })
      );
      kPlane.position.y = kidH / 2;
      kPlane.userData.passengerIdx = idx;
      grp.add(kPlane);
      pmObj.spriteMesh = kPlane;

      const ringMat = ringMatBase.clone();
      const ring = new T.Mesh(new T.RingGeometry(0.46, 0.62, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.02, 0);
      ring.userData.passengerIdx = idx;
      grp.add(ring);
      pmObj.ringMat = ringMat;
      pmObj.ring = ring;

      grp.visible = !p.boarded;
      scene.add(grp);
      _passengerModels.push(pmObj);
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
      mesh.position.set(x, y + 1.4, z);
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
    renderer.outputEncoding = T.sRGBEncoding || 3001;

    const scene = new T.Scene();
    scene.background = new T.Color(0xc2ecff);
    scene.fog = new T.Fog(0xdbeafe, 36, 130);

    const spanMetrics = computeTrainSpanMetrics(Math.max(1, _passengers.length));
    const aspect = w / h;
    const tanHalfFov = Math.tan((42 * Math.PI) / 360);
    const fitCamZ = (spanMetrics.spanHalf + 1.15) / Math.max(0.28, tanHalfFov * aspect * 0.92);
    const camZ = Math.min(24.0, Math.max(aspect < 1.35 ? 18.2 : 14.2, fitCamZ));
    const camera = new T.PerspectiveCamera(42, aspect, 0.1, 180);
    _camPosCurrent = { x: 0, y: 5.0, z: camZ };
    _camLookCurrent = { x: 0, y: 2.1, z: 0.15 };
    camera.position.set(_camPosCurrent.x, _camPosCurrent.y, _camPosCurrent.z);
    camera.lookAt(_camLookCurrent.x, _camLookCurrent.y, _camLookCurrent.z);

    const hemi = new T.HemisphereLight(0xf8fafc, 0x22c55e, 0.75);
    scene.add(hemi);
    const sunLight = new T.DirectionalLight(0xfffbeb, 0.55);
    sunLight.position.set(10, 16, 14);
    scene.add(sunLight);

    _stationEnv = buildStationEnvironment(T, scene, spanMetrics.spanHalf);
    buildTrainAndPassengers3D(T, scene);

    _scene3d = { T, renderer, scene, camera, canvas };
    _camTargetMode = isPreviewMode ? 'preview' : 'overview';

    // Direct raycaster click on any waiting back-facing child on the platform!
    if (!isPreviewMode) {
      const raycaster = new T.Raycaster();
      const pointer = new T.Vector2();
      canvas.addEventListener('click', (ev) => {
        if (!_scene3d || _screenMode !== 'play' || _phase !== 'waiting') return;
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const activeRigs = _passengerModels.filter((pm) => !_passengers[pm.idx]?.boarded).map((pm) => pm.group);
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

      // Depart strictly RIGHTWARD (+X) matching locomotive pointing RIGHT!
      if (_phase === 'departing') {
        const targetVel = _departTimer ? 8.8 : 0;
        _trainVel += (targetVel - _trainVel) * Math.min(1, dt * 1.3);
        _trainX += _trainVel * dt;
        if (_trainRoot) {
          _trainRoot.position.x = _trainX;
          _trainRoot.position.y = Math.abs(Math.sin(sec * 16)) * 0.03 * Math.min(1, _trainVel / 5);
        }
        if (_trainVel > 0.35) {
          chugAcc += _trainVel * dt;
          if (chugAcc > 1.8) {
            chugAcc = 0;
            TrainSfx.chug();
          }
        }
      } else if (_trainRoot) {
        _trainRoot.position.y = Math.sin(sec * 12) * 0.008;
      }

      // Spin wheel overlays clockwise ONLY while rolling right!
      for (const wo of _wheelSpinOverlay) {
        const rolling = _trainVel > 0.1;
        wo.group.visible = rolling;
        if (rolling) {
          wo.mat.opacity = 0.65;
          wo.group.rotation.z -= (_trainVel * dt) / Math.max(0.2, wo.r);
        } else {
          wo.mat.opacity = 0;
        }
      }

      // Pop scale animation when passenger window fills!
      for (const so of _seatOverlays) {
        if (so.mesh && so.mesh.visible && so.popT > 0) {
          so.popT = Math.max(0, so.popT - dt * 2.4);
          const s = 1 + Math.sin(so.popT * Math.PI) * 0.12;
          so.mesh.scale.set(s, s, 1);
        } else if (so.mesh) {
          so.mesh.scale.set(1, 1, 1);
        }
      }

      // Billowing 3D White Smoke Puffs above the right-facing red chimney (drifting gently trailing left!)
      const smokeRate = _trainVel > 0.5 ? 0.14 : 0.38;
      _smokeSpawnAcc += dt;
      if (_smokeSpawnAcc >= smokeRate && _trainRoot) {
        _smokeSpawnAcc = 0;
        const puff = new T.Mesh(
          new T.SphereGeometry(0.26, 12, 10),
          new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 })
        );
        puff.position.set(
          _trainX + _smokeOffsetX,
          4.18,
          -0.64 + (Math.random() - 0.5) * 0.08
        );
        scene.add(puff);
        _smokePuffs.push({
          mesh: puff,
          vy: _trainVel > 0.5 ? 1.55 : 0.95,
          vx: _trainVel > 0.5 ? -1.4 : -0.45,
          life: 1.4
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
          const growth = 1 + (1.4 - sp.life) * 1.1;
          sp.mesh.scale.setScalar(growth);
          sp.mesh.material.opacity = Math.max(0, (sp.life / 1.4) * 0.65);
        }
      }

      // Animate Waiting & Walking Children (facing toward train!)
      for (const pm of _passengerModels) {
        const pass = _passengers[pm.idx];
        if (!pass) continue;

        if (_boardingAnim && _boardingAnim.idx === pm.idx) {
          const b = _boardingAnim;
          b.t = Math.min(1, b.t + dt * 1.18);
          const ease = b.t < 0.5 ? 2 * b.t * b.t : 1 - Math.pow(-2 * b.t + 2, 2) / 2;
          const cx = b.startX + (b.targetX - b.startX) * ease;
          const cz = b.startZ + (b.targetZ - b.startZ) * ease;
          const hop = Math.abs(Math.sin(b.t * Math.PI * 8)) * 0.14;
          const sc = 1 - ease * 0.25;
          pm.group.visible = true;
          pm.group.position.set(cx, b.startY + hop, cz);
          pm.group.scale.setScalar(sc);
          pm.group.rotation.z = Math.sin(b.t * Math.PI * 8) * 0.06;
          pm.ring.visible = false;

          if (b.t >= 1) {
            pm.group.visible = false;
            pass.boarded = true;
            const seatOv = _seatOverlays.find((s) => s.passengerIdx === pm.idx);
            if (seatOv && seatOv.mesh) {
              seatOv.mesh.visible = true;
              seatOv.popT = 1.0;
            }
            _boardingAnim = null;
          }
        } else if (pass.boarded) {
          pm.group.visible = false;
          pm.ring.visible = false;
          const seatOv = _seatOverlays.find((s) => s.passengerIdx === pm.idx);
          if (seatOv && seatOv.mesh && !seatOv.mesh.visible) {
            seatOv.mesh.visible = true;
          }
        } else {
          pm.group.visible = true;
          pm.group.scale.setScalar(1);
          const ph = sec * 2.1 + pm.phaseOffset;
          pm.group.position.set(pm.baseX, pm.baseY + Math.sin(ph) * 0.03, pm.baseZ);
          if (pm.shakeT > 0) {
            pm.shakeT = Math.max(0, pm.shakeT - dt);
            pm.group.rotation.z = Math.sin(pm.shakeT * 38) * 0.1;
            pm.ringMat.color.setHex(0xef4444);
          } else {
            pm.group.rotation.z = Math.sin(ph * 0.65) * 0.025;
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
      const tanNow = Math.tan((42 * Math.PI) / 360);
      const fitZ = (_trainSpanHalf + 1.15) / Math.max(0.28, tanNow * aspectNow * 0.92);
      const baseZ = Math.min(24.0, Math.max(aspectNow < 1.35 ? 18.4 : 14.2, fitZ));
      const maxVisHalf = baseZ * tanNow * aspectNow * 0.88;
      let panX = 0;
      if (_trainSpanHalf > maxVisHalf && _screenMode === 'play') {
        const nextP = getNextTargetPassenger();
        if (nextP) {
          const maxPan = Math.max(0, _trainSpanHalf - maxVisHalf + 1.1);
          panX = Math.max(-maxPan, Math.min(maxPan, nextP.platformX));
        }
      }
      let goalCam = { x: panX * 0.85, y: baseZ > 17 ? 5.35 : 4.95, z: baseZ };
      let goalLook = { x: panX, y: 2.1, z: 0.15 };

      if (_camTargetMode === 'preview') {
        goalCam = { x: Math.sin(sec * 0.45) * 3.0, y: baseZ > 17 ? 5.2 : 4.8, z: Math.max(12.2, baseZ - 0.6) };
      } else if (_camTargetMode === 'boarding') {
        goalCam = { x: _camFocusPos.x * 0.55, y: 4.35, z: Math.max(11.6, baseZ * 0.85) };
        goalLook = { x: _camFocusPos.x * 0.72, y: 2.0, z: 0.1 };
      } else if (_camTargetMode === 'depart') {
        goalCam = { x: 3.5, y: 5.3, z: Math.min(25.0, baseZ + 0.8) };
        goalLook = { x: Math.min(36, _trainX + 2.0), y: 2.1, z: -0.68 };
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

  function seatSpecForIndex(idx) {
    if (idx < CORE_SEATS.length) return CORE_SEATS[idx];
    const extraIdx = idx - CORE_SEATS.length;
    return CORE_SEATS[1 + (extraIdx % 2)];
  }

  function syncSetupInputsIntoCfg() {
    if (_screenMode !== 'setup') return;
    const fEl = document.getElementById('qt-from-ayah');
    const tEl = document.getElementById('qt-to-ayah');
    if (fEl && fEl.value !== '') _cfg.fromAyah = Number(fEl.value);
    if (tEl && tEl.value !== '') _cfg.toAyah = Number(tEl.value);
    _cfg = sanitizeCfg(_cfg);
    saveCfg(_cfg);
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

    const chosenAyahs = _cfg.gameMode === 'random'
      ? shuffle(poolAyahs)
      : poolAyahs.slice();

    _cfg.passengerCount = chosenAyahs.length;

    _passengers = chosenAyahs.map((ay, idx) => {
      const seatSpec = seatSpecForIndex(idx);
      return {
        idx,
        ayahNumber: Number(ay.n),
        ayahText: String(ay.t || ''),
        surahNumber: sNum,
        surahName: sMeta.name,
        platformX: 0,
        platformZ: 2.85,
        targetSeatX: 0,
        targetSeatY: 3.0,
        boarded: false,
        role: seatSpec.role,
        backImg: seatSpec.backImg,
        seatImg: seatSpec.seatImg,
        aspectRatio: seatSpec.aspectRatio
      };
    });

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
    if (ptsEl) ptsEl.textContent = `🏆 ${_points}`;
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
    const tgtX = p.targetSeatX || 0;
    _camFocusPos = { x: ((pm ? pm.baseX : p.platformX) + tgtX) * 0.5, z: 0.4 };
    _camTargetMode = 'boarding';

    _boardingAnim = {
      idx,
      t: 0,
      startX: pm ? pm.baseX : p.platformX,
      startY: pm ? pm.baseY : 0.42,
      startZ: pm ? pm.baseZ : 2.85,
      targetX: tgtX,
      targetZ: -0.2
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
      if (_boardingAnim && _boardingAnim.idx === idx) _boardingAnim = null;
      const pmDone = _passengerModels[idx];
      if (pmDone) {
        if (pmDone.group) pmDone.group.visible = false;
        if (pmDone.ring) pmDone.ring.visible = false;
      }
      const seatOv = _seatOverlays.find((s) => s.passengerIdx === idx);
      if (seatOv && seatOv.mesh) {
        seatOv.mesh.visible = true;
        seatOv.popT = 0.85;
      }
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
    }, 1250);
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
      spawnCelebrationStars(2, 2.2, -0.68);
      spawnCelebrationStars(-1, 2.2, -0.68);
    }, 450);

    scheduleTimer(() => {
      if (_screenMode !== 'play') return;
      _phase = 'departed';
      TrainSfx.winFanfare();
      _screenMode = 'win';
      render();
      pushRemoteSnapshot('train-win');
    }, 3400);
  }

  async function startNewRound() {
    if (isStudentControlBlocked()) return;
    syncSetupInputsIntoCfg();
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
     Clean Minimal RTL UI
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
      syncSetupInputsIntoCfg();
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
      _cfg.toAyah = Math.min(mx, 3);
      commitCfg(true);
    };
    const fromEl = document.getElementById('qt-from-ayah');
    const toEl = document.getElementById('qt-to-ayah');
    fromEl.oninput = (e) => {
      const v = Number(e.target.value);
      if (Number.isFinite(v) && v >= 1) {
        _cfg.fromAyah = v;
        if (_cfg.toAyah < v) _cfg.toAyah = v;
        commitCfg(false);
      }
    };
    toEl.oninput = (e) => {
      const v = Number(e.target.value);
      if (Number.isFinite(v) && v >= 1) {
        _cfg.toAyah = v;
        commitCfg(false);
      }
    };
    const refreshInputsAndPreview = () => {
      commitCfg(false);
      const mxNow = getSurahAyahMax(_cfg.surahNum);
      fromEl.max = String(mxNow);
      fromEl.value = String(_cfg.fromAyah);
      toEl.min = String(_cfg.fromAyah);
      toEl.max = String(mxNow);
      toEl.value = String(_cfg.toAyah);
      if (_previewOpen) {
        buildRoundFromCfg();
        global.requestAnimationFrame(() => init3DScene('qt-preview-canvas', true));
      }
    };
    fromEl.onchange = (e) => { _cfg.fromAyah = Number(e.target.value) || 1; refreshInputsAndPreview(); };
    toEl.onchange = (e) => { _cfg.toAyah = Number(e.target.value) || _cfg.fromAyah; refreshInputsAndPreview(); };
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
            <img src="${TRAIN_ASSETS.fullRight}" alt="قطار الآيات" style="height:112px;width:auto;filter:drop-shadow(0 10px 18px rgba(219,29,116,0.22));" />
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
    const prevCount = _passengers.length;
    _cfg = sanitizeCfg(s.cfg);
    _roundId = String(s.roundId || _roundId);
    _screenMode = (s.screenMode === 'play' || s.screenMode === 'win') ? s.screenMode : 'setup';
    _stepIdx = Number(s.stepIdx) || 0;
    _points = Number(s.points) || 0;
    _correctCount = Number(s.correctCount) || 0;
    _wrongCount = Number(s.wrongCount) || 0;
    if (Array.isArray(s.passengers)) _passengers = s.passengers.map((p) => ({ ...p }));
    if (Array.isArray(s.targetQueue)) _targetQueue = s.targetQueue.slice();

    if (_screenMode !== prevMode || prevCount !== _passengers.length || !_scene3d) {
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
        facingDirection: 'right',
        kidsFacingTrain: false,
        kidsFacingUser: true,
        recitationSource: 'student-self',
        screenAudioPlaysAyah: false,
        trainBaseLoaded: _trainBaseLoaded,
        trainAssetUsed: _trainAssetUsed,
        kidsSpritesLoaded: _passengerModels.filter((pm) => pm.loaded).length,
        seatsLoaded: _seatOverlays.filter((s) => s.loaded).length,
        seatsVisibleCount: _seatOverlays.filter((s) => s.mesh && s.mesh.visible).length,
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
          role: p.role
        })),
        carriageCount: _passengers.length,
        extraModularCars: Math.max(0, _passengers.length - 3),
        trainX: _trainX,
        trainVel: _trainVel,
        sfxPlayCount: _sfxPlayCount,
        micActive: _micActive
      };
    }
  };

  global.AyatQuranTrainGame = api;
})(window);
