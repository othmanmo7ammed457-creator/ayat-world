/* ==========================================================================
   ayat-world — طبقة الخلفية الوردية العالمية + حركة الفراشات الطبيعية 3D
   مشتركة لجميع صفحات المنصة وتعمل بخفة مع احترام prefers-reduced-motion
   ========================================================================== */
(function (global) {
  'use strict';

  const BG_IMAGE_URL = 'assets/images/site-bg-pink.jpg?v=20261230d';
  const LAYER_ID = 'ayat-global-bg-layer';
  const STAGE_ID = 'ayat-butterflies-stage';
  const STYLE_ID = 'ayat-butterflies-bg-style';

  const PALETTES = [
    { edge: '#FF2E93', mid: '#F472B6', inner: '#FCE7F3', vein: '#BE185D', body: '#6D281D' },
    { edge: '#EC4899', mid: '#F9A8D4', inner: '#FFF1F7', vein: '#9D174D', body: '#78350F' },
    { edge: '#DB2777', mid: '#FB7185', inner: '#FFE4E6', vein: '#831843', body: '#5C2218' }
  ];

  let _uidSeq = 0;
  let _pool = [];
  let _rafId = 0;
  let _lastTs = 0;
  let _initialized = false;
  let _reducedMotion = false;
  let _resizeTimer = 0;
  let _observer = null;

  function checkReducedMotion() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${LAYER_ID} {
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        user-select: none;
        overflow: hidden;
        background-color: #ffe4f3;
        background-image: url('${BG_IMAGE_URL}');
        background-position: center center;
        background-size: cover;
        background-repeat: no-repeat;
      }
      #${LAYER_ID}.is-behind-gate {
        z-index: 9998;
      }
      #${STAGE_ID} {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
      }
      .ayat-bf-item {
        position: absolute;
        top: 0;
        left: 0;
        width: 68px;
        height: 68px;
        margin: -34px 0 0 -34px;
        will-change: transform, opacity;
        pointer-events: none;
        transform-style: preserve-3d;
        filter: drop-shadow(0 6px 10px rgba(190, 24, 93, 0.22));
      }
      .ayat-bf-svg {
        width: 100%;
        height: 100%;
        display: block;
        overflow: visible;
        transform-style: preserve-3d;
      }
      .ayat-bf-wing {
        transform-box: fill-box;
        will-change: transform;
      }
      .ayat-bf-wing--l {
        transform-origin: right center;
        animation: ayatWingFlapL var(--flap-dur, 0.72s) ease-in-out infinite alternate;
        animation-delay: var(--flap-delay, 0s);
      }
      .ayat-bf-wing--r {
        transform-origin: left center;
        animation: ayatWingFlapR var(--flap-dur, 0.72s) ease-in-out infinite alternate;
        animation-delay: var(--flap-delay, 0s);
      }
      @keyframes ayatWingFlapL {
        0% { transform: perspective(260px) rotateY(8deg) scaleX(1); }
        100% { transform: perspective(260px) rotateY(56deg) scaleX(0.66); }
      }
      @keyframes ayatWingFlapR {
        0% { transform: perspective(260px) rotateY(-8deg) scaleX(1); }
        100% { transform: perspective(260px) rotateY(-56deg) scaleX(0.66); }
      }
      @media (max-width: 768px) {
        .ayat-bf-item {
          filter: none !important;
          transform-style: flat !important;
        }
        .ayat-bf-svg {
          transform-style: flat !important;
        }
        @keyframes ayatWingFlapL {
          0% { transform: scaleX(1); }
          100% { transform: scaleX(0.62); }
        }
        @keyframes ayatWingFlapR {
          0% { transform: scaleX(1); }
          100% { transform: scaleX(0.62); }
        }
      }
      @media (prefers-reduced-motion: reduce) {
        #${STAGE_ID} {
          display: none !important;
        }
        .ayat-bf-wing {
          animation: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function buildButterflySvg(palette) {
    _uidSeq += 1;
    const gid = 'ayat_bf_g_' + _uidSeq;
    const p = palette || PALETTES[0];
    return `
      <svg class="ayat-bf-svg" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <radialGradient id="${gid}" cx="35%" cy="35%" r="72%">
            <stop offset="0%" stop-color="${p.inner}" />
            <stop offset="56%" stop-color="${p.mid}" />
            <stop offset="100%" stop-color="${p.edge}" />
          </radialGradient>
        </defs>
        <g class="ayat-bf-wing ayat-bf-wing--l">
          <path d="M49,47 C38,16 10,12 10,33 C10,48 27,54 49,51 Z" fill="url(#${gid})" stroke="${p.vein}" stroke-width="1.35" />
          <path d="M49,52 C34,54 16,61 18,75 C20,86 38,83 49,61 Z" fill="url(#${gid})" stroke="${p.vein}" stroke-width="1.35" />
          <ellipse cx="26" cy="34" rx="6" ry="3.8" transform="rotate(-24 26 34)" fill="#FFFFFF" opacity="0.48" />
          <circle cx="29" cy="69" r="3" fill="#FFFFFF" opacity="0.38" />
        </g>
        <g class="ayat-bf-wing ayat-bf-wing--r">
          <path d="M51,47 C62,16 90,12 90,33 C90,48 73,54 51,51 Z" fill="url(#${gid})" stroke="${p.vein}" stroke-width="1.35" />
          <path d="M51,52 C66,54 84,61 82,75 C80,86 62,83 51,61 Z" fill="url(#${gid})" stroke="${p.vein}" stroke-width="1.35" />
          <ellipse cx="74" cy="34" rx="6" ry="3.8" transform="rotate(24 74 34)" fill="#FFFFFF" opacity="0.48" />
          <circle cx="71" cy="69" r="3" fill="#FFFFFF" opacity="0.38" />
        </g>
        <ellipse cx="50" cy="54" rx="2.6" ry="13.5" fill="${p.body}" />
        <circle cx="50" cy="39.5" r="2.7" fill="${p.body}" />
        <path d="M49,38 C46,30 42,27 38,27" fill="none" stroke="${p.body}" stroke-width="1.3" stroke-linecap="round" />
        <path d="M51,38 C54,30 58,27 62,27" fill="none" stroke="${p.body}" stroke-width="1.3" stroke-linecap="round" />
      </svg>
    `;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    return (u * uu * p0) + (3 * uu * t * p1) + (3 * u * tt * p2) + (tt * t * p3);
  }

  function createTrajectory(w, h) {
    const modes = ['up', 'across', 'curve', 'curve'];
    const mode = modes[Math.floor(Math.random() * modes.length)];
    const pad = 76;

    if (mode === 'up') {
      const startX = rand(0.03 * w, 0.97 * w);
      const driftX = rand(-0.18 * w, 0.18 * w);
      return {
        mode,
        x0: startX,
        x1: Math.max(20, Math.min(w - 20, startX + driftX)),
        y0: h + pad,
        y1: -pad,
        swayAmp: rand(18, 52),
        swayFreq: rand(1.6, 3.2),
        phase: rand(0, Math.PI * 2)
      };
    }

    if (mode === 'across') {
      const goRight = Math.random() > 0.5;
      const bandY = rand(0.06 * h, 0.92 * h);
      return {
        mode,
        x0: goRight ? -pad : w + pad,
        x1: goRight ? w + pad : -pad,
        y0: bandY,
        y1: Math.max(24, Math.min(h - 24, bandY + rand(-0.16 * h, 0.16 * h))),
        swayAmp: rand(16, 44),
        swayFreq: rand(1.5, 2.9),
        phase: rand(0, Math.PI * 2)
      };
    }

    // مسارات منحنية متجددة عبر أنحاء الشاشة والزوايا
    const edges = [
      () => ({ x: rand(0.02 * w, 0.98 * w), y: h + pad }),
      () => ({ x: rand(0.02 * w, 0.98 * w), y: -pad }),
      () => ({ x: -pad, y: rand(0.04 * h, 0.96 * h) }),
      () => ({ x: w + pad, y: rand(0.04 * h, 0.96 * h) })
    ];
    const sIdx = Math.floor(Math.random() * edges.length);
    const eIdx = (sIdx + 1 + Math.floor(Math.random() * 3)) % edges.length;
    const p0 = edges[sIdx]();
    const p3 = edges[eIdx]();
    const p1 = { x: rand(0.08 * w, 0.92 * w), y: rand(0.08 * h, 0.92 * h) };
    const p2 = { x: rand(0.08 * w, 0.92 * w), y: rand(0.08 * h, 0.92 * h) };
    return { mode: 'curve', p0, p1, p2, p3, swayAmp: rand(6, 16), swayFreq: rand(2.2, 3.8), phase: rand(0, Math.PI * 2) };
  }

  function evalPos(traj, t) {
    if (traj.mode === 'up') {
      const y = traj.y0 + (traj.y1 - traj.y0) * t;
      const x = traj.x0 + (traj.x1 - traj.x0) * t + Math.sin(t * Math.PI * traj.swayFreq + traj.phase) * traj.swayAmp;
      return { x, y };
    }
    if (traj.mode === 'across') {
      const x = traj.x0 + (traj.x1 - traj.x0) * t;
      const y = traj.y0 + (traj.y1 - traj.y0) * t + Math.sin(t * Math.PI * traj.swayFreq + traj.phase) * traj.swayAmp;
      return { x, y };
    }
    const x = cubicBezier(traj.p0.x, traj.p1.x, traj.p2.x, traj.p3.x, t) + Math.sin(t * Math.PI * traj.swayFreq + traj.phase) * traj.swayAmp;
    const y = cubicBezier(traj.p0.y, traj.p1.y, traj.p2.y, traj.p3.y, t) + Math.cos(t * Math.PI * traj.swayFreq + traj.phase) * traj.swayAmp * 0.7;
    return { x, y };
  }

  function resetButterfly(bf, staggerProgress) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    bf.traj = createTrajectory(w, h);
    bf.duration = rand(18, 34);
    bf.progress = staggerProgress ? Math.random() : 0;
    bf.scale = rand(0.36, 0.96);
    bf.targetOpacity = bf.scale < 0.56 ? rand(0.45, 0.72) : rand(0.68, 0.92);
    const flapDur = (rand(0.56, 1.02)).toFixed(2) + 's';
    const flapDelay = (-rand(0, 0.8)).toFixed(2) + 's';
    bf.el.style.setProperty('--flap-dur', flapDur);
    bf.el.style.setProperty('--flap-delay', flapDelay);
    bf.prevPos = evalPos(bf.traj, Math.max(0, bf.progress - 0.005));
    bf.angleDeg = 0;
  }

  function populatePool(stageEl) {
    stageEl.innerHTML = '';
    _pool = [];
    const w = window.innerWidth || 1280;
    const count = w <= 768 ? 5 : w < 1024 ? 10 : 14;

    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'ayat-bf-item';
      el.innerHTML = buildButterflySvg(PALETTES[i % PALETTES.length]);
      stageEl.appendChild(el);
      const bf = { el, traj: null, duration: 24, progress: 0, scale: 0.7, targetOpacity: 0.8, prevPos: { x: 0, y: 0 }, angleDeg: 0 };
      resetButterfly(bf, true);
      _pool.push(bf);
    }
  }

  function stepFrame(now) {
    _rafId = requestAnimationFrame(stepFrame);
    const readerView = document.getElementById('lib-reader-view');
    const readerActive = Boolean(readerView && !readerView.classList.contains('hidden'));
    if (_reducedMotion || document.hidden || readerActive) {
      _lastTs = now;
      return;
    }
    const isMobile = (window.innerWidth || 1280) <= 768;
    if (isMobile && _lastTs && (now - _lastTs) < 32) {
      return;
    }
    const dt = _lastTs ? Math.min(0.08, Math.max(0.001, (now - _lastTs) / 1000)) : 0.016;
    _lastTs = now;

    for (let i = 0; i < _pool.length; i++) {
      const bf = _pool[i];
      bf.progress += dt / bf.duration;
      if (bf.progress >= 1) {
        resetButterfly(bf, false);
      }
      const pos = evalPos(bf.traj, bf.progress);
      const dx = pos.x - bf.prevPos.x;
      const dy = pos.y - bf.prevPos.y;
      if (Math.hypot(dx, dy) > 0.05) {
        const targetAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
        const diff = ((targetAngle - bf.angleDeg + 540) % 360) - 180;
        bf.angleDeg += diff * Math.min(1, dt * 4.2);
      }
      bf.prevPos = pos;

      let alpha = bf.targetOpacity;
      if (bf.progress < 0.12) alpha *= bf.progress / 0.12;
      else if (bf.progress > 0.86) alpha *= Math.max(0, (1 - bf.progress) / 0.14);

      bf.el.style.opacity = alpha.toFixed(3);
      bf.el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) rotate(${bf.angleDeg.toFixed(1)}deg) scale(${bf.scale.toFixed(2)})`;
    }
  }

  function syncBackdropZIndex() {
    const layer = document.getElementById(LAYER_ID);
    if (!layer) return;
    const gateOpen = Boolean(document.getElementById('ayat-gate-backdrop'));
    layer.classList.toggle('is-behind-gate', gateOpen);
  }

  function initPinkButterfliesBackground() {
    if (typeof document === 'undefined' || !document.body) return null;
    injectStyles();
    _reducedMotion = checkReducedMotion();

    let layer = document.getElementById(LAYER_ID);
    if (!layer) {
      layer = document.createElement('div');
      layer.id = LAYER_ID;
      layer.setAttribute('aria-hidden', 'true');
      const stage = document.createElement('div');
      stage.id = STAGE_ID;
      layer.appendChild(stage);
      document.body.insertBefore(layer, document.body.firstChild);
    }
    const stageEl = document.getElementById(STAGE_ID);
    syncBackdropZIndex();

    if (!_initialized && stageEl) {
      _initialized = true;
      populatePool(stageEl);

      window.addEventListener('resize', () => {
        clearTimeout(_resizeTimer);
        _resizeTimer = setTimeout(() => {
          const st = document.getElementById(STAGE_ID);
          if (st) populatePool(st);
        }, 250);
      });

      if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onChange = () => {
          _reducedMotion = Boolean(mq.matches);
        };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
      }

      if (typeof MutationObserver !== 'undefined') {
        _observer = new MutationObserver(syncBackdropZIndex);
        _observer.observe(document.body, { childList: true });
      }

      _lastTs = performance.now();
      _rafId = requestAnimationFrame(stepFrame);
    }

    return layer;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initPinkButterfliesBackground);
    } else {
      initPinkButterfliesBackground();
    }
  }

  global.AyatPinkButterfliesBg = {
    init: initPinkButterfliesBackground,
    syncBackdropZIndex,
    getButterflyCount: () => _pool.length
  };
})(window);
