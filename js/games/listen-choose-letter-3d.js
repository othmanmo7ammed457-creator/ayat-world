/**
 * Interactive 3D Educational Game: مغامرة سيارة الحروف 3D (Letters Car Adventure 3D)
 * Hosted inside #screen-games (قسم الألعاب 🎮)
 *
 * Features:
 * - True Three.js 3D Cartoon Street Scene: moving road dashes, green lawns, flowers,
 *   scrolling green trees, floating white clouds, glowing sun, cute 3D pink cartoon car
 *   with spinning 3D wheels & cheerful driver, steering & driving underneath 3 wide 3D road gates!
 * - Real human-recorded Arabic phonetic letter MP3s (MIT licensed bundle in assets/audio/letters/)
 *   + seamless Web Audio buffer splicing for Sukoon & Tanween + Car/Feedback SFX (zero TTS freeze!)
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
    { hex: '#FF3D94', pillar: 0xFF3D94, top: 0xDB1D74, label: 'البوابة الوردية' },
    { hex: '#0EA5E9', pillar: 0x0EA5E9, top: 0x0284C7, label: 'البوابة السماوية' },
    { hex: '#F59E0B', pillar: 0xF59E0B, top: 0xD97706, label: 'البوابة الذهبية' }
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
  let _gateNodes = [];
  let _roadStripes = [];
  let _trees = [];
  let _flowers = [];
  let _clouds = [];
  let _carRig = null;
  let _carWheels = [];
  let _starsFx = [];
  let _carState = 'idle'; // 'idle' | 'driving' | 'shaking'
  let _carLaneX = 0;
  let _carTargetX = 0;
  let _carZ = 2.6;
  let _carShakeT = 0;
  let _gatesZ = -5.2;
  let _gatesTargetZ = -5.2;
  let _speedMult = 1.0;

  // Audio Tracking & Decode Cache
  let _localCtx = null;
  const _bufferCache = new Map();
  let _activeBufferSources = [];
  let _activeHtmlAudio = null;
  let _audioPlayCount = 0;
  let _lastAudioInfo = { src: '', mode: 'none', form: '' };

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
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
    const subset = (lettersList || ARABIC_LETTERS.slice(0, 6)).slice(0, 12);
    loadDecodedMp3(`${AUDIO_BASE}01_f.mp3`);
    loadDecodedMp3(`${AUDIO_BASE}25_f.mp3`);
    subset.forEach((l) => {
      loadDecodedMp3(`${AUDIO_BASE}${l.audioId}_f.mp3`);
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
    gain.gain.linearRampToValueAtTime(1.0, atTimeSec + Math.max(0.012, fadeInSec || 0.018));
    if (fadeOutSec > 0) {
      gain.gain.setValueAtTime(1.0, Math.max(atTimeSec + 0.02, atTimeSec + safeDur - fadeOutSec));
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
    gain.connect(ctx.destination);
    src.start(atTimeSec, safeOffset, safeDur);
    _activeBufferSources.push(src);
    return safeDur;
  }

  async function playTargetPhoneme(item) {
    if (!item || !_cfg.soundEnabled) return;
    const meta = LETTER_MAP.get(item.letterCh) || ARABIC_LETTERS[0];
    const form = item.form || 'fatha';
    const suffix = form === 'kasra' || form === 'tanK' ? 'k' : form === 'damma' || form === 'tanD' ? 'd' : 'f';
    const primaryUrl = `${AUDIO_BASE}${meta.audioId}_${suffix}.mp3`;

    _audioPlayCount += 1;
    const ctx = getAudioCtx();
    stopCurrentSpeechAudio();

    // Level 1, 2, 3: pure untouched MIT human MP3 for the letter + Fatha/Kasra/Damma!
    if (form === 'fatha' || form === 'kasra' || form === 'damma') {
      _lastAudioInfo = { src: primaryUrl, mode: 'mp3', form };
      const buf = await loadDecodedMp3(primaryUrl);
      if (buf && ctx) {
        if (ctx.state === 'suspended') {
          try { await ctx.resume(); } catch (_e) {}
        }
        try {
          scheduleDecodedSlice(ctx, buf, 0, buf.duration, ctx.currentTime + 0.01, 0.008, 0.02, 0);
          return;
        } catch (_e) {}
      }
      const played = await playHtmlAudioFile(primaryUrl, 0);
      if (!played) {
        _lastAudioInfo = { src: primaryUrl, mode: 'webaudio-fallback', form };
        playFormantFallback(item);
      }
      return;
    }

    // Level 4A — Sukoon (e.g. أَبْ / أَسْ / أَمْ): join human "أَ" (01_f) + consonant hold from target letter MP3
    if (form === 'sukun') {
      const aUrl = `${AUDIO_BASE}01_f.mp3`;
      const consUrl = `${AUDIO_BASE}${meta.audioId}_f.mp3`;
      _lastAudioInfo = { src: `${aUrl}+${consUrl}`, mode: 'mp3-splice', form };

      const [bufA, bufC] = await Promise.all([loadDecodedMp3(aUrl), loadDecodedMp3(consUrl)]);
      if (bufA && bufC && ctx) {
        if (ctx.state === 'suspended') {
          try { await ctx.resume(); } catch (_e) {}
        }
        try {
          const t0 = ctx.currentTime + 0.015;
          const aLen = Math.min(0.21, bufA.duration * 0.62);
          scheduleDecodedSlice(ctx, bufA, 0.02, aLen, t0, 0.01, 0.035, 0);

          const consHold = meta.sType === 'fric' || meta.sType === 'nasal' ? 0.165 : meta.sType === 'liq' ? 0.15 : 0.125;
          const t1 = t0 + aLen - 0.025;
          scheduleDecodedSlice(ctx, bufC, 0.01, consHold, t1, 0.015, 0.045, 0);
          return;
        } catch (_e) {}
      }
      const ok = await playHtmlAudioFile(consUrl, 190);
      if (!ok) {
        _lastAudioInfo = { src: consUrl, mode: 'webaudio-fallback', form };
        playFormantFallback(item);
      }
      return;
    }

    // Level 4B — Tanween (بًا / بٍ / بٌ): join base vowel human MP3 + soft nasal /n/ coda from 25_f (na)
    const nasalUrl = `${AUDIO_BASE}25_f.mp3`;
    _lastAudioInfo = { src: `${primaryUrl}+${nasalUrl}`, mode: 'mp3-splice', form };
    const [bufBase, bufN] = await Promise.all([loadDecodedMp3(primaryUrl), loadDecodedMp3(nasalUrl)]);
    if (bufBase && bufN && ctx) {
      if (ctx.state === 'suspended') {
        try { await ctx.resume(); } catch (_e) {}
      }
      try {
        const t0 = ctx.currentTime + 0.015;
        const baseHold = Math.min(0.27, bufBase.duration * 0.72);
        scheduleDecodedSlice(ctx, bufBase, 0.01, baseHold, t0, 0.01, 0.04, 0);
        scheduleDecodedSlice(ctx, bufN, 0.02, 0.155, t0 + baseHold - 0.035, 0.028, 0.085, 780);
        return;
      } catch (_e) {}
    }
    const ok = await playHtmlAudioFile(primaryUrl, 0);
    if (!ok) {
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
          eng.type = 'sawtooth';
          eng.frequency.setValueAtTime(115, now);
          eng.frequency.exponentialRampToValueAtTime(245, now + 0.36);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 460;
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
          eng.connect(lp);
          lp.connect(gain);
          gain.connect(ctx.destination);
          eng.start(now);
          eng.stop(now + 0.44);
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
    getAudioCtx(); // Synchronous unlock on click!
    if (!getActiveLettersPool().length) {
      _cfg.selectedLetters = ARABIC_LETTERS.map((x) => x.ch);
      saveCfg(_cfg);
    }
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
    _speedMult = 1.0;
    _screenMode = 'play';
    warmUpAudioBuffers(getActiveLettersPool());
    drawNextQuestion();
    render();
    speakCurrentTarget(); // Play immediately inside user-click activation!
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

  function handleAnswer(choiceKey, choiceIdx) {
    if (_screenMode !== 'play' || _questionSolved || _carState === 'driving' || !_currentTarget) return;
    getAudioCtx();
    const btns = document.querySelectorAll('.lcl-choice-btn');
    const chosenBtn = btns[choiceIdx];

    if (choiceKey === _currentTarget.key) {
      _questionSolved = true;
      _correctCount += 1;
      _points += 10;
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

      // Steer & Drive Car right underneath the chosen 3D gate!
      _carTargetX = LANE_X[choiceIdx] ?? 0;
      _carState = 'driving';
      _speedMult = 3.1;
      spawnCarStarBurst(_carTargetX, _gatesZ + 1.2);
      if (_gateNodes[choiceIdx] && _gateNodes[choiceIdx].borderMat) {
        _gateNodes[choiceIdx].borderMat.color.setHex(0xfde047);
      }

      // Award a star quietly in profile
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

      setTimeout(() => {
        if (_screenMode !== 'play') return;
        if (_qIdx + 1 >= _cfg.questionCount) {
          _screenMode = 'win';
          playCarFeedbackAudio('win');
          render();
        } else {
          _qIdx += 1;
          drawNextQuestion();
          _carState = 'idle';
          _carZ = 2.6;
          _carTargetX = 0;
          _speedMult = 1.0;
          _gatesZ = -21.0;
          _gatesTargetZ = -5.2;
          renderPlayUiOnly();
          rebuild3DGates();
          setTimeout(() => speakCurrentTarget(), 120);
        }
      }, 1050);
    } else {
      _wrongCount += 1;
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
    if (_rafId) {
      global.cancelAnimationFrame(_rafId);
      _rafId = 0;
    }
    if (_scene3d && _scene3d.renderer) {
      try { _scene3d.renderer.dispose(); } catch (_e) {}
    }
    _scene3d = null;
    _gatesGroup = null;
    _gateNodes = [];
    _roadStripes = [];
    _trees = [];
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

    const pinkPaint = new T.MeshStandardMaterial({ color: 0xff3d94, roughness: 0.25, metalness: 0.12 });
    const whiteTrim = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const glassMat = new T.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.25 });
    const bumperMat = new T.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 });

    // Main lower chassis
    const body = new T.Mesh(new T.BoxGeometry(1.72, 0.62, 2.55), pinkPaint);
    body.position.y = 0.52;
    body.castShadow = true;
    rig.add(body);

    // Racing hood / stripes
    const hood = new T.Mesh(new T.BoxGeometry(0.56, 0.04, 2.52), whiteTrim);
    hood.position.set(0, 0.84, 0);
    rig.add(hood);

    // Rounded cute cabin roof + rear & front windshields
    const cabin = new T.Mesh(new T.BoxGeometry(1.42, 0.58, 1.38), whiteTrim);
    cabin.position.set(0, 1.1, 0.15);
    cabin.castShadow = true;
    const windowBox = new T.Mesh(new T.BoxGeometry(1.46, 0.4, 1.24), glassMat);
    windowBox.position.set(0, 1.08, 0.15);
    rig.add(cabin, windowBox);

    // Cute driver helmet peeking through cabin window
    const driverHead = new T.Mesh(
      new T.SphereGeometry(0.24, 12, 12),
      new T.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.5 })
    );
    driverHead.position.set(0, 1.06, 0.15);
    rig.add(driverHead);

    // Front & rear bumpers + glowing tail/head lights
    const frontBump = new T.Mesh(new T.BoxGeometry(1.82, 0.18, 0.22), bumperMat);
    frontBump.position.set(0, 0.3, -1.28);
    const rearBump = new T.Mesh(new T.BoxGeometry(1.82, 0.18, 0.22), bumperMat);
    rearBump.position.set(0, 0.3, 1.28);
    rig.add(frontBump, rearBump);

    const headMat = new T.MeshBasicMaterial({ color: 0xfef08a });
    const tailMat = new T.MeshBasicMaterial({ color: 0xef4444 });
    [-0.58, 0.58].forEach((lx) => {
      const hl = new T.Mesh(new T.SphereGeometry(0.14, 10, 10), headMat);
      hl.position.set(lx, 0.55, -1.28);
      const tl = new T.Mesh(new T.SphereGeometry(0.15, 10, 10), tailMat);
      tl.position.set(lx, 0.55, 1.29);
      rig.add(hl, tl);
    });

    // Cute Star spoiler badge on back
    const starBadge = new T.Mesh(new T.OctahedronGeometry(0.18, 0), new T.MeshBasicMaterial({ color: 0xfde047 }));
    starBadge.position.set(0, 1.48, 0.45);
    rig.add(starBadge);

    // 4 real rotating 3D wheels (rubber tire + bright white hubcap spokes)
    const tireMat = new T.MeshLambertMaterial({ color: 0x1e293b });
    const rimMat = new T.MeshLambertMaterial({ color: 0xffffff });
    const wheelCoords = [
      [-0.92, 0.34, -0.78],
      [0.92, 0.34, -0.78],
      [-0.92, 0.34, 0.78],
      [0.92, 0.34, 0.78]
    ];
    wheelCoords.forEach(([wx, wy, wz]) => {
      const wg = new T.Group();
      wg.position.set(wx, wy, wz);
      const tire = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.24, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      const hub = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.26, 8), rimMat);
      hub.rotation.z = Math.PI / 2;
      const spoke = new T.Mesh(new T.BoxGeometry(0.28, 0.32, 0.08), pinkPaint);
      wg.add(tire, hub, spoke);
      rig.add(wg);
      wheels.push(wg);
    });

    return { rig, wheels };
  }

  function build3DScene() {
    dispose3DScene();
    const canvas = document.getElementById('lcl-3d-canvas');
    if (!canvas || !global.THREE) return;

    const T = global.THREE;
    const width = Math.max(300, canvas.clientWidth || 780);
    const height = Math.max(240, canvas.clientHeight || 355);

    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (_e) {
      return;
    }
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;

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

    // Scrolling Green Trees & Cartoon Flowers on both sides of the street
    const trunkMat = new T.MeshLambertMaterial({ color: 0x92400e });
    const leafMats = [
      new T.MeshLambertMaterial({ color: 0x16a34a }),
      new T.MeshLambertMaterial({ color: 0x15803d }),
      new T.MeshLambertMaterial({ color: 0x4ade80 })
    ];
    const flowerColors = [0xff3d94, 0xfacc15, 0xf472b6, 0x38bdf8];

    for (let i = 0; i < 12; i++) {
      const zPos = 8 - i * 4.8;
      [-1, 1].forEach((side, sIdx) => {
        const tg = new T.Group();
        const trunk = new T.Mesh(new T.CylinderGeometry(0.24, 0.34, 1.7, 8), trunkMat);
        trunk.position.y = 0.85;
        const top1 = new T.Mesh(new T.SphereGeometry(1.15, 12, 10), leafMats[(i + sIdx) % 3]);
        top1.position.y = 2.15;
        const top2 = new T.Mesh(new T.SphereGeometry(0.78, 10, 10), leafMats[(i + sIdx + 1) % 3]);
        top2.position.set(0.35 * side, 2.65, 0);
        tg.add(trunk, top1, top2);
        tg.position.set(side * (8.6 + (i % 2) * 1.4), 0, zPos);
        scene.add(tg);
        _trees.push(tg);

        // Flower cluster near curb
        const fl = new T.Group();
        const fHead = new T.Mesh(
          new T.SphereGeometry(0.24, 8, 8),
          new T.MeshBasicMaterial({ color: flowerColors[(i + sIdx) % flowerColors.length] })
        );
        fHead.position.y = 0.28;
        const fStem = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.26, 6), leafMats[0]);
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

    // 3 Wide Road Gates Container
    _gatesGroup = new T.Group();
    _gatesGroup.position.z = _gatesZ;
    scene.add(_gatesGroup);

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
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const sec = now * 0.001;

      const curW = Math.max(300, canvas.clientWidth);
      const curH = Math.max(240, canvas.clientHeight);
      if (canvas.width !== Math.round(curW * renderer.getPixelRatio())) {
        renderer.setSize(curW, curH, false);
        camera.aspect = curW / curH;
        camera.updateProjectionMatrix();
      }

      // Clouds drift
      for (const cg of _clouds) {
        cg.group.position.x += cg.speed * dt;
        if (cg.group.position.x > 18) cg.group.position.x = -18;
      }

      // Endless Forward Driving Illusion: Road stripes, trees, flowers scroll toward camera!
      const roadSpeed = 7.5 * _speedMult;
      for (const st of _roadStripes) {
        st.position.z += roadSpeed * dt;
        if (st.position.z > 11) st.position.z -= 58.8;
      }
      for (const tr of _trees) {
        tr.position.z += roadSpeed * dt;
        if (tr.position.z > 11) tr.position.z -= 57.6;
      }
      for (const fl of _flowers) {
        fl.position.z += roadSpeed * dt;
        if (fl.position.z > 11) fl.position.z -= 57.6;
      }

      // Gates smoothly glide into place when spawning next question
      _gatesZ += (_gatesTargetZ - _gatesZ) * Math.min(1, dt * 6.5);
      _gatesGroup.position.z = _gatesZ;

      for (const gn of _gateNodes) {
        if (gn.shakeT > 0) {
          gn.shakeT = Math.max(0, gn.shakeT - dt);
          gn.group.rotation.z = Math.sin(gn.shakeT * 38) * 0.11;
        } else {
          gn.group.rotation.z = 0;
        }
      }

      // Animate Car Steering, Driving Through Gate, Bobbing & Wheel Rotation!
      _carLaneX += (_carTargetX - _carLaneX) * Math.min(1, dt * 8.5);
      let shakeX = 0;
      if (_carState === 'shaking' && _carShakeT > 0) {
        _carShakeT = Math.max(0, _carShakeT - dt);
        shakeX = Math.sin(_carShakeT * 42) * 0.28;
        if (_carShakeT <= 0) _carState = 'idle';
      }
      if (_carState === 'driving') {
        _carZ += (-7.8 - _carZ) * Math.min(1, dt * 4.4);
      } else {
        _carZ += (2.6 - _carZ) * Math.min(1, dt * 5.0);
      }

      const steerDiff = _carTargetX - _carLaneX;
      _carRig.position.set(_carLaneX + shakeX, Math.abs(Math.sin(sec * 14)) * 0.035, _carZ);
      _carRig.rotation.y = Math.max(-0.32, Math.min(0.32, -steerDiff * 0.14));
      _carRig.rotation.z = Math.max(-0.12, Math.min(0.12, steerDiff * 0.05));

      const wheelSpin = dt * 11 * _speedMult;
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
      </div>
    `;

    document.querySelectorAll('#lcl-levels-grid [data-lcl-level]').forEach((btn) => {
      btn.onclick = () => {
        _cfg.level = btn.getAttribute('data-lcl-level');
        saveCfg(_cfg);
        document.querySelectorAll('#lcl-levels-grid [data-lcl-level]').forEach((b) => b.classList.toggle('is-active', b === btn));
      };
    });

    document.getElementById('lcl-qcount-sel').onchange = (e) => {
      _cfg.questionCount = Math.max(3, Number(e.target.value) || 8);
      saveCfg(_cfg);
    };

    document.getElementById('lcl-setup-sound-btn').onclick = () => {
      getAudioCtx();
      syncSoundEnabled(!_cfg.soundEnabled);
      render();
      if (_cfg.soundEnabled) playCarFeedbackAudio('good');
    };

    document.querySelectorAll('[data-noor-group]').forEach((btn) => {
      btn.onclick = () => {
        const gid = btn.getAttribute('data-noor-group');
        const g = NOOR_GROUPS.find((x) => x.id === gid);
        if (g) {
          _cfg.selectedLetters = g.chars.slice();
          saveCfg(_cfg);
          render();
          if (_cfg.soundEnabled && g.chars.length) {
            playTargetPhoneme({ letterCh: g.chars[0], form: 'fatha' });
          }
        }
      };
    });

    document.getElementById('lcl-btn-clear').onclick = () => {
      _cfg.selectedLetters = ['أ'];
      saveCfg(_cfg);
      render();
    };

    document.querySelectorAll('#lcl-letters-grid [data-lcl-ch]').forEach((btn) => {
      btn.onclick = () => {
        getAudioCtx();
        const ch = btn.getAttribute('data-lcl-ch');
        const next = new Set(_cfg.selectedLetters);
        if (next.has(ch)) {
          if (next.size > 1) next.delete(ch);
        } else {
          next.add(ch);
        }
        _cfg.selectedLetters = Array.from(next);
        saveCfg(_cfg);
        btn.classList.toggle('is-selected', next.has(ch));
        const cntEl = document.getElementById('lcl-selected-count');
        if (cntEl) cntEl.textContent = `(المختار: ${next.size})`;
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
              <strong style="font-size:0.86rem;color:#334155;">🎛️ تحكم المعلمة السريع:</strong>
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
      </div>
    `;

    document.getElementById('lcl-hear-btn').onclick = () => {
      getAudioCtx();
      speakCurrentTarget();
    };
    document.getElementById('lcl-live-level').onchange = (e) => {
      _cfg.level = LEVEL_DEFS.some((lv) => lv.id === e.target.value) ? e.target.value : 'level1';
      saveCfg(_cfg);
      startNewRound();
    };
    document.getElementById('lcl-live-qcount').onchange = (e) => {
      _cfg.questionCount = Math.max(3, Number(e.target.value) || 8);
      saveCfg(_cfg);
      renderPlayUiOnly();
    };
    document.getElementById('lcl-live-sound-btn').onclick = (e) => {
      getAudioCtx();
      syncSoundEnabled(!_cfg.soundEnabled);
      e.target.textContent = _cfg.soundEnabled ? '🔊 الصوت مفعّل' : '🔇 كتم الصوت';
      if (_cfg.soundEnabled) speakCurrentTarget();
    };
    document.getElementById('lcl-live-edit-btn').onclick = () => {
      _screenMode = 'setup';
      render();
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
          style="background:linear-gradient(180deg, ${th.hex}, #1e293b 245%);">
          <span>${item.display}</span>
          <span style="font-size:0.78rem;font-weight:800;opacity:0.92;">🚗 ${th.label}</span>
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
          <div class="lcl-win-car-stage">✨ 🚗 🏁 🌟</div>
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
              ⚙️ إعدادات المعلمة
            </button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('lcl-win-again').onclick = startNewRound;
    document.getElementById('lcl-win-setup').onclick = () => {
      _screenMode = 'setup';
      render();
    };
  }

  function render() {
    const mount = document.getElementById(_mountId);
    if (!mount) return;
    if (_screenMode === 'play') renderPlayView(mount);
    else if (_screenMode === 'win') renderWinView(mount);
    else renderSetupView(mount);
  }

  function mountInGamesSection(containerId) {
    if (containerId) _mountId = containerId;
    render();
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
        audioPlayCount: _audioPlayCount,
        lastAudioInfo: { ..._lastAudioInfo }
      };
    }
  };

  global.AyatListenLetterGame = api;
  global.AyatCarLettersGame = api;
})(window);
