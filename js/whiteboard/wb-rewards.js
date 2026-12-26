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

  function triggerClap() {
    const stage = getStage();
    if (!stage) return;
    playApplauseAudio();
    burstParticles('sparkles');

    const prev = stage.querySelector('.wb-clap-overlay');
    if (prev) prev.remove();

    const ov = document.createElement('div');
    ov.className = 'wb-clap-overlay';
    const img = document.createElement('img');
    img.className = 'wb-clap-hands-img';
    img.src = 'assets/images/plush/reward-clap.png';
    img.alt = 'تصفيق';
    img.onerror = () => {
      img.style.display = 'none';
      const fallback = document.createElement('div');
      fallback.textContent = '👏';
      fallback.style.cssText = 'font-size:6rem;animation:wbClapBounce 0.3s infinite alternate;';
      ov.prepend(fallback);
    };

    const badge = document.createElement('div');
    badge.className = 'wb-pill-stat';
    badge.textContent = '👏 برافو! تصفيق تشجيعي 👏';
    badge.style.fontSize = '1.05rem';

    ov.append(img, badge);
    stage.appendChild(ov);
    setTimeout(() => ov.remove(), 2600);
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

    if (_butterflies.length < 7) {
      for (let i = 0; i < 7; i++) {
        const el = document.createElement('div');
        el.className = 'wb-flying-butterfly';
        const inner = document.createElement('img');
        inner.className = 'wb-butterfly-inner';
        inner.src = 'assets/images/plush/reward-butterfly.png';
        inner.alt = 'فراشة';
        inner.style.filter = `hue-rotate(${hues[i % hues.length]}deg) drop-shadow(0 8px 14px rgba(236,72,153,0.28))`;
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
    burstParticles
  };
})(window);
