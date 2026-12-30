/**
 * Interactive 3D Educational Game: اسمع واختار الحرف (Listen & Choose the Letter 3D)
 * Embedded directly inside #screen-hub (عالم الطفل) replacing the removed circular disc.
 * Features:
 * - Complete 28 Arabic letters & 26 English letters (A-Z)
 * - Teacher Setup Screen + Live Teacher Control Panel during gameplay (persisted config)
 * - Difficulty modes: Easy (2), Medium (3), Hard (4) choices
 * - True Three.js 3D Cartoon River Scene with drifting clouds, trees, moving colorful 3D character boats,
 *   3D CanvasTexture letter signboards, pointer raycasting on 3D boats + large touch cards
 * - Zero external audio URLs: Web Speech API proper Arabic/English pronunciation + Web Audio chimes
 */
(function (global) {
  'use strict';

  const LS_CFG_KEY = 'ayat_listen_letter_3d_cfg_v1';

  const ARABIC_LETTERS = [
    { ch: 'أ', speak: 'ألف' }, { ch: 'ب', speak: 'باء' }, { ch: 'ت', speak: 'تاء' },
    { ch: 'ث', speak: 'ثاء' }, { ch: 'ج', speak: 'جيم' }, { ch: 'ح', speak: 'حاء' },
    { ch: 'خ', speak: 'خاء' }, { ch: 'د', speak: 'دال' }, { ch: 'ذ', speak: 'ذال' },
    { ch: 'ر', speak: 'راء' }, { ch: 'ز', speak: 'زاي' }, { ch: 'س', speak: 'سين' },
    { ch: 'ش', speak: 'شين' }, { ch: 'ص', speak: 'صاد' }, { ch: 'ض', speak: 'ضاد' },
    { ch: 'ط', speak: 'طاء' }, { ch: 'ظ', speak: 'ظاء' }, { ch: 'ع', speak: 'عين' },
    { ch: 'غ', speak: 'غين' }, { ch: 'ف', speak: 'فاء' }, { ch: 'ق', speak: 'قاف' },
    { ch: 'ك', speak: 'كاف' }, { ch: 'ل', speak: 'لام' }, { ch: 'م', speak: 'ميم' },
    { ch: 'ن', speak: 'نون' }, { ch: 'هـ', speak: 'هاء' }, { ch: 'و', speak: 'واو' },
    { ch: 'ي', speak: 'ياء' }
  ];

  const ENGLISH_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => ({ ch, speak: ch }));

  const BOAT_THEMES = [
    { hex: '#FF3D94', hull: 0xFF3D94, accent: 0xFBBF24, mascot: 0xFDE68A, name: 'الوردي' },
    { hex: '#0EA5E9', hull: 0x0EA5E9, accent: 0xFFFFFF, mascot: 0xBAE6FD, name: 'السماوي' },
    { hex: '#F59E0B', hull: 0xF59E0B, accent: 0xFFFBEB, mascot: 0xFED7AA, name: 'الذهبي' },
    { hex: '#10B981', hull: 0x10B981, accent: 0xECFDF5, mascot: 0xA7F3D0, name: 'الأخضر' }
  ];

  const DIFF_COUNTS = { easy: 2, medium: 3, hard: 4 };

  const I18N = {
    ar: {
      dir: 'rtl',
      gameTitle: '🎧 اسمع واختار الحرف 3D',
      gameSub: 'اسمع صوت الحرف ثم اضغط على الشخصية أو القارب الذي يحمله في المشهد ثلاثي الأبعاد!',
      setupHeading: '👩‍🏫 إعدادات المعلم قبل بدء اللعبة',
      langLabel: 'لغة الحروف:',
      arOpt: 'الحروف العربية (28 حرفاً)',
      enOpt: 'الحروف الإنجليزية (A - Z)',
      diffLabel: 'مستوى الصعوبة:',
      diffEasy: 'سهل (حرفين)',
      diffMedium: 'متوسط (3 حروف)',
      diffHard: 'متقدم (4 حروف)',
      qCountLabel: 'عدد الأسئلة:',
      soundLabel: 'المؤثرات والصوت:',
      soundOn: '🔊 الصوت مفعّل',
      soundOff: '🔇 الصوت متوقف',
      pickLettersLabel: 'اختر الحروف المطلوبة لهذه الحصة:',
      selectAll: 'تحديد الكل',
      clearAll: 'مسح الكل',
      firstSix: 'أول 6 حروف',
      selectedCountFmt: (n) => `الحروف المختارة: ${n}`,
      startBtn: '🚀 ابدأ اللعبة الآن',
      listenBtn: '🔊 اسمع الحرف',
      promptAsk: 'اضغط على القارب الحامل للحرف الذي سمعته:',
      correctFmt: (n) => `✅ صحيحة: ${n}`,
      wrongFmt: (n) => `❌ خاطئة: ${n}`,
      qProgressFmt: (cur, tot) => `السؤال ${cur} من ${tot}`,
      praiseMsgs: ['أحسنت! ممتاز!', 'رائع يا بطل!', 'مبدع! استمر!'],
      retryMsg: 'حاول مرة أخرى 💪',
      teacherBarTitle: '🎛️ تحكم المعلم المباشر:',
      editLettersBtn: '✏️ تعديل الحروف',
      restartBtn: '🔄 إعادة من البداية',
      finishTitle: '🏆 أحسنت! أتممت الجولة بإتقان!',
      finishPlayAgain: '🔄 لعب جولة جديدة',
      finishSetup: '⚙️ العودة لإعدادات المعلم'
    },
    en: {
      dir: 'ltr',
      gameTitle: '🎧 Listen & Choose the Letter 3D',
      gameSub: 'Listen to the letter sound, then tap the colorful 3D boat carrying the matching letter!',
      setupHeading: '👩‍🏫 Teacher Settings',
      langLabel: 'Alphabet Language:',
      arOpt: 'Arabic Letters (28)',
      enOpt: 'English Letters (A - Z)',
      diffLabel: 'Difficulty Level:',
      diffEasy: 'Easy (2 choices)',
      diffMedium: 'Medium (3 choices)',
      diffHard: 'Hard (4 choices)',
      qCountLabel: 'Number of Questions:',
      soundLabel: 'Sound & Voice:',
      soundOn: '🔊 Sound On',
      soundOff: '🔇 Sound Muted',
      pickLettersLabel: 'Select Letters for This Lesson:',
      selectAll: 'Select All',
      clearAll: 'Clear',
      firstSix: 'First 6',
      selectedCountFmt: (n) => `Selected: ${n}`,
      startBtn: '🚀 Start 3D Game',
      listenBtn: '🔊 Hear Letter',
      promptAsk: 'Tap the 3D boat carrying the letter you heard:',
      correctFmt: (n) => `✅ Correct: ${n}`,
      wrongFmt: (n) => `❌ Wrong: ${n}`,
      qProgressFmt: (cur, tot) => `Question ${cur} of ${tot}`,
      praiseMsgs: ['Excellent! Great job!', 'Awesome!', 'Well done!'],
      retryMsg: 'Try again! 💪',
      teacherBarTitle: '🎛️ Live Teacher Controls:',
      editLettersBtn: '✏️ Edit Letters',
      restartBtn: '🔄 Restart',
      finishTitle: '🏆 Awesome! You completed all questions!',
      finishPlayAgain: '🔄 Play Again',
      finishSetup: '⚙️ Teacher Settings'
    }
  };

  function loadCfg() {
    const def = {
      lang: 'ar',
      difficulty: 'medium',
      questionCount: 8,
      soundEnabled: true,
      selectedAr: ARABIC_LETTERS.map((x) => x.ch),
      selectedEn: ENGLISH_LETTERS.map((x) => x.ch)
    };
    try {
      const raw = global.localStorage.getItem(LS_CFG_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        lang: parsed.lang === 'en' ? 'en' : 'ar',
        difficulty: DIFF_COUNTS[parsed.difficulty] ? parsed.difficulty : 'medium',
        questionCount: Math.max(1, Math.min(56, Number(parsed.questionCount) || 8)),
        soundEnabled: parsed.soundEnabled !== false,
        selectedAr: Array.isArray(parsed.selectedAr) && parsed.selectedAr.length ? parsed.selectedAr : def.selectedAr,
        selectedEn: Array.isArray(parsed.selectedEn) && parsed.selectedEn.length ? parsed.selectedEn : def.selectedEn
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

  let _cfg = loadCfg();
  let _screenMode = 'setup'; // 'setup' | 'play' | 'win'
  let _bag = [];
  let _qIdx = 0;
  let _correctCount = 0;
  let _wrongCount = 0;
  let _currentTarget = null;
  let _currentChoices = [];
  let _questionSolved = false;
  let _boatsState = [];
  let _scene3d = null;
  let _waterMesh = null;
  let _clouds = [];
  let _rafId = 0;
  let _feedbackTimer = 0;

  function getPool(lang) {
    return lang === 'en' ? ENGLISH_LETTERS : ARABIC_LETTERS;
  }

  function getSelectedSet(lang) {
    const arr = lang === 'en' ? _cfg.selectedEn : _cfg.selectedAr;
    return new Set(arr);
  }

  function setSelectedArray(lang, arr) {
    if (lang === 'en') _cfg.selectedEn = arr;
    else _cfg.selectedAr = arr;
    saveCfg(_cfg);
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function refillBag() {
    const fullPool = getPool(_cfg.lang);
    const chosen = getSelectedSet(_cfg.lang);
    const activeItems = fullPool.filter((item) => chosen.has(item.ch));
    _bag = shuffle(activeItems.length ? activeItems : fullPool);
  }

  function drawNextQuestion() {
    if (!_bag.length) refillBag();
    const target = _bag.shift();
    const choiceNum = DIFF_COUNTS[_cfg.difficulty] || 3;
    const fullPool = getPool(_cfg.lang);
    const chosen = getSelectedSet(_cfg.lang);
    const preferredDistractors = shuffle(fullPool.filter((x) => x.ch !== target.ch && chosen.has(x.ch)));
    const fallbackDistractors = shuffle(fullPool.filter((x) => x.ch !== target.ch && !chosen.has(x.ch)));
    const distractors = preferredDistractors.concat(fallbackDistractors).slice(0, choiceNum - 1);

    _currentTarget = target;
    _currentChoices = shuffle([target, ...distractors]);
    _questionSolved = false;
  }

  let _toneCtx = null;
  function playToneCue(kind) {
    if (!_cfg.soundEnabled) return;
    if (global.RNAudio && typeof global.RNAudio.playChime === 'function') {
      global.RNAudio.playChime(kind);
      return;
    }
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!_toneCtx) _toneCtx = new AC();
      if (_toneCtx.state === 'suspended') _toneCtx.resume().catch(() => {});
      const osc = _toneCtx.createOscillator();
      const gain = _toneCtx.createGain();
      osc.type = kind === 'good' || kind === 'win' ? 'triangle' : 'sine';
      osc.frequency.value = kind === 'win' ? 660 : kind === 'good' ? 523 : 240;
      gain.gain.setValueAtTime(0.16, _toneCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, _toneCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(_toneCtx.destination);
      osc.start();
      osc.stop(_toneCtx.currentTime + 0.26);
    } catch (_e) {}
  }

  function speakText(text, lang) {
    if (!_cfg.soundEnabled) return;
    try {
      if (!global.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text || ''));
      const targetPrefix = lang === 'en' ? 'en' : 'ar';
      const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
      const match = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(targetPrefix));
      if (match) u.voice = match;
      u.lang = match ? match.lang : (lang === 'en' ? 'en-US' : 'ar-SA');
      u.rate = lang === 'ar' ? 0.92 : 0.9;
      u.pitch = 1.06;
      u.volume = 1.0;
      global.speechSynthesis.speak(u);
    } catch (_e) {}
  }

  function speakCurrentTarget() {
    if (!_currentTarget) return;
    playToneCue('tick');
    speakText(_currentTarget.speak, _cfg.lang);
  }

  function startNewRound() {
    const selCount = getSelectedSet(_cfg.lang).size;
    if (selCount < 1) {
      setSelectedArray(_cfg.lang, getPool(_cfg.lang).map((x) => x.ch));
    }
    _qIdx = 0;
    _correctCount = 0;
    _wrongCount = 0;
    _bag = [];
    _screenMode = 'play';
    drawNextQuestion();
    render();
    setTimeout(() => speakCurrentTarget(), 240);
  }

  function handleAnswer(letterChar, choiceIdx) {
    if (_screenMode !== 'play' || _questionSolved || !_currentTarget) return;
    const t = I18N[_cfg.lang];
    const btns = document.querySelectorAll('.lcl-choice-btn');
    const chosenBtn = btns[choiceIdx];

    if (letterChar === _currentTarget.ch) {
      _questionSolved = true;
      _correctCount += 1;
      if (chosenBtn) chosenBtn.classList.add('is-correct');
      if (_boatsState[choiceIdx]) {
        _boatsState[choiceIdx].jumpVel = 0.24;
        _boatsState[choiceIdx].glideBoost = 1.8;
      }

      const praise = t.praiseMsgs[Math.floor(Math.random() * t.praiseMsgs.length)];
      showFeedbackBanner(praise, true);
      playToneCue('good');
      speakText(praise, _cfg.lang);

      // Update active child stars quietly without altering unrelated views
      try {
        if (global.RNProfiles && global.RNStorage) {
          const ch = global.RNProfiles.getActiveChild();
          if (ch) {
            ch.stars = Number(ch.stars || 0) + 1;
            global.RNStorage.saveState();
            if (global.RNChildHub && typeof global.RNChildHub.renderHubSummary === 'function') {
              global.RNChildHub.renderHubSummary();
            }
          }
        }
      } catch (_e) {}

      setTimeout(() => {
        if (_screenMode !== 'play') return;
        if (_qIdx + 1 >= _cfg.questionCount) {
          _screenMode = 'win';
          playToneCue('win');
          render();
          if (global.AyatCeremonyScreen && typeof global.AyatCeremonyScreen.launchConfetti === 'function') {
            global.AyatCeremonyScreen.launchConfetti(120);
          }
        } else {
          _qIdx += 1;
          drawNextQuestion();
          renderPlayUiOnly();
          rebuild3DBoats();
          setTimeout(() => speakCurrentTarget(), 260);
        }
      }, 1050);
    } else {
      _wrongCount += 1;
      if (chosenBtn) {
        chosenBtn.classList.remove('is-wrong');
        void chosenBtn.offsetWidth;
        chosenBtn.classList.add('is-wrong');
      }
      if (_boatsState[choiceIdx]) {
        _boatsState[choiceIdx].wobblePhase = 1.0;
      }
      showFeedbackBanner(t.retryMsg, false);
      playToneCue('bad');
      speakText(_cfg.lang === 'en' ? 'Try again' : 'حاول مرة أخرى', _cfg.lang);

      // Update live stats badges immediately while keeping user on the exact same question!
      const corEl = document.getElementById('lcl-hud-correct');
      const wrgEl = document.getElementById('lcl-hud-wrong');
      const tCorEl = document.getElementById('lcl-tbar-correct');
      const tWrgEl = document.getElementById('lcl-tbar-wrong');
      if (corEl) corEl.textContent = t.correctFmt(_correctCount);
      if (wrgEl) wrgEl.textContent = t.wrongFmt(_wrongCount);
      if (tCorEl) tCorEl.textContent = t.correctFmt(_correctCount);
      if (tWrgEl) tWrgEl.textContent = t.wrongFmt(_wrongCount);
    }
  }

  function showFeedbackBanner(msg, isOk) {
    const el = document.getElementById('lcl-feedback-banner');
    if (!el) return;
    clearTimeout(_feedbackTimer);
    el.textContent = msg;
    el.className = `lcl-feedback-banner ${isOk ? 'is-ok' : 'is-try'}`;
    el.classList.remove('hidden');
    _feedbackTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 1100);
  }

  /* =========================================================
     Three.js 3D Cartoon Scene Builder & Interactive Raycaster
  ========================================================= */

  function dispose3DScene() {
    if (_rafId) {
      global.cancelAnimationFrame(_rafId);
      _rafId = 0;
    }
    if (_scene3d && _scene3d.renderer) {
      try {
        _scene3d.renderer.dispose();
      } catch (_e) {}
    }
    _scene3d = null;
    _boatsState = [];
    _clouds = [];
    _waterMesh = null;
  }

  function createLetterSignTexture(letter, bgHex) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 384;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);

    ctx.strokeStyle = bgHex;
    ctx.lineWidth = 28;
    ctx.strokeRect(14, 14, cv.width - 28, cv.height - 28);

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 215px Tahoma, Arial, sans-serif';
    ctx.fillText(letter, cv.width / 2, cv.height / 2 + 12);

    const tex = new global.THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  function build3DScene() {
    dispose3DScene();
    const canvas = document.getElementById('lcl-3d-canvas');
    if (!canvas || !global.THREE) return;

    const T = global.THREE;
    const width = Math.max(300, canvas.clientWidth || 780);
    const height = Math.max(240, canvas.clientHeight || 410);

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
    scene.background = new T.Color(0x87cefa);

    const camera = new T.PerspectiveCamera(46, width / height, 0.1, 140);
    camera.position.set(0, 6.4, 13.8);
    camera.lookAt(0, 0.7, 0);

    // Warm cheerful cartoon lighting
    const hemi = new T.HemisphereLight(0xffffff, 0x38bdf8, 0.95);
    scene.add(hemi);
    const sunLight = new T.DirectionalLight(0xfffbeb, 1.05);
    sunLight.position.set(8, 14, 9);
    sunLight.castShadow = true;
    scene.add(sunLight);

    // Bright cartoon sun sphere in sky
    const sunMesh = new T.Mesh(
      new T.SphereGeometry(1.35, 18, 18),
      new T.MeshBasicMaterial({ color: 0xfde047 })
    );
    sunMesh.position.set(-8.5, 6.2, -16);
    scene.add(sunMesh);

    // Rippling blue river water
    const waterGeo = new T.PlaneGeometry(46, 26, 24, 14);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new T.MeshPhongMaterial({
      color: 0x0ea5e9,
      shininess: 75,
      specular: 0xbae6fd,
      flatShading: true
    });
    _waterMesh = new T.Mesh(waterGeo, waterMat);
    _waterMesh.position.y = -0.35;
    _waterMesh.receiveShadow = true;
    scene.add(_waterMesh);

    // Distant green meadow bank & lush cartoon trees
    const bank = new T.Mesh(
      new T.BoxGeometry(50, 1.6, 8),
      new T.MeshLambertMaterial({ color: 0x22c55e })
    );
    bank.position.set(0, -0.3, -9.5);
    scene.add(bank);

    const treePositions = [-9.5, -5.5, -1.5, 3.2, 7.8, 10.6];
    for (let i = 0; i < treePositions.length; i++) {
      const tg = new T.Group();
      const trunk = new T.Mesh(
        new T.CylinderGeometry(0.24, 0.32, 1.6, 8),
        new T.MeshLambertMaterial({ color: 0x92400e })
      );
      trunk.position.y = 0.8;
      const foliage = new T.Mesh(
        new T.SphereGeometry(1.05, 10, 10),
        new T.MeshLambertMaterial({ color: i % 2 === 0 ? 0x16a34a : 0x4ade80 })
      );
      foliage.position.y = 2.05;
      tg.add(trunk, foliage);
      tg.position.set(treePositions[i], 0.4, -7.2 - (i % 2) * 1.1);
      tg.scale.setScalar(0.85 + (i % 3) * 0.14);
      scene.add(tg);
    }

    // Drifting fluffy 3D clouds
    for (let c = 0; c < 4; c++) {
      const cg = new T.Group();
      const cMat = new T.MeshLambertMaterial({ color: 0xffffff });
      const b1 = new T.Mesh(new T.SphereGeometry(0.9, 10, 10), cMat);
      const b2 = new T.Mesh(new T.SphereGeometry(0.7, 10, 10), cMat);
      b2.position.set(0.85, -0.1, 0);
      const b3 = new T.Mesh(new T.SphereGeometry(0.68, 10, 10), cMat);
      b3.position.set(-0.85, -0.15, 0);
      cg.add(b1, b2, b3);
      cg.position.set(-10 + c * 6.5, 4.8 + (c % 2) * 0.9, -13);
      scene.add(cg);
      _clouds.push({ group: cg, speed: 0.4 + c * 0.12 });
    }

    const boatsContainer = new T.Group();
    scene.add(boatsContainer);

    _scene3d = { T, renderer, scene, camera, canvas, boatsContainer };
    rebuild3DBoats();

    // Pointer picking inside 3D scene
    const raycaster = new T.Raycaster();
    const pointer = new T.Vector2();
    const handlePointer = (ev) => {
      if (!_scene3d || _screenMode !== 'play') return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(boatsContainer.children, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj && obj.userData && obj.userData.choiceIndex === undefined && obj.parent) {
          obj = obj.parent;
        }
        const idx = obj && obj.userData ? obj.userData.choiceIndex : undefined;
        if (idx !== undefined && _currentChoices[idx]) {
          handleAnswer(_currentChoices[idx].ch, idx);
        }
      }
    };
    canvas.addEventListener('click', handlePointer);

    // Animation loop
    let lastT = performance.now();
    const animate = (now) => {
      if (!_scene3d) return;
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const sec = now * 0.001;

      // Resize cleanly if needed
      const curW = Math.max(300, canvas.clientWidth);
      const curH = Math.max(240, canvas.clientHeight);
      if (canvas.width !== Math.round(curW * renderer.getPixelRatio())) {
        renderer.setSize(curW, curH, false);
        camera.aspect = curW / curH;
        camera.updateProjectionMatrix();
      }

      // Gentle river bobbing
      for (const cg of _clouds) {
        cg.group.position.x += cg.speed * dt;
        if (cg.group.position.x > 16) cg.group.position.x = -16;
      }

      for (const bs of _boatsState) {
        const bob = Math.sin(sec * 2.5 + bs.phase) * 0.14;
        if (bs.jumpVel !== 0 || bs.yOffset > 0) {
          bs.yOffset += bs.jumpVel;
          bs.jumpVel -= 0.015;
          if (bs.yOffset <= 0) {
            bs.yOffset = 0;
            bs.jumpVel = 0;
          }
        }
        if (bs.glideBoost > 0) {
          bs.group.position.z -= bs.glideBoost * dt;
          bs.glideBoost = Math.max(0, bs.glideBoost - dt * 2.5);
        }
        if (bs.wobblePhase > 0) {
          bs.wobblePhase = Math.max(0, bs.wobblePhase - dt * 1.8);
          bs.group.rotation.z = Math.sin(bs.wobblePhase * 22) * 0.25;
        } else {
          bs.group.rotation.z = Math.sin(sec * 1.9 + bs.phase) * 0.04;
        }
        bs.group.position.y = bob + bs.yOffset;
      }

      renderer.render(scene, camera);
      _rafId = global.requestAnimationFrame(animate);
    };
    _rafId = global.requestAnimationFrame(animate);
  }

  function rebuild3DBoats() {
    if (!_scene3d) return;
    const { T, boatsContainer } = _scene3d;
    while (boatsContainer.children.length) {
      boatsContainer.remove(boatsContainer.children[0]);
    }
    _boatsState = [];

    const n = _currentChoices.length;
    const spacing = n === 2 ? 5.6 : n === 3 ? 4.3 : 3.35;
    const startX = -((n - 1) * spacing) / 2;

    _currentChoices.forEach((item, idx) => {
      const theme = BOAT_THEMES[idx % BOAT_THEMES.length];
      const grp = new T.Group();
      grp.position.set(startX + idx * spacing, 0, 1.2 + (idx % 2) * 0.6);
      grp.userData.choiceIndex = idx;

      // Stylized Colorful Cartoon Boat Hull
      const hull = new T.Mesh(
        new T.CylinderGeometry(1.15, 0.72, 0.7, 16),
        new T.MeshStandardMaterial({ color: theme.hull, roughness: 0.35 })
      );
      hull.castShadow = true;
      hull.userData.choiceIndex = idx;
      grp.add(hull);

      // Boat White Rim
      const rim = new T.Mesh(
        new T.TorusGeometry(1.06, 0.11, 8, 22),
        new T.MeshStandardMaterial({ color: theme.accent, roughness: 0.3 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.32;
      rim.userData.choiceIndex = idx;
      grp.add(rim);

      // Friendly 3D Character Mascot on Boat
      const body = new T.Mesh(
        new T.SphereGeometry(0.45, 14, 14),
        new T.MeshStandardMaterial({ color: theme.mascot, roughness: 0.4 })
      );
      body.position.set(-0.52, 0.68, 0.2);
      body.userData.choiceIndex = idx;
      const head = new T.Mesh(
        new T.SphereGeometry(0.32, 14, 14),
        new T.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 })
      );
      head.position.set(-0.52, 1.28, 0.2);
      head.userData.choiceIndex = idx;
      grp.add(body, head);

      // Mast Pole & Giant High-Contrast 3D Letter Signboard
      const pole = new T.Mesh(
        new T.CylinderGeometry(0.06, 0.06, 2.35, 8),
        new T.MeshLambertMaterial({ color: 0x78350f })
      );
      pole.position.set(0.25, 1.4, -0.1);
      pole.userData.choiceIndex = idx;
      grp.add(pole);

      const signTex = createLetterSignTexture(item.ch, theme.hex);
      const sign = new T.Mesh(
        new T.BoxGeometry(2.05, 1.55, 0.16),
        new T.MeshBasicMaterial({ map: signTex })
      );
      sign.position.set(0.25, 2.1, -0.04);
      sign.userData.choiceIndex = idx;
      grp.add(sign);

      boatsContainer.add(grp);
      _boatsState.push({
        group: grp,
        phase: idx * 1.4,
        yOffset: 0,
        jumpVel: 0,
        glideBoost: 0,
        wobblePhase: 0
      });
    });
  }

  /* =========================================================
     UI Rendering: Teacher Setup / Active 3D Play / Win Screen
  ========================================================= */

  function renderSetupView(mount) {
    dispose3DScene();
    const t = I18N[_cfg.lang];
    const pool = getPool(_cfg.lang);
    const chosen = getSelectedSet(_cfg.lang);

    mount.innerHTML = `
      <div class="lcl-root" dir="${t.dir}">
        <div class="lcl-header">
          <div>
            <h2 class="lcl-title">${t.gameTitle}</h2>
            <p class="lcl-subtitle">${t.gameSub}</p>
          </div>
        </div>

        <div class="lcl-setup-card" id="lcl-setup-card">
          <h3 style="margin:0;color:#831843;font-size:1.12rem;font-weight:900;">${t.setupHeading}</h3>

          <div class="lcl-setup-row">
            <div class="lcl-field">
              <label class="lcl-label" for="lcl-lang-sel">${t.langLabel}</label>
              <select id="lcl-lang-sel" class="lcl-select">
                <option value="ar" ${_cfg.lang === 'ar' ? 'selected' : ''}>${t.arOpt}</option>
                <option value="en" ${_cfg.lang === 'en' ? 'selected' : ''}>${t.enOpt}</option>
              </select>
            </div>

            <div class="lcl-field">
              <label class="lcl-label" for="lcl-diff-sel">${t.diffLabel}</label>
              <select id="lcl-diff-sel" class="lcl-select">
                <option value="easy" ${_cfg.difficulty === 'easy' ? 'selected' : ''}>${t.diffEasy}</option>
                <option value="medium" ${_cfg.difficulty === 'medium' ? 'selected' : ''}>${t.diffMedium}</option>
                <option value="hard" ${_cfg.difficulty === 'hard' ? 'selected' : ''}>${t.diffHard}</option>
              </select>
            </div>

            <div class="lcl-field">
              <label class="lcl-label" for="lcl-qcount-sel">${t.qCountLabel}</label>
              <select id="lcl-qcount-sel" class="lcl-select">
                ${[4, 6, 8, 10, 14, 20, 28].map((n) => `<option value="${n}" ${_cfg.questionCount === n ? 'selected' : ''}>${n}</option>`).join('')}
              </select>
            </div>

            <div class="lcl-field">
              <label class="lcl-label">${t.soundLabel}</label>
              <button type="button" id="lcl-setup-sound-btn" class="lcl-select" style="cursor:pointer;font-weight:900;text-align:center;">
                ${_cfg.soundEnabled ? t.soundOn : t.soundOff}
              </button>
            </div>
          </div>

          <div>
            <div class="lcl-letters-head">
              <span class="lcl-label">${t.pickLettersLabel} <span id="lcl-selected-count" style="color:#db1d74;">(${t.selectedCountFmt(chosen.size)})</span></span>
              <div class="lcl-letters-actions">
                <button type="button" id="lcl-btn-all" class="lcl-small-btn">${t.selectAll}</button>
                <button type="button" id="lcl-btn-first6" class="lcl-small-btn">${t.firstSix}</button>
                <button type="button" id="lcl-btn-clear" class="lcl-small-btn">${t.clearAll}</button>
              </div>
            </div>
            <div class="lcl-letters-grid" id="lcl-letters-grid">
              ${pool.map((item) => `
                <button type="button"
                  class="lcl-letter-chip ${chosen.has(item.ch) ? 'is-selected' : ''}"
                  data-lcl-ch="${item.ch}"
                  title="${item.speak}">
                  ${item.ch}
                </button>
              `).join('')}
            </div>
          </div>

          <button type="button" id="lcl-start-btn" class="btn-3d" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 7px 0 #9d174d;color:#fff;font-size:1.12rem;padding:14px;">
            ${t.startBtn}
          </button>
        </div>
      </div>
    `;

    document.getElementById('lcl-lang-sel').onchange = (e) => {
      _cfg.lang = e.target.value === 'en' ? 'en' : 'ar';
      saveCfg(_cfg);
      render();
    };
    document.getElementById('lcl-diff-sel').onchange = (e) => {
      _cfg.difficulty = DIFF_COUNTS[e.target.value] ? e.target.value : 'medium';
      saveCfg(_cfg);
    };
    document.getElementById('lcl-qcount-sel').onchange = (e) => {
      _cfg.questionCount = Math.max(1, Number(e.target.value) || 8);
      saveCfg(_cfg);
    };
    document.getElementById('lcl-setup-sound-btn').onclick = () => {
      _cfg.soundEnabled = !_cfg.soundEnabled;
      saveCfg(_cfg);
      render();
    };

    document.getElementById('lcl-btn-all').onclick = () => {
      setSelectedArray(_cfg.lang, pool.map((x) => x.ch));
      render();
    };
    document.getElementById('lcl-btn-first6').onclick = () => {
      setSelectedArray(_cfg.lang, pool.slice(0, 6).map((x) => x.ch));
      render();
    };
    document.getElementById('lcl-btn-clear').onclick = () => {
      setSelectedArray(_cfg.lang, [pool[0].ch]);
      render();
    };

    document.querySelectorAll('#lcl-letters-grid [data-lcl-ch]').forEach((btn) => {
      btn.onclick = () => {
        const ch = btn.getAttribute('data-lcl-ch');
        const nextSet = getSelectedSet(_cfg.lang);
        if (nextSet.has(ch)) {
          if (nextSet.size > 1) nextSet.delete(ch); // keep at least 1 active letter
        } else {
          nextSet.add(ch);
        }
        setSelectedArray(_cfg.lang, Array.from(nextSet));
        btn.classList.toggle('is-selected', nextSet.has(ch));
        const cntEl = document.getElementById('lcl-selected-count');
        if (cntEl) cntEl.textContent = `(${t.selectedCountFmt(nextSet.size)})`;
      };
    });

    document.getElementById('lcl-start-btn').onclick = startNewRound;
  }

  function renderPlayView(mount) {
    const t = I18N[_cfg.lang];
    mount.innerHTML = `
      <div class="lcl-root" dir="${t.dir}">
        <div class="lcl-header">
          <div>
            <h2 class="lcl-title">${t.gameTitle}</h2>
          </div>
          <div class="lcl-hud-stats">
            <span id="lcl-hud-q" class="lcl-stat-badge">${t.qProgressFmt(_qIdx + 1, _cfg.questionCount)}</span>
            <span id="lcl-hud-correct" class="lcl-stat-badge lcl-stat-badge--ok">${t.correctFmt(_correctCount)}</span>
            <span id="lcl-hud-wrong" class="lcl-stat-badge lcl-stat-badge--err">${t.wrongFmt(_wrongCount)}</span>
          </div>
        </div>

        <div class="lcl-play-wrap">
          <div class="lcl-progress-outer">
            <div id="lcl-progress-fill" class="lcl-progress-fill" style="width:${Math.round((_qIdx / _cfg.questionCount) * 100)}%;"></div>
          </div>

          <div class="lcl-scene-box">
            <div class="lcl-prompt-float">
              <span style="font-weight:900;color:#831843;font-size:0.95rem;">${t.promptAsk}</span>
              <button type="button" id="lcl-hear-btn" class="btn-3d btn-sm btn-3d--gold" style="padding:7px 14px;font-size:0.95rem;">
                ${t.listenBtn}
              </button>
            </div>

            <canvas id="lcl-3d-canvas"></canvas>
            <div id="lcl-feedback-banner" class="lcl-feedback-banner hidden"></div>
          </div>

          <div id="lcl-choices-row" class="lcl-choices-row"></div>

          <!-- Live Teacher Control Strip -->
          <div class="lcl-teacher-bar" id="lcl-teacher-bar">
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
              <strong style="font-size:0.86rem;color:#334155;">${t.teacherBarTitle}</strong>
              <select id="lcl-live-lang" class="lcl-select" style="width:auto;padding:5px 10px;font-size:0.84rem;">
                <option value="ar" ${_cfg.lang === 'ar' ? 'selected' : ''}>العربية</option>
                <option value="en" ${_cfg.lang === 'en' ? 'selected' : ''}>English</option>
              </select>
              <select id="lcl-live-diff" class="lcl-select" style="width:auto;padding:5px 10px;font-size:0.84rem;">
                <option value="easy" ${_cfg.difficulty === 'easy' ? 'selected' : ''}>${t.diffEasy}</option>
                <option value="medium" ${_cfg.difficulty === 'medium' ? 'selected' : ''}>${t.diffMedium}</option>
                <option value="hard" ${_cfg.difficulty === 'hard' ? 'selected' : ''}>${t.diffHard}</option>
              </select>
              <select id="lcl-live-qcount" class="lcl-select" style="width:auto;padding:5px 10px;font-size:0.84rem;">
                ${[4, 6, 8, 10, 14, 20, 28].map((n) => `<option value="${n}" ${_cfg.questionCount === n ? 'selected' : ''}>${n} أسئلة</option>`).join('')}
              </select>
              <button type="button" id="lcl-live-sound-btn" class="lcl-small-btn">${_cfg.soundEnabled ? t.soundOn : t.soundOff}</button>
              <button type="button" id="lcl-live-edit-btn" class="lcl-small-btn">${t.editLettersBtn}</button>
              <button type="button" id="lcl-live-restart-btn" class="lcl-small-btn">${t.restartBtn}</button>
            </div>
            <div style="display:flex;gap:8px;">
              <span id="lcl-tbar-correct" class="lcl-stat-badge lcl-stat-badge--ok">${t.correctFmt(_correctCount)}</span>
              <span id="lcl-tbar-wrong" class="lcl-stat-badge lcl-stat-badge--err">${t.wrongFmt(_wrongCount)}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('lcl-hear-btn').onclick = speakCurrentTarget;
    document.getElementById('lcl-live-lang').onchange = (e) => {
      _cfg.lang = e.target.value === 'en' ? 'en' : 'ar';
      saveCfg(_cfg);
      startNewRound();
    };
    document.getElementById('lcl-live-diff').onchange = (e) => {
      _cfg.difficulty = DIFF_COUNTS[e.target.value] ? e.target.value : 'medium';
      saveCfg(_cfg);
      drawNextQuestion();
      renderPlayUiOnly();
      rebuild3DBoats();
      speakCurrentTarget();
    };
    document.getElementById('lcl-live-qcount').onchange = (e) => {
      _cfg.questionCount = Math.max(1, Number(e.target.value) || 8);
      saveCfg(_cfg);
      renderPlayUiOnly();
    };
    document.getElementById('lcl-live-sound-btn').onclick = (e) => {
      _cfg.soundEnabled = !_cfg.soundEnabled;
      saveCfg(_cfg);
      e.target.textContent = _cfg.soundEnabled ? t.soundOn : t.soundOff;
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
    const t = I18N[_cfg.lang];
    const qEl = document.getElementById('lcl-hud-q');
    const cEl = document.getElementById('lcl-hud-correct');
    const wEl = document.getElementById('lcl-hud-wrong');
    const tCorEl = document.getElementById('lcl-tbar-correct');
    const tWrgEl = document.getElementById('lcl-tbar-wrong');
    const fillEl = document.getElementById('lcl-progress-fill');
    if (qEl) qEl.textContent = t.qProgressFmt(_qIdx + 1, _cfg.questionCount);
    if (cEl) cEl.textContent = t.correctFmt(_correctCount);
    if (wEl) wEl.textContent = t.wrongFmt(_wrongCount);
    if (tCorEl) tCorEl.textContent = t.correctFmt(_correctCount);
    if (tWrgEl) tWrgEl.textContent = t.wrongFmt(_wrongCount);
    if (fillEl) fillEl.style.width = `${Math.round((_qIdx / Math.max(1, _cfg.questionCount)) * 100)}%`;

    const row = document.getElementById('lcl-choices-row');
    if (!row) return;
    row.innerHTML = _currentChoices.map((item, idx) => {
      const th = BOAT_THEMES[idx % BOAT_THEMES.length];
      return `
        <button type="button"
          class="lcl-choice-btn"
          data-lcl-choice="${item.ch}"
          data-lcl-idx="${idx}"
          style="background:linear-gradient(180deg, ${th.hex}, #1e293b 240%);">
          <span>${item.ch}</span>
          <span style="font-size:0.78rem;font-weight:800;opacity:0.9;">⛵ ${_cfg.lang === 'en' ? 'Choose' : th.name}</span>
        </button>
      `;
    }).join('');

    row.querySelectorAll('.lcl-choice-btn').forEach((btn) => {
      btn.onclick = () => {
        const ch = btn.getAttribute('data-lcl-choice');
        const idx = Number(btn.getAttribute('data-lcl-idx'));
        handleAnswer(ch, idx);
      };
    });
  }

  function renderWinView(mount) {
    dispose3DScene();
    const t = I18N[_cfg.lang];
    const totalAttempts = Math.max(1, _correctCount + _wrongCount);
    const accPct = Math.round((_correctCount / totalAttempts) * 100);
    mount.innerHTML = `
      <div class="lcl-root" dir="${t.dir}">
        <div class="lcl-win-card">
          <div style="font-size:4rem;">🏆🎉🌟</div>
          <h2 style="margin:0;color:#831843;font-size:1.65rem;font-weight:900;">${t.finishTitle}</h2>
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
            <span class="lcl-stat-badge lcl-stat-badge--ok">${t.correctFmt(_correctCount)}</span>
            <span class="lcl-stat-badge lcl-stat-badge--err">${t.wrongFmt(_wrongCount)}</span>
            <span class="lcl-stat-badge">🎯 ${accPct}%</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:8px;">
            <button type="button" id="lcl-win-again" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
              ${t.finishPlayAgain}
            </button>
            <button type="button" id="lcl-win-setup" class="btn-3d btn-sm btn-3d--sky">
              ${t.finishSetup}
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
    const mount = document.getElementById('hub-listen-letter-game');
    if (!mount) return;
    if (_screenMode === 'play') renderPlayView(mount);
    else if (_screenMode === 'win') renderWinView(mount);
    else renderSetupView(mount);
  }

  function mountInChildHub() {
    render();
  }

  global.AyatListenLetterGame = {
    mountInChildHub,
    dispose: dispose3DScene,
    startNewRound,
    getStateSnapshot() {
      return {
        mode: _screenMode,
        lang: _cfg.lang,
        difficulty: _cfg.difficulty,
        questionCount: _cfg.questionCount,
        qIdx: _qIdx,
        correctCount: _correctCount,
        wrongCount: _wrongCount,
        currentTarget: _currentTarget,
        choices: _currentChoices.map((x) => x.ch)
      };
    }
  };
})(window);
