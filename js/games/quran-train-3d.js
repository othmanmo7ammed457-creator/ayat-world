/**
 * Interactive 3D Educational Game: قطار الآيات — قطار القرآن (رحلة الاستماع 3D)
 * Hosted inside #screen-games (قسم الألعاب 🎮) for Ayat Academy.
 *
 * True Three.js 3D Experience:
 * - Faithfully modeled 3D cartoon toy steam locomotive + colorful linked passenger carriages
 *   with animated spoked wheels, connecting side rods, rising volumetric smoke puffs,
 *   opening/closing sliding carriage doors, glowing headlights, and waving passengers inside!
 * - Rich 3D Station («محطة قطار الآيات — أكاديمية آيات») with railway tracks, stone platform,
 *   benches, lanterns, ticking 3D clock, trees, drifting clouds, and diverse animated 3D children.
 * - Authentic Quranic data via RNQuran (Uthmani text, 114 surahs) & verified per-ayah audio
 *   sources via EveryAyah / Islamic Network (strictly matched by Surah + Ayah, zero synthetic TTS).
 * - Two Teacher-selectable modes:
 *   1) وضع ترتيب الآيات (Order Mode): board passengers in sequential Quranic order
 *   2) وضع الاستماع العشوائي (Random Listening Mode): hear a random ayah & board its matching passenger
 * - Interactive 3D preview before starting, full Arabic RTL UI, & remote student sync support.
 */
(function (global) {
  'use strict';

  const LS_CFG_KEY = 'ayat_quran_train_3d_cfg_v1';

  const TRAIN_DESIGNS = {
    classic: {
      id: 'classic',
      name: 'القطار الكرتوني الكلاسيكي',
      desc: 'قمرة فيروزية وبويلر أزرق وأصفر وعربات وردية وبنفسجية بالزهور مطابقة تماماً لصورتكِ',
      previewImg: 'assets/images/train-full-ref.jpg?v=20270101h',
      boiler: 0x0ea5e9,
      boilerBand: 0xfbbf24,
      nose: 0x7c3aed,
      chimney: 0xef4444,
      cab: 0x06b6d4,
      roof: 0xef4444,
      chassis: 0x8b5cf6,
      wheelRim: 0x7c3aed,
      wheelSpoke: 0xf97316,
      cowcatcher: 0xef4444,
      matchCarRoof: true,
      carColors: [0xf43f8e, 0x9333ea, 0x06b6d4, 0xf59e0b, 0x10b981, 0xec4899]
    },
    pinkRoyal: {
      id: 'pinkRoyal',
      name: 'قطار آيات الوردي الملكي',
      desc: 'وردي ولبني وذهبي متناغم مع هوية أكاديمية آيات',
      previewImg: '',
      boiler: 0xff3d94,
      boilerBand: 0xfde047,
      nose: 0xdb2777,
      chimney: 0x0ea5e9,
      cab: 0x38bdf8,
      roof: 0xbe185d,
      chassis: 0xec4899,
      wheelRim: 0x0284c7,
      wheelSpoke: 0xfde047,
      cowcatcher: 0xdb2777,
      carColors: [0xf472b6, 0x38bdf8, 0xa855f7, 0xfbbf24]
    },
    goldenHero: {
      id: 'goldenHero',
      name: 'قطار الأبطال السريع',
      desc: 'فيروزي وذهبي وأرجواني بأضواء احتفالية متوهجة',
      previewImg: '',
      boiler: 0x14b8a6,
      boilerBand: 0xf59e0b,
      nose: 0x6d28d9,
      chimney: 0xd97706,
      cab: 0x6366f1,
      roof: 0xf59e0b,
      chassis: 0x4f46e5,
      wheelRim: 0x4338ca,
      wheelSpoke: 0xfbbf24,
      cowcatcher: 0xe11d48,
      carColors: [0x10b981, 0xf59e0b, 0x6366f1, 0xff3d94]
    }
  };

  const CHAR_STYLES = {
    kids: { id: 'kids', name: 'الأطفال الكرتونيون المتنوعون', desc: 'تصميم مطابق للأطفال بالجاكيت البيج والفستان الوردي والهودي الأزرق', previewImg: 'assets/images/train-kids-ref.jpg?v=20270101h' },
    academy: { id: 'academy', name: 'نجوم أكاديمية آيات', desc: 'ملابس أكاديمية وطواقي وحجاب أنيق' },
    explorers: { id: 'explorers', name: 'أبطال المغامرات الصغار', desc: 'سترات رحلات وقبعات وألوان زاهية' }
  };

  const RIWAYAT_LIST = [
    { id: 'hafs', name: 'حفص عن عاصم' },
    { id: 'warsh', name: 'ورش عن نافع' }
  ];

  // Verified per-ayah human Quran reciters strictly keyed to (Surah, Ayah)
  const RECITERS_BY_RIWAYA = {
    hafs: [
      { key: 'alafasy', name: 'مشاري راشد العفاسي', folder: 'Alafasy_128kbps', edition: 'ar.alafasy' },
      { key: 'husary', name: 'محمود خليل الحصري (مرتل)', folder: 'Husary_128kbps', edition: 'ar.husary' },
      { key: 'husary_muallim', name: 'محمود خليل الحصري (المعلم)', folder: 'Husary_Muallim_128kbps', edition: 'ar.husary' },
      { key: 'minshawy', name: 'محمد صديق المنشاوي (مرتل)', folder: 'Minshawy_Murattal_128kbps', edition: 'ar.minshawi' },
      { key: 'minshawy_teacher', name: 'محمد صديق المنشاوي (المعلم)', folder: 'Minshawy_Teacher_128kbps', edition: 'ar.minshawi' },
      { key: 'abdulbasit', name: 'عبدالباسط عبدالصمد (مرتل)', folder: 'Abdul_Basit_Murattal_192kbps', edition: 'ar.abdulsamad' },
      { key: 'muaiqly', name: 'ماهر المعيقلي', folder: 'MaherAlMuaiqly128kbps', edition: 'ar.mahermuaiqly' },
      { key: 'sudais', name: 'عبدالرحمن السديس', folder: 'Abdurrahmaan_As-Sudais_192kbps', edition: 'ar.abdurrahmaansudais' },
      { key: 'shuraym', name: 'سعود الشريم', folder: 'Saood_ash-Shuraym_128kbps', edition: 'ar.saoodshuraym' },
      { key: 'hudhaify', name: 'علي الحذيفي', folder: 'Hudhaify_128kbps', edition: 'ar.hudhaify' },
      { key: 'dosary', name: 'ياسر الدوسري', folder: 'Yasser_Ad-Dussary_128kbps', edition: 'ar.alafasy' },
      { key: 'qatami', name: 'ناصر القطامي', folder: 'Nasser_Alqatami_128kbps', edition: 'ar.alafasy' }
    ],
    warsh: [
      { key: 'yassin_warsh', name: 'القارئ ياسين الجزائري (ورش)', folder: 'warsh/warsh_yassin_al_jazaery_64kbps', edition: '' },
      { key: 'dosary_warsh', name: 'إبراهيم الدوسري (ورش)', folder: 'warsh/warsh_ibrahim_aldosary_128kbps', edition: '' },
      { key: 'abdulbasit_warsh', name: 'عبدالباسط عبدالصمد (ورش)', folder: 'warsh/warsh_Abdul_Basit_128kbps', edition: '' }
    ]
  };

  const CHILD_APPEARANCES = [
    { skin: 0xfde2cc, hair: 0x92400e, shirt: 0xfde047, jacketColor: 0xd6c2a3, pants: 0x2563eb, shoes: 0xffffff, shoeAccent: 0x2563eb, accent: 0xfbbf24, isGirl: false, headWear: 'spikyHair', outfit: 'jacket' },
    { skin: 0xfee5d0, hair: 0x7c2d12, shirt: 0xff5fa2, pants: 0xff85b8, shoes: 0xff5fa2, shoeAccent: 0xf43f8e, accent: 0xf472b6, isGirl: true,  headWear: 'longBow', outfit: 'daisyDress' },
    { skin: 0xfbe0c8, hair: 0x78350f, shirt: 0x1d7cf2, pants: 0x1e40af, shoes: 0xffffff, shoeAccent: 0x1d7cf2, accent: 0x60a5fa, isGirl: false, headWear: 'spikyHair', outfit: 'hoodie' },
    { skin: 0xe6b89c, hair: 0x451a03, shirt: 0xa855f7, pants: 0x9333ea, shoes: 0xf472b6, shoeAccent: 0xdb2777, accent: 0xfde047, isGirl: true,  headWear: 'hijab', hijabColor: 0xf472b6, outfit: 'daisyDress' },
    { skin: 0xf5cba7, hair: 0x78350f, shirt: 0x10b981, pants: 0x1e40af, shoes: 0xffffff, shoeAccent: 0x10b981, accent: 0xfde047, isGirl: false, headWear: 'taqiyah', capColor: 0xffffff, outfit: 'jacket' },
    { skin: 0xd99b66, hair: 0x292524, shirt: 0xff3d94, pants: 0xec4899, shoes: 0xff5fa2, shoeAccent: 0xffffff, accent: 0xfbbf24, isGirl: true,  headWear: 'longBow', outfit: 'daisyDress' },
    { skin: 0xf9dcc4, hair: 0x6b3e26, shirt: 0x0ea5e9, pants: 0x1e3a8a, shoes: 0xffffff, shoeAccent: 0x0ea5e9, accent: 0xfde047, isGirl: false, headWear: 'spikyHair', outfit: 'hoodie' },
    { skin: 0xc68642, hair: 0x1c1917, shirt: 0xf472b6, pants: 0x7c3aed, shoes: 0xf9a8d4, shoeAccent: 0xffffff, accent: 0x34d399, isGirl: true,  headWear: 'hijab', hijabColor: 0x38bdf8, outfit: 'daisyDress' }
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
      surahNum: 112, // سورة الإخلاص افتراضياً (4 آيات لطيفة وجاهزة فوراً!)
      fromAyah: 1,
      toAyah: 4,
      gameMode: 'order', // 'order' (ترتيب الآيات) | 'random' (الاستماع العشوائي)
      trainDesign: 'classic',
      charStyle: 'kids',
      passengerCount: 4,
      riwaya: 'hafs',
      reciterKey: 'alafasy',
      soundEnabled: globalSound,
      musicEnabled: false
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
    const trainDesign = TRAIN_DESIGNS[c.trainDesign] ? c.trainDesign : 'classic';
    const charStyle = CHAR_STYLES[c.charStyle] ? c.charStyle : 'kids';
    const ayahCount = toAyah - fromAyah + 1;
    const passengerCount = Math.max(1, Math.min(20, ayahCount));
    const riwaya = RECITERS_BY_RIWAYA[c.riwaya] ? c.riwaya : 'hafs';
    const rList = RECITERS_BY_RIWAYA[riwaya];
    const reciterKey = rList.some((r) => r.key === c.reciterKey) ? c.reciterKey : rList[0].key;
    return {
      surahNum,
      fromAyah,
      toAyah,
      gameMode,
      trainDesign,
      charStyle,
      passengerCount,
      riwaya,
      reciterKey,
      soundEnabled: c.soundEnabled !== undefined ? Boolean(c.soundEnabled) : def.soundEnabled,
      musicEnabled: Boolean(c.musicEnabled)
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
  let _passengers = []; // [{ idx, ayahNumber, ayahText, surahNumber, surahName, platformX, carriageIdx, seatSlot, boarded, appearance }]
  let _targetQueue = []; // Ordered list of ayahNumbers to match
  let _stepIdx = 0;
  let _points = 0;
  let _correctCount = 0;
  let _wrongCount = 0;
  let _phase = 'idle'; // 'preview' | 'waiting' | 'boarding' | 'departing' | 'departed'
  let _previewSpeakerIdx = -1;
  let _targetReciting = false;
  let _boardingAnim = null;
  let _departTimer = 0;
  let _nextStepTimer = 0;
  let _roundTimers = [];

  // Audio state
  let _ctx = null;
  let _masterGain = null;
  let _ayahAudio = null;
  let _ayahPlayCount = 0;
  let _ayahReqId = 0;
  let _lastAudioMeta = { surah: 0, ayah: 0, url: '', fallbackUrl: '', reciter: '', status: 'idle', kind: 'none' };
  let _musicTimer = 0;
  let _musicNoteIdx = 0;
  let _sfxPlayCount = 0;
  const _sfxCache = {};

  // 3D WebGL Scene State
  let _scene3d = null;
  let _rafId = 0;
  let _trainRoot = null;
  let _locoObj = null;
  let _carriages = []; // [{ group, doors: { left, right }, openFrac, wheels, seats }]
  let _wheelGroups = [];
  let _sideRods = [];
  let _headlightSpot = null;
  let _headlightLensMat = null;
  let _smokeEmitterWorldX = -4.2;
  let _smokePuffs = [];
  let _smokeSpawnAcc = 0;
  let _stationEnv = null;
  let _passengerModels = []; // [{ idx, rig, parts, auraMat, shakeT, baseX, baseZ, baseY, waveT }]
  let _starsFx = [];
  let _floatingBubblesLayer = null;

  let _trainX = 0;
  let _trainVel = 0;
  let _wheelAngle = 0;
  let _headlightPower = 0.55;
  let _doorsOpenTarget = 1;
  let _doorsOpenCurrent = 1;
  let _camPosCurrent = null;
  let _camLookCurrent = null;
  let _camTargetMode = 'overview'; // 'overview' | 'boarding' | 'depart' | 'preview'
  let _camFocusPos = { x: 0, z: 0 };

  function clearRoundTimers() {
    while (_roundTimers.length) {
      clearTimeout(_roundTimers.pop());
    }
    clearTimeout(_nextStepTimer);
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
     Authentic Audio Engine (Quran + Station SFX + Whistle)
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
      g.gain.setValueAtTime(0.85, ctx.currentTime);
      g.connect(ctx.destination);
      _masterGain = g;
      return _masterGain;
    } catch (_e) {
      return ctx.destination;
    }
  }

  function getSelectedReciterObj() {
    const rList = RECITERS_BY_RIWAYA[_cfg.riwaya] || RECITERS_BY_RIWAYA.hafs;
    return rList.find((r) => r.key === _cfg.reciterKey) || rList[0];
  }

  function buildPrimaryAyahUrl(reciterObj, surahNum, ayahNum) {
    const s = String(Math.max(1, Math.min(114, Number(surahNum) || 1))).padStart(3, '0');
    const a = String(Math.max(1, Number(ayahNum) || 1)).padStart(3, '0');
    return `https://everyayah.com/data/${reciterObj.folder}/${s}${a}.mp3`;
  }

  function buildFallbackAyahUrl(reciterObj, surahNum, ayahNum) {
    if (!reciterObj.edition) return '';
    if (global.AyatReciters && typeof global.AyatReciters.buildAyahAudioUrl === 'function') {
      return global.AyatReciters.buildAyahAudioUrl(reciterObj.edition, surahNum, ayahNum);
    }
    return '';
  }

  function stopAyahAudio() {
    _ayahReqId += 1;
    _targetReciting = false;
    _previewSpeakerIdx = -1;
    if (_ayahAudio) {
      try { _ayahAudio.pause(); } catch (_e) {}
    }
    updateSpeakerWaveState();
  }

  function setAudioStatusBanner(text, tone) {
    const el = document.getElementById('qt-audio-status');
    if (!el) return;
    el.textContent = text;
    el.dataset.tone = tone || 'info';
  }

  function playQuranAyah(surahNum, ayahNum, opts) {
    const options = opts || {};
    stopAyahAudio();
    const myReq = ++_ayahReqId;
    const recObj = getSelectedReciterObj();
    const primaryUrl = buildPrimaryAyahUrl(recObj, surahNum, ayahNum);
    const fallbackUrl = buildFallbackAyahUrl(recObj, surahNum, ayahNum);

    if (options.isPreviewPassenger) {
      _previewSpeakerIdx = Number(options.passengerIdx);
      _targetReciting = false;
    } else {
      _previewSpeakerIdx = -1;
      _targetReciting = true;
    }

    _ayahPlayCount += 1;
    _lastAudioMeta = {
      surah: Number(surahNum),
      ayah: Number(ayahNum),
      riwaya: _cfg.riwaya,
      reciter: recObj.name,
      url: primaryUrl,
      fallbackUrl,
      kind: options.isPreviewPassenger ? 'passenger-preview' : 'target-ayah',
      status: _cfg.soundEnabled ? 'loading' : 'muted'
    };

    updateSpeakerWaveState();

    if (!_cfg.soundEnabled) {
      setAudioStatusBanner('🔇 الصوت مكتوم — يمكنكِ تفعيله من أعلى الشاشة للاستماع للآية', 'warn');
      return;
    }

    const sMeta = getSurahListMeta().find((m) => Number(m.number) === Number(surahNum));
    const sLabel = sMeta ? sMeta.name : `سورة رقم ${surahNum}`;
    setAudioStatusBanner(
      options.isPreviewPassenger
        ? `🔊 يستمع الآن لصوت الراكب (${recObj.name})...`
        : `🎙️ تلاوة الآية المطلوبة بصوت الشيخ ${recObj.name} — ${sLabel}...`,
      'playing'
    );

    try {
      if (!_ayahAudio) _ayahAudio = new Audio();
      const audio = _ayahAudio;
      audio.preload = 'auto';
      let triedFallback = false;

      audio.onplay = () => {
        if (myReq !== _ayahReqId) return;
        _lastAudioMeta.status = 'playing';
      };
      audio.onended = () => {
        if (myReq !== _ayahReqId) return;
        _targetReciting = false;
        _previewSpeakerIdx = -1;
        _lastAudioMeta.status = 'ended';
        updateSpeakerWaveState();
        if (_phase === 'waiting') {
          setAudioStatusBanner('✅ انتهى تشغيل التلاوة — اضغط على الراكب المطابق أو أعد الاستماع 🔊', 'ready');
        }
      };
      audio.onerror = () => {
        if (myReq !== _ayahReqId) return;
        if (!triedFallback && fallbackUrl && fallbackUrl !== primaryUrl) {
          triedFallback = true;
          _lastAudioMeta.url = fallbackUrl;
          audio.src = fallbackUrl;
          audio.play().catch(() => {});
          return;
        }
        _targetReciting = false;
        _previewSpeakerIdx = -1;
        _lastAudioMeta.status = 'network-unavailable';
        updateSpeakerWaveState();
        setAudioStatusBanner(
          `⚠️ تعذر تحميل ملف التلاوة الموثق لسورة ${sLabel} آية ${ayahNum} (تأكدي من الاتصال بالإنترنت)`,
          'warn'
        );
      };

      audio.src = primaryUrl;
      audio.play().catch(() => {
        if (myReq !== _ayahReqId) return;
        _lastAudioMeta.status = 'awaiting-tap';
        setAudioStatusBanner('🔊 اضغطي على زر «استمع للآية» لتشغيل التلاوة الموثقة', 'info');
      });
    } catch (_e) {
      _lastAudioMeta.status = 'unavailable';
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
      gain.gain.linearRampToValueAtTime(peakGain || 0.16, t0 + 0.015);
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
      g.gain.linearRampToValueAtTime(gainVal || 0.09, t0 + 0.02);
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
      playTone(ctx, dest, 523.25, 0.24, 'triangle', 0, 0.14);
      playTone(ctx, dest, 659.25, 0.34, 'triangle', 0.18, 0.16);
      playNoiseBurst(ctx, dest, 0.35, 0.05, 1600, 0.05);
    },
    doorOpen() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      playNoiseBurst(ctx, dest, 0.28, 0, 1200, 0.06);
      playTone(ctx, dest, 320, 0.22, 'sine', 0.02, 0.09, 540);
    },
    doorClose() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      playNoiseBurst(ctx, dest, 0.32, 0, 720, 0.08);
      playTone(ctx, dest, 460, 0.26, 'triangle', 0.04, 0.1, 210);
      playTone(ctx, dest, 180, 0.09, 'square', 0.28, 0.07, 130);
    },
    footsteps(count) {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      const n = Math.max(2, Math.min(8, Number(count) || 4));
      for (let i = 0; i < n; i++) {
        playTone(ctx, dest, 195 + (i % 2) * 35, 0.075, 'triangle', i * 0.22, 0.09, 95);
        playNoiseBurst(ctx, dest, 0.045, i * 0.22, 620, 0.04);
      }
    },
    whistle() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      // Warm cheerful steam whistle blast #1 + #2
      [0, 0.56].forEach((offset, idx) => {
        const dur = idx === 0 ? 0.42 : 0.78;
        playTone(ctx, dest, 349.23, dur, 'triangle', offset, 0.18, 342);
        playTone(ctx, dest, 440.00, dur, 'sine', offset, 0.15, 434);
        playTone(ctx, dest, 523.25, dur, 'triangle', offset, 0.13, 518);
        playNoiseBurst(ctx, dest, dur, offset, 2100, 0.045);
      });
    },
    chug() {
      if (!_cfg.soundEnabled) return;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      playNoiseBurst(ctx, dest, 0.11, 0, 760, 0.075);
      playTone(ctx, dest, 120, 0.09, 'triangle', 0, 0.07, 72);
    },
    correct(msgText) {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      try {
        let a = _sfxCache.correct;
        if (!a) {
          a = new Audio('assets/audio/letters/sfx-correct.mp3');
          a.preload = 'auto';
          _sfxCache.correct = a;
        }
        a.volume = 0.65;
        a.currentTime = 0;
        a.play().catch(() => {});
      } catch (_e) {}
      const ctx = getAudioCtx();
      if (ctx) {
        const dest = ensureMasterGain(ctx);
        playTone(ctx, dest, 523.25, 0.16, 'triangle', 0, 0.14);
        playTone(ctx, dest, 659.25, 0.18, 'triangle', 0.1, 0.15);
        playTone(ctx, dest, 783.99, 0.28, 'triangle', 0.2, 0.16);
      }
      if (global.RNAudio && typeof global.RNAudio.speakEncouragement === 'function' && msgText) {
        global.RNAudio.speakEncouragement(msgText, false);
      }
    },
    wrong() {
      if (!_cfg.soundEnabled) return;
      _sfxPlayCount += 1;
      const ctx = getAudioCtx();
      if (ctx) {
        const dest = ensureMasterGain(ctx);
        playTone(ctx, dest, 330, 0.16, 'sine', 0, 0.12, 290);
        playTone(ctx, dest, 270, 0.22, 'sine', 0.14, 0.12, 240);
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
      const ctx = getAudioCtx();
      if (ctx) {
        const dest = ensureMasterGain(ctx);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          playTone(ctx, dest, f, 0.34, 'triangle', idx * 0.12, 0.15);
        });
      }
    }
  };

  const BG_NOTES = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 659.25];
  function stopBgMusic() {
    clearInterval(_musicTimer);
    _musicTimer = 0;
  }

  function startBgMusic() {
    stopBgMusic();
    if (!_cfg.soundEnabled || !_cfg.musicEnabled || _screenMode !== 'play') return;
    _musicTimer = setInterval(() => {
      if (!_cfg.soundEnabled || !_cfg.musicEnabled || _screenMode !== 'play') return;
      // Duck softly whenever a Quran recitation is actively playing
      if (_targetReciting || _previewSpeakerIdx >= 0) return;
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = ensureMasterGain(ctx);
      const note = BG_NOTES[_musicNoteIdx % BG_NOTES.length];
      _musicNoteIdx += 1;
      playTone(ctx, dest, note, 0.48, 'sine', 0, 0.036);
    }, 620);
  }

  /* =========================================================
     3D CanvasTextures & Material Builders
  ========================================================= */
  function createSignboardTexture(T, titleText, subText) {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 256;
    const g = cv.getContext('2d');

    const grad = g.createLinearGradient(0, 0, 1024, 256);
    grad.addColorStop(0, '#ff3d94');
    grad.addColorStop(0.5, '#0ea5e9');
    grad.addColorStop(1, '#10b981');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 256);

    g.fillStyle = '#ffffff';
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 14;
    g.beginPath();
    if (g.roundRect) g.roundRect(18, 18, 988, 220, 38);
    else g.rect(18, 18, 988, 220);
    g.fill();
    g.stroke();

    g.direction = 'rtl';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#831843';
    g.font = '900 78px "Cairo", "Amiri", "Tahoma", sans-serif';
    g.fillText(titleText, 512, 104);

    g.fillStyle = '#0369a1';
    g.font = '800 42px "Cairo", "Tahoma", sans-serif';
    g.fillText(subText, 512, 182);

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
    const tireMat = new T.MeshStandardMaterial({ color: tireHex, roughness: 0.45, metalness: 0.08 });
    const spokeMat = new T.MeshStandardMaterial({ color: spokeHex, roughness: 0.35 });
    const hubMat = new T.MeshStandardMaterial({ color: hubHex, roughness: 0.3, metalness: 0.25 });

    // Outer chunky purple tire ring
    const tire = new T.Mesh(new T.CylinderGeometry(radius, radius, thickness, 24), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;

    // Bright orange inner dish & 6 raised spokes for visible rotational spinning
    const inner = new T.Mesh(new T.CylinderGeometry(radius * 0.72, radius * 0.72, thickness + 0.02, 20), spokeMat);
    inner.rotation.x = Math.PI / 2;
    grp.add(tire, inner);

    for (let s = 0; s < 3; s++) {
      const bar = new T.Mesh(new T.BoxGeometry(radius * 1.44, radius * 0.14, thickness + 0.05), hubMat);
      bar.rotation.z = (s * Math.PI) / 3;
      grp.add(bar);
    }

    const hub = new T.Mesh(new T.CylinderGeometry(radius * 0.26, radius * 0.26, thickness + 0.09, 16), hubMat);
    hub.rotation.x = Math.PI / 2;
    grp.add(hub);
    return grp;
  }

  /* =========================================================
     Stylized 3D Locomotive (Facing RIGHT +X, Faithful to Uploaded Image!)
  ========================================================= */
  function buildFlowerEmblem3D(T, petalHex, centerHex, scale) {
    const fg = new T.Group();
    const pMat = new T.MeshStandardMaterial({ color: petalHex || 0xfde047, roughness: 0.32 });
    const cMat = new T.MeshStandardMaterial({ color: centerHex || 0xff3d94, roughness: 0.3 });
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const pet = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), pMat);
      pet.scale.set(1, 1, 0.45);
      pet.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0);
      fg.add(pet);
    }
    const core = new T.Mesh(new T.SphereGeometry(0.095, 10, 8), cMat);
    core.scale.set(1, 1, 0.55);
    core.position.z = 0.03;
    fg.add(core);
    if (scale) fg.scale.setScalar(scale);
    return fg;
  }

  function buildLocomotive(T, designKey) {
    const d = TRAIN_DESIGNS[designKey] || TRAIN_DESIGNS.classic;
    const root = new T.Group();
    const wheels = [];
    const crankRods = [];

    const matBoiler = new T.MeshStandardMaterial({ color: d.boiler, roughness: 0.28, metalness: 0.08 });
    const matBand = new T.MeshStandardMaterial({ color: d.boilerBand, roughness: 0.28, metalness: 0.18 });
    const matNose = new T.MeshStandardMaterial({ color: d.nose, roughness: 0.3 });
    const matChimney = new T.MeshStandardMaterial({ color: d.chimney, roughness: 0.32 });
    const matCab = new T.MeshStandardMaterial({ color: d.cab, roughness: 0.3 });
    const matRoof = new T.MeshStandardMaterial({ color: d.roof, roughness: 0.32 });
    const matChassis = new T.MeshStandardMaterial({ color: d.chassis, roughness: 0.38 });
    const matCow = new T.MeshStandardMaterial({ color: d.cowcatcher, roughness: 0.38 });
    const matDark = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

    // Purple rounded chassis undercarriage deck
    const baseDeck = new T.Mesh(new T.BoxGeometry(4.45, 0.36, 1.98), matChassis);
    baseDeck.position.set(-0.12, 0.68, 0);
    baseDeck.castShadow = true;
    baseDeck.receiveShadow = true;
    root.add(baseDeck);

    // Front red slatted cowcatcher grille at RIGHT (+X)
    const cowBody = new T.Mesh(new T.ConeGeometry(0.96, 0.92, 4), matCow);
    cowBody.rotation.set(0, Math.PI / 4, -Math.PI / 2.2);
    cowBody.scale.set(0.68, 0.95, 1.15);
    cowBody.position.set(2.22, 0.42, 0);
    cowBody.castShadow = true;
    root.add(cowBody);
    for (let s = -2; s <= 2; s++) {
      const slat = new T.Mesh(new T.BoxGeometry(0.65, 0.46, 0.08), matDark);
      slat.position.set(2.28, 0.38, s * 0.24);
      slat.rotation.z = 0.32;
      root.add(slat);
    }

    // Blue cylindrical boiler barrel facing RIGHT (+X)
    const boiler = new T.Mesh(new T.CylinderGeometry(0.78, 0.78, 2.25, 24), matBoiler);
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(0.78, 1.56, 0);
    boiler.castShadow = true;
    root.add(boiler);

    // Golden-yellow front face plate + side bands on boiler
    const frontFace = new T.Mesh(new T.CylinderGeometry(0.81, 0.81, 0.26, 24), matBand);
    frontFace.rotation.z = Math.PI / 2;
    frontFace.position.set(1.88, 1.56, 0);
    root.add(frontFace);

    [1.12, 0.32].forEach((bx) => {
      const band = new T.Mesh(new T.CylinderGeometry(0.805, 0.805, 0.14, 24), matBand);
      band.rotation.z = Math.PI / 2;
      band.position.set(bx, 1.56, 0);
      root.add(band);
    });

    // Purple rounded nose cap + Glowing Headlight on top of boiler face (+X)
    const noseCap = new T.Mesh(new T.SphereGeometry(0.42, 18, 14), matNose);
    noseCap.scale.set(0.72, 1, 1);
    noseCap.position.set(2.06, 1.48, 0);
    root.add(noseCap);

    const lampHousing = new T.Mesh(new T.CylinderGeometry(0.18, 0.2, 0.28, 16), matBand);
    lampHousing.rotation.z = Math.PI / 2;
    lampHousing.position.set(1.95, 2.28, 0);
    const lensMat = new T.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.7
    });
    _headlightLensMat = lensMat;
    const lampLens = new T.Mesh(new T.CircleGeometry(0.15, 16), lensMat);
    lampLens.rotation.y = Math.PI / 2;
    lampLens.position.set(2.1, 2.28, 0);
    root.add(lampHousing, lampLens);

    const spot = new T.SpotLight(0xfef08a, 0.8, 18, Math.PI / 5.5, 0.55);
    spot.position.set(2.08, 2.28, 0);
    const spotTgt = new T.Object3D();
    spotTgt.position.set(10.5, 0.5, 0);
    root.add(spot, spotTgt);
    spot.target = spotTgt;
    _headlightSpot = spot;

    // Flared Red Smokestack with Golden Top Collar (+X front)
    const stackNeck = new T.Mesh(new T.CylinderGeometry(0.32, 0.21, 0.82, 18), matChimney);
    stackNeck.position.set(1.46, 2.66, 0);
    stackNeck.castShadow = true;
    const stackLip = new T.Mesh(new T.TorusGeometry(0.32, 0.08, 12, 22), matBand);
    stackLip.rotation.x = Math.PI / 2;
    stackLip.position.set(1.46, 3.06, 0);
    root.add(stackNeck, stackLip);

    // Golden Steam Dome behind chimney
    const dome = new T.Mesh(new T.SphereGeometry(0.28, 16, 12), matBand);
    dome.scale.set(1, 1.12, 1);
    dome.position.set(0.58, 2.42, 0);
    root.add(dome);

    // Teal Conductor Cab + Curved Red Roof + Yellow Framed Side Windows (-X cab section)
    const cab = new T.Mesh(new T.BoxGeometry(1.92, 2.02, 1.88), matCab);
    cab.position.set(-1.22, 1.86, 0);
    cab.castShadow = true;
    root.add(cab);

    const roof = new T.Mesh(new T.BoxGeometry(2.26, 0.24, 2.18), matRoof);
    roof.position.set(-1.22, 2.96, 0);
    roof.castShadow = true;
    const roofCrown = new T.Mesh(new T.CylinderGeometry(1.02, 1.02, 2.2, 16, 1, false, 0, Math.PI), matRoof);
    roofCrown.rotation.z = Math.PI / 2;
    roofCrown.scale.set(0.25, 1, 1);
    roofCrown.position.set(-1.22, 3.04, 0);
    root.add(roof, roofCrown);

    // Wide Golden-Framed Cab Windows (Front + Back so driver is clearly seen!)
    [0.955, -0.955].forEach((wz) => {
      const winFrame = new T.Mesh(new T.BoxGeometry(1.12, 0.96, 0.08), matBand);
      winFrame.position.set(-1.22, 2.08, wz);
      const winHole = new T.Mesh(new T.PlaneGeometry(0.92, 0.78), new T.MeshBasicMaterial({ color: 0x1e293b, side: T.DoubleSide }));
      winHole.position.set(-1.22, 2.08, wz + (wz > 0 ? 0.045 : -0.045));
      root.add(winFrame, winHole);
    });

    // Cute 3D Cartoon Boy in Beige Jacket waving inside the Cab Window!
    const driver = buildCartoonChild(T, CHILD_APPEARANCES[0], 'kids');
    driver.rig.scale.setScalar(0.68);
    driver.rig.position.set(-1.22, 1.38, 0.48);
    root.add(driver.rig);
    driver.parts.headGroup.rotation.y = 0.22;

    // Rear Left Golden Coupling Hook (-X trails carriages behind!)
    const coupler = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.56, 10), matBand);
    coupler.rotation.z = Math.PI / 2;
    coupler.position.set(-2.42, 0.68, 0);
    root.add(coupler);

    // 3 Pairs of Big Spoked Wheels (small front right wheel, medium & large rear drive wheels!)
    const wheelSpecs = [
      { x: 1.42,  r: 0.44 },
      { x: -0.14, r: 0.58 },
      { x: -1.54, r: 0.66 }
    ];
    wheelSpecs.forEach((ws) => {
      [0.96, -0.96].forEach((wz) => {
        const w = buildCartoonWheel(T, ws.r, 0.2, d.wheelRim, d.wheelSpoke, d.boilerBand);
        w.position.set(ws.x, ws.r + 0.1, wz);
        root.add(w);
        wheels.push({ mesh: w, r: ws.r });
      });
    });

    // Yellow Connecting Side Rod linking the two main drive wheels cleanly on each side
    [1.1, -1.1].forEach((rz) => {
      const rod = new T.Mesh(new T.BoxGeometry(1.62, 0.14, 0.07), matBand);
      rod.position.set(-0.84, 0.72, rz);
      root.add(rod);
      crankRods.push({ mesh: rod, baseX: -0.84, baseY: 0.72, orbitR: 0.26 });
    });

    return { root, wheels, crankRods, driver, chimneyLocalX: 1.46, chimneyLocalY: 3.22 };
  }

  /* =========================================================
     Colorful Linked 3D Passenger Carriages with Matching Roof & Flowers
  ========================================================= */
  function buildCarriage(T, designKey, carIdx) {
    const d = TRAIN_DESIGNS[designKey] || TRAIN_DESIGNS.classic;
    const bodyHex = d.carColors[carIdx % d.carColors.length];
    const roofHex = d.matchCarRoof ? bodyHex : d.roof;
    const grp = new T.Group();
    const wheels = [];

    const matBody = new T.MeshStandardMaterial({ color: bodyHex, roughness: 0.3 });
    const matTrim = new T.MeshStandardMaterial({ color: d.boilerBand, roughness: 0.28 });
    const matRoof = new T.MeshStandardMaterial({ color: roofHex, roughness: 0.32 });
    const matChassis = new T.MeshStandardMaterial({ color: d.chassis, roughness: 0.38 });
    const matInterior = new T.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.18 });
    const matDoor = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });

    // Undercarriage & Couplers
    const deck = new T.Mesh(new T.BoxGeometry(2.86, 0.28, 1.88), matChassis);
    deck.position.set(0, 0.56, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    grp.add(deck);

    [-1.56, 1.56].forEach((cx) => {
      const hook = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.36, 10), matTrim);
      hook.rotation.z = Math.PI / 2;
      hook.position.set(cx, 0.56, 0);
      grp.add(hook);
    });

    // Main Coach Back Wall, Sides, Floor & Glowing Cabin Interior
    const floor = new T.Mesh(new T.BoxGeometry(2.74, 0.12, 1.76), matTrim);
    floor.position.set(0, 0.72, 0);
    const backWall = new T.Mesh(new T.BoxGeometry(2.74, 1.66, 0.18), matBody);
    backWall.position.set(0, 1.56, -0.82);
    backWall.castShadow = true;
    const endLeft = new T.Mesh(new T.BoxGeometry(0.22, 1.66, 1.82), matBody);
    endLeft.position.set(-1.26, 1.56, 0);
    endLeft.castShadow = true;
    const endRight = new T.Mesh(new T.BoxGeometry(0.22, 1.66, 1.82), matBody);
    endRight.position.set(1.26, 1.56, 0);
    endRight.castShadow = true;

    // Front wall framing wide window panes & center sliding doorway
    const lowerWall = new T.Mesh(new T.BoxGeometry(2.74, 0.52, 0.18), matBody);
    lowerWall.position.set(0, 0.98, 0.82);
    const upperWall = new T.Mesh(new T.BoxGeometry(2.74, 0.24, 0.18), matBody);
    upperWall.position.set(0, 2.28, 0.82);
    const backGlow = new T.Mesh(new T.PlaneGeometry(2.4, 1.38), matInterior);
    backGlow.position.set(0, 1.6, -0.71);
    grp.add(floor, backWall, endLeft, endRight, lowerWall, upperWall, backGlow);

    // Golden-trimmed Left & Right Passenger Windows + Cute 3D Flower Badges below!
    [-0.82, 0.82].forEach((wx) => {
      const frame = new T.Mesh(new T.BoxGeometry(0.74, 0.92, 0.1), matTrim);
      frame.position.set(wx, 1.7, 0.83);
      const pane = new T.Mesh(
        new T.PlaneGeometry(0.58, 0.74),
        new T.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, side: T.DoubleSide })
      );
      pane.position.set(wx, 1.7, 0.89);
      const flower = buildFlowerEmblem3D(T, 0xfde047, 0xff3d94, 0.82);
      flower.position.set(wx, 1.0, 0.93);
      grp.add(frame, pane, flower);
    });

    // Center Carriage Door Frame + Real Animated Left & Right Sliding Door Panels!
    const doorFrameTop = new T.Mesh(new T.BoxGeometry(0.76, 0.12, 0.22), matTrim);
    doorFrameTop.position.set(0, 2.22, 0.84);
    grp.add(doorFrameTop);

    const doorL = new T.Mesh(new T.BoxGeometry(0.32, 1.42, 0.1), matDoor);
    doorL.position.set(-0.17, 1.45, 0.88);
    const stripeL = new T.Mesh(new T.BoxGeometry(0.24, 0.44, 0.12), matTrim);
    stripeL.position.set(0, 0.16, 0);
    doorL.add(stripeL);

    const doorR = new T.Mesh(new T.BoxGeometry(0.32, 1.42, 0.1), matDoor);
    doorR.position.set(0.17, 1.45, 0.88);
    const stripeR = new T.Mesh(new T.BoxGeometry(0.24, 0.44, 0.12), matTrim);
    stripeR.position.set(0, 0.16, 0);
    doorR.add(stripeR);
    grp.add(doorL, doorR);

    // Rounded Toy Roof
    const roof = new T.Mesh(new T.BoxGeometry(2.96, 0.22, 2.02), matRoof);
    roof.position.set(0, 2.48, 0);
    roof.castShadow = true;
    const roofDome = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 2.86, 14, 1, false, 0, Math.PI), matRoof);
    roofDome.rotation.z = Math.PI / 2;
    roofDome.scale.set(0.24, 1, 1);
    roofDome.position.set(0, 2.55, 0);
    grp.add(roof, roofDome);

    // Interior bench seats (slots -0.82 & +0.82 align directly with Left & Right windows!)
    const seatSlots = [-0.82, 0.82];
    seatSlots.forEach((sx) => {
      const seat = new T.Mesh(new T.BoxGeometry(0.54, 0.22, 0.56), matTrim);
      seat.position.set(sx, 0.92, 0.12);
      grp.add(seat);
    });

    // Two pairs of colorful spoked wheels
    [-0.9, 0.9].forEach((wx) => {
      [0.92, -0.92].forEach((wz) => {
        const w = buildCartoonWheel(T, 0.42, 0.18, d.wheelRim, d.wheelSpoke, d.boilerBand);
        w.position.set(wx, 0.52, wz);
        grp.add(w);
        wheels.push({ mesh: w, r: 0.42 });
      });
    });

    return {
      group: grp,
      wheels,
      doorL,
      doorR,
      seatSlots,
      seatedChildren: []
    };
  }

  /* =========================================================
     Stylized 3D Animated Child Character (Faithful to Uploaded Trio!)
  ========================================================= */
  function buildCartoonChild(T, app, charStyle) {
    const a = app || CHILD_APPEARANCES[0];
    const isAcademy = charStyle === 'academy';
    const isExplorers = charStyle === 'explorers';
    const outfit = a.outfit || (a.isGirl ? 'daisyDress' : 'jacket');

    const rig = new T.Group();
    const skinMat = new T.MeshStandardMaterial({ color: a.skin, roughness: 0.48 });
    const hairMat = new T.MeshStandardMaterial({ color: a.hair, roughness: 0.54 });
    const shirtHex = isAcademy ? (a.isGirl ? 0xff3d94 : 0x0ea5e9) : (isExplorers ? a.accent : a.shirt);
    const pantsHex = isAcademy ? 0xf8fafc : a.pants;
    const shirtMat = new T.MeshStandardMaterial({ color: shirtHex, roughness: 0.4 });
    const pantsMat = new T.MeshStandardMaterial({ color: pantsHex, roughness: 0.46 });
    const shoeMat = new T.MeshStandardMaterial({ color: a.shoes || 0xffffff, roughness: 0.35 });
    const shoeAccentMat = new T.MeshStandardMaterial({ color: a.shoeAccent || a.accent, roughness: 0.35 });
    const accMat = new T.MeshStandardMaterial({ color: a.accent || 0xf472b6, roughness: 0.34 });
    const jacketMat = new T.MeshStandardMaterial({ color: a.jacketColor || 0xd6c2a3, roughness: 0.48 });
    const whiteMat = new T.MeshBasicMaterial({ color: 0xffffff });

    // Articulated Legs (Bare calves + white ruffled ankle socks for daisyDress, cuffed denim jeans for boys!)
    const legL = new T.Group();
    legL.position.set(-0.14, 0.52, 0);
    const legR = new T.Group();
    legR.position.set(0.14, 0.52, 0);

    [legL, legR].forEach((legGrp) => {
      const upperMat = (outfit === 'daisyDress' && !isAcademy) ? skinMat : pantsMat;
      const shin = new T.Mesh(new T.CylinderGeometry(0.095, 0.082, 0.42, 12), upperMat);
      shin.position.y = -0.21;
      shin.castShadow = true;
      legGrp.add(shin);

      if (outfit === 'daisyDress' && !isAcademy) {
        // White ruffled ankle socks + pink bow strap Mary-Jane shoe
        const sock = new T.Mesh(new T.CylinderGeometry(0.096, 0.086, 0.14, 12), whiteMat);
        sock.position.y = -0.38;
        const shoe = new T.Mesh(new T.SphereGeometry(0.125, 12, 10), shoeMat);
        shoe.scale.set(0.95, 0.65, 1.35);
        shoe.position.set(0, -0.46, 0.05);
        const shoeBow = new T.Mesh(new T.SphereGeometry(0.045, 8, 8), shoeAccentMat);
        shoeBow.position.set(0, -0.41, 0.12);
        legGrp.add(sock, shoe, shoeBow);
      } else {
        // Rolled light-blue denim cuff + white-and-blue sporty sneaker
        const cuff = new T.Mesh(
          new T.CylinderGeometry(0.106, 0.106, 0.09, 12),
          new T.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.55 })
        );
        cuff.position.y = -0.37;
        const shoe = new T.Mesh(new T.SphereGeometry(0.132, 12, 10), shoeMat);
        shoe.scale.set(0.96, 0.66, 1.38);
        shoe.position.set(0, -0.46, 0.05);
        const stripe = new T.Mesh(new T.BoxGeometry(0.16, 0.055, 0.14), shoeAccentMat);
        stripe.position.set(0, -0.45, 0.08);
        legGrp.add(cuff, shoe, stripe);
      }
    });

    // Chubby Cartoon Torso
    const torso = new T.Group();
    torso.position.y = 0.78;
    const chest = new T.Mesh(new T.CylinderGeometry(0.24, 0.27, 0.58, 16), shirtMat);
    chest.castShadow = true;
    torso.add(chest);

    if (outfit === 'jacket' && !isAcademy) {
      // Beige pocketed open jacket flanks + collar over yellow inner t-shirt
      const coatL = new T.Mesh(new T.BoxGeometry(0.18, 0.56, 0.48), jacketMat);
      coatL.position.set(-0.15, 0.01, -0.01);
      const coatR = new T.Mesh(new T.BoxGeometry(0.18, 0.56, 0.48), jacketMat);
      coatR.position.set(0.15, 0.01, -0.01);
      const pocketL = new T.Mesh(new T.BoxGeometry(0.11, 0.12, 0.04), jacketMat);
      pocketL.position.set(-0.16, -0.02, 0.24);
      const pocketR = new T.Mesh(new T.BoxGeometry(0.11, 0.12, 0.04), jacketMat);
      pocketR.position.set(0.16, -0.02, 0.24);
      const lapel = new T.Mesh(new T.TorusGeometry(0.17, 0.045, 8, 16), jacketMat);
      lapel.rotation.x = Math.PI / 2;
      lapel.position.y = 0.27;
      torso.add(coatL, coatR, pocketL, pocketR, lapel);
    } else if (outfit === 'hoodie' && !isAcademy) {
      // Bright cobalt-blue hoodie with hood collar, kangaroo pocket & twin drawstrings!
      const hoodCollar = new T.Mesh(new T.TorusGeometry(0.2, 0.068, 10, 18), shirtMat);
      hoodCollar.rotation.x = Math.PI / 2.2;
      hoodCollar.position.set(0, 0.26, -0.03);
      const pouch = new T.Mesh(new T.BoxGeometry(0.32, 0.18, 0.08), shirtMat);
      pouch.position.set(0, -0.14, 0.24);
      [-0.06, 0.06].forEach((dx) => {
        const cord = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 0.22, 6), shoeAccentMat);
        cord.position.set(dx, 0.12, 0.26);
        torso.add(cord);
      });
      torso.add(hoodCollar, pouch);
    } else if (outfit === 'daisyDress' && !isAcademy) {
      // White Peter-Pan collar + flared pink skirt + waist ribbon bow + scattered white daisies!
      const peterPan = new T.Mesh(new T.TorusGeometry(0.16, 0.048, 10, 18), whiteMat);
      peterPan.rotation.x = Math.PI / 2;
      peterPan.position.set(0, 0.28, 0.01);
      const flaredSkirt = new T.Mesh(new T.CylinderGeometry(0.24, 0.44, 0.46, 18), shirtMat);
      flaredSkirt.position.y = -0.3;
      flaredSkirt.castShadow = true;
      const bowKnot = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), accMat);
      bowKnot.position.set(0, -0.06, 0.27);
      const bowL = new T.Mesh(new T.ConeGeometry(0.08, 0.14, 8), accMat);
      bowL.rotation.z = -Math.PI / 2;
      bowL.position.set(-0.09, -0.06, 0.26);
      const bowR = new T.Mesh(new T.ConeGeometry(0.08, 0.14, 8), accMat);
      bowR.rotation.z = Math.PI / 2;
      bowR.position.set(0.09, -0.06, 0.26);
      torso.add(peterPan, flaredSkirt, bowKnot, bowL, bowR);

      // Cute 3D white daisies around the pink flared skirt
      [[-0.2, -0.32, 0.31], [0, -0.28, 0.37], [0.2, -0.33, 0.31]].forEach(([fx, fy, fz]) => {
        const daisy = buildFlowerEmblem3D(T, 0xffffff, 0xfde047, 0.36);
        daisy.position.set(fx, fy, fz);
        daisy.rotation.y = fx * 1.1;
        torso.add(daisy);
      });
    } else {
      const collar = new T.Mesh(new T.TorusGeometry(0.16, 0.045, 10, 18), accMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.28;
      torso.add(collar);
      if (isAcademy || a.isGirl) {
        const tunic = new T.Mesh(new T.CylinderGeometry(0.25, 0.34, 0.34, 16), isAcademy ? shirtMat : accMat);
        tunic.position.y = -0.24;
        tunic.castShadow = true;
        torso.add(tunic);
      }
    }

    // Explorer vest badge
    if (isExplorers) {
      const strapL = new T.Mesh(new T.BoxGeometry(0.08, 0.52, 0.46), pantsMat);
      strapL.position.set(-0.14, 0.02, 0);
      const strapR = new T.Mesh(new T.BoxGeometry(0.08, 0.52, 0.46), pantsMat);
      strapR.position.set(0.14, 0.02, 0);
      torso.add(strapL, strapR);
    }

    // Articulated Arms & Cute Hands (matching Beige jacket sleeves / Puffed pink sleeves / Blue hoodie sleeves)
    const sleeveMat = (outfit === 'jacket' && !isAcademy) ? jacketMat : shirtMat;
    function buildArm(side) {
      const arm = new T.Group();
      arm.position.set(side * 0.3, 0.98, 0);
      const sleeveLen = (outfit === 'daisyDress' && !isAcademy) ? 0.22 : 0.42;
      const sleeve = new T.Mesh(new T.CylinderGeometry(0.09, 0.075, sleeveLen, 12), sleeveMat);
      sleeve.position.y = -sleeveLen * 0.5;
      sleeve.rotation.z = side * -0.18;
      sleeve.castShadow = true;
      arm.add(sleeve);
      if (outfit === 'daisyDress' && !isAcademy) {
        const forearm = new T.Mesh(new T.CylinderGeometry(0.064, 0.056, 0.22, 10), skinMat);
        forearm.position.set(side * 0.03, -0.31, 0);
        forearm.rotation.z = side * -0.18;
        arm.add(forearm);
      }
      const hand = new T.Mesh(new T.SphereGeometry(0.085, 12, 10), skinMat);
      hand.position.set(side * 0.04, -0.43, 0.02);
      arm.add(hand);
      return arm;
    }
    const armL = buildArm(-1);
    const armR = buildArm(1);

    // Expressive Big Head Group
    const headGroup = new T.Group();
    headGroup.position.set(0, 1.38, 0.02);
    const skull = new T.Mesh(new T.SphereGeometry(0.32, 22, 18), skinMat);
    skull.castShadow = true;
    headGroup.add(skull);

    // Big glossy Pixar-like eyes with iris & sparkle highlight!
    const pupilMat = new T.MeshBasicMaterial({ color: 0x1e293b });
    const irisMat = new T.MeshBasicMaterial({ color: 0x451a03 });
    [-0.115, 0.115].forEach((ex) => {
      const sclera = new T.Mesh(new T.SphereGeometry(0.068, 12, 12), whiteMat);
      sclera.scale.set(0.95, 1.15, 0.55);
      sclera.position.set(ex, 0.03, 0.27);
      const iris = new T.Mesh(new T.SphereGeometry(0.045, 10, 10), irisMat);
      iris.scale.set(1, 1.1, 0.6);
      iris.position.set(ex, 0.03, 0.295);
      const pupil = new T.Mesh(new T.SphereGeometry(0.026, 8, 8), pupilMat);
      pupil.position.set(ex, 0.03, 0.314);
      const glint = new T.Mesh(new T.SphereGeometry(0.014, 8, 8), whiteMat);
      glint.position.set(ex + 0.016, 0.052, 0.322);
      const brow = new T.Mesh(new T.BoxGeometry(0.09, 0.022, 0.02), hairMat);
      brow.position.set(ex, 0.125, 0.285);
      headGroup.add(sclera, iris, pupil, glint, brow);
    });

    // Cute Ears, Nose, Rosy Cheeks & Happy Smile
    [-0.31, 0.31].forEach((rx) => {
      const ear = new T.Mesh(new T.SphereGeometry(0.065, 10, 8), skinMat);
      ear.position.set(rx, -0.02, 0.02);
      headGroup.add(ear);
    });
    const nose = new T.Mesh(new T.SphereGeometry(0.034, 10, 8), skinMat);
    nose.position.set(0, -0.025, 0.318);
    const cheekMat = new T.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.48 });
    [-0.17, 0.17].forEach((cx) => {
      const ch = new T.Mesh(new T.CircleGeometry(0.052, 12), cheekMat);
      ch.position.set(cx, -0.045, 0.285);
      ch.rotation.y = cx > 0 ? 0.36 : -0.36;
      headGroup.add(ch);
    });
    const smile = new T.Mesh(
      new T.TorusGeometry(0.078, 0.02, 8, 16, Math.PI),
      new T.MeshBasicMaterial({ color: 0x9f1239 })
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.09, 0.288);
    headGroup.add(nose, smile);

    // Tousled Hair / Long Wavy Hair + Pink Bow Headband / Hijab / Cap Style Variations
    const effectiveHeadWear = isExplorers && !a.isGirl ? 'cap' : (isAcademy && a.isGirl ? 'hijab' : (a.headWear || 'spikyHair'));
    if (effectiveHeadWear === 'hijab') {
      const hijabHex = a.hijabColor || (isAcademy ? 0xf472b6 : 0x38bdf8);
      const hjMat = new T.MeshStandardMaterial({ color: hijabHex, roughness: 0.45 });
      const wrap = new T.Mesh(new T.SphereGeometry(0.348, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.68), hjMat);
      wrap.rotation.x = -0.32;
      wrap.position.set(0, 0.02, -0.02);
      const drape = new T.Mesh(new T.CylinderGeometry(0.28, 0.33, 0.34, 16), hjMat);
      drape.position.set(0, -0.22, -0.06);
      headGroup.add(wrap, drape);
    } else if (effectiveHeadWear === 'longBow' || effectiveHeadWear === 'pigtails') {
      const hairTop = new T.Mesh(new T.SphereGeometry(0.342, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
      hairTop.rotation.x = -0.24;
      hairTop.position.set(0, 0.03, -0.03);
      // Flowing wavy brown back/side locks matching the girl in reference photo!
      const backHair = new T.Mesh(new T.CylinderGeometry(0.32, 0.39, 0.64, 14), hairMat);
      backHair.position.set(0, -0.2, -0.14);
      [-0.27, 0.27].forEach((sx) => {
        const waveSide = new T.Mesh(new T.CylinderGeometry(0.11, 0.14, 0.56, 10), hairMat);
        waveSide.position.set(sx, -0.16, 0.03);
        headGroup.add(waveSide);
      });
      // Pink headband arc + Big 3D Pink Bow on top!
      const band = new T.Mesh(new T.TorusGeometry(0.338, 0.04, 10, 22, Math.PI), accMat);
      band.position.set(0, 0.08, 0.08);
      band.rotation.x = 0.2;
      const topBowL = new T.Mesh(new T.ConeGeometry(0.11, 0.2, 10), accMat);
      topBowL.rotation.z = -Math.PI / 2;
      topBowL.position.set(-0.08, 0.42, 0.1);
      const topBowR = new T.Mesh(new T.ConeGeometry(0.11, 0.2, 10), accMat);
      topBowR.rotation.z = Math.PI / 2;
      topBowR.position.set(0.14, 0.42, 0.1);
      const topBowKnot = new T.Mesh(new T.SphereGeometry(0.065, 10, 8), accMat);
      topBowKnot.position.set(0.03, 0.42, 0.11);
      headGroup.add(hairTop, backHair, band, topBowL, topBowR, topBowKnot);
    } else if (effectiveHeadWear === 'cap' || effectiveHeadWear === 'taqiyah') {
      const hairCap = new T.Mesh(new T.SphereGeometry(0.33, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      hairCap.position.set(0, 0.02, -0.02);
      const capColor = a.capColor || (isAcademy ? 0xffffff : 0x0284c7);
      const cMat = new T.MeshStandardMaterial({ color: capColor, roughness: 0.4 });
      const crown = new T.Mesh(new T.SphereGeometry(0.342, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), cMat);
      crown.position.set(0, 0.06, -0.01);
      headGroup.add(hairCap, crown);
      if (effectiveHeadWear === 'cap') {
        const visor = new T.Mesh(new T.CylinderGeometry(0.28, 0.3, 0.05, 16, 1, false, -0.8, 1.6), cMat);
        visor.position.set(0, 0.12, 0.2);
        visor.rotation.x = 0.22;
        headGroup.add(visor);
      }
    } else {
      // Fluffy Tousled Spiky Brown Hair matching both boys in uploaded trio!
      const hairTop = new T.Mesh(new T.SphereGeometry(0.34, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      hairTop.rotation.x = -0.26;
      hairTop.position.set(0, 0.03, -0.03);
      headGroup.add(hairTop);
      [[-0.14, 0.32, 0.16, 0.11], [0.02, 0.36, 0.12, 0.13], [0.16, 0.31, 0.14, 0.11], [-0.08, 0.34, -0.06, 0.12], [0.12, 0.33, -0.04, 0.12]].forEach(([tx, ty, tz, tr]) => {
        const tuft = new T.Mesh(new T.SphereGeometry(tr, 10, 10), hairMat);
        tuft.scale.set(1.25, 0.85, 1.15);
        tuft.position.set(tx, ty, tz);
        headGroup.add(tuft);
      });
    }

    rig.add(legL, legR, torso, armL, armR, headGroup);
    return {
      rig,
      parts: { legL, legR, armL, armR, headGroup, torso }
    };
  }

  /* =========================================================
     3D Station Environment («محطة قطار الآيات — أكاديمية آيات»)
  ========================================================= */
  function buildStationEnvironment(T, scene) {
    // Rich sunlit green landscape ground
    const ground = new T.Mesh(
      new T.PlaneGeometry(240, 140),
      new T.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Distant lush rolling hills
    const hillMat = new T.MeshLambertMaterial({ color: 0x22c55e });
    [[-24, -22, 14], [0, -26, 18], [24, -21, 15], [-46, -24, 16], [46, -23, 16]].forEach(([hx, hz, hr]) => {
      const hill = new T.Mesh(new T.SphereGeometry(hr, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      hill.scale.set(1.3, 0.42, 0.85);
      hill.position.set(hx, 0, hz);
      scene.add(hill);
    });

    // Crushed gravel ballast bed + Wooden sleepers + Steel rails along Z = -1.2 (X: -95..+95)
    const ballast = new T.Mesh(
      new T.BoxGeometry(200, 0.12, 3.05),
      new T.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95 })
    );
    ballast.position.set(0, 0.04, -1.2);
    ballast.receiveShadow = true;
    scene.add(ballast);

    const sleeperMat = new T.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const railMat = new T.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.25 });
    for (let sx = -76; sx <= 76; sx += 1.05) {
      const tie = new T.Mesh(new T.BoxGeometry(0.32, 0.09, 2.35), sleeperMat);
      tie.position.set(sx, 0.08, -1.2);
      tie.receiveShadow = true;
      scene.add(tie);
    }
    [-1.92, -0.48].forEach((rz) => {
      const rail = new T.Mesh(new T.BoxGeometry(200, 0.11, 0.11), railMat);
      rail.position.set(0, 0.13, rz);
      scene.add(rail);
    });

    // Foreground Station Boarding Platform sized cleanly to fit all standing kids!
    const platW = Math.max(24.5, _passengers.length * 2.35 + 4);
    const platMat = new T.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.78 });
    const platform = new T.Mesh(new T.BoxGeometry(platW, 0.44, 4.15), platMat);
    platform.position.set(0, 0.21, 3.22);
    platform.receiveShadow = true;
    scene.add(platform);

    const tileBand = new T.Mesh(
      new T.BoxGeometry(platW, 0.45, 0.36),
      new T.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 })
    );
    tileBand.position.set(0, 0.215, 4.85);
    scene.add(tileBand);

    const safetyStripe = new T.Mesh(
      new T.BoxGeometry(platW, 0.455, 0.24),
      new T.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45 })
    );
    safetyStripe.position.set(0, 0.215, 1.24);
    scene.add(safetyStripe);

    // Boarding Step Bridge along front of train track edge
    const rampMat = new T.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
    [-4.5, 0, 4.5].forEach((rx) => {
      const ramp = new T.Mesh(new T.BoxGeometry(1.75, 0.18, 0.85), rampMat);
      ramp.position.set(rx, 0.36, 0.78);
      ramp.rotation.x = -0.14;
      ramp.receiveShadow = true;
      scene.add(ramp);
    });

    // Station Canopy Pillars & Arched Arabic Signboard Behind Track (Z = -4.2)
    const pillarMat = new T.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.36 });
    const roofCanopyMat = new T.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.32 });
    const goldMat = new T.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3 });

    [-6.2, 6.2].forEach((px) => {
      const post = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 4.5, 14), pillarMat);
      post.position.set(px, 2.25, -4.3);
      post.castShadow = true;
      const cap = new T.Mesh(new T.CylinderGeometry(0.32, 0.28, 0.32, 14), goldMat);
      cap.position.set(px, 4.48, -4.3);
      scene.add(post, cap);
    });

    const canopyBeam = new T.Mesh(new T.BoxGeometry(14.4, 0.38, 2.2), roofCanopyMat);
    canopyBeam.position.set(0, 4.58, -4.3);
    canopyBeam.castShadow = true;
    scene.add(canopyBeam);

    const signTex = createSignboardTexture(T, 'قطار الآيات — أكاديمية آيات', 'محطة رحلة الاستماع للقرآن الكريم');
    const signFrame = new T.Mesh(new T.BoxGeometry(8.8, 1.98, 0.24), goldMat);
    signFrame.position.set(0, 5.48, -4.18);
    const signFace = new T.Mesh(new T.PlaneGeometry(8.4, 1.72), new T.MeshBasicMaterial({ map: signTex }));
    signFace.position.set(0, 5.48, -4.04);
    scene.add(signFrame, signFace);

    // Classic 3D Ticking Station Clock mounted prominently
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

    // 2 Cozy Station Benches + Warm Lanterns along waiting station sides
    const woodMat = new T.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const ironMat = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });
    [-3.6, 3.6].forEach((bx) => {
      const bench = new T.Group();
      const seat = new T.Mesh(new T.BoxGeometry(2.1, 0.12, 0.66), woodMat);
      seat.position.y = 0.52;
      const back = new T.Mesh(new T.BoxGeometry(2.1, 0.52, 0.12), woodMat);
      back.position.set(0, 0.85, -0.28);
      back.rotation.x = -0.15;
      [-0.85, 0.85].forEach((lx) => {
        const leg = new T.Mesh(new T.BoxGeometry(0.12, 0.52, 0.54), ironMat);
        leg.position.set(lx, 0.26, 0);
        bench.add(leg);
      });
      bench.add(seat, back);
      bench.position.set(bx, 0, -3.95);
      bench.castShadow = true;
      scene.add(bench);
    });

    // Cartoon trees matching assets/images/tree-cartoon.png + flower shrubs
    let treeMat = null;
    try {
      const texLoader = new T.TextureLoader();
      const tTex = texLoader.load('assets/images/tree-cartoon.png?v=20261231t');
      tTex.encoding = T.sRGBEncoding || 3001;
      treeMat = new T.MeshBasicMaterial({ map: tTex, transparent: true, alphaTest: 0.14, side: T.DoubleSide });
    } catch (_e) {}

    [-11.8, -8.8, 8.8, 11.8].forEach((tx, idx) => {
      if (treeMat) {
        const sp = new T.Mesh(new T.PlaneGeometry(3.5, 4.4), treeMat);
        sp.position.set(tx, 2.1, -6.4 - (idx % 2) * 1.4);
        scene.add(sp);
      } else {
        const g = new T.Group();
        const trunk = new T.Mesh(new T.CylinderGeometry(0.24, 0.34, 1.6, 10), new T.MeshLambertMaterial({ color: 0x78350f }));
        trunk.position.y = 0.8;
        const crown = new T.Mesh(new T.SphereGeometry(1.15, 12, 12), new T.MeshLambertMaterial({ color: 0x16a34a }));
        crown.position.y = 2.1;
        g.add(trunk, crown);
        g.position.set(tx, 0, -6.4);
        scene.add(g);
      }
    });

    // Lantern posts neatly flanking canopy background
    [-9.8, 9.8].forEach((lx) => {
      const post = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 3.2, 10), ironMat);
      post.position.set(lx, 1.6, -3.95);
      const globe = new T.Mesh(
        new T.SphereGeometry(0.26, 12, 12),
        new T.MeshBasicMaterial({ color: 0xfef08a })
      );
      globe.position.set(lx, 3.3, -3.95);
      scene.add(post, globe);
    });

    // Drifting 3D Fluffy White Clouds & Sun
    const sun = new T.Mesh(new T.SphereGeometry(1.65, 18, 18), new T.MeshBasicMaterial({ color: 0xfef08a }));
    sun.position.set(13.5, 9.8, -22);
    scene.add(sun);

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
     Assemble Complete 3D Station + Train + Waiting Children
  ========================================================= */
  function dispose3DScene() {
    if (_rafId) {
      global.cancelAnimationFrame(_rafId);
      _rafId = 0;
    }
    stopBgMusic();
    stopAyahAudio();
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
    _floatingBubblesLayer = null;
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
    const numCars = Math.max(2, Math.min(10, Math.ceil(count / 2)));

    _trainRoot = new T.Group();
    // Place Locomotive on the RIGHT head (+X, facing +X) with carriages trailing to the LEFT (-X)!
    const locoHalf = 2.25;
    const carStep = 3.06;
    const totalLen = 4.5 + numCars * carStep;
    const locoX = totalLen * 0.5 - locoHalf - 0.35;

    _locoObj = buildLocomotive(T, _cfg.trainDesign);
    _locoObj.root.scale.setScalar(1.12);
    _locoObj.root.position.set(locoX + 0.18, 0, -1.2);
    _trainRoot.add(_locoObj.root);
    _wheelGroups.push(..._locoObj.wheels);
    _sideRods.push(..._locoObj.crankRods);
    _smokeEmitterWorldX = (locoX + 0.18) + _locoObj.chimneyLocalX * 1.12;

    for (let c = 0; c < numCars; c++) {
      const carBuilt = buildCarriage(T, _cfg.trainDesign, c);
      const carX = locoX - 2.38 - 1.54 - c * carStep;
      carBuilt.group.position.set(carX, 0, -1.2);
      _trainRoot.add(carBuilt.group);
      _wheelGroups.push(...carBuilt.wheels);
      _carriages.push({
        ...carBuilt,
        localX: carX,
        openFrac: _doorsOpenCurrent
      });
    }

    _trainX = 0;
    _trainVel = 0;
    _trainRoot.position.x = _trainX;
    scene.add(_trainRoot);

    // Spawn stylized 3D animated children neatly spaced in front RTL on Platform Z = +3.18
    const span = Math.min(Math.max(14.5, count * 2.0), Math.max(5.5, (count - 1) * 2.45));
    const ringMatBase = new T.MeshBasicMaterial({ color: 0xff3d94, side: T.DoubleSide, transparent: true, opacity: 0.72 });

    _passengers.forEach((p, idx) => {
      const carIdx = Math.min(numCars - 1, Math.floor((idx * numCars) / count));
      p.carriageIdx = carIdx;
      p.seatSlot = _carriages[carIdx].seatedChildren.length % 2;
      _carriages[carIdx].seatedChildren.push(idx);

      // Stand right-to-left nicely on the platform
      const frac = count === 1 ? 0.5 : idx / (count - 1);
      const px = span * 0.5 - frac * span;
      const pz = 3.1 + (idx % 2) * 0.42;
      const py = 0.44;
      p.platformX = px;
      p.platformZ = pz;

      const chBuilt = buildCartoonChild(T, p.appearance, _cfg.charStyle);
      chBuilt.rig.scale.setScalar(1.06);
      chBuilt.rig.position.set(px, py, pz);
      // Tag every child mesh for crisp 3D Raycaster picking
      chBuilt.rig.traverse((node) => {
        node.userData.passengerIdx = idx;
      });
      chBuilt.rig.userData.passengerIdx = idx;

      // Subtle interactive halo ring under feet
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
        phaseOffset: idx * 1.37
      });
    });
  }

  function spawnCelebrationStars(x, y, z) {
    if (!_scene3d) return;
    const { T, scene } = _scene3d;
    const cols = [0xfde047, 0xff3d94, 0x38bdf8, 0x34d399];
    for (let i = 0; i < 14; i++) {
      const mesh = new T.Mesh(
        new T.OctahedronGeometry(0.18, 0),
        new T.MeshBasicMaterial({ color: cols[i % cols.length] })
      );
      mesh.position.set(x, y + 1.6, z);
      scene.add(mesh);
      const ang = (Math.PI * 2 * i) / 14;
      _starsFx.push({
        mesh,
        vx: Math.cos(ang) * (2.2 + (i % 3) * 0.6),
        vy: 3.1 + (i % 4) * 0.7,
        vz: Math.sin(ang) * 1.8,
        life: 0.95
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
    const h = Math.max(250, canvas.clientHeight || 400);

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const maxDpr = global.innerWidth <= 768 ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding || 3001;

    const scene = new T.Scene();
    scene.background = new T.Color(0xbae6fd);
    scene.fog = new T.Fog(0xdbeafe, 24, 88);

    const aspect = w / h;
    const camZ = aspect < 1.35 ? 18.2 : 14.2;
    const camera = new T.PerspectiveCamera(42, aspect, 0.1, 160);
    _camPosCurrent = { x: 0, y: 6.2, z: camZ + 2.2 };
    _camLookCurrent = { x: 0, y: 1.7, z: 0.2 };
    camera.position.set(_camPosCurrent.x, _camPosCurrent.y, _camPosCurrent.z);
    camera.lookAt(_camLookCurrent.x, _camLookCurrent.y, _camLookCurrent.z);

    // Warm sunlit lighting setup
    const hemi = new T.HemisphereLight(0xf0f9ff, 0x4ade80, 0.92);
    scene.add(hemi);

    const sunLight = new T.DirectionalLight(0xfffbeb, 1.05);
    sunLight.position.set(10, 16, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 48;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    scene.add(sunLight);

    const fillLight = new T.DirectionalLight(0xfce7f3, 0.35);
    fillLight.position.set(-10, 6, 8);
    scene.add(fillLight);

    _stationEnv = buildStationEnvironment(T, scene);
    _doorsOpenCurrent = 1;
    _doorsOpenTarget = 1;
    buildTrainAndPassengers3D(T, scene);

    _scene3d = { T, renderer, scene, camera, canvas };
    _camTargetMode = isPreviewMode ? 'preview' : 'overview';
    _floatingBubblesLayer = document.getElementById('qt-3d-bubbles');

    // Direct 3D Raycaster clicking on any standing 3D passenger!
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
            handlePassengerPick(idx);
          }
        }
      });
    }

    const projVec = new T.Vector3();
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

      // Clouds & ticking clock
      if (_stationEnv) {
        for (const cg of _stationEnv.clouds) {
          cg.group.position.x += cg.speed * dt;
          if (cg.group.position.x > 20) cg.group.position.x = -20;
        }
        if (_stationEnv.secHand) _stationEnv.secHand.rotation.z = -sec * 0.65;
        if (_stationEnv.hourHand) _stationEnv.hourHand.rotation.z = -sec * 0.05;
      }

      // Doors smoothly open or close
      _doorsOpenCurrent += (_doorsOpenTarget - _doorsOpenCurrent) * Math.min(1, dt * 5.2);
      for (const car of _carriages) {
        const slideDist = _doorsOpenCurrent * 0.31;
        car.doorL.position.x = -0.17 - slideDist;
        car.doorR.position.x = 0.17 + slideDist;
        car.openFrac = _doorsOpenCurrent;
      }

      // Locomotive Headlights illuminate brightly during departure
      const targetGlow = _phase === 'departing' || _phase === 'departed' ? 2.4 : 0.65;
      _headlightPower += (targetGlow - _headlightPower) * Math.min(1, dt * 4);
      if (_headlightSpot) _headlightSpot.intensity = _headlightPower;
      if (_headlightLensMat) _headlightLensMat.emissiveIntensity = _headlightPower * 0.8;

      // Train Departure Physics (Drives strictly RIGHT +X!) & Clockwise Wheel Roll + Steam Chug
      if (_phase === 'departing') {
        const targetVel = _departTimer && _doorsOpenCurrent < 0.25 ? 8.6 : 0;
        _trainVel += (targetVel - _trainVel) * Math.min(1, dt * 1.15);
        _trainX += _trainVel * dt; // Drives RIGHT (+X), matching rightward-facing locomotive!
        if (_trainRoot) _trainRoot.position.x = _trainX;
        if (_trainVel > 0.35) {
          chugAcc += _trainVel * dt;
          if (chugAcc > 1.85) {
            chugAcc = 0;
            TrainSfx.chug();
          }
        }
      } else if (_trainRoot) {
        // Gentle idle engine hum micro-vibration
        _trainRoot.position.y = Math.sin(sec * 18) * 0.008;
      }

      // Wheel angular spin (negative Z = clockwise rightward roll) & side rod crank kinematics
      const spinVel = _trainVel;
      _wheelAngle -= spinVel * dt * 2.1;
      for (const w of _wheelGroups) {
        w.mesh.rotation.z -= (spinVel * dt) / Math.max(0.2, w.r);
      }
      for (const cr of _sideRods) {
        cr.mesh.position.x = cr.baseX + Math.cos(_wheelAngle) * 0.18;
        cr.mesh.position.y = cr.baseY + Math.sin(_wheelAngle) * 0.14;
      }

      // Conductor kid gentle wave inside locomotive window
      if (_locoObj && _locoObj.driver) {
        _locoObj.driver.parts.armL.rotation.z = -2.25 + Math.sin(sec * 5.2) * 0.32;
        _locoObj.driver.parts.headGroup.rotation.z = Math.sin(sec * 2.4) * 0.07;
      }

      // Volumetric 3D White Smoke Puffs rising & trailing backward (-X) from front chimney
      const smokeRate = _trainVel > 0.5 ? 0.1 : 0.28;
      _smokeSpawnAcc += dt;
      if (_smokeSpawnAcc >= smokeRate && _trainRoot && _locoObj) {
        _smokeSpawnAcc = 0;
        const puff = new T.Mesh(
          new T.SphereGeometry(0.28, 12, 10),
          new T.MeshLambertMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.88 })
        );
        puff.position.set(
          _trainX + _smokeEmitterWorldX,
          _locoObj.chimneyLocalY * 1.12 + 0.08,
          -1.2 + (Math.random() - 0.5) * 0.14
        );
        scene.add(puff);
        _smokePuffs.push({
          mesh: puff,
          vy: _trainVel > 0.5 ? 1.75 : 1.15,
          vx: _trainVel > 0.5 ? -1.45 : -0.45,
          life: 1.65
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
          const growth = 1 + (1.55 - sp.life) * 1.4;
          sp.mesh.scale.setScalar(growth);
          sp.mesh.material.opacity = Math.max(0, (sp.life / 1.55) * 0.72);
        }
      }

      // Animate Waiting & Walking 3D Children
      for (const pm of _passengerModels) {
        const pass = _passengers[pm.idx];
        const parts = pm.parts;
        if (!pass) continue;

        if (_boardingAnim && _boardingAnim.idx === pm.idx) {
          const b = _boardingAnim;
          b.t = Math.min(1, b.t + dt * 0.78);
          // Smooth two-leg curve: Platform -> Ramp -> Open Carriage Door -> Seat inside!
          const t = b.t;
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const cx = b.startX + (b.doorX - b.startX) * ease;
          const cz = b.startZ + (b.doorZ - b.startZ) * ease;
          const cy = b.startY + (b.doorY - b.startY) * ease + Math.abs(Math.sin(t * Math.PI * 6)) * 0.08;
          pm.rig.position.set(cx, cy, cz);
          const dx = b.doorX - b.startX;
          const dz = b.doorZ - b.startZ;
          pm.rig.rotation.y = Math.atan2(dx, dz);
          const stride = Math.sin(t * Math.PI * 10);
          parts.legL.rotation.x = stride * 0.55;
          parts.legR.rotation.x = -stride * 0.55;
          parts.armL.rotation.x = -stride * 0.45;
          parts.armR.rotation.x = stride * 0.45;
          pm.ring.visible = false;

          if (b.t >= 1) {
            // Attach child seamlessly INSIDE their carriage window seat!
            const car = _carriages[pass.carriageIdx];
            if (car) {
              scene.remove(pm.rig);
              car.group.add(pm.rig);
              const sx = car.seatSlots[pass.seatSlot % car.seatSlots.length] || 0;
              pm.rig.position.set(sx, 0.58, 0.28);
              pm.rig.scale.setScalar(0.76);
              pm.rig.rotation.y = 0; // Face +Z out of carriage window!
            }
            pass.boarded = true;
            _boardingAnim = null;
          }
        } else if (pass.boarded) {
          // Seated inside train carriage waving cheerfully through the window!
          parts.legL.rotation.x = -1.1;
          parts.legR.rotation.x = -1.1;
          parts.armL.rotation.x = 0;
          parts.armR.rotation.z = 2.1 + Math.sin(sec * 6.2 + pm.phaseOffset) * 0.35;
          parts.headGroup.rotation.y = Math.sin(sec * 2 + pm.phaseOffset) * 0.16;
          pm.ring.visible = false;
        } else {
          // Standing naturally on Platform: gentle idle breathing, looking around, wave, shake on retry
          const ph = sec * 2.1 + pm.phaseOffset;
          pm.rig.position.set(pm.baseX, pm.baseY + Math.sin(ph) * 0.025, pm.baseZ);
          parts.legL.rotation.x = 0;
          parts.legR.rotation.x = 0;
          parts.armL.rotation.x = 0;
          parts.armR.rotation.z = Math.sin(ph * 1.4) > 0.72 ? 1.85 + Math.sin(sec * 7) * 0.28 : 0;

          if (pm.shakeT > 0) {
            pm.shakeT = Math.max(0, pm.shakeT - dt);
            parts.headGroup.rotation.y = Math.sin(pm.shakeT * 36) * 0.45;
            pm.ringMat.color.setHex(0xef4444);
          } else if (_previewSpeakerIdx === pm.idx) {
            parts.headGroup.rotation.y = Math.sin(sec * 5) * 0.22;
            parts.torso.scale.setScalar(1 + Math.sin(sec * 8) * 0.035);
            pm.ringMat.color.setHex(0x0ea5e9);
            pm.ring.scale.setScalar(1.22 + Math.sin(sec * 7) * 0.1);
          } else {
            parts.torso.scale.setScalar(1);
            parts.headGroup.rotation.y = Math.sin(sec * 0.85 + pm.phaseOffset) * 0.28;
            pm.ringMat.color.setHex(0xff3d94);
            pm.ring.scale.setScalar(1 + Math.sin(ph) * 0.05);
          }

          // Project 3D speaker bubble over waiting child's head
          if (_floatingBubblesLayer && !isPreviewMode && _screenMode === 'play') {
            const pill = _floatingBubblesLayer.querySelector(`[data-qt-bubble="${pm.idx}"]`);
            if (pill) {
              projVec.set(pm.baseX, pm.baseY + 2.02, pm.baseZ).project(camera);
              const pxPct = ((projVec.x * 0.5 + 0.5) * 100).toFixed(2);
              const pyPct = ((-projVec.y * 0.5 + 0.5) * 100).toFixed(2);
              pill.style.left = `${pxPct}%`;
              pill.style.top = `${pyPct}%`;
              pill.classList.toggle('hidden', projVec.z > 1);
            }
          }
        }
      }

      // Celebratory 3D stars burst physics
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

      // Cinematic 3D Camera Choreography (scales smoothly with train length & follows RIGHT departure)
      const aspectNow = Math.max(0.6, curW / curH);
      const extraDepth = Math.max(0, _passengers.length - 5) * 1.05;
      const baseZ = (aspectNow < 1.35 ? 19.6 : 15.6) + extraDepth;
      let goalCam = { x: 0, y: 5.55 + extraDepth * 0.15, z: baseZ };
      let goalLook = { x: 0, y: 2.05, z: 0.15 };

      if (_camTargetMode === 'preview') {
        goalCam = { x: Math.sin(sec * 0.45) * 4.5, y: 5.4, z: baseZ - 0.4 };
        goalLook = { x: 0, y: 2.0, z: 0.1 };
      } else if (_camTargetMode === 'boarding') {
        goalCam = { x: _camFocusPos.x * 0.65, y: 4.5, z: baseZ * 0.76 };
        goalLook = { x: _camFocusPos.x * 0.75, y: 1.65, z: 0.4 };
      } else if (_camTargetMode === 'depart') {
        goalCam = { x: 3.5, y: 6.1, z: baseZ + 1.5 };
        goalLook = { x: Math.min(28, _trainX + 2.0), y: 1.7, z: -1.2 };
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
     Round Planning & Gameplay Logic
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
        poolAyahs.push({ n: a, t: `الآية ${a}` });
      }
    }

    // Passenger count matches EXACT number of ayahs selected by teacher (up to 20 max 3D passengers)!
    const chosenAyahs = poolAyahs.slice(0, 20);
    _cfg.passengerCount = chosenAyahs.length;

    // Shuffle which ayah goes with which standing character while keeping signature kids clearly visible!
    const shuffledVisual = shuffle(chosenAyahs);
    _passengers = shuffledVisual.map((ay, idx) => ({
      idx,
      ayahNumber: Number(ay.n),
      ayahText: String(ay.t || ''),
      surahNumber: sNum,
      surahName: sMeta.name,
      platformX: 0,
      platformZ: 3.2,
      carriageIdx: 0,
      seatSlot: 0,
      boarded: false,
      appearance: CHILD_APPEARANCES[idx % CHILD_APPEARANCES.length]
    }));

    // Order Mode strictly asks sequentially from start->end; Random Listening Mode asks in random order!
    _targetQueue = _cfg.gameMode === 'order'
      ? chosenAyahs.map((ay) => Number(ay.n))
      : shuffle(chosenAyahs).map((ay) => Number(ay.n));
  }

  function currentTargetAyahNum() {
    return _targetQueue[_stepIdx] || null;
  }

  function updateSpeakerWaveState() {
    document.querySelectorAll('[data-qt-bubble]').forEach((el) => {
      const idx = Number(el.dataset.qtBubble);
      el.classList.toggle('is-speaking', idx === _previewSpeakerIdx);
    });
    document.querySelectorAll('[data-qt-pcard]').forEach((el) => {
      const idx = Number(el.dataset.qtPcard);
      el.classList.toggle('is-speaking', idx === _previewSpeakerIdx);
    });
    const hearBtn = document.getElementById('qt-hear-target-btn');
    if (hearBtn) hearBtn.classList.toggle('is-active', _targetReciting);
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
    const errEl = document.getElementById('qt-hud-err');
    const fillEl = document.getElementById('qt-progress-fill');
    const tot = Math.max(1, _targetQueue.length);
    if (stepEl) stepEl.textContent = `الآية ${Math.min(_stepIdx + 1, tot)} من ${tot}`;
    if (ptsEl) ptsEl.textContent = `🏆 النقاط: ${_points}`;
    if (okEl) okEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (errEl) errEl.textContent = `❌ الخاطئة: ${_wrongCount}`;
    if (fillEl) {
      const boardedCount = _passengers.filter((p) => p.boarded).length;
      fillEl.style.width = `${Math.round((boardedCount / tot) * 100)}%`;
    }
  }

  function refreshPassengerCardsUi() {
    _passengers.forEach((p, idx) => {
      const card = document.querySelector(`[data-qt-pcard="${idx}"]`);
      const bubble = document.querySelector(`[data-qt-bubble="${idx}"]`);
      if (card) {
        card.classList.toggle('is-boarded', p.boarded);
        const selBtn = card.querySelector('[data-qt-pick]');
        if (selBtn) {
          selBtn.disabled = p.boarded || _phase !== 'waiting';
          selBtn.textContent = p.boarded ? '🚂 راكب في القطار' : '🙋 اختر للركوب';
        }
        const spkBtn = card.querySelector('[data-qt-spk]');
        if (spkBtn) spkBtn.disabled = p.boarded;
      }
      if (bubble && p.boarded) bubble.classList.add('hidden');
    });
  }

  function speakTargetAyah() {
    const ayNum = currentTargetAyahNum();
    if (!ayNum || _phase === 'departing' || _phase === 'departed') return;
    playQuranAyah(_cfg.surahNum, ayNum, { isPreviewPassenger: false });
  }

  function previewPassengerAyah(idx) {
    if (isStudentControlBlocked()) return;
    const p = _passengers[idx];
    if (!p || p.boarded || _phase === 'departing') return;
    if (isRemoteStudent() && global.AyatGamesRemote) {
      global.AyatGamesRemote.sendCommand('TRAIN_PREVIEW_PASSENGER', { idx });
    }
    playQuranAyah(p.surahNumber, p.ayahNumber, { isPreviewPassenger: true, passengerIdx: idx });
  }

  function handlePassengerPick(idx, opts) {
    if (_screenMode !== 'play' || _phase !== 'waiting') return;
    if (!(opts && opts.fromRemoteState) && isStudentControlBlocked()) return;
    const p = _passengers[idx];
    const targetAy = currentTargetAyahNum();
    if (!p || p.boarded || !targetAy) return;

    getAudioCtx();
    stopAyahAudio();

    if (isRemoteStudent() && !(opts && opts.fromRemoteState) && global.AyatGamesRemote) {
      global.AyatGamesRemote.sendCommand('TRAIN_PICK_PASSENGER', {
        stepIdx: _stepIdx,
        passengerIdx: idx,
        ayahNumber: p.ayahNumber
      });
    }

    if (p.ayahNumber === targetAy) {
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
        doorY: 0.52,
        doorZ: -0.25
      };

      spawnCelebrationStars(pm ? pm.baseX : p.platformX, 0.8, p.platformZ);
      TrainSfx.correct('أحسنت يا بطل! ركب المسافر في القطار!');
      TrainSfx.footsteps(5);

      const ayahDisplay = p.ayahText ? `﴿${p.ayahText}﴾` : `الآية ${p.ayahNumber}`;
      showTrainBanner(`⭐ أحسنت! تطابق صحيح — ${ayahDisplay} (${p.ayahNumber})`, true);
      updateHudCounters();
      refreshPassengerCardsUi();
      pushRemoteSnapshot('train-pick-ok', { idx, stepIdx: _stepIdx });

      scheduleTimer(() => {
        if (_screenMode !== 'play') return;
        p.boarded = true;
        _stepIdx += 1;
        if (_stepIdx >= _targetQueue.length) {
          startFinaleDeparture();
        } else {
          _phase = 'waiting';
          _camTargetMode = 'overview';
          updateHudCounters();
          refreshPassengerCardsUi();
          speakTargetAyah();
          pushRemoteSnapshot('train-next-step');
        }
      }, 1750);
    } else {
      _wrongCount += 1;
      const pm = _passengerModels[idx];
      if (pm) pm.shakeT = 0.65;
      TrainSfx.wrong();
      showTrainBanner('💛 هذه تلاوة مختلفة — استمع جيداً وحاول مرة أخرى!', false);
      updateHudCounters();
      pushRemoteSnapshot('train-pick-wrong', { idx, stepIdx: _stepIdx });
    }
  }

  function startFinaleDeparture() {
    _phase = 'departing';
    stopAyahAudio();
    _camTargetMode = 'depart';
    refreshPassengerCardsUi();
    showTrainBanner('🚂 أُغلقت الأبواب! استعد لانطلاق قطار الآيات... تووووت!', true);

    // 1. Slide all doors smoothly closed + Door close SFX
    _doorsOpenTarget = 0;
    TrainSfx.doorClose();

    // 2. Bright headlights + Joyful Whistle + Start rolling acceleration!
    scheduleTimer(() => {
      if (_screenMode !== 'play') return;
      TrainSfx.whistle();
      _departTimer = 1;
      spawnCelebrationStars(-4, 2.2, -1.2);
      spawnCelebrationStars(2, 2.2, -1.2);
      showTrainBanner('🌟 تووووت! انطلق قطار القرآن في رحلة النور!', true);
    }, 820);

    // 3. Complete departure into Win Celebration Screen
    scheduleTimer(() => {
      if (_screenMode !== 'play') return;
      _phase = 'departed';
      stopBgMusic();
      TrainSfx.winFanfare();
      _screenMode = 'win';
      render();
      pushRemoteSnapshot('train-win');
    }, 4300);
  }

  async function startNewRound() {
    if (isStudentControlBlocked()) return;
    clearRoundTimers();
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
    _doorsOpenCurrent = 1;
    _doorsOpenTarget = 1;
    _screenMode = 'play';
    _previewOpen = false;

    render();
    TrainSfx.stationReady();
    TrainSfx.doorOpen();
    if (_cfg.musicEnabled) startBgMusic();
    speakTargetAyah();
    pushRemoteSnapshot('train-start');
  }

  /* =========================================================
     UI Rendering: Teacher Setup / Live 3D Play / Celebration Win
  ========================================================= */
  function renderSetupView(mount) {
    dispose3DScene();
    ensureQuranReady().catch(() => {});

    const surahs = getSurahListMeta();
    const maxAyah = getSurahAyahMax(_cfg.surahNum);
    if (_cfg.fromAyah > maxAyah) _cfg.fromAyah = 1;
    if (_cfg.toAyah > maxAyah) _cfg.toAyah = maxAyah;
    if (_cfg.toAyah < _cfg.fromAyah) _cfg.toAyah = _cfg.fromAyah;
    const rangeLen = Math.max(1, _cfg.toAyah - _cfg.fromAyah + 1);
    const activeCount = Math.min(_cfg.passengerCount, rangeLen);
    const reciters = RECITERS_BY_RIWAYA[_cfg.riwaya] || RECITERS_BY_RIWAYA.hafs;
    const stuMode = isRemoteStudent();

    mount.innerHTML = `
      <div class="lcl-root qt-root" dir="rtl">
        <div class="lcl-header">
          <div>
            <h2 class="lcl-title">🚂 قطار الآيات — رحلة الاستماع 3D</h2>
            <p class="lcl-subtitle">محطة قطار ثلاثية الأبعاد تفاعلية لمراجعة الآيات القرآنية بالاستماع النقي والترتيب، بتصميم القطار الكرتوني والأطفال ثلاثي الأبعاد</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="qt-setup-preview-btn" class="lcl-small-btn" style="background:#e0f2fe;border-color:#0ea5e9;color:#0369a1;font-weight:900;">
              ${_previewOpen ? '🔽 إخفاء معاينة 3D' : '👁️ معاينة القطار والمحطة 3D'}
            </button>
            <button type="button" id="qt-setup-sound-btn" class="lcl-small-btn">
              ${_cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 الصوت مكتوم'}
            </button>
            <button type="button" id="qt-setup-reset-btn" class="lcl-small-btn">🔄 إعادة ضبط</button>
          </div>
        </div>

        <!-- لوحة المعاينة الحية ثلاثية الأبعاد قبل البدء -->
        <div id="qt-preview-stage-wrap" class="qt-preview-box ${_previewOpen ? '' : 'hidden'}">
          <div class="qt-preview-head">
            <strong>🎬 معاينة حية للمحطة والقطار والشخصيات 3D قبل البدء</strong>
            <span>يتحدث القطار والشخصيات فوراً حسب اختياراتكِ أدناه</span>
          </div>
          <canvas id="qt-preview-canvas"></canvas>
        </div>

        <div class="lcl-setup-card qt-setup-card">
          <!-- اختيار وضع اللعب (الاثنان المطلوبان) -->
          <div class="lcl-field">
            <label class="lcl-label">🎯 اختر وضع اللعبة:</label>
            <div class="qt-mode-grid">
              <button type="button" class="qt-mode-card ${_cfg.gameMode === 'order' ? 'is-active' : ''}" data-qt-mode="order">
                <strong>🚂 وضع ترتيب الآيات (بالتسلسل)</strong>
                <span>يركب المسافرون القطار بالترتيب الصحيح للآيات من البداية إلى النهاية</span>
              </button>
              <button type="button" class="qt-mode-card ${_cfg.gameMode === 'random' ? 'is-active' : ''}" data-qt-mode="random">
                <strong>🎲 وضع الاستماع العشوائي</strong>
                <span>يسمع الطالب آية عشوائية من النطاق المحدد ويختار المسافر المطابق لها</span>
              </button>
            </div>
          </div>

          <!-- اختيار السورة ونطاق الآيات وعدد المشاركين -->
          <div class="lcl-setup-row">
            <div class="lcl-field">
              <label class="lcl-label" for="qt-surah-select">📖 السورة القرآنية:</label>
              <select id="qt-surah-select" class="lcl-select">
                ${surahs.map((s) => `<option value="${s.number}" ${Number(s.number) === _cfg.surahNum ? 'selected' : ''}>${s.number}. ${esc(s.name)} (${s.ayahCount} آية)</option>`).join('')}
              </select>
            </div>
            <div class="lcl-field">
              <label class="lcl-label" for="qt-from-ayah">من الآية رقم:</label>
              <input id="qt-from-ayah" type="number" min="1" max="${maxAyah}" value="${_cfg.fromAyah}" class="lcl-num-input" />
            </div>
            <div class="lcl-field">
              <label class="lcl-label" for="qt-to-ayah">إلى الآية رقم (الحد الأقصى ${maxAyah}):</label>
              <input id="qt-to-ayah" type="number" min="${_cfg.fromAyah}" max="${maxAyah}" value="${_cfg.toAyah}" class="lcl-num-input" />
            </div>
            <div class="lcl-field">
              <span class="lcl-label">👥 عدد الأشخاص على الرصيف:</span>
              <div id="qt-auto-pass-badge" class="lcl-num-input" style="background:#fdf2f8;border-color:#f9a8d4;color:#831843;display:flex;align-items:center;justify-content:center;">
                ${activeCount} مسافر (مطابق تماماً لعدد الآيات: ${rangeLen})
              </div>
            </div>
          </div>

          <div class="qt-info-strip">
            📌 عدد الأشخاص على الرصيف يتحدد تلقائياً حسب الآيات المختارة: <strong>من الآية ${_cfg.fromAyah} إلى ${_cfg.toAyah} = ${activeCount} مسافر</strong>${rangeLen > 20 ? ' (الحد الأقصى 20 مسافراً في الجولة الواحدة)' : ''} دون كشف نص الإجابة قبل الاختيار.
          </div>

          <!-- اختيار الرواية والقارئ + موسيقى خلفية اختيارية -->
          <div class="lcl-setup-row">
            <div class="lcl-field">
              <label class="lcl-label" for="qt-riwaya-select">📜 رواية التلاوة المعتمدة:</label>
              <select id="qt-riwaya-select" class="lcl-select">
                ${RIWAYAT_LIST.map((r) => `<option value="${r.id}" ${r.id === _cfg.riwaya ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
              </select>
            </div>
            <div class="lcl-field">
              <label class="lcl-label" for="qt-reciter-select">🎙️ القارئ (تلاوة موثقة آية بآية):</label>
              <select id="qt-reciter-select" class="lcl-select">
                ${reciters.map((r) => `<option value="${esc(r.key)}" ${r.key === _cfg.reciterKey ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
              </select>
            </div>
            <div class="lcl-field">
              <label class="lcl-label">🎵 خيار الموسيقى الخلفية اللطيفة:</label>
              <button type="button" id="qt-setup-music-btn" class="lcl-small-btn" style="padding:10px 14px;text-align:center;">
                ${_cfg.musicEnabled ? '🎵 موسيقى المحطة الخلفية: مفعّلة' : '🔕 موسيقى المحطة الخلفية: متوقفة'}
              </button>
            </div>
          </div>

          <!-- اختيار تصميم القطار ثلاثي الأبعاد -->
          <div class="lcl-field">
            <label class="lcl-label">🚆 اختيار تصميم القطار والعربات 3D:</label>
            <div class="qt-cards-grid">
              ${Object.values(TRAIN_DESIGNS).map((td) => `
                <button type="button" class="qt-design-card ${_cfg.trainDesign === td.id ? 'is-active' : ''}" data-qt-train="${td.id}">
                  <div class="qt-design-thumb">
                    ${td.previewImg
                      ? `<img src="${td.previewImg}" alt="${esc(td.name)}" style="height:44px;width:44px;object-fit:cover;border-radius:10px;" />`
                      : `<span class="qt-swatch-dots"><i style="background:#${td.boiler.toString(16).padStart(6,'0')}"></i><i style="background:#${td.cab.toString(16).padStart(6,'0')}"></i><i style="background:#${td.roof.toString(16).padStart(6,'0')}"></i></span>`}
                  </div>
                  <div>
                    <strong>${esc(td.name)}</strong>
                    <span>${esc(td.desc)}</span>
                  </div>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- اختيار شكل الأشخاص الواقفين على الرصيف -->
          <div class="lcl-field">
            <label class="lcl-label">👧👦 اختيار شكل الشخصيات الكرتونية على الرصيف:</label>
            <div class="qt-cards-grid">
              ${Object.values(CHAR_STYLES).map((cs) => `
                <button type="button" class="qt-design-card ${_cfg.charStyle === cs.id ? 'is-active' : ''}" data-qt-char="${cs.id}">
                  <div class="qt-design-thumb">
                    ${cs.previewImg
                      ? `<img src="${cs.previewImg}" alt="${esc(cs.name)}" style="height:46px;width:46px;object-fit:cover;object-position:top;border-radius:10px;" />`
                      : `<span style="font-size:1.7rem;">${cs.id === 'academy' ? '🧕🧢' : '🎒👒'}</span>`}
                  </div>
                  <div>
                    <strong>${esc(cs.name)}</strong>
                    <span>${esc(cs.desc)}</span>
                  </div>
                </button>
              `).join('')}
            </div>
          </div>

          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;padding-top:6px;">
            <button type="button" id="qt-start-btn" class="btn-3d" style="padding:14px 36px;font-size:1.15rem;background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 7px 0 #9d174d;color:#fff;">
              ${stuMode ? '🚂 ابدأ رحلة قطار الآيات!' : '🚂 ابدأ لعبة قطار الآيات 3D'}
            </button>
          </div>
        </div>
        ${remoteLockHtml()}
      </div>
    `;

    const commitCfg = (renderAgain) => {
      _cfg = sanitizeCfg(_cfg);
      saveCfg(_cfg);
      if (renderAgain) {
        renderSetupView(mount);
      } else if (_previewOpen && _scene3d) {
        buildRoundFromCfg();
        buildTrainAndPassengers3D(_scene3d.T, _scene3d.scene);
      }
      if (!stuMode) pushRemoteSnapshot('train-cfg-update');
    };

    document.getElementById('qt-setup-sound-btn').onclick = () => {
      _cfg.soundEnabled = !_cfg.soundEnabled;
      saveCfg(_cfg);
      if (global.RNStorage) {
        const st = global.RNStorage.getState();
        if (st && st.settings) {
          st.settings.soundEnabled = _cfg.soundEnabled;
          global.RNStorage.saveState();
        }
      }
      if (global.RNApp && typeof global.RNApp.refreshTopBar === 'function') global.RNApp.refreshTopBar();
      renderSetupView(mount);
    };

    document.getElementById('qt-setup-music-btn').onclick = () => {
      _cfg.musicEnabled = !_cfg.musicEnabled;
      commitCfg(true);
    };

    document.getElementById('qt-setup-reset-btn').onclick = () => {
      _cfg = getDefaultCfg();
      commitCfg(true);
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
    mount.querySelectorAll('[data-qt-train]').forEach((btn) => {
      btn.onclick = () => { _cfg.trainDesign = btn.dataset.qtTrain; commitCfg(true); };
    });
    mount.querySelectorAll('[data-qt-char]').forEach((btn) => {
      btn.onclick = () => { _cfg.charStyle = btn.dataset.qtChar; commitCfg(true); };
    });

    document.getElementById('qt-surah-select').onchange = (e) => {
      _cfg.surahNum = Number(e.target.value) || 1;
      const mx = getSurahAyahMax(_cfg.surahNum);
      _cfg.fromAyah = 1;
      _cfg.toAyah = Math.min(mx, Math.max(4, Math.min(mx, 7)));
      commitCfg(true);
    };

    document.getElementById('qt-from-ayah').onchange = (e) => {
      _cfg.fromAyah = Number(e.target.value) || 1;
      commitCfg(true);
    };

    document.getElementById('qt-to-ayah').onchange = (e) => {
      _cfg.toAyah = Number(e.target.value) || _cfg.fromAyah;
      commitCfg(true);
    };

    document.getElementById('qt-riwaya-select').onchange = (e) => {
      _cfg.riwaya = e.target.value;
      const list = RECITERS_BY_RIWAYA[_cfg.riwaya] || RECITERS_BY_RIWAYA.hafs;
      _cfg.reciterKey = list[0].key;
      commitCfg(true);
    };

    document.getElementById('qt-reciter-select').onchange = (e) => {
      _cfg.reciterKey = e.target.value;
      commitCfg(true);
    };

    document.getElementById('qt-start-btn').onclick = startNewRound;

    if (_previewOpen) {
      buildRoundFromCfg();
      global.requestAnimationFrame(() => init3DScene('qt-preview-canvas', true));
    }
  }

  function renderPlayView(mount) {
    const surahs = getSurahListMeta();
    const sMeta = surahs.find((m) => Number(m.number) === _cfg.surahNum) || { name: `سورة ${_cfg.surahNum}` };
    const recObj = getSelectedReciterObj();
    const totalQ = Math.max(1, _targetQueue.length);

    mount.innerHTML = `
      <div class="lcl-root qt-root" dir="rtl">
        <div class="lcl-header">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <button type="button" id="qt-back-setup-btn" class="lcl-small-btn">⚙️ إعدادات المعلم</button>
            <h2 class="lcl-title" style="font-size:1.22rem;">🚂 قطار الآيات 3D — ${esc(sMeta.name)} (${_cfg.gameMode === 'order' ? 'وضع الترتيب' : 'استماع عشوائي'})</h2>
          </div>
          <div class="lcl-hud-stats">
            <span id="qt-hud-step" class="lcl-stat-badge">الآية ${Math.min(_stepIdx + 1, totalQ)} من ${totalQ}</span>
            <span id="qt-hud-pts" class="lcl-stat-badge lcl-stat-badge--gold">🏆 النقاط: ${_points}</span>
            <span id="qt-hud-ok" class="lcl-stat-badge lcl-stat-badge--ok">✅ الصحيحة: ${_correctCount}</span>
            <span id="qt-hud-err" class="lcl-stat-badge lcl-stat-badge--err">❌ الخاطئة: ${_wrongCount}</span>
            <button type="button" id="qt-live-music-btn" class="lcl-small-btn">${_cfg.musicEnabled ? '🎵 موسيقى: مفعل' : '🔕 موسيقى: صامت'}</button>
            <button type="button" id="qt-live-sound-btn" class="lcl-small-btn">${_cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 كتم الصوت'}</button>
          </div>
        </div>

        <div class="lcl-progress-outer" role="progressbar" aria-valuemin="0" aria-valuemax="${totalQ}" aria-valuenow="${_correctCount}">
          <div id="qt-progress-fill" class="lcl-progress-fill" style="width:${Math.round((_passengers.filter((p) => p.boarded).length / totalQ) * 100)}%;"></div>
        </div>

        <!-- مشهد محطة القطار ثلاثي الأبعاد -->
        <div class="qt-scene-box">
          <div class="lcl-prompt-float qt-prompt-float">
            <button type="button" id="qt-hear-target-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 4px 0 #9d174d;color:#fff;font-size:1rem;">
              🔊 استمع للآية المطلوبة
            </button>
            <span style="font-weight:900;color:#831843;font-size:0.9rem;">
              ${_cfg.gameMode === 'order' ? 'اضغط على الراكب الصحيح ليركب القطار بالترتيب!' : 'استمع لكل راكب واختر المطابق للآية!'}
            </span>
          </div>

          <canvas id="qt-3d-canvas"></canvas>

          <!-- أزرار صوت عائمة متزامنة ثلاثياً فوق رأس كل مسافر -->
          <div id="qt-3d-bubbles" class="qt-3d-bubbles-layer" aria-hidden="false">
            ${_passengers.map((p, idx) => `
              <button type="button" class="qt-3d-bubble ${p.boarded ? 'hidden' : ''}" data-qt-bubble="${idx}" title="استمع لصوت المسافر ${idx + 1}">
                🔊 ${idx + 1}
              </button>
            `).join('')}
          </div>

          <div id="qt-feedback-banner" class="qt-feedback-banner hidden"></div>
        </div>

        <!-- شريط حالة التلاوة الحية -->
        <div id="qt-audio-status" class="qt-audio-status-bar">
          🎙️ القارئ: ${esc(recObj.name)} — جاهز للتشغيل
        </div>

        <!-- بطاقات المسافرين على الرصيف (بدون كشف نص الآية قبل الاختيار) -->
        <div class="qt-passengers-tray" role="group" aria-label="المسافرون الواقفون على الرصيف">
          ${_passengers.map((p, idx) => `
            <div class="qt-pass-card ${p.boarded ? 'is-boarded' : ''}" data-qt-pcard="${idx}" style="border-top-color:#${p.appearance.shirt.toString(16).padStart(6, '0')};">
              <div class="qt-pass-card-top">
                <span class="qt-pass-num">مسافر ${idx + 1}</span>
                <button type="button" class="qt-pass-listen-btn" data-qt-spk="${idx}" ${p.boarded ? 'disabled' : ''}>
                  🔊 اسمع
                </button>
              </div>
              <button type="button" class="qt-pass-pick-btn" data-qt-pick="${idx}" ${p.boarded ? 'disabled' : ''}>
                ${p.boarded ? '🚂 راكب في القطار' : '🙋 اختر للركوب'}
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
      dispose3DScene();
      _screenMode = 'setup';
      render();
      pushRemoteSnapshot('train-setup');
    };

    document.getElementById('qt-live-sound-btn').onclick = () => {
      _cfg.soundEnabled = !_cfg.soundEnabled;
      saveCfg(_cfg);
      if (!_cfg.soundEnabled) stopAyahAudio();
      document.getElementById('qt-live-sound-btn').textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 كتم الصوت';
    };

    document.getElementById('qt-live-music-btn').onclick = () => {
      _cfg.musicEnabled = !_cfg.musicEnabled;
      saveCfg(_cfg);
      document.getElementById('qt-live-music-btn').textContent = _cfg.musicEnabled ? '🎵 موسيقى: مفعل' : '🔕 موسيقى: صامت';
      if (_cfg.musicEnabled) startBgMusic();
      else stopBgMusic();
    };

    document.getElementById('qt-hear-target-btn').onclick = () => {
      if (isStudentControlBlocked()) return;
      if (isRemoteStudent() && global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('TRAIN_SPEAK_TARGET', {});
      }
      speakTargetAyah();
    };

    mount.querySelectorAll('[data-qt-bubble]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        previewPassengerAyah(Number(btn.dataset.qtBubble));
      };
    });
    mount.querySelectorAll('[data-qt-spk]').forEach((btn) => {
      btn.onclick = () => previewPassengerAyah(Number(btn.dataset.qtSpk));
    });
    mount.querySelectorAll('[data-qt-pick]').forEach((btn) => {
      btn.onclick = () => handlePassengerPick(Number(btn.dataset.qtPick));
    });

    global.requestAnimationFrame(() => init3DScene('qt-3d-canvas', false));
  }

  function renderWinView(mount) {
    dispose3DScene();
    const totalAttempts = Math.max(1, _correctCount + _wrongCount);
    const accPct = Math.round((_correctCount / totalAttempts) * 100);
    const child = global.RNProfiles && typeof global.RNProfiles.getActiveChild === 'function'
      ? global.RNProfiles.getActiveChild()
      : null;
    const studentName = (child && child.nickname) ? child.nickname : 'بطل القرآن';
    const rankLabel = accPct >= 90 ? '🌟 نجم الاستماع الماسي' : accPct >= 70 ? '🏅 بطل التلاوة المتقن' : '✨ قارئ متميز على الطريق';
    const sMeta = getSurahListMeta().find((m) => Number(m.number) === _cfg.surahNum);

    mount.innerHTML = `
      <div class="lcl-root qt-root" dir="rtl">
        <div class="lcl-win-card qt-win-card">
          <div class="lcl-win-car-stage">
            <span>✨</span>
            <img src="assets/images/train-full-ref.jpg?v=20270101h" alt="قطار الآيات" style="height:96px;width:auto;object-fit:contain;border-radius:20px;border:3px solid #fbbf24;background:#fff;padding:4px;box-shadow:0 10px 22px rgba(219,29,116,0.22);" />
            <span>🚂 🌟</span>
          </div>
          <h2 style="margin:0;color:#831843;font-size:1.85rem;font-weight:900;">أحسنت يا بطل القرآن! 🌟</h2>
          <p style="margin:0;color:#0369a1;font-size:1.08rem;font-weight:900;">
            الطالب المبدع: <strong>${esc(studentName)}</strong> — أتمّ رحلة ${esc(sMeta ? sMeta.name : '')} (من آية ${_cfg.fromAyah} إلى ${_cfg.toAyah})
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
            <span class="lcl-stat-badge lcl-stat-badge--gold">🏆 النقاط: ${_points}</span>
            <span class="lcl-stat-badge lcl-stat-badge--ok">⭐ الإجابات الصحيحة: ${_correctCount}</span>
            <span class="lcl-stat-badge">🎯 مستوى الإنجاز: ${rankLabel} (${accPct}%)</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:8px;">
            <button type="button" id="qt-win-again" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
              🚂 تشغيل مرة أخرى
            </button>
            <button type="button" id="qt-win-setup" class="btn-3d btn-sm btn-3d--sky">
              ⚙️ إعدادات المعلم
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
     Remote Lock Helpers & AyatGamesRemote Two-Way Sync
  ========================================================= */
  function remoteLockHtml() {
    if (!isRemoteStudent()) return '';
    return `
      <div id="lcl-remote-lock-overlay" class="lcl-remote-lock-overlay hidden" role="dialog" aria-live="polite">
        <div class="lcl-remote-lock-card">
          <div id="lcl-remote-lock-icon" class="lcl-remote-lock-icon">⏳</div>
          <h3 id="lcl-remote-lock-title">في انتظار سماح المعلمة بالتحكم...</h3>
          <p id="lcl-remote-lock-desc">سيتم فتح اللعبة تلقائياً على هذا الرابط فور سماح المعلمة بتفعيل الريموت.</p>
          <div class="lcl-remote-lock-pulse">🔄 نفس الرابط الثابت يعمل تلقائياً</div>
        </div>
      </div>
    `;
  }

  function updateStudentLockOverlay() {
    if (!isRemoteStudent() || !global.AyatGamesRemote) return;
    const st = global.AyatGamesRemote.getStatus();
    const root = document.querySelector(`#${_mountId} .lcl-root`);
    const ov = document.getElementById('lcl-remote-lock-overlay');
    const blocked = !st.enabled;
    if (root) root.classList.toggle('is-remote-locked', blocked);
    if (ov) ov.classList.toggle('hidden', !blocked);
    if (blocked) stopAyahAudio();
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
      if (s.actionTag === 'train-next-step' && msg.enabled) speakTargetAyah();
    }
    updateStudentLockOverlay();
  }

  function applyRemoteCommand(cmd) {
    if (!cmd || !cmd.type || isRemoteStudent()) return;
    if (!global.AyatGamesRemote || !global.AyatGamesRemote.isEnabled()) return;
    const p = cmd.payload || {};
    if (cmd.type === 'TRAIN_PICK_PASSENGER') {
      handlePassengerPick(Number(p.passengerIdx));
    } else if (cmd.type === 'TRAIN_PREVIEW_PASSENGER') {
      previewPassengerAyah(Number(p.idx));
    } else if (cmd.type === 'TRAIN_SPEAK_TARGET') {
      speakTargetAyah();
    } else if (cmd.type === 'TRAIN_START_ROUND') {
      if (p.cfg) {
        _cfg = sanitizeCfg(p.cfg);
        saveCfg(_cfg);
      }
      startNewRound();
    } else if (cmd.type === 'TRAIN_OPEN_SETUP') {
      clearRoundTimers();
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
    if (!enabled) stopAyahAudio();
    const liveBtn = document.getElementById('qt-live-sound-btn');
    if (liveBtn) liveBtn.textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 كتم الصوت';
    const setupBtn = document.getElementById('qt-setup-sound-btn');
    if (setupBtn) setupBtn.textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 الصوت مكتوم';
  });

  const api = {
    mountInGamesSection,
    dispose: dispose3DScene,
    startNewRound,
    previewPassengerAyah,
    handlePassengerPick,
    speakTargetAyah,
    pushRemoteSnapshot,
    getStateSnapshot() {
      return {
        gameName: 'quran-train-3d',
        mode: _screenMode,
        phase: _phase,
        cfg: { ..._cfg },
        stepIdx: _stepIdx,
        totalSteps: _targetQueue.length,
        points: _points,
        correctCount: _correctCount,
        wrongCount: _wrongCount,
        currentTargetAyah: currentTargetAyahNum(),
        targetQueue: _targetQueue.slice(),
        passengers: _passengers.map((p) => ({
          idx: p.idx,
          ayahNumber: p.ayahNumber,
          boarded: p.boarded,
          carriageIdx: p.carriageIdx
        })),
        carriageCount: _carriages.length,
        hasLocomotive: Boolean(_locoObj),
        wheelCount: _wheelGroups.length,
        smokeCount: _smokePuffs.length,
        doorsOpenFrac: _doorsOpenCurrent,
        trainX: _trainX,
        trainVel: _trainVel,
        facingDirection: 'right',
        departureDirection: 'right',
        locoWorldX: _locoObj ? _locoObj.root.position.x + _trainX : 0,
        firstCarriageWorldX: _carriages[0] ? _carriages[0].group.position.x + _trainX : 0,
        ayahPlayCount: _ayahPlayCount,
        sfxPlayCount: _sfxPlayCount,
        lastAudioMeta: { ..._lastAudioMeta }
      };
    }
  };

  global.AyatQuranTrainGame = api;
})(window);
