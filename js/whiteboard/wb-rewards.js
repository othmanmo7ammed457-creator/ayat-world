/* ==========================================================================
   أدوات التشجيع والمكافآت: التصفيق الثلاثي الأبعاد بالصوت · الفراشات الطائرة + أحسنت
   النجوم · القلوب · اللمعان · البالونات
   ========================================================================== */
(function (global) {
  'use strict';

  let _audioCtx = null;
  let _butterflyLoop = false;
  let _butterflies = [];
  let _rafId = 0;

  function getCtx() {
    if (!_audioCtx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) _audioCtx = new AC();
    }
    if (_audioCtx && _audioCtx.state === 'suspended') {
      _audioCtx.resume().catch(() => {});
    }
    return _audioCtx;
  }

  function isSoundAllowed() {
    const st = global.RNStorage ? global.RNStorage.getState().settings : { soundEnabled: true };
    return st.soundEnabled !== false;
  }

  // توليد صوت تصفيق حشد حقيقي ومتناغم عبر Web Audio دون ملفات خارجية قد تتعطل
  function playApplauseAudio() {
    if (!isSoundAllowed()) return;
    const ctx = getCtx();
    if (!ctx) return;

    const dur = 2.4;
    const sr = ctx.sampleRate;
    const buf = ctx.createBuffer(2, Math.floor(sr * dur), sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      // 38 ضربة تصفيق متراكبة من أيادٍ مختلفة
      for (let clap = 0; clap < 38; clap++) {
        const startSec = 0.04 + (clap * 0.055) + Math.random() * 0.04;
        const idx0 = Math.floor(startSec * sr);
        const clapLen = Math.floor(0.08 * sr);
        const amp = 0.24 + Math.random() * 0.26;
        for (let j = 0; j < clapLen && idx0 + j < data.length; j++) {
          const env = Math.exp(-j / (0.015 * sr));
          data[idx0 + j] += (Math.random() * 2 - 1) * amp * env;
        }
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1350;
    bp.Q.value = 0.85;

    const master = ctx.createGain();
    master.gain.value = 0.85;
    src.connect(bp);
    bp.connect(master);
    master.connect(ctx.destination);
    src.start();

    if (global.RNAudio) global.RNAudio.playChime('good');
  }

  function playAhsantVoice() {
    if (!isSoundAllowed()) return;
    // نطق عبارة أحسنت بالعربية + نغمة احتفالية دافئة
    if (global.RNAudio) {
      global.RNAudio.playChime('win');
      try {
        if (global.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
          global.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance('أحسنت! ممتاز يا بطل');
          const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
          const ar = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar'));
          if (ar) u.voice = ar;
          u.lang = ar ? ar.lang : 'ar-SA';
          u.rate = 0.98;
          u.pitch = 1.15;
          u.volume = 0.95;
          global.speechSynthesis.speak(u);
        }
      } catch (_e) {}
    }
  }

  function getStage() {
    return document.getElementById('wb-effects-stage');
  }

  function burstParticles(kind) {
    const stage = getStage();
    if (!stage) return;
    const sets = {
      stars: ['⭐', '🌟', '✨'],
      hearts: ['💖', '💗', '💕', '🩷'],
      sparkles: ['✨', '💫', '🌸', '🎀'],
      balloons: ['🎈', '🩷', '🩵', '🎉']
    };
    const chars = sets[kind] || sets.stars;
    const isBalloon = kind === 'balloons';
    const w = stage.clientWidth || 800;
    const h = stage.clientHeight || 520;

    for (let i = 0; i < 18; i++) {
      const el = document.createElement('div');
      el.className = 'wb-particle';
      el.textContent = chars[i % chars.length];
      const startX = 40 + Math.random() * Math.max(200, w - 80);
      const startY = isBalloon ? h + 20 : 40 + Math.random() * Math.max(180, h - 100);
      el.style.left = `${startX}px`;
      el.style.top = `${startY}px`;
      el.style.opacity = '1';
      el.style.transform = 'scale(0.4)';
      stage.appendChild(el);

      const dx = (Math.random() - 0.5) * 140;
      const dy = isBalloon ? -(h + 120) : (Math.random() - 0.7) * 160;
      const dur = isBalloon ? 2400 + Math.random() * 1200 : 1200 + Math.random() * 700;
      const t0 = performance.now();
      function step(now) {
        const p = Math.min(1, (now - t0) / dur);
        const s = p < 0.25 ? 0.4 + (p / 0.25) * 0.85 : 1.25 - (p - 0.25) * 0.35;
        el.style.transform = `translate(${dx * p}px, ${dy * p}px) scale(${s}) rotate(${(i % 2 === 0 ? 1 : -1) * p * 45}deg)`;
        el.style.opacity = String(p > 0.75 ? (1 - p) / 0.25 : 1);
        if (p < 1) requestAnimationFrame(step);
        else el.remove();
      }
      requestAnimationFrame(step);
    }
  }

  let _activeClapCleanup = null;
  let _clapDebugState = {
    active: false,
    leftX: 0,
    rightX: 0,
    minDistBetweenPalms: null,
    maxDistBetweenPalms: null,
    contactCount: 0,
    cyclesSeen: 0,
    is3DWebGL: false
  };

  function sampleClapKeyframes(tNorm) {
    // Keyframe track per clap cycle: [t, distX, wristAngleZ, yOffset, palmSquashX]
    // PALM_HALF_THICK = 0.27 -> palms meet physically at distX = 0.27 (gap = 0.00)!
    const keys = [
      [0.00, 1.72, 0.34, 0.14, 1.00],
      [0.18, 1.80, 0.38, 0.18, 1.00],
      [0.40, 0.65, 0.10, 0.03, 1.00],
      [0.49, 0.27, 0.00, -0.04, 0.88], // Contact CLAP start!
      [0.64, 0.27, -0.02, -0.04, 0.90], // Brief hold at firm palm contact
      [0.84, 1.40, 0.28, 0.12, 1.00],
      [1.00, 1.72, 0.34, 0.14, 1.00]
    ];
    const t = ((tNorm % 1) + 1) % 1;
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const span = Math.max(0.0001, b[0] - a[0]);
        const u = (t - a[0]) / span;
        const s = u * u * (3 - 2 * u);
        return {
          distX: a[1] + (b[1] - a[1]) * s,
          wristZ: a[2] + (b[2] - a[2]) * s,
          yOff: a[3] + (b[3] - a[3]) * s,
          squashX: a[4] + (b[4] - a[4]) * s
        };
      }
    }
    return { distX: 1.72, wristZ: 0.34, yOff: 0.14, squashX: 1.0 };
  }

  function addOutlinedMesh(T, parent, geo, mat, outlineMat, outlineScale = 1.07) {
    const mesh = new T.Mesh(geo, mat);
    parent.add(mesh);
    if (outlineMat) {
      const out = new T.Mesh(geo, outlineMat);
      out.scale.setScalar(outlineScale);
      parent.add(out);
    }
    return mesh;
  }

  function buildCartoonHand3D(T, side) {
    // side = -1 for Left Hand (palm facing +X), +1 for Right Hand (palm facing -X)
    const wristPivot = new T.Group();
    const handGroup = new T.Group();
    handGroup.position.y = 0.78;
    wristPivot.add(handGroup);

    // Rich warm saturated cartoon peach skin + crisp dark toon outline so fingers pop clearly on white boards
    const skinMat = new T.MeshStandardMaterial({
      color: 0xf4a574,
      emissive: 0xd97746,
      emissiveIntensity: 0.08,
      roughness: 0.52,
      metalness: 0.04
    });
    const outlineMat = new T.MeshBasicMaterial({
      color: 0x9a3412,
      side: T.BackSide
    });
    const palmPadMat = new T.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.12,
      roughness: 0.45
    });
    const sleeveMat = new T.MeshStandardMaterial({
      color: side < 0 ? 0xff3d94 : 0x0ea5e9,
      roughness: 0.38
    });
    const cuffRimMat = new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35
    });

    // Cute colorful wrist sleeve cuff below wrist
    const sleeve = new T.Mesh(new T.CylinderGeometry(0.38, 0.46, 0.74, 18), sleeveMat);
    sleeve.position.set(0, -0.34, 0);
    wristPivot.add(sleeve);

    const cuffRim = new T.Mesh(new T.TorusGeometry(0.40, 0.09, 10, 20), cuffRimMat);
    cuffRim.rotation.x = Math.PI / 2;
    cuffRim.position.set(0, 0.04, 0);
    wristPivot.add(cuffRim);

    // Wrist connector
    addOutlinedMesh(T, handGroup, new T.SphereGeometry(0.33, 14, 14), skinMat, outlineMat, 1.07).position.set(0, -0.60, 0);

    // Sculpted palm (half-width along X = 0.62 * 0.435 = ~0.27 -> flush touch at distX = 0.27!)
    const palmHolder = new T.Group();
    palmHolder.scale.set(0.435, 1.02, 1.08);
    addOutlinedMesh(T, palmHolder, new T.SphereGeometry(0.62, 22, 18), skinMat, outlineMat, 1.06);
    handGroup.add(palmHolder);

    // Rosy palm pad clearly visible on the inward-facing palm side
    const palmPad = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.06, 18), palmPadMat);
    palmPad.rotation.z = Math.PI / 2;
    palmPad.position.set(-side * 0.25, -0.04, 0.02);
    handGroup.add(palmPad);

    // Four plump clearly separated fingers extending cleanly upward (+Y)
    const fingerSpecs = [
      { z: 0.41, len: 0.72, rad: 0.145, spreadZ: 0.16, yBase: 0.50 },  // Index
      { z: 0.14, len: 0.84, rad: 0.15, spreadZ: 0.05, yBase: 0.56 },   // Middle
      { z: -0.14, len: 0.76, rad: 0.145, spreadZ: -0.05, yBase: 0.52 }, // Ring
      { z: -0.41, len: 0.60, rad: 0.13, spreadZ: -0.16, yBase: 0.42 }  // Pinky
    ];
    fingerSpecs.forEach((f) => {
      const fg = new T.Group();
      fg.position.set(-side * 0.01, f.yBase, f.z);
      fg.rotation.x = -f.spreadZ;
      fg.rotation.z = side * 0.07;
      const fCyl = addOutlinedMesh(T, fg, new T.CylinderGeometry(f.rad * 0.92, f.rad, f.len, 14), skinMat, outlineMat, 1.09);
      fCyl.position.y = f.len * 0.5;
      // Fix outline sibling position to match cylinder!
      fg.children[fg.children.length - 1].position.y = f.len * 0.5;
      const fTip = addOutlinedMesh(T, fg, new T.SphereGeometry(f.rad * 0.95, 12, 12), skinMat, outlineMat, 1.09);
      fTip.position.y = f.len;
      fg.children[fg.children.length - 1].position.y = f.len;
      handGroup.add(fg);
    });

    // Plump Thumb angled cleanly forward/up toward viewer (+Z)
    const thumbPivot = new T.Group();
    thumbPivot.position.set(-side * 0.06, 0.10, 0.52);
    thumbPivot.rotation.x = 0.74;
    thumbPivot.rotation.z = side * 0.16;
    const tCyl = addOutlinedMesh(T, thumbPivot, new T.CylinderGeometry(0.145, 0.165, 0.56, 14), skinMat, outlineMat, 1.09);
    tCyl.position.y = 0.28;
    thumbPivot.children[thumbPivot.children.length - 1].position.y = 0.28;
    const tTip = addOutlinedMesh(T, thumbPivot, new T.SphereGeometry(0.15, 12, 12), skinMat, outlineMat, 1.09);
    tTip.position.y = 0.56;
    thumbPivot.children[thumbPivot.children.length - 1].position.y = 0.56;
    handGroup.add(thumbPivot);

    return wristPivot;
  }

  let _manualRenderAtPhaseFn = null;

  function triggerClap() {
    const stage = getStage();
    if (!stage) return;
    if (_activeClapCleanup) {
      try { _activeClapCleanup(); } catch (_e) {}
      _activeClapCleanup = null;
    }

    playApplauseAudio();
    burstParticles('sparkles');

    const prev = stage.querySelector('.wb-clap-overlay');
    if (prev) prev.remove();

    const ov = document.createElement('div');
    ov.className = 'wb-clap-overlay';

    let rafId = 0;
    let renderer = null;
    let timeoutId = 0;

    if (global.THREE) {
      try {
        const T = global.THREE;
        const canvas = document.createElement('canvas');
        canvas.id = 'wb-clap-3d-canvas';
        canvas.className = 'wb-clap-3d-canvas';
        canvas.width = 780;
        canvas.height = 600;
        ov.appendChild(canvas);

        const isMobile = (global.innerWidth || 1280) <= 768;
        renderer = new T.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(isMobile ? Math.min(global.devicePixelRatio || 1, 1.35) : Math.min(global.devicePixelRatio || 1, 2));
        renderer.setSize(390, 300, false);

        const scene = new T.Scene();
        // 3/4 angled camera so BOTH palms, separated fingers, thumbs & gap/contact read clearly in 3D!
        const camera = new T.PerspectiveCamera(40, 390 / 300, 0.1, 40);
        camera.position.set(2.35, 1.95, 7.35);
        camera.lookAt(0, 0.45, 0);

        const hemi = new T.HemisphereLight(0xffffff, 0xfbcfe8, 1.05);
        scene.add(hemi);
        const keyLight = new T.DirectionalLight(0xfffbeb, 0.95);
        keyLight.position.set(4.5, 6.5, 6.5);
        scene.add(keyLight);
        const rimLight = new T.DirectionalLight(0xec4899, 0.55);
        rimLight.position.set(-5, 3, -3);
        scene.add(rimLight);

        const rigRoot = new T.Group();
        rigRoot.position.y = -0.35;
        scene.add(rigRoot);

        // Two opposing 3D cartoon hands facing each other!
        const leftHand = buildCartoonHand3D(T, -1);
        const rightHand = buildCartoonHand3D(T, 1);
        rigRoot.add(leftHand, rightHand);

        // Contact visual effect group right at the palm collision point
        const fxGroup = new T.Group();
        fxGroup.position.set(0, 0.78, 0.42);
        fxGroup.rotation.y = 0.28;
        rigRoot.add(fxGroup);

        const ringMat = new T.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0,
          side: T.DoubleSide
        });
        const shockRing = new T.Mesh(new T.RingGeometry(0.32, 0.55, 28), ringMat);
        fxGroup.add(shockRing);

        const rays = [];
        for (let r = 0; r < 8; r++) {
          const ang = (r / 8) * Math.PI * 2;
          const rMat = new T.MeshBasicMaterial({
            color: r % 2 === 0 ? 0xf59e0b : 0xff1e8a,
            transparent: true,
            opacity: 0
          });
          const spike = new T.Mesh(new T.OctahedronGeometry(0.16, 0), rMat);
          spike.userData = { cos: Math.cos(ang), sin: Math.sin(ang) };
          fxGroup.add(spike);
          rays.push(spike);
        }

        _clapDebugState = {
          active: true,
          leftX: -1.72,
          rightX: 1.72,
          minDistBetweenPalms: 99,
          maxDistBetweenPalms: 0,
          contactCount: 0,
          cyclesSeen: 0,
          is3DWebGL: true
        };

        const applyPhaseToRig = (tNorm, fxAge) => {
          const kf = sampleClapKeyframes(tNorm);
          leftHand.position.set(-kf.distX, kf.yOff, 0);
          rightHand.position.set(kf.distX, kf.yOff, 0);
          leftHand.rotation.z = kf.wristZ;
          rightHand.rotation.z = -kf.wristZ;
          // Subtle natural wrist angle so palms face each other while thumbs/fingers stay readable
          leftHand.rotation.y = 0.16 * (kf.distX / 1.80);
          rightHand.rotation.y = -0.16 * (kf.distX / 1.80);
          leftHand.scale.set(kf.squashX, 1, 1);
          rightHand.scale.set(kf.squashX, 1, 1);

          const palmGap = Math.max(0, (kf.distX - 0.27) * 2);
          _clapDebugState.leftX = leftHand.position.x;
          _clapDebugState.rightX = rightHand.position.x;
          if (_clapDebugState.minDistBetweenPalms === null || palmGap < _clapDebugState.minDistBetweenPalms) {
            _clapDebugState.minDistBetweenPalms = palmGap;
          }
          if (_clapDebugState.maxDistBetweenPalms === null || palmGap > _clapDebugState.maxDistBetweenPalms) {
            _clapDebugState.maxDistBetweenPalms = palmGap;
          }

          if (fxAge >= 0 && fxAge <= 1) {
            const easeOut = 1 - Math.pow(1 - fxAge, 2);
            const alpha = 1 - fxAge;
            shockRing.scale.setScalar(0.55 + easeOut * 2.1);
            ringMat.opacity = alpha * 0.92;
            rays.forEach((sp) => {
              const dist = 0.4 + easeOut * 1.45;
              sp.position.set(sp.userData.cos * dist, sp.userData.sin * dist, 0.1);
              sp.rotation.z = fxAge * 4;
              sp.scale.setScalar(1.25 - fxAge * 0.6);
              sp.material.opacity = alpha;
            });
          } else {
            ringMat.opacity = 0;
            rays.forEach((sp) => { sp.material.opacity = 0; });
          }

          renderer.render(scene, camera);
        };

        const startMs = performance.now();
        const cycleMs = 520;
        let lastCycleIndex = -1;
        let impactStartMs = -9999;

        _manualRenderAtPhaseFn = (phase, showFx) => {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          applyPhaseToRig(phase, showFx ? 0.28 : -1);
        };

        const animateClap = (now) => {
          if (!renderer || !ov.isConnected) return;
          const elapsed = now - startMs;
          const cycleIdx = Math.floor(elapsed / cycleMs);
          const tNorm = (elapsed % cycleMs) / cycleMs;
          _clapDebugState.cyclesSeen = cycleIdx + 1;

          if (tNorm >= 0.49 && cycleIdx !== lastCycleIndex) {
            lastCycleIndex = cycleIdx;
            _clapDebugState.contactCount += 1;
            impactStartMs = now;
          }

          const fxAge = (now - impactStartMs) / 280;
          applyPhaseToRig(tNorm, fxAge);
          rafId = requestAnimationFrame(animateClap);
        };
        rafId = requestAnimationFrame(animateClap);
      } catch (_webglErr) {
        ov.innerHTML = '';
        renderer = null;
      }
    }

    if (!renderer) {
      const fbRow = document.createElement('div');
      fbRow.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:4px;font-size:4.6rem;';
      fbRow.innerHTML = '<span style="display:inline-block;transform:scaleX(-1);">🤚</span><span>💥</span><span>🤚</span>';
      ov.appendChild(fbRow);
    }

    const badge = document.createElement('div');
    badge.className = 'wb-pill-stat';
    badge.textContent = '👏 برافو! تصفيق تشجيعي 👏';
    badge.style.fontSize = '1.05rem';

    ov.append(badge);
    stage.appendChild(ov);

    const cleanup = () => {
      _clapDebugState.active = false;
      _manualRenderAtPhaseFn = null;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = 0;
      if (renderer) {
        try { renderer.dispose(); } catch (_e) {}
        renderer = null;
      }
      if (ov.isConnected) ov.remove();
    };
    _activeClapCleanup = cleanup;
    timeoutId = setTimeout(cleanup, 3100);
  }

  function animateButterflies(now) {
    const stage = getStage();
    if (!stage || (!_butterflyLoop && !_butterflies.length)) {
      _rafId = 0;
      return;
    }
    const w = stage.clientWidth || 840;
    const h = stage.clientHeight || 520;
    const alive = [];
    for (const bf of _butterflies) {
      const age = (now - bf.born) / 1000;
      if (!_butterflyLoop && age > 5.2) {
        bf.el.remove();
        continue;
      }
      bf.x += Math.cos(bf.dir + Math.sin(age * 2.2 + bf.phase) * 0.9) * bf.speed;
      bf.y += Math.sin(bf.dir + Math.cos(age * 2.6 + bf.phase) * 0.85) * bf.speed;
      if (bf.x < -70) bf.x = w + 50;
      if (bf.x > w + 70) bf.x = -50;
      if (bf.y < 10) bf.y = h - 70;
      if (bf.y > h - 20) bf.y = 30;
      const tilt = Math.sin(age * 4 + bf.phase) * 14;
      bf.el.style.transform = `translate3d(${bf.x}px, ${bf.y}px, 0) rotate(${tilt}deg)`;
      alive.push(bf);
    }
    _butterflies = alive;
    if (_butterflies.length) {
      _rafId = requestAnimationFrame(animateButterflies);
    } else {
      _rafId = 0;
    }
  }

  function startButterflies(loopForever) {
    const stage = getStage();
    if (!stage) return;
    _butterflyLoop = Boolean(loopForever);
    playAhsantVoice();
    burstParticles('stars');

    const w = stage.clientWidth || 840;
    const h = stage.clientHeight || 520;
    const hues = [0, 320, 195, 45, 275, 160, 15];

    const isMobile = (global.innerWidth || 1280) <= 768;
    const targetBf = isMobile ? 4 : 7;
    if (_butterflies.length < targetBf) {
      for (let i = 0; i < targetBf; i++) {
        const el = document.createElement('div');
        el.className = 'wb-flying-butterfly';
        const inner = document.createElement('img');
        inner.className = 'wb-butterfly-inner';
        inner.src = 'assets/images/plush/reward-butterfly.png';
        inner.alt = 'فراشة';
        inner.style.filter = isMobile ? `hue-rotate(${hues[i % hues.length]}deg)` : `hue-rotate(${hues[i % hues.length]}deg) drop-shadow(0 8px 14px rgba(236,72,153,0.28))`;
        inner.onerror = () => {
          el.innerHTML = `<div class="wb-butterfly-inner" style="font-size:3.2rem;text-align:center;">🦋</div>`;
        };
        el.appendChild(inner);
        stage.appendChild(el);
        _butterflies.push({
          el,
          x: Math.random() * w,
          y: 60 + Math.random() * Math.max(150, h - 140),
          dir: Math.random() * Math.PI * 2,
          speed: 2.1 + Math.random() * 1.4,
          phase: i * 0.9,
          born: performance.now()
        });
      }
    }
    if (!_rafId) _rafId = requestAnimationFrame(animateButterflies);
  }

  function stopButterflies() {
    _butterflyLoop = false;
    _butterflies.forEach((b) => b.el.remove());
    _butterflies = [];
    cancelAnimationFrame(_rafId);
    _rafId = 0;
  }

  global.WBRewards = {
    triggerClap,
    startButterflies,
    stopButterflies,
    isButterflyLooping: () => _butterflyLoop,
    burstParticles,
    getClapDebugState: () => ({ ..._clapDebugState }),
    previewClapPhase: (phase, showFx) => { if (_manualRenderAtPhaseFn) _manualRenderAtPhaseFn(phase, showFx); }
  };
})(window);
