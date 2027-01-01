/**
 * Interactive 3D Educational Game: مغامرة سيارة الحروف 3D (Letters Car Adventure 3D)
 * Hosted inside #screen-games (قسم الألعاب 🎮)
 *
 * Features:
 * - True Three.js 3D Cartoon Street Scene: moving road dashes, green lawns, flowers,
 *   scrolling green trees, floating white clouds, glowing sun, cute 3D pink cartoon car
 *   with spinning 3D wheels & cheerful driver, steering & driving underneath 3 wide 3D road gates!
 * - Dedicated verified clear Arabic phonetic MP3s for every letter across all 7 forms
 *   (Fatha, Kasra, Damma, Sukoon, Tanween Fath/Kasr/Damm) with Web Audio clarity boost (zero TTS freeze!)
 * - 4 Pedagogical Levels:
 *   1. المستوى الأول: الحروف المتشابهة في السهولة (بصوت الفتحة)
 *   2. المستوى الثاني: جميع الحروف العربية (28 حرفاً كاملة بالصوت الصحيح)
 *   3. المستوى الثالث: الحروف بالحركات (الفتحة والضمة والكسرة)
 *   4. المستوى الرابع: السكون والتنوين
 * - Teacher Settings with Noor Al-Bayan letter groups & custom letter picking
 * - 100% Arabic RTL interface, mouse & touch responsive
 */
(function (global) {
  'use strict';

  const LS_CFG_KEY = 'ayat_car_letters_3d_cfg_v2';
  const AUDIO_BASE = 'assets/audio/letters/';
  const AUDIO_VER = '?v=20261231c';

  // Ordered in standard Arabic Hijai order for UI; `audioId` maps explicitly to the verified human MP3s.
  const ARABIC_LETTERS = [
    { ch: 'أ',  audioId: '01', family: 'abt',  sType: 'stop',  fatha: 'أَ',  kasra: 'إِ',  damma: 'أُ',  sukun: 'أَءْ', tanF: 'أً',   tanK: 'أٍ',  tanD: 'أٌ' },
    { ch: 'ب',  audioId: '02', family: 'abt',  sType: 'stop',  fatha: 'بَ',  kasra: 'بِ',  damma: 'بُ',  sukun: 'أَبْ', tanF: 'بًا',  tanK: 'بٍ',  tanD: 'بٌ' },
    { ch: 'ت',  audioId: '03', family: 'abt',  sType: 'stop',  fatha: 'تَ',  kasra: 'تِ',  damma: 'تُ',  sukun: 'أَتْ', tanF: 'تًا',  tanK: 'تٍ',  tanD: 'تٌ' },
    { ch: 'ث',  audioId: '04', family: 'abt',  sType: 'fric',  fatha: 'ثَ',  kasra: 'ثِ',  damma: 'ثُ',  sukun: 'أَثْ', tanF: 'ثًا',  tanK: 'ثٍ',  tanD: 'ثٌ' },
    { ch: 'ج',  audioId: '05', family: 'jhx',  sType: 'stop',  fatha: 'جَ',  kasra: 'جِ',  damma: 'جُ',  sukun: 'أَجْ', tanF: 'جًا',  tanK: 'جٍ',  tanD: 'جٌ' },
    { ch: 'ح',  audioId: '06', family: 'jhx',  sType: 'fric',  fatha: 'حَ',  kasra: 'حِ',  damma: 'حُ',  sukun: 'أَحْ', tanF: 'حًا',  tanK: 'حٍ',  tanD: 'حٌ' },
    { ch: 'خ',  audioId: '07', family: 'jhx',  sType: 'fric',  fatha: 'خَ',  kasra: 'خِ',  damma: 'خُ',  sukun: 'أَخْ', tanF: 'خًا',  tanK: 'خٍ',  tanD: 'خٌ' },
    { ch: 'د',  audioId: '08', family: 'drz',  sType: 'stop',  fatha: 'دَ',  kasra: 'دِ',  damma: 'دُ',  sukun: 'أَدْ', tanF: 'دًا',  tanK: 'دٍ',  tanD: 'دٌ' },
    { ch: 'ذ',  audioId: '09', family: 'drz',  sType: 'fric',  fatha: 'ذَ',  kasra: 'ذِ',  damma: 'ذُ',  sukun: 'أَذْ', tanF: 'ذًا',  tanK: 'ذٍ',  tanD: 'ذٌ' },
    { ch: 'ر',  audioId: '10', family: 'drz',  sType: 'liq',   fatha: 'رَ',  kasra: 'رِ',  damma: 'رُ',  sukun: 'أَرْ', tanF: 'رًا',  tanK: 'رٍ',  tanD: 'رٌ' },
    { ch: 'ز',  audioId: '11', family: 'drz',  sType: 'fric',  fatha: 'زَ',  kasra: 'زِ',  damma: 'زُ',  sukun: 'أَزْ', tanF: 'زًا',  tanK: 'زٍ',  tanD: 'زٌ' },
    { ch: 'س',  audioId: '12', family: 'ssp',  sType: 'fric',  fatha: 'سَ',  kasra: 'سِ',  damma: 'سُ',  sukun: 'أَسْ', tanF: 'سًا',  tanK: 'سٍ',  tanD: 'سٌ' },
    { ch: 'ش',  audioId: '13', family: 'ssp',  sType: 'fric',  fatha: 'شَ',  kasra: 'شِ',  damma: 'شُ',  sukun: 'أَشْ', tanF: 'شًا',  tanK: 'شٍ',  tanD: 'شٌ' },
    { ch: 'ص',  audioId: '14', family: 'ssp',  sType: 'fric',  fatha: 'صَ',  kasra: 'صِ',  damma: 'صُ',  sukun: 'أَصْ', tanF: 'صًا',  tanK: 'صٍ',  tanD: 'صٌ' },
    { ch: 'ض',  audioId: '15', family: 'ssp',  sType: 'stop',  fatha: 'ضَ',  kasra: 'ضِ',  damma: 'ضُ',  sukun: 'أَضْ', tanF: 'ضًا',  tanK: 'ضٍ',  tanD: 'ضٌ' },
    { ch: 'ط',  audioId: '16', family: 'tzag', sType: 'stop',  fatha: 'طَ',  kasra: 'طِ',  damma: 'طُ',  sukun: 'أَطْ', tanF: 'طًا',  tanK: 'طٍ',  tanD: 'طٌ' },
    { ch: 'ظ',  audioId: '17', family: 'tzag', sType: 'fric',  fatha: 'ظَ',  kasra: 'ظِ',  damma: 'ظُ',  sukun: 'أَظْ', tanF: 'ظًا',  tanK: 'ظٍ',  tanD: 'ظٌ' },
    { ch: 'ع',  audioId: '18', family: 'tzag', sType: 'fric',  fatha: 'عَ',  kasra: 'عِ',  damma: 'عُ',  sukun: 'أَعْ', tanF: 'عًا',  tanK: 'عٍ',  tanD: 'عٌ' },
    { ch: 'غ',  audioId: '19', family: 'tzag', sType: 'fric',  fatha: 'غَ',  kasra: 'غِ',  damma: 'غُ',  sukun: 'أَغْ', tanF: 'غًا',  tanK: 'غٍ',  tanD: 'غٌ' },
    { ch: 'ف',  audioId: '20', family: 'fqkl', sType: 'fric',  fatha: 'فَ',  kasra: 'فِ',  damma: 'فُ',  sukun: 'أَفْ', tanF: 'فًا',  tanK: 'فٍ',  tanD: 'فٌ' },
    { ch: 'ق',  audioId: '21', family: 'fqkl', sType: 'stop',  fatha: 'قَ',  kasra: 'قِ',  damma: 'قُ',  sukun: 'أَقْ', tanF: 'قًا',  tanK: 'قٍ',  tanD: 'قٌ' },
    { ch: 'ك',  audioId: '22', family: 'fqkl', sType: 'stop',  fatha: 'كَ',  kasra: 'كِ',  damma: 'كُ',  sukun: 'أَكْ', tanF: 'كًا',  tanK: 'كٍ',  tanD: 'كٌ' },
    { ch: 'ل',  audioId: '23', family: 'fqkl', sType: 'liq',   fatha: 'لَ',  kasra: 'لِ',  damma: 'لُ',  sukun: 'أَلْ', tanF: 'لًا',  tanK: 'لٍ',  tanD: 'لٌ' },
    { ch: 'م',  audioId: '24', family: 'mnhw', sType: 'nasal', fatha: 'مَ',  kasra: 'مِ',  damma: 'مُ',  sukun: 'أَمْ', tanF: 'مًا',  tanK: 'مٍ',  tanD: 'مٌ' },
    { ch: 'ن',  audioId: '25', family: 'mnhw', sType: 'nasal', fatha: 'نَ',  kasra: 'نِ',  damma: 'نُ',  sukun: 'أَنْ', tanF: 'نًا',  tanK: 'نٍ',  tanD: 'نٌ' },
    { ch: 'هـ', audioId: '27', family: 'mnhw', sType: 'fric',  fatha: 'هَـ', kasra: 'هِـ', damma: 'هُـ', sukun: 'أَهْ', tanF: 'هًا',  tanK: 'هٍ',  tanD: 'هٌ' },
    { ch: 'و',  audioId: '26', family: 'mnhw', sType: 'glide', fatha: 'وَ',  kasra: 'وِ',  damma: 'وُ',  sukun: 'أَوْ', tanF: 'وًا',  tanK: 'وٍ',  tanD: 'وٌ' },
    { ch: 'ي',  audioId: '28', family: 'mnhw', sType: 'glide', fatha: 'يَ',  kasra: 'يِ',  damma: 'يُ',  sukun: 'أَيْ', tanF: 'يًا',  tanK: 'يٍ',  tanD: 'يٌ' }
  ];

  const LETTER_MAP = new Map(ARABIC_LETTERS.map((l) => [l.ch, l]));

  const LEVEL_DEFS = [
    { id: 'level1', label: 'المستوى 1: الحروف المتشابهة في السهولة', short: 'المتشابهات (ب ت ث / ج ح خ...)', hint: 'بصوت الفتحة الواضح' },
    { id: 'level2', label: 'المستوى 2: جميع الحروف العربية (28 حرفاً)', short: 'كل حروف الهجاء بالصوت الصحيح', hint: 'جميع الحروف المختارة' },
    { id: 'level3', label: 'المستوى 3: الحروف بالحركات (فتح • ضم • كسر)', short: 'الفتحة والضمة والكسرة', hint: 'تمييز الحركات الثلاث' },
    { id: 'level4', label: 'المستوى 4: السكون والتنوين', short: 'المقطع الساكن والتنوين بأنواعه', hint: 'السكون (ـْ) والتنوين (ـً ـٍ ـٌ)' }
  ];

  const NOOR_GROUPS = [
    { id: 'all',  label: 'تحديد الكل (28)', chars: ARABIC_LETTERS.map((x) => x.ch) },
    { id: 'abt',  label: 'أ ب ت ث', chars: ['أ', 'ب', 'ت', 'ث'] },
    { id: 'jhx',  label: 'ج ح خ', chars: ['ج', 'ح', 'خ'] },
    { id: 'drz',  label: 'د ذ ر ز', chars: ['د', 'ذ', 'ر', 'ز'] },
    { id: 'ssp',  label: 'س ش ص ض', chars: ['س', 'ش', 'ص', 'ض'] },
    { id: 'tzag', label: 'ط ظ ع غ', chars: ['ط', 'ظ', 'ع', 'غ'] },
    { id: 'fqkl', label: 'ف ق ك ل', chars: ['ف', 'ق', 'ك', 'ل'] },
    { id: 'mnhw', label: 'م ن هـ و ي', chars: ['م', 'ن', 'هـ', 'و', 'ي'] }
  ];

  // Rightmost gate (+3.7), Center (0), Leftmost (-3.7) matching RTL 3-column choices row!
  const LANE_X = [3.7, 0, -3.7];
  const GATE_THEMES = [
    { hex: '#FF3D94', btnBot: '#DB1D74', pillar: 0xFF3D94, top: 0xDB1D74 },
    { hex: '#0EA5E9', btnBot: '#0284C7', pillar: 0x0EA5E9, top: 0x0284C7 },
    { hex: '#F59E0B', btnBot: '#D97706', pillar: 0xF59E0B, top: 0xD97706 }
  ];

  function loadCfg() {
    const def = {
      level: 'level1',
      questionCount: 8,
      soundEnabled: true,
      selectedLetters: ARABIC_LETTERS.map((x) => x.ch)
    };
    try {
      const globalSound = global.RNStorage ? global.RNStorage.getState().settings.soundEnabled !== false : true;
      const raw = global.localStorage.getItem(LS_CFG_KEY);
      if (!raw) {
        def.soundEnabled = globalSound;
        return def;
      }
      const parsed = JSON.parse(raw);
      const validSet = new Set(ARABIC_LETTERS.map((x) => x.ch));
      const cleanSel = Array.isArray(parsed.selectedLetters)
        ? parsed.selectedLetters.filter((ch) => validSet.has(ch))
        : [];
      return {
        level: LEVEL_DEFS.some((lv) => lv.id === parsed.level) ? parsed.level : 'level1',
        questionCount: Math.max(3, Math.min(56, Number(parsed.questionCount) || 8)),
        soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : globalSound,
        selectedLetters: cleanSel.length ? cleanSel : def.selectedLetters
      };
    } catch (_e) {
      return def;
    }
  }

  function saveCfg(cfg) {
    try {
      global.localStorage.setItem(LS_CFG_KEY, JSON.stringify(cfg));
    } catch (_e) {}
  }

  function syncSoundEnabled(nextVal) {
    _cfg.soundEnabled = Boolean(nextVal);
    saveCfg(_cfg);
    if (global.RNStorage) {
      const st = global.RNStorage.getState();
      if (st && st.settings) {
        st.settings.soundEnabled = _cfg.soundEnabled;
        global.RNStorage.saveState();
      }
    }
    if (global.RNApp && typeof global.RNApp.refreshTopBar === 'function') {
      global.RNApp.refreshTopBar();
    }
  }

  let _cfg = loadCfg();
  let _screenMode = 'setup'; // 'setup' | 'play' | 'win'
  let _mountId = 'lcl-game-host';
  let _roundId = 'r_init';
  let _stateSeq = 0;
  let _lastAppliedRoundId = '';
  let _lastAppliedSeq = 0;
  let _remoteBound = false;
  let _localAnimatedAnswer = null;
  let _bag = [];
  let _qIdx = 0;
  let _points = 0;
  let _correctCount = 0;
  let _wrongCount = 0;
  let _currentTarget = null;
  let _currentChoices = [];
  let _questionSolved = false;

  // 3D Car & Scenery State
  let _scene3d = null;
  let _rafId = 0;
  let _feedbackTimer = 0;
  let _gatesGroup = null;
  let _passedGatesGroup = null;
  let _passedGatesZ = 0;
  let _gateNodes = [];
  let _roadStripes = [];
  let _trees = [];
  let _treeTextureLoaded = false;
  let _flowers = [];
  let _clouds = [];
  let _carRig = null;
  let _carWheels = [];
  let _starsFx = [];
  let _carState = 'idle'; // 'idle' | 'driving' | 'approaching' | 'shaking'
  let _carLaneX = 0;
  let _carTargetX = 0;
  let _carZ = 2.6;
  let _carShakeT = 0;
  let _gatesZ = -5.2;
  let _gatesTargetZ = -5.2;
  let _driveSpeed = 0;
  let _speedMult = 1.0;

  // Audio Tracking & Decode Cache
  let _localCtx = null;
  let _audioOutNode = null;
  const _bufferCache = new Map();
  let _activeBufferSources = [];
  let _activeHtmlAudio = null;
  let _audioPlayCount = 0;
  let _playReqToken = 0;
  let _nextPromptTimer = 0;
  let _lastAudioInfo = { src: '', mode: 'none', form: '' };

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function isRemoteStudent() {
    return Boolean(global.AyatGamesRemote && global.AyatGamesRemote.isStudentMode());
  }

  function isStudentControlBlocked() {
    return Boolean(isRemoteStudent() && !global.AyatGamesRemote.isEnabled());
  }

  function pushRemoteSnapshot(actionTag, extra) {
    if (isRemoteStudent() || !global.AyatGamesRemote) return;
    _stateSeq += 1;
    global.AyatGamesRemote.publishState({
      roundId: _roundId,
      seq: _stateSeq,
      screenMode: _screenMode,
      cfg: {
        level: _cfg.level,
        questionCount: _cfg.questionCount,
        soundEnabled: _cfg.soundEnabled,
        selectedLetters: _cfg.selectedLetters.slice()
      },
      qIdx: _qIdx,
      points: _points,
      correctCount: _correctCount,
      wrongCount: _wrongCount,
      questionSolved: _questionSolved,
      currentTarget: _currentTarget ? { ..._currentTarget } : null,
      currentChoices: _currentChoices.map((c) => ({ ...c })),
      actionTag: actionTag || 'sync',
      actionMeta: extra || null
    });
  }

  function remoteLockHtml() {
    if (!isRemoteStudent()) return '';
    return `
      <div id="lcl-remote-lock-overlay" class="lcl-remote-lock-overlay hidden" role="dialog" aria-live="polite">
        <div class="lcl-remote-lock-card">
          <div id="lcl-remote-lock-icon" class="lcl-remote-lock-icon">⏳</div>
          <h3 id="lcl-remote-lock-title">في انتظار سماح المعلمة بالتحكم...</h3>
          <p id="lcl-remote-lock-desc">سيتم فتح اللعبة تلقائياً على هذا الرابط فور سماح المعلمة بتفعيل الريموت.</p>
          <div class="lcl-remote-lock-pulse">🔄 نفس الرابط الثابت يعمل تلقائياً — لا تغلق الصفحة</div>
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
    if (!ov) return;
    ov.classList.toggle('hidden', !blocked);
    if (blocked) {
      stopCurrentSpeechAudio();
      clearTimeout(_nextPromptTimer);
      const ico = document.getElementById('lcl-remote-lock-icon');
      const ttl = document.getElementById('lcl-remote-lock-title');
      const dsc = document.getElementById('lcl-remote-lock-desc');
      if (st.hasRemoteState) {
        if (ico) ico.textContent = '⛔';
        if (ttl) ttl.textContent = 'تم إيقاف الريموت مؤقتاً بواسطة المعلمة';
        if (dsc) dsc.textContent = 'التحكم عن بُعد متوقف حالياً — بمجرد أن تسمح المعلمة وتفعّل الريموت ستعود للتحكم فوراً بنفس الرابط.';
      } else {
        if (ico) ico.textContent = '⏳';
        if (ttl) ttl.textContent = 'في انتظار السماح وتفعيل الريموت من المعلمة';
        if (dsc) dsc.textContent = 'تفتح المعلمة قسم الألعاب وتضغط «السماح وتفعيل الريموت» لتبدأ اللعب من الموبايل أو اللابتوب.';
      }
    }
  }

  /* =========================================================
     Zero-Fail Audio & Arabic Phonics Playback Engine
  ========================================================= */

  function getAudioCtx() {
    if (global.RNAudio && typeof global.RNAudio.unlockAudio === 'function') {
      const c = global.RNAudio.unlockAudio();
      if (c) return c;
    }
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!_localCtx) _localCtx = new AC();
      if (_localCtx.state === 'suspended') _localCtx.resume().catch(() => {});
      return _localCtx;
    } catch (_e) {
      return null;
    }
  }

  function getAudioOutNode(ctx) {
    if (!ctx) return null;
    if (_audioOutNode && _audioOutNode.context === ctx) return _audioOutNode;
    try {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, ctx.currentTime);
      comp.knee.setValueAtTime(12, ctx.currentTime);
      comp.ratio.setValueAtTime(3.2, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.14, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.18, ctx.currentTime);
      master.connect(comp);
      comp.connect(ctx.destination);
      _audioOutNode = master;
      return _audioOutNode;
    } catch (_e) {
      return ctx.destination;
    }
  }

  function stopCurrentSpeechAudio() {
    while (_activeBufferSources.length) {
      try { _activeBufferSources.pop().stop(); } catch (_e) {}
    }
    if (_activeHtmlAudio) {
      try {
        _activeHtmlAudio.pause();
        _activeHtmlAudio.currentTime = 0;
      } catch (_e) {}
      _activeHtmlAudio = null;
    }
  }

  async function loadDecodedMp3(url) {
    if (_bufferCache.has(url)) return _bufferCache.get(url);
    const ctx = getAudioCtx();
    if (!ctx || typeof global.fetch !== 'function') return null;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      _bufferCache.set(url, decoded);
      return decoded;
    } catch (_e) {
      return null;
    }
  }

  function warmUpAudioBuffers(lettersList) {
    if (global.location && global.location.protocol === 'file:') return;
    const subset = (lettersList || ARABIC_LETTERS.slice(0, 8)).slice(0, 14);
    const suffixes = _cfg.level === 'level4'
      ? ['s', 'tf', 'tk', 'td']
      : _cfg.level === 'level3'
        ? ['f', 'k', 'd']
        : ['f'];
    subset.forEach((l) => {
      suffixes.forEach((sfx) => {
        loadDecodedMp3(`${AUDIO_BASE}${l.audioId}_${sfx}.mp3${AUDIO_VER}`);
      });
    });
  }

  function playHtmlAudioFile(url, trimMs) {
    return new Promise((resolve) => {
      try {
        stopCurrentSpeechAudio();
        const a = new Audio(url);
        a.preload = 'auto';
        a.volume = 1.0;
        _activeHtmlAudio = a;
        let done = false;
        const finish = (ok) => {
          if (done) return;
          done = true;
          resolve(ok);
        };
        a.addEventListener('ended', () => finish(true), { once: true });
        a.addEventListener('error', () => finish(false), { once: true });
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (trimMs > 0) {
              setTimeout(() => {
                try { a.pause(); } catch (_e) {}
                finish(true);
              }, trimMs);
            }
          }).catch(() => finish(false));
        }
      } catch (_e) {
        resolve(false);
      }
    });
  }

  function playFormantFallback(item) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const schedule = () => {
      try {
        const now = ctx.currentTime;
        const form = (item && item.form) || 'fatha';
        const f1Freq = (form === 'kasra' || form === 'tanK') ? 320 : (form === 'damma' || form === 'tanD') ? 350 : 750;
        const f2Freq = (form === 'kasra' || form === 'tanK') ? 2250 : (form === 'damma' || form === 'tanD') ? 860 : 1280;
        const dur = (form === 'sukun') ? 0.24 : 0.34;

        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(form === 'kasra' ? 245 : 210, now + dur);

        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.value = f1Freq;
        f1.Q.value = 4.5;

        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.value = f2Freq;
        f2.Q.value = 5.5;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        osc.connect(f1);
        osc.connect(f2);
        f1.connect(gain);
        f2.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_e) {}
    };
    if (ctx.state === 'suspended') ctx.resume().then(schedule).catch(() => {});
    else schedule();
  }

  function scheduleDecodedSlice(ctx, buffer, startOffsetSec, durationSec, atTimeSec, fadeInSec, fadeOutSec, lowpassHz) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    const safeOffset = Math.max(0, Math.min(startOffsetSec || 0, Math.max(0, buffer.duration - 0.05)));
    const safeDur = Math.max(0.05, Math.min(durationSec || buffer.duration, buffer.duration - safeOffset));

    gain.gain.setValueAtTime(0.0001, atTimeSec);
    gain.gain.linearRampToValueAtTime(1.0, atTimeSec + Math.max(0.004, fadeInSec || 0.006));
    if (fadeOutSec > 0) {
      gain.gain.setValueAtTime(1.0, Math.max(atTimeSec + 0.015, atTimeSec + safeDur - fadeOutSec));
      gain.gain.linearRampToValueAtTime(0.0001, atTimeSec + safeDur);
    }

    if (lowpassHz) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = lowpassHz;
      src.connect(lp);
      lp.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(getAudioOutNode(ctx) || ctx.destination);
    src.start(atTimeSec, safeOffset, safeDur);
    _activeBufferSources.push(src);
    return safeDur;
  }

  function resolveFormSuffix(form) {
    if (form === 'kasra') return 'k';
    if (form === 'damma') return 'd';
    if (form === 'sukun') return 's';
    if (form === 'tanF') return 'tf';
    if (form === 'tanK') return 'tk';
    if (form === 'tanD') return 'td';
    return 'f';
  }

  async function playTargetPhoneme(item) {
    if (!item || !_cfg.soundEnabled) return;
    const meta = LETTER_MAP.get(item.letterCh) || ARABIC_LETTERS[0];
    const form = item.form || 'fatha';
    const suffix = resolveFormSuffix(form);
    const primaryUrl = `${AUDIO_BASE}${meta.audioId}_${suffix}.mp3${AUDIO_VER}`;

    const myToken = ++_playReqToken;
    _audioPlayCount += 1;
    const ctx = getAudioCtx();
    stopCurrentSpeechAudio();
    _lastAudioInfo = { src: primaryUrl, mode: 'mp3', form };

    // Play the dedicated, verified native Arabic phoneme MP3 (Fatha, Kasra, Damma, Sukoon, or Tanween)
    const buf = await loadDecodedMp3(primaryUrl);
    if (myToken !== _playReqToken) return;
    if (buf && ctx) {
      if (ctx.state === 'suspended') {
        try { await ctx.resume(); } catch (_e) {}
      }
      if (myToken !== _playReqToken) return;
      try {
        scheduleDecodedSlice(ctx, buf, 0, buf.duration, ctx.currentTime + 0.01, 0.004, 0.014, 0);
        return;
      } catch (_e) {}
    }

    const played = await playHtmlAudioFile(primaryUrl, 0);
    if (myToken !== _playReqToken) return;
    if (!played) {
      _lastAudioInfo = { src: primaryUrl, mode: 'webaudio-fallback', form };
      playFormantFallback(item);
    }
  }

  function playCarFeedbackAudio(kind) {
    if (!_cfg.soundEnabled) return;
    if (global.RNAudio && typeof global.RNAudio.playChime === 'function') {
      global.RNAudio.playChime(kind);
    } else {
      playHtmlAudioFile(`${AUDIO_BASE}sfx-${kind === 'win' ? 'win' : kind === 'bad' ? 'wrong' : 'correct'}.mp3`, 0);
    }
    if (kind === 'good') {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const run = () => {
        try {
          const now = ctx.currentTime;
          const eng = ctx.createOscillator();
          const gain = ctx.createGain();
          eng.type = 'triangle';
          eng.frequency.setValueAtTime(140, now);
          eng.frequency.exponentialRampToValueAtTime(260, now + 0.22);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 520;
          gain.gain.setValueAtTime(0.025, now);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);
          eng.connect(lp);
          lp.connect(gain);
          gain.connect(ctx.destination);
          eng.start(now);
          eng.stop(now + 0.26);
        } catch (_e) {}
      };
      if (ctx.state === 'suspended') ctx.resume().then(run).catch(() => {});
      else run();
    }
  }

  function speakCurrentTarget() {
    if (!_currentTarget) return;
    playTargetPhoneme(_currentTarget);
  }

  /* =========================================================
     Curriculum / Question Builder across Levels 1..4
  ========================================================= */

  function getActiveLettersPool() {
    const selSet = new Set(_cfg.selectedLetters);
    const chosen = ARABIC_LETTERS.filter((l) => selSet.has(l.ch));
    return chosen.length ? chosen : ARABIC_LETTERS;
  }

  function buildItemsForLevel(levelId, pool) {
    if (levelId === 'level1' || levelId === 'level2') {
      return pool.map((l) => ({
        key: `${l.ch}_fatha`,
        display: l.fatha,
        letterCh: l.ch,
        family: l.family,
        form: 'fatha',
        tag: 'بالفتحة'
      }));
    }
    if (levelId === 'level3') {
      const list = [];
      pool.forEach((l) => {
        list.push({ key: `${l.ch}_fatha`, display: l.fatha, letterCh: l.ch, family: l.family, form: 'fatha', tag: 'الفتحة' });
        list.push({ key: `${l.ch}_kasra`, display: l.kasra, letterCh: l.ch, family: l.family, form: 'kasra', tag: 'الكسرة' });
        list.push({ key: `${l.ch}_damma`, display: l.damma, letterCh: l.ch, family: l.family, form: 'damma', tag: 'الضمة' });
      });
      return list;
    }
    // level4: السكون والتنوين
    const list = [];
    pool.forEach((l) => {
      if (l.ch !== 'أ') {
        list.push({ key: `${l.ch}_sukun`, display: l.sukun, letterCh: l.ch, family: l.family, form: 'sukun', tag: 'سكون' });
      }
      list.push({ key: `${l.ch}_tanF`, display: l.tanF, letterCh: l.ch, family: l.family, form: 'tanF', tag: 'تنوين فتح' });
      list.push({ key: `${l.ch}_tanK`, display: l.tanK, letterCh: l.ch, family: l.family, form: 'tanK', tag: 'تنوين كسر' });
      list.push({ key: `${l.ch}_tanD`, display: l.tanD, letterCh: l.ch, family: l.family, form: 'tanD', tag: 'تنوين ضم' });
    });
    return list;
  }

  function refillBag() {
    const pool = getActiveLettersPool();
    let items = buildItemsForLevel(_cfg.level, pool);
    if (!items.length) items = buildItemsForLevel('level2', ARABIC_LETTERS);
    _bag = shuffle(items);
  }

  function drawNextQuestion() {
    if (!_bag.length) refillBag();
    const target = _bag.shift();
    const pool = getActiveLettersPool();
    const allItems = buildItemsForLevel(_cfg.level, pool);
    const fullFallbackItems = buildItemsForLevel(_cfg.level, ARABIC_LETTERS);

    let distractorPool = [];
    if (_cfg.level === 'level1') {
      // Strongly prefer shape-similar family distractors first!
      const sameFamily = allItems.filter((x) => x.key !== target.key && x.family === target.family);
      const otherActive = allItems.filter((x) => x.key !== target.key && x.family !== target.family);
      const fullFam = fullFallbackItems.filter((x) => x.key !== target.key && x.family === target.family);
      distractorPool = shuffle(sameFamily).concat(shuffle(otherActive), shuffle(fullFam), shuffle(fullFallbackItems.filter((x) => x.key !== target.key)));
    } else if (_cfg.level === 'level3' || _cfg.level === 'level4') {
      // Prefer same-letter different harakat/tanween first, then other items!
      const sameLetter = allItems.filter((x) => x.key !== target.key && x.letterCh === target.letterCh);
      const others = allItems.filter((x) => x.key !== target.key && x.letterCh !== target.letterCh);
      distractorPool = shuffle(sameLetter).concat(shuffle(others), shuffle(fullFallbackItems.filter((x) => x.key !== target.key)));
    } else {
      distractorPool = shuffle(allItems.filter((x) => x.key !== target.key)).concat(shuffle(fullFallbackItems.filter((x) => x.key !== target.key)));
    }

    const picked = [];
    const seenKeys = new Set([target.key]);
    for (const d of distractorPool) {
      if (picked.length >= 2) break;
      if (!seenKeys.has(d.key)) {
        seenKeys.add(d.key);
        picked.push(d);
      }
    }

    _currentTarget = target;
    _currentChoices = shuffle([target, ...picked]);
    _questionSolved = false;
  }

  /* =========================================================
     Game Loop & Interaction Handlers
  ========================================================= */

  function startNewRound() {
    if (isStudentControlBlocked()) return;
    clearTimeout(_nextPromptTimer);
    getAudioCtx(); // Synchronous unlock on click!
    if (isRemoteStudent() && global.AyatGamesRemote) {
      global.AyatGamesRemote.sendCommand('START_ROUND', {
        cfg: {
          level: _cfg.level,
          questionCount: _cfg.questionCount,
          selectedLetters: _cfg.selectedLetters.slice()
        }
      });
      return;
    }
    if (!getActiveLettersPool().length) {
      _cfg.selectedLetters = ARABIC_LETTERS.map((x) => x.ch);
      saveCfg(_cfg);
    }
    _roundId = 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    _qIdx = 0;
    _points = 0;
    _correctCount = 0;
    _wrongCount = 0;
    _bag = [];
    _carState = 'idle';
    _carZ = 2.6;
    _carLaneX = 0;
    _carTargetX = 0;
    _gatesZ = -5.2;
    _gatesTargetZ = -5.2;
    _driveSpeed = 0;
    _speedMult = 1.0;
    _screenMode = 'play';
    warmUpAudioBuffers(getActiveLettersPool());
    drawNextQuestion();
    render();
    speakCurrentTarget(); // Play immediately inside user-click activation!
    pushRemoteSnapshot('round-start');
  }

  function spawnCarStarBurst(xPos, zPos) {
    if (!_scene3d) return;
    const { T, scene } = _scene3d;
    const cols = [0xfde047, 0xff3d94, 0x38bdf8, 0x34d399];
    for (let i = 0; i < 14; i++) {
      const mesh = new T.Mesh(
        new T.OctahedronGeometry(0.24, 0),
        new T.MeshBasicMaterial({ color: cols[i % cols.length] })
      );
      mesh.position.set(xPos, 1.35, zPos);
      scene.add(mesh);
      const ang = (Math.PI * 2 * i) / 14;
      _starsFx.push({
        mesh,
        vx: Math.cos(ang) * (2.4 + (i % 3) * 0.8),
        vy: 3.4 + (i % 4) * 0.9,
        vz: Math.sin(ang) * 2.2,
        life: 0.95
      });
    }
  }

  function applyCorrectVisuals(choiceIdx) {
    const btns = document.querySelectorAll('.lcl-choice-btn');
    const chosenBtn = btns[choiceIdx];
    if (chosenBtn) chosenBtn.classList.add('is-correct');
    const praiseList = ['أحسنت! انطلق!', 'رائع يا بطل!', 'ممتاز! إلى البوابة التالية!'];
    const praise = praiseList[Math.floor(Math.random() * praiseList.length)];
    showFeedbackBanner(`⭐ ${praise}`, true);
    playCarFeedbackAudio('good');
    const pEl = document.getElementById('lcl-hud-pts');
    const cEl = document.getElementById('lcl-hud-correct');
    const tCorEl = document.getElementById('lcl-tbar-correct');
    const fillEl = document.getElementById('lcl-progress-fill');
    if (pEl) pEl.textContent = `🏆 النقاط: ${_points}`;
    if (cEl) cEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (tCorEl) tCorEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (fillEl) fillEl.style.width = `${Math.round(((_qIdx + 1) / Math.max(1, _cfg.questionCount)) * 100)}%`;
    _carTargetX = LANE_X[choiceIdx] ?? 0;
    _carState = 'driving';
    _speedMult = 3.1;
    spawnCarStarBurst(_carTargetX, _gatesZ + 1.2);
    if (_gateNodes[choiceIdx] && _gateNodes[choiceIdx].borderMat) {
      _gateNodes[choiceIdx].borderMat.color.setHex(0xfde047);
    }
  }

  function applyWrongVisuals(choiceIdx) {
    const btns = document.querySelectorAll('.lcl-choice-btn');
    const chosenBtn = btns[choiceIdx];
    _carState = 'shaking';
    _carShakeT = 0.55;
    if (_gateNodes[choiceIdx]) _gateNodes[choiceIdx].shakeT = 0.55;
    if (chosenBtn) {
      chosenBtn.classList.remove('is-wrong');
      void chosenBtn.offsetWidth;
      chosenBtn.classList.add('is-wrong');
    }
    showFeedbackBanner('حاول مرة أخرى 💪', false);
    playCarFeedbackAudio('bad');
    const corEl = document.getElementById('lcl-hud-correct');
    const wrgEl = document.getElementById('lcl-hud-wrong');
    const tCorEl = document.getElementById('lcl-tbar-correct');
    const tWrgEl = document.getElementById('lcl-tbar-wrong');
    if (corEl) corEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (wrgEl) wrgEl.textContent = `❌ الخاطئة: ${_wrongCount}`;
    if (tCorEl) tCorEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (tWrgEl) tWrgEl.textContent = `❌ الخاطئة: ${_wrongCount}`;
  }

  function transitionToNextGatesSmoothly() {
    if (_scene3d && _gatesGroup && _passedGatesGroup) {
      while (_passedGatesGroup.children.length) {
        _passedGatesGroup.remove(_passedGatesGroup.children[0]);
      }
      while (_gatesGroup.children.length) {
        _passedGatesGroup.add(_gatesGroup.children[0]);
      }
      _passedGatesZ = _gatesZ;
      _passedGatesGroup.position.z = _passedGatesZ;
      _passedGatesGroup.visible = true;
    }
    // Keep car continuously moving forward in its current lane into the next gates!
    _carState = 'approaching';
    _gatesZ = -26.0;
    _gatesTargetZ = -5.2;
    renderPlayUiOnly();
    rebuild3DGates();
  }

  function handleAnswer(choiceKey, choiceIdx, opts) {
    if (_screenMode !== 'play' || _questionSolved || _carState === 'driving' || !_currentTarget) return;
    if (!(opts && opts.fromRemoteState) && isStudentControlBlocked()) return;
    getAudioCtx();

    if (isRemoteStudent() && !(opts && opts.fromRemoteState) && global.AyatGamesRemote) {
      const ok = choiceKey === _currentTarget.key;
      _localAnimatedAnswer = { roundId: _roundId, qIdx: _qIdx, choiceKey, ok };
      global.AyatGamesRemote.sendCommand('ANSWER', {
        roundId: _roundId,
        qIdx: _qIdx,
        choiceKey,
        choiceIdx
      });
    }

    if (choiceKey === _currentTarget.key) {
      _questionSolved = true;
      _correctCount += 1;
      _points += 10;
      applyCorrectVisuals(choiceIdx);

      // Award a star quietly in profile (teacher/standalone side)
      if (!isRemoteStudent()) {
        try {
          if (global.RNProfiles && global.RNStorage) {
            const ch = global.RNProfiles.getActiveChild();
            if (ch) {
              ch.stars = Number(ch.stars || 0) + 1;
              global.RNStorage.saveState();
              if (global.RNApp && typeof global.RNApp.refreshTopBar === 'function') {
                global.RNApp.refreshTopBar();
              }
            }
          }
        } catch (_e) {}
        pushRemoteSnapshot('answer-ok', { choiceKey, choiceIdx, qIdx: _qIdx });
      }

      clearTimeout(_nextPromptTimer);
      _nextPromptTimer = setTimeout(() => {
        if (_screenMode !== 'play') return;
        if (isRemoteStudent()) return; // Wait for authoritative teacher round progression
        if (_qIdx + 1 >= _cfg.questionCount) {
          _screenMode = 'win';
          playCarFeedbackAudio('win');
          render();
          pushRemoteSnapshot('win');
        } else {
          _qIdx += 1;
          drawNextQuestion();
          transitionToNextGatesSmoothly();
          pushRemoteSnapshot('next-question');
          _nextPromptTimer = setTimeout(() => speakCurrentTarget(), 220);
        }
      }, 900);
    } else {
      _wrongCount += 1;
      applyWrongVisuals(choiceIdx);
      if (!isRemoteStudent()) {
        pushRemoteSnapshot('answer-wrong', { choiceKey, choiceIdx, qIdx: _qIdx });
      }
    }
  }

  function showFeedbackBanner(msg, isOk) {
    const el = document.getElementById('lcl-feedback-banner');
    if (!el) return;
    clearTimeout(_feedbackTimer);
    el.textContent = msg;
    el.className = `lcl-feedback-banner ${isOk ? 'is-ok' : 'is-try'}`;
    el.classList.remove('hidden');
    _feedbackTimer = setTimeout(() => el.classList.add('hidden'), 1100);
  }

  /* =========================================================
     Three.js 3D Road, Trees, Gates & Cartoon Car Scene
  ========================================================= */

  function dispose3DScene() {
    clearTimeout(_nextPromptTimer);
    stopCurrentSpeechAudio();
    if (_rafId) {
      global.cancelAnimationFrame(_rafId);
      _rafId = 0;
    }
    if (_scene3d && _scene3d.renderer) {
      try { _scene3d.renderer.dispose(); } catch (_e) {}
    }
    _scene3d = null;
    _gatesGroup = null;
    _passedGatesGroup = null;
    _passedGatesZ = 0;
    _driveSpeed = 0;
    _gateNodes = [];
    _roadStripes = [];
    _trees = [];
    _treeTextureLoaded = false;
    _flowers = [];
    _clouds = [];
    _carRig = null;
    _carWheels = [];
    _starsFx = [];
  }

  function createGateSignTexture(displayGlyph, badgeText, borderHex) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 384;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);

    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 26;
    ctx.strokeRect(13, 13, cv.width - 26, cv.height - 26);

    if (badgeText) {
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(140, 26, 232, 42);
      ctx.fillStyle = '#9d174d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 24px Tahoma, Arial, sans-serif';
      ctx.fillText(badgeText, cv.width / 2, 47);
    }

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = displayGlyph.length >= 3
      ? 'bold 170px "Amiri", "Cairo", Tahoma, Arial, sans-serif'
      : 'bold 205px "Amiri", "Cairo", Tahoma, Arial, sans-serif';
    ctx.fillText(displayGlyph, cv.width / 2, cv.height / 2 + 22);

    const tex = new global.THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  function buildCartoonCar(T) {
    const rig = new T.Group();
    const wheels = [];

    // Ground oval shadow directly beneath tires on asphalt road
    const shadowMat = new T.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    const groundShadow = new T.Mesh(new T.CircleGeometry(1.08, 28), shadowMat);
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.scale.set(1.08, 0.72, 1);
    groundShadow.position.set(0, 0.025, 0);
    rig.add(groundShadow);

    // Exact Rear-View Yellow Cartoon Car artwork (982x763 ratio = 1.287) sized cleanly to pass under 1.76m gate clearance
    const carH = 1.62;
    const carW = 2.09;
    rig.userData.carTextureLoaded = false;

    const loader = new T.TextureLoader();
    const carTex = loader.load('assets/images/car-yellow-rear.png?v=20261230w', (tex) => {
      if ('colorSpace' in tex && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
      tex.needsUpdate = true;
      rig.userData.carTextureLoaded = true;
    });
    if ('colorSpace' in carTex && T.SRGBColorSpace) carTex.colorSpace = T.SRGBColorSpace;

    const carMat = new T.MeshBasicMaterial({
      map: carTex,
      transparent: true,
      alphaTest: 0.08,
      side: T.DoubleSide
    });
    const carSpritePlane = new T.Mesh(new T.PlaneGeometry(carW, carH), carMat);
    carSpritePlane.name = 'carSpriteMesh';
    carSpritePlane.position.set(0, carH * 0.5 + 0.03, 0);
    rig.add(carSpritePlane);

    return { rig, wheels };
  }

  function build3DScene() {
    dispose3DScene();
    const canvas = document.getElementById('lcl-3d-canvas');
    if (!canvas || !global.THREE) return;

    const T = global.THREE;
    const width = Math.max(300, canvas.clientWidth || 780);
    const height = Math.max(240, canvas.clientHeight || 355);
    const isCompactMobile = (global.innerWidth || 1280) <= 768;

    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: !isCompactMobile, alpha: true, powerPreference: 'high-performance' });
    } catch (_e) {
      return;
    }
    renderer.setPixelRatio(isCompactMobile ? Math.min(global.devicePixelRatio || 1, 1.35) : Math.min(global.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isCompactMobile;

    const scene = new T.Scene();
    scene.background = new T.Color(0x6fd3ff);
    scene.fog = new T.Fog(0xbae6fd, 24, 65);

    const camera = new T.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 4.35, 10.9);
    camera.lookAt(0, 1.35, -3.6);

    const hemi = new T.HemisphereLight(0xffffff, 0x22c55e, 1.0);
    scene.add(hemi);
    const sunLight = new T.DirectionalLight(0xfffbeb, 1.1);
    sunLight.position.set(8, 15, 10);
    sunLight.castShadow = true;
    scene.add(sunLight);

    // Cheerful cartoon sun clearly visible in open left sky
    const sunMesh = new T.Mesh(new T.SphereGeometry(1.4, 18, 18), new T.MeshBasicMaterial({ color: 0xfde047 }));
    sunMesh.position.set(-10.2, 5.4, -24);
    scene.add(sunMesh);

    // Green countryside ground
    const ground = new T.Mesh(
      new T.PlaneGeometry(90, 90),
      new T.MeshLambertMaterial({ color: 0x22c55e })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, -16);
    ground.receiveShadow = true;
    scene.add(ground);

    // Wide Asphalt Road + Colorful Side Curbs
    const road = new T.Mesh(
      new T.BoxGeometry(11.6, 0.08, 90),
      new T.MeshLambertMaterial({ color: 0x334155 })
    );
    road.position.set(0, 0.01, -16);
    road.receiveShadow = true;
    scene.add(road);

    [-5.95, 5.95].forEach((cx) => {
      const curb = new T.Mesh(
        new T.BoxGeometry(0.45, 0.24, 90),
        new T.MeshLambertMaterial({ color: 0xfde047 })
      );
      curb.position.set(cx, 0.1, -16);
      scene.add(curb);
    });

    // Moving Dashed Lane Stripes
    const stripeMat = new T.MeshBasicMaterial({ color: 0xffffff });
    [-1.85, 1.85].forEach((lx) => {
      for (let s = 0; s < 14; s++) {
        const dash = new T.Mesh(new T.PlaneGeometry(0.18, 2.2), stripeMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(lx, 0.06, 9 - s * 4.2);
        scene.add(dash);
        _roadStripes.push(dash);
      }
    });

    // Scrolling Exact Cartoon Trees & Cartoon Flowers on both sides of the street
    const treeTexLoader = new T.TextureLoader();
    const treeTex = treeTexLoader.load('assets/images/tree-cartoon.png?v=20261231t', (tex) => {
      if ('colorSpace' in tex && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
      tex.needsUpdate = true;
      _treeTextureLoaded = true;
    });
    if ('colorSpace' in treeTex && T.SRGBColorSpace) treeTex.colorSpace = T.SRGBColorSpace;

    const treeMat = new T.MeshBasicMaterial({
      map: treeTex,
      transparent: true,
      alphaTest: 0.14,
      side: T.DoubleSide
    });
    const treePlaneGeo = new T.PlaneGeometry(1, 1);
    const treeShadowMat = new T.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    const treeShadowGeo = new T.CircleGeometry(1, 18);
    const flowerStemMat = new T.MeshLambertMaterial({ color: 0x16a34a });
    const flowerColors = [0xff3d94, 0xfacc15, 0xf472b6, 0x38bdf8];

    for (let i = 0; i < 12; i++) {
      const zPos = 8 - i * 4.8;
      [-1, 1].forEach((side, sIdx) => {
        const tg = new T.Group();
        const treeH = 3.95 + ((i + sIdx) % 3) * 0.25;
        const treeW = treeH * 0.7681;
        const tShadow = new T.Mesh(treeShadowGeo, treeShadowMat);
        tShadow.rotation.x = -Math.PI / 2;
        tShadow.scale.set(treeW * 0.44, treeW * 0.3, 1);
        tShadow.position.y = 0.015;
        const tSprite = new T.Mesh(treePlaneGeo, treeMat);
        tSprite.scale.set(treeW, treeH, 1);
        tSprite.position.y = treeH * 0.5 - 0.05;
        tg.add(tShadow, tSprite);
        const tx = side * (8.55 + (i % 2) * 1.45);
        tg.position.set(tx, 0, zPos);
        tg.rotation.y = Math.atan2(-tx, 10.9 - zPos);
        scene.add(tg);
        _trees.push(tg);

        // Flower cluster near curb
        const fl = new T.Group();
        const fHead = new T.Mesh(
          new T.SphereGeometry(0.24, 8, 8),
          new T.MeshBasicMaterial({ color: flowerColors[(i + sIdx) % flowerColors.length] })
        );
        fHead.position.y = 0.28;
        const fStem = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.26, 6), flowerStemMat);
        fStem.position.y = 0.13;
        fl.add(fStem, fHead);
        fl.position.set(side * 6.9, 0, zPos - 1.8);
        scene.add(fl);
        _flowers.push(fl);
      });
    }

    // Fluffy Drifting 3D Clouds positioned clearly alongside sky
    const cMat = new T.MeshLambertMaterial({ color: 0xffffff });
    const cloudSpots = [[-13.5, 5.8], [-6.8, 5.1], [7.2, 5.2], [13.5, 5.9], [0.5, 6.2]];
    for (let c = 0; c < cloudSpots.length; c++) {
      const cg = new T.Group();
      const b1 = new T.Mesh(new T.SphereGeometry(1.05, 10, 10), cMat);
      const b2 = new T.Mesh(new T.SphereGeometry(0.8, 10, 10), cMat);
      b2.position.set(0.95, -0.1, 0);
      const b3 = new T.Mesh(new T.SphereGeometry(0.76, 10, 10), cMat);
      b3.position.set(-0.95, -0.14, 0);
      cg.add(b1, b2, b3);
      cg.position.set(cloudSpots[c][0], cloudSpots[c][1], -22 - (c % 2) * 3);
      scene.add(cg);
      _clouds.push({ group: cg, speed: 0.42 + c * 0.1 });
    }

    // Cute 3D Cartoon Car
    const carBuilt = buildCartoonCar(T);
    _carRig = carBuilt.rig;
    _carWheels = carBuilt.wheels;
    _carRig.position.set(_carLaneX, 0, _carZ);
    scene.add(_carRig);

    // 3 Wide Road Gates Container + seamless passed-gates layer
    _gatesGroup = new T.Group();
    _gatesGroup.position.z = _gatesZ;
    scene.add(_gatesGroup);

    _passedGatesGroup = new T.Group();
    _passedGatesGroup.visible = false;
    scene.add(_passedGatesGroup);

    _scene3d = { T, renderer, scene, camera, canvas };
    rebuild3DGates();

    // Pointer Raycaster on 3D Road Gates!
    const raycaster = new T.Raycaster();
    const pointer = new T.Vector2();
    canvas.addEventListener('click', (ev) => {
      if (!_scene3d || _screenMode !== 'play') return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(_gatesGroup.children, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj && obj.userData && obj.userData.choiceIndex === undefined && obj.parent) {
          obj = obj.parent;
        }
        const idx = obj && obj.userData ? obj.userData.choiceIndex : undefined;
        if (idx !== undefined && _currentChoices[idx]) {
          handleAnswer(_currentChoices[idx].key, idx);
        }
      }
    });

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

      // Clouds drift gently
      for (const cg of _clouds) {
        cg.group.position.x += cg.speed * dt;
        if (cg.group.position.x > 18) cg.group.position.x = -18;
      }

      // Steady road while waiting; accelerates smoothly forward only as car drives gate-to-gate!
      const targetRoadSpeed = _carState === 'driving' ? 22.0 : _carState === 'approaching' ? 16.5 : 0;
      _driveSpeed += (targetRoadSpeed - _driveSpeed) * Math.min(1, dt * (_carState === 'idle' ? 7.5 : 8.5));
      if (_carState === 'idle' && _driveSpeed < 0.05) _driveSpeed = 0;

      if (_driveSpeed > 0.01) {
        for (const st of _roadStripes) {
          st.position.z += _driveSpeed * dt;
          if (st.position.z > 11) st.position.z -= 58.8;
        }
        for (const tr of _trees) {
          tr.position.z += _driveSpeed * dt;
          if (tr.position.z > 11) tr.position.z -= 57.6;
          tr.rotation.y = Math.atan2(-tr.position.x, 10.9 - tr.position.z);
        }
        for (const fl of _flowers) {
          fl.position.z += _driveSpeed * dt;
          if (fl.position.z > 11) fl.position.z -= 57.6;
        }
      }

      // Passed gates keep gliding past behind camera so journey never appears to jump backward!
      if (_passedGatesGroup && _passedGatesGroup.visible) {
        _passedGatesZ += Math.max(14.0, _driveSpeed) * dt;
        _passedGatesGroup.position.z = _passedGatesZ;
        if (_passedGatesZ > 15) {
          while (_passedGatesGroup.children.length) {
            _passedGatesGroup.remove(_passedGatesGroup.children[0]);
          }
          _passedGatesGroup.visible = false;
        }
      }

      // Gates position: active gate advances past car when driving; next gates cruise forward into place
      if (_carState === 'driving') {
        _gatesZ += Math.max(9.0, _driveSpeed * 0.55) * dt;
      } else if (_carState === 'approaching') {
        _gatesZ += (_gatesTargetZ - _gatesZ) * Math.min(1, dt * 7.2);
        if (Math.abs(_gatesZ - _gatesTargetZ) < 0.32) {
          _gatesZ = _gatesTargetZ;
          _carState = 'idle';
        }
      } else {
        _gatesZ += (_gatesTargetZ - _gatesZ) * Math.min(1, dt * 6.5);
      }
      _gatesGroup.position.z = _gatesZ;

      for (const gn of _gateNodes) {
        if (gn.shakeT > 0) {
          gn.shakeT = Math.max(0, gn.shakeT - dt);
          gn.group.rotation.z = Math.sin(gn.shakeT * 38) * 0.11;
        } else {
          gn.group.rotation.z = 0;
        }
      }

      // Smooth steering in current lane + forward surge under gate + gentle coast into chase distance
      _carLaneX += (_carTargetX - _carLaneX) * Math.min(1, dt * 8.5);
      let shakeX = 0;
      if (_carState === 'shaking' && _carShakeT > 0) {
        _carShakeT = Math.max(0, _carShakeT - dt);
        shakeX = Math.sin(_carShakeT * 42) * 0.28;
        if (_carShakeT <= 0) _carState = 'idle';
      }
      if (_carState === 'driving') {
        _carZ += (-0.65 - _carZ) * Math.min(1, dt * 6.6);
      } else if (_carState === 'approaching') {
        _carZ += (2.6 - _carZ) * Math.min(1, dt * 4.2);
      } else {
        _carZ += (2.6 - _carZ) * Math.min(1, dt * 5.0);
      }

      const steerDiff = _carTargetX - _carLaneX;
      const moveIntensity = Math.min(1, _driveSpeed / 12);
      const bobY = Math.abs(Math.sin(sec * 16)) * 0.032 * moveIntensity;
      _carRig.position.set(_carLaneX + shakeX, bobY, _carZ);
      _carRig.rotation.y = Math.max(-0.20, Math.min(0.20, -steerDiff * 0.09));
      _carRig.rotation.z = Math.max(-0.10, Math.min(0.10, steerDiff * 0.05));

      const wheelSpin = dt * (_driveSpeed * 1.4);
      for (const w of _carWheels) {
        w.rotation.x -= wheelSpin;
      }

      // Celebratory 3D stars burst physics
      for (let i = _starsFx.length - 1; i >= 0; i--) {
        const sf = _starsFx[i];
        sf.life -= dt;
        if (sf.life <= 0) {
          scene.remove(sf.mesh);
          _starsFx.splice(i, 1);
        } else {
          sf.vy -= 9.2 * dt;
          sf.mesh.position.x += sf.vx * dt;
          sf.mesh.position.y += sf.vy * dt;
          sf.mesh.position.z += sf.vz * dt;
          sf.mesh.rotation.y += dt * 7;
          sf.mesh.scale.setScalar(Math.max(0.1, sf.life));
        }
      }

      renderer.render(scene, camera);
      _rafId = global.requestAnimationFrame(animate);
    };
    _rafId = global.requestAnimationFrame(animate);
  }

  function rebuild3DGates() {
    if (!_scene3d || !_gatesGroup) return;
    const { T } = _scene3d;
    while (_gatesGroup.children.length) {
      _gatesGroup.remove(_gatesGroup.children[0]);
    }
    _gateNodes = [];

    _currentChoices.forEach((item, idx) => {
      const theme = GATE_THEMES[idx % GATE_THEMES.length];
      const grp = new T.Group();
      grp.position.set(LANE_X[idx] ?? 0, 0, 0);
      grp.userData.choiceIndex = idx;

      const pillarMat = new T.MeshStandardMaterial({ color: theme.pillar, roughness: 0.35 });
      const topMat = new T.MeshStandardMaterial({ color: theme.top, roughness: 0.3 });

      // Wide gate pillars allowing the car to pass straight underneath!
      [-1.42, 1.42].forEach((px) => {
        const p = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 3.85, 12), pillarMat);
        p.position.set(px, 1.92, 0);
        p.userData.choiceIndex = idx;
        grp.add(p);

        const base = new T.Mesh(new T.CylinderGeometry(0.32, 0.36, 0.28, 12), topMat);
        base.position.set(px, 0.14, 0);
        base.userData.choiceIndex = idx;
        grp.add(base);
      });

      // Top arch beam holding the giant Arabic Letter Signboard high above the car road path
      const beam = new T.Mesh(new T.BoxGeometry(3.25, 0.28, 0.32), topMat);
      beam.position.set(0, 3.76, 0);
      beam.userData.choiceIndex = idx;
      grp.add(beam);

      const signTex = createGateSignTexture(item.display, '', theme.hex);
      const boardMat = new T.MeshBasicMaterial({ map: signTex });
      const borderMat = new T.MeshStandardMaterial({ color: theme.pillar, roughness: 0.3 });
      const frame = new T.Mesh(new T.BoxGeometry(2.68, 1.96, 0.18), borderMat);
      frame.position.set(0, 2.74, -0.02);
      frame.userData.choiceIndex = idx;

      const sign = new T.Mesh(new T.PlaneGeometry(2.48, 1.78), boardMat);
      sign.position.set(0, 2.74, 0.08);
      sign.userData.choiceIndex = idx;
      grp.add(frame, sign);

      _gatesGroup.add(grp);
      _gateNodes.push({ group: grp, borderMat, shakeT: 0 });
    });
  }

  /* =========================================================
     UI Rendering: Teacher Setup / Play / Win Screen
  ========================================================= */

  function renderSetupView(mount) {
    dispose3DScene();
    const selSet = new Set(_cfg.selectedLetters);

    mount.innerHTML = `
      <div class="lcl-root" dir="rtl">
        <div class="lcl-header">
          <div>
            <h2 class="lcl-title">🚗 مغامرة سيارة الحروف 3D 🌳</h2>
            <p class="lcl-subtitle">اسمع صوت الحرف وقُد السيارة الكرتونية لتعبر من تحت البوابة الصحيحة في شارع المغامرات!</p>
          </div>
          <button type="button" id="lcl-setup-sound-btn" class="lcl-small-btn" style="padding:8px 14px;font-size:0.9rem;">
            ${_cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 الصوت مكتوم'}
          </button>
        </div>

        <div class="lcl-setup-card" id="lcl-setup-card">
          <div>
            <div class="lcl-label" style="margin-bottom:8px;">🏁 اختاري المستوى التعليمي للسيارة:</div>
            <div class="lcl-levels-grid" id="lcl-levels-grid">
              ${LEVEL_DEFS.map((lv) => `
                <button type="button" class="lcl-level-card ${_cfg.level === lv.id ? 'is-active' : ''}" data-lcl-level="${lv.id}">
                  <strong>${lv.label}</strong>
                  <span>${lv.short}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="lcl-setup-row">
            <div class="lcl-field">
              <label class="lcl-label" for="lcl-qcount-sel">📊 عدد الأسئلة في الرحلة:</label>
              <select id="lcl-qcount-sel" class="lcl-select">
                ${[6, 8, 10, 12, 16, 20, 28].map((n) => `<option value="${n}" ${_cfg.questionCount === n ? 'selected' : ''}>${n} محطات</option>`).join('')}
              </select>
            </div>
          </div>

          <div>
            <div class="lcl-letters-head">
              <span class="lcl-label">📖 اختاري الحروف لحلقات نور البيان (اضغطي على الحرف لسماع صوته): <span id="lcl-selected-count" style="color:#db1d74;">(المختار: ${selSet.size})</span></span>
              <div class="lcl-letters-actions">
                ${NOOR_GROUPS.map((g) => `
                  <button type="button" class="lcl-small-btn" data-noor-group="${g.id}">${g.label}</button>
                `).join('')}
                <button type="button" id="lcl-btn-clear" class="lcl-small-btn">تصفير (حرف واحد)</button>
              </div>
            </div>

            <div class="lcl-letters-grid" id="lcl-letters-grid">
              ${ARABIC_LETTERS.map((l) => `
                <button type="button"
                  class="lcl-letter-chip ${selSet.has(l.ch) ? 'is-selected' : ''}"
                  data-lcl-ch="${l.ch}"
                  title="اضغط لاختيار وسماع صوت (${l.fatha})">
                  ${l.ch}
                </button>
              `).join('')}
            </div>
          </div>

          <button type="button" id="lcl-start-btn" class="btn-3d" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 7px 0 #9d174d;color:#fff;font-size:1.15rem;padding:14px;">
            🚗 انطلق في مغامرة سيارة الحروف الآن!
          </button>
        </div>
        ${remoteLockHtml()}
      </div>
    `;

    const broadcastCfg = () => {
      if (!isRemoteStudent()) {
        saveCfg(_cfg);
        pushRemoteSnapshot('cfg-update');
      } else if (global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('SET_CFG', {
          cfg: {
            level: _cfg.level,
            questionCount: _cfg.questionCount,
            selectedLetters: _cfg.selectedLetters.slice()
          }
        });
      }
    };

    document.querySelectorAll('#lcl-levels-grid [data-lcl-level]').forEach((btn) => {
      btn.onclick = () => {
        if (isStudentControlBlocked()) return;
        _cfg.level = btn.getAttribute('data-lcl-level');
        document.querySelectorAll('#lcl-levels-grid [data-lcl-level]').forEach((b) => b.classList.toggle('is-active', b === btn));
        broadcastCfg();
      };
    });

    document.getElementById('lcl-qcount-sel').onchange = (e) => {
      if (isStudentControlBlocked()) return;
      _cfg.questionCount = Math.max(3, Number(e.target.value) || 8);
      broadcastCfg();
    };

    document.getElementById('lcl-setup-sound-btn').onclick = () => {
      getAudioCtx();
      syncSoundEnabled(!_cfg.soundEnabled);
      render();
      if (_cfg.soundEnabled) playCarFeedbackAudio('good');
    };

    document.querySelectorAll('[data-noor-group]').forEach((btn) => {
      btn.onclick = () => {
        if (isStudentControlBlocked()) return;
        const gid = btn.getAttribute('data-noor-group');
        const g = NOOR_GROUPS.find((x) => x.id === gid);
        if (g) {
          _cfg.selectedLetters = g.chars.slice();
          render();
          broadcastCfg();
          if (_cfg.soundEnabled && g.chars.length) {
            playTargetPhoneme({ letterCh: g.chars[0], form: 'fatha' });
          }
        }
      };
    });

    document.getElementById('lcl-btn-clear').onclick = () => {
      if (isStudentControlBlocked()) return;
      _cfg.selectedLetters = ['أ'];
      render();
      broadcastCfg();
    };

    document.querySelectorAll('#lcl-letters-grid [data-lcl-ch]').forEach((btn) => {
      btn.onclick = () => {
        if (isStudentControlBlocked()) return;
        getAudioCtx();
        const ch = btn.getAttribute('data-lcl-ch');
        const next = new Set(_cfg.selectedLetters);
        if (next.has(ch)) {
          if (next.size > 1) next.delete(ch);
        } else {
          next.add(ch);
        }
        _cfg.selectedLetters = Array.from(next);
        btn.classList.toggle('is-selected', next.has(ch));
        const cntEl = document.getElementById('lcl-selected-count');
        if (cntEl) cntEl.textContent = `(المختار: ${next.size})`;
        broadcastCfg();
        if (_cfg.soundEnabled) {
          playTargetPhoneme({ letterCh: ch, form: 'fatha' });
        }
      };
    });

    document.getElementById('lcl-start-btn').onclick = startNewRound;
  }

  function renderPlayView(mount) {
    mount.innerHTML = `
      <div class="lcl-root" dir="rtl">
        <div class="lcl-header">
          <div>
            <h2 class="lcl-title">🚗 مغامرة سيارة الحروف 3D 🌳</h2>
          </div>
          <div class="lcl-hud-stats">
            <span id="lcl-hud-q" class="lcl-stat-badge">السؤال ${_qIdx + 1} من ${_cfg.questionCount}</span>
            <span id="lcl-hud-pts" class="lcl-stat-badge lcl-stat-badge--gold">🏆 النقاط: ${_points}</span>
            <span id="lcl-hud-correct" class="lcl-stat-badge lcl-stat-badge--ok">✅ الصحيحة: ${_correctCount}</span>
            <span id="lcl-hud-wrong" class="lcl-stat-badge lcl-stat-badge--err">❌ الخاطئة: ${_wrongCount}</span>
          </div>
        </div>

        <div class="lcl-play-wrap">
          <div class="lcl-progress-outer">
            <div id="lcl-progress-fill" class="lcl-progress-fill" style="width:${Math.round((_qIdx / _cfg.questionCount) * 100)}%;"></div>
          </div>

          <div class="lcl-scene-box">
            <div class="lcl-prompt-float">
              <span style="font-weight:900;color:#831843;font-size:0.95rem;">اسمع صوت الحرف ومرّر السيارة من البوابة الصحيحة:</span>
              <button type="button" id="lcl-hear-btn" class="btn-3d btn-sm btn-3d--gold" style="padding:7px 15px;font-size:0.95rem;">
                🔊 اسمع صوت الحرف
              </button>
            </div>

            <canvas id="lcl-3d-canvas"></canvas>
            <div id="lcl-feedback-banner" class="lcl-feedback-banner hidden"></div>
          </div>

          <div id="lcl-choices-row" class="lcl-choices-row" dir="rtl"></div>

          <div class="lcl-teacher-bar" id="lcl-teacher-bar">
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
              <strong style="font-size:0.86rem;color:#334155;">${isRemoteStudent() ? '🎮 تحكم اللعبة عن بُعد:' : '🎛️ تحكم المعلمة السريع:'}</strong>
              <select id="lcl-live-level" class="lcl-select" style="width:auto;padding:5px 10px;font-size:0.84rem;">
                ${LEVEL_DEFS.map((lv) => `<option value="${lv.id}" ${_cfg.level === lv.id ? 'selected' : ''}>${lv.label}</option>`).join('')}
              </select>
              <select id="lcl-live-qcount" class="lcl-select" style="width:auto;padding:5px 10px;font-size:0.84rem;">
                ${[6, 8, 10, 12, 16, 20, 28].map((n) => `<option value="${n}" ${_cfg.questionCount === n ? 'selected' : ''}>${n} محطات</option>`).join('')}
              </select>
              <button type="button" id="lcl-live-sound-btn" class="lcl-small-btn">${_cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 كتم الصوت'}</button>
              <button type="button" id="lcl-live-edit-btn" class="lcl-small-btn">✏️ تغيير الحروف والإعدادات</button>
              <button type="button" id="lcl-live-restart-btn" class="lcl-small-btn">🔄 إعادة اللعب</button>
            </div>
            <div style="display:flex;gap:8px;">
              <span id="lcl-tbar-correct" class="lcl-stat-badge lcl-stat-badge--ok">✅ الصحيحة: ${_correctCount}</span>
              <span id="lcl-tbar-wrong" class="lcl-stat-badge lcl-stat-badge--err">❌ الخاطئة: ${_wrongCount}</span>
            </div>
          </div>
        </div>
        ${remoteLockHtml()}
      </div>
    `;

    document.getElementById('lcl-hear-btn').onclick = () => {
      if (isStudentControlBlocked()) return;
      getAudioCtx();
      speakCurrentTarget();
      if (isRemoteStudent() && global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('SPEAK_TARGET', {});
      } else {
        pushRemoteSnapshot('speak', { at: Date.now() });
      }
    };
    document.getElementById('lcl-live-level').onchange = (e) => {
      if (isStudentControlBlocked()) return;
      _cfg.level = LEVEL_DEFS.some((lv) => lv.id === e.target.value) ? e.target.value : 'level1';
      if (!isRemoteStudent()) saveCfg(_cfg);
      startNewRound();
    };
    document.getElementById('lcl-live-qcount').onchange = (e) => {
      if (isStudentControlBlocked()) return;
      _cfg.questionCount = Math.max(3, Number(e.target.value) || 8);
      if (isRemoteStudent() && global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('SET_CFG', { cfg: { ..._cfg, selectedLetters: _cfg.selectedLetters.slice() } });
      } else {
        saveCfg(_cfg);
        renderPlayUiOnly();
        pushRemoteSnapshot('cfg-update');
      }
    };
    document.getElementById('lcl-live-sound-btn').onclick = (e) => {
      getAudioCtx();
      syncSoundEnabled(!_cfg.soundEnabled);
      e.target.textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 كتم الصوت';
      if (_cfg.soundEnabled) speakCurrentTarget();
    };
    document.getElementById('lcl-live-edit-btn').onclick = () => {
      if (isStudentControlBlocked()) return;
      if (isRemoteStudent() && global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('OPEN_SETUP', {});
        return;
      }
      _screenMode = 'setup';
      render();
      pushRemoteSnapshot('setup');
    };
    document.getElementById('lcl-live-restart-btn').onclick = startNewRound;

    renderPlayUiOnly();
    build3DScene();
  }

  function renderPlayUiOnly() {
    const qEl = document.getElementById('lcl-hud-q');
    const pEl = document.getElementById('lcl-hud-pts');
    const cEl = document.getElementById('lcl-hud-correct');
    const wEl = document.getElementById('lcl-hud-wrong');
    const tCorEl = document.getElementById('lcl-tbar-correct');
    const tWrgEl = document.getElementById('lcl-tbar-wrong');
    const fillEl = document.getElementById('lcl-progress-fill');
    if (qEl) qEl.textContent = `السؤال ${_qIdx + 1} من ${_cfg.questionCount}`;
    if (pEl) pEl.textContent = `🏆 النقاط: ${_points}`;
    if (cEl) cEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (wEl) wEl.textContent = `❌ الخاطئة: ${_wrongCount}`;
    if (tCorEl) tCorEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (tWrgEl) tWrgEl.textContent = `❌ الخاطئة: ${_wrongCount}`;
    if (fillEl) fillEl.style.width = `${Math.round((_qIdx / Math.max(1, _cfg.questionCount)) * 100)}%`;

    const row = document.getElementById('lcl-choices-row');
    if (!row) return;
    row.innerHTML = _currentChoices.map((item, idx) => {
      const th = GATE_THEMES[idx % GATE_THEMES.length];
      return `
        <button type="button"
          class="lcl-choice-btn"
          data-lcl-choice="${item.key}"
          data-lcl-idx="${idx}"
          style="background:linear-gradient(180deg, ${th.hex} 0%, ${th.btnBot} 100%);">
          <span>${item.display}</span>
        </button>
      `;
    }).join('');

    row.querySelectorAll('.lcl-choice-btn').forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute('data-lcl-choice');
        const idx = Number(btn.getAttribute('data-lcl-idx'));
        handleAnswer(key, idx);
      };
    });
  }

  function renderWinView(mount) {
    dispose3DScene();
    const totalAttempts = Math.max(1, _correctCount + _wrongCount);
    const accPct = Math.round((_correctCount / totalAttempts) * 100);
    mount.innerHTML = `
      <div class="lcl-root" dir="rtl">
        <div class="lcl-win-card">
          <div class="lcl-win-car-stage" style="display:flex;align-items:center;justify-content:center;gap:14px;">
            <span>✨</span>
            <img src="assets/images/car-yellow-rear.png?v=20261230w" alt="سيارة الحروف" style="height:82px;width:auto;filter:drop-shadow(0 8px 14px rgba(0,0,0,0.2));" />
            <span>🏁 🌟</span>
          </div>
          <h2 style="margin:0;color:#831843;font-size:1.65rem;font-weight:900;">أحسنت يا بطل! لقد أصبحت سائق الحروف الماهر</h2>
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
            <span class="lcl-stat-badge lcl-stat-badge--gold">🏆 النقاط: ${_points}</span>
            <span class="lcl-stat-badge lcl-stat-badge--ok">⭐ الإجابات الصحيحة: ${_correctCount}</span>
            <span class="lcl-stat-badge lcl-stat-badge--err">❌ المحاولات الخاطئة: ${_wrongCount}</span>
            <span class="lcl-stat-badge">🎯 الدقة: ${accPct}%</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:8px;">
            <button type="button" id="lcl-win-again" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
              🔄 إعادة اللعب
            </button>
            <button type="button" id="lcl-win-setup" class="btn-3d btn-sm btn-3d--sky">
              ⚙️ ${isRemoteStudent() ? 'تغيير المستوى والحروف' : 'إعدادات المعلمة'}
            </button>
          </div>
        </div>
        ${remoteLockHtml()}
      </div>
    `;
    document.getElementById('lcl-win-again').onclick = startNewRound;
    document.getElementById('lcl-win-setup').onclick = () => {
      if (isStudentControlBlocked()) return;
      if (isRemoteStudent() && global.AyatGamesRemote) {
        global.AyatGamesRemote.sendCommand('OPEN_SETUP', {});
        return;
      }
      _screenMode = 'setup';
      render();
      pushRemoteSnapshot('setup');
    };
  }

  function applyRemoteCfgObject(incomingCfg) {
    if (!incomingCfg || typeof incomingCfg !== 'object') return;
    if (LEVEL_DEFS.some((lv) => lv.id === incomingCfg.level)) _cfg.level = incomingCfg.level;
    if (incomingCfg.questionCount) _cfg.questionCount = Math.max(3, Math.min(56, Number(incomingCfg.questionCount) || 8));
    if (Array.isArray(incomingCfg.selectedLetters) && incomingCfg.selectedLetters.length) {
      const validSet = new Set(ARABIC_LETTERS.map((x) => x.ch));
      const clean = incomingCfg.selectedLetters.filter((ch) => validSet.has(ch));
      if (clean.length) _cfg.selectedLetters = clean;
    }
  }

  function applyRemoteSnapshot(msg) {
    updateStudentLockOverlay();
    const s = msg && msg.snapshot;
    if (!s || !isRemoteStudent()) return;
    if (s.activeGame === 'quran-train') return;
    if (global.AyatGamesScreen && typeof global.AyatGamesScreen.getActiveGameKey === 'function'
      && global.AyatGamesScreen.getActiveGameKey() !== 'car-letters'
      && typeof global.AyatGamesScreen.selectGame === 'function') {
      global.AyatGamesScreen.selectGame('car-letters', { fromRemote: true });
    }
    if (s.roundId === _lastAppliedRoundId && Number(s.seq) <= _lastAppliedSeq) return;
    _lastAppliedRoundId = String(s.roundId || '');
    _lastAppliedSeq = Number(s.seq) || 0;

    const prevMode = _screenMode;
    const prevRound = _roundId;
    const prevQIdx = _qIdx;
    const prevTargetKey = _currentTarget ? _currentTarget.key : '';

    applyRemoteCfgObject(s.cfg);
    _roundId = String(s.roundId || _roundId);
    _screenMode = (s.screenMode === 'play' || s.screenMode === 'win') ? s.screenMode : 'setup';
    _qIdx = Math.max(0, Number(s.qIdx) || 0);
    _points = Math.max(0, Number(s.points) || 0);
    _correctCount = Math.max(0, Number(s.correctCount) || 0);
    _wrongCount = Math.max(0, Number(s.wrongCount) || 0);
    _questionSolved = Boolean(s.questionSolved);
    _currentTarget = s.currentTarget ? { ...s.currentTarget } : null;
    _currentChoices = Array.isArray(s.currentChoices) ? s.currentChoices.map((c) => ({ ...c })) : [];

    if (_screenMode !== 'play') {
      _localAnimatedAnswer = null;
      render();
      return;
    }

    const qChanged = prevMode !== 'play' || !_scene3d || prevRound !== _roundId || prevQIdx !== _qIdx || prevTargetKey !== (_currentTarget ? _currentTarget.key : '');
    if (prevMode !== 'play' || !_scene3d) {
      _localAnimatedAnswer = null;
      _carState = 'idle';
      _carZ = 2.6;
      _carLaneX = 0;
      _carTargetX = 0;
      _speedMult = 1.0;
      _gatesZ = -5.2;
      _gatesTargetZ = -5.2;
      render();
      if (_cfg.soundEnabled && msg.enabled) speakCurrentTarget();
      return;
    }

    if (qChanged) {
      _localAnimatedAnswer = null;
      transitionToNextGatesSmoothly();
      updateStudentLockOverlay();
      if (_cfg.soundEnabled && msg.enabled) {
        clearTimeout(_nextPromptTimer);
        _nextPromptTimer = setTimeout(() => speakCurrentTarget(), 180);
      }
      return;
    }

    // Same question status/feedback sync
    const qEl = document.getElementById('lcl-hud-q');
    const pEl = document.getElementById('lcl-hud-pts');
    const cEl = document.getElementById('lcl-hud-correct');
    const wEl = document.getElementById('lcl-hud-wrong');
    const tCorEl = document.getElementById('lcl-tbar-correct');
    const tWrgEl = document.getElementById('lcl-tbar-wrong');
    const fillEl = document.getElementById('lcl-progress-fill');
    if (qEl) qEl.textContent = `السؤال ${_qIdx + 1} من ${_cfg.questionCount}`;
    if (pEl) pEl.textContent = `🏆 النقاط: ${_points}`;
    if (cEl) cEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (wEl) wEl.textContent = `❌ الخاطئة: ${_wrongCount}`;
    if (tCorEl) tCorEl.textContent = `✅ الصحيحة: ${_correctCount}`;
    if (tWrgEl) tWrgEl.textContent = `❌ الخاطئة: ${_wrongCount}`;
    if (fillEl) fillEl.style.width = `${Math.round(((_questionSolved ? _qIdx + 1 : _qIdx) / Math.max(1, _cfg.questionCount)) * 100)}%`;

    if (s.actionTag === 'answer-ok' && s.actionMeta) {
      const matched = Boolean(
        _localAnimatedAnswer
        && _localAnimatedAnswer.roundId === _roundId
        && _localAnimatedAnswer.qIdx === _qIdx
        && _localAnimatedAnswer.choiceKey === s.actionMeta.choiceKey
        && _localAnimatedAnswer.ok
      );
      if (!matched) applyCorrectVisuals(Number(s.actionMeta.choiceIdx) || 0);
    } else if (s.actionTag === 'answer-wrong' && s.actionMeta) {
      const matchedW = Boolean(
        _localAnimatedAnswer
        && _localAnimatedAnswer.roundId === _roundId
        && _localAnimatedAnswer.qIdx === _qIdx
        && _localAnimatedAnswer.choiceKey === s.actionMeta.choiceKey
        && !_localAnimatedAnswer.ok
      );
      if (!matchedW) applyWrongVisuals(Number(s.actionMeta.choiceIdx) || 0);
      _localAnimatedAnswer = null;
    } else if (s.actionTag === 'speak' && msg.enabled) {
      speakCurrentTarget();
    }
    updateStudentLockOverlay();
  }

  function applyRemoteCommand(cmd) {
    if (!cmd || !cmd.type || isRemoteStudent()) return;
    if (!global.AyatGamesRemote || !global.AyatGamesRemote.isEnabled()) return;
    const p = cmd.payload || {};
    if (cmd.type === 'ANSWER') {
      if (_screenMode !== 'play' || Number(p.qIdx) !== _qIdx) return;
      const idx = Number(p.choiceIdx);
      if (!Number.isInteger(idx) || idx < 0 || idx >= _currentChoices.length) return;
      handleAnswer(p.choiceKey, idx, { fromRemoteCommand: true });
    } else if (cmd.type === 'SPEAK_TARGET') {
      if (_screenMode === 'play') speakCurrentTarget();
    } else if (cmd.type === 'SET_CFG') {
      applyRemoteCfgObject(p.cfg);
      saveCfg(_cfg);
      if (_screenMode === 'setup') render();
      else if (_screenMode === 'play') renderPlayUiOnly();
      pushRemoteSnapshot('cfg-update');
    } else if (cmd.type === 'START_ROUND') {
      if (p.cfg) {
        applyRemoteCfgObject(p.cfg);
        saveCfg(_cfg);
      }
      startNewRound();
    } else if (cmd.type === 'OPEN_SETUP') {
      _screenMode = 'setup';
      render();
      pushRemoteSnapshot('setup');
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
    if (!isRemoteStudent()) {
      pushRemoteSnapshot('mount');
    }
  }

  global.addEventListener('ayat:sound-changed', (ev) => {
    const enabled = ev && ev.detail ? Boolean(ev.detail.enabled) : true;
    _cfg.soundEnabled = enabled;
    saveCfg(_cfg);
    const liveBtn = document.getElementById('lcl-live-sound-btn');
    if (liveBtn) liveBtn.textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 كتم الصوت';
    const setupBtn = document.getElementById('lcl-setup-sound-btn');
    if (setupBtn) setupBtn.textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 الصوت مكتوم';
  });

  const api = {
    mountInGamesSection,
    dispose: dispose3DScene,
    startNewRound,
    pushRemoteSnapshot,
    getStateSnapshot() {
      return {
        gameName: 'car-letters-3d',
        mode: _screenMode,
        level: _cfg.level,
        questionCount: _cfg.questionCount,
        soundEnabled: _cfg.soundEnabled,
        selectedCount: _cfg.selectedLetters.length,
        qIdx: _qIdx,
        points: _points,
        correctCount: _correctCount,
        wrongCount: _wrongCount,
        currentTarget: _currentTarget,
        choices: _currentChoices.map((x) => ({ key: x.key, display: x.display, form: x.form })),
        carState: _carState,
        carLaneX: _carLaneX,
        carTargetX: _carTargetX,
        carZ: _carZ,
        driveSpeed: _driveSpeed,
        carTextureLoaded: Boolean(_carRig && _carRig.userData && _carRig.userData.carTextureLoaded),
        treeTextureLoaded: _treeTextureLoaded,
        treeCount: _trees.length,
        audioPlayCount: _audioPlayCount,
        lastAudioInfo: { ..._lastAudioInfo }
      };
    }
  };

  global.AyatListenLetterGame = api;
  global.AyatCarLettersGame = api;
})(window);
