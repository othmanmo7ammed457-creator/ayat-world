/* ==========================================================================
   محرك المشاهد ثلاثية الأبعاد WebGL (Three.js) مع التحسين التلقائي للأجهزة الضعيفة
   ========================================================================== */
(function (global) {
  'use strict';

  const _texCache = {};

  function getTexture(url) {
    if (!global.THREE || !url) return null;
    if (_texCache[url]) return _texCache[url];
    const src = (global.RN_SPRITES_DATA_URI && global.RN_SPRITES_DATA_URI[url]) ? global.RN_SPRITES_DATA_URI[url] : url;
    const loader = new THREE.TextureLoader();
    const tex = loader.load(src);
    tex.encoding = THREE.sRGBEncoding || THREE.LinearEncoding;
    _texCache[url] = tex;
    return tex;
  }

  function createSceneHost(canvasEl, options) {
    const opts = Object.assign({
      skyColor: 0x87CEFA,
      fogColor: 0xCBEFFF,
      fogNear: 24,
      fogFar: 95,
      backdropImg: null,
      cameraPos: [0, 7, 16],
      lookAt: [0, 1.5, 0]
    }, options || {});

    const THREE = global.THREE;
    const isLowSpec = Boolean(global.RNStorage && global.RNStorage.getState().settings.lowSpecMode);
    const isMobile = (global.innerWidth || 1280) <= 768;
    const perfLow = isLowSpec || isMobile;

    let renderer = null;
    let fallbackCtx = null;

    if (THREE && canvasEl) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !perfLow, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(perfLow ? Math.min(window.devicePixelRatio || 1, 1.35) : Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = !perfLow;
        if (renderer.shadowMap.enabled) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      } catch (_webglErr) {
        renderer = null;
      }
    }

    if (!renderer && canvasEl) {
      fallbackCtx = canvasEl.getContext('2d');
      return createFallbackHost(canvasEl, fallbackCtx, opts);
    }

    const scene = new THREE.Scene();
    if (opts.transparentBg) {
      scene.background = null;
    } else {
      scene.background = new THREE.Color(opts.skyColor);
      if (opts.fogFar > 0) {
        scene.fog = new THREE.Fog(opts.fogColor, opts.fogNear, opts.fogFar);
      }
    }

    const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 220);
    camera.position.set(opts.cameraPos[0], opts.cameraPos[1], opts.cameraPos[2]);
    camera.lookAt(opts.lookAt[0], opts.lookAt[1], opts.lookAt[2]);

    // إضاءة سينمائية متوازنة تمنع تسطيح الألوان الفاتحة
    const hemi = new THREE.HemisphereLight(0xFFFDF5, 0xF9A8D4, 0.78);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xFFF3D1, 0.88);
    sun.position.set(16, 26, 18);
    if (!perfLow) {
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 90;
      const d = 24;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
    }
    scene.add(sun);

    // إذا كانت الخلفية شفافة فوق مشهد Gemini، لا نضع أسطوانة مقصوصة تقطع الأفق
    if (opts.backdropImg && !opts.transparentBg) {
      const tex = getTexture(opts.backdropImg);
      if (tex) {
        const bgGeo = new THREE.CylinderGeometry(72, 72, 54, 36, 1, true, Math.PI * 0.48, Math.PI * 1.04);
        const bgMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false });
        const bgMesh = new THREE.Mesh(bgGeo, bgMat);
        bgMesh.position.set(0, 6, -6);
        scene.add(bgMesh);
      }
    }

    // سحب كرتونية لطيفة وأضواء احتفالية
    const clouds = [];
    if (!opts.noClouds) {
      const cloudMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.9 });
      const count = perfLow ? 3 : 6;
      for (let i = 0; i < count; i++) {
        const grp = new THREE.Group();
        const s1 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), cloudMat);
        const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), cloudMat);
        s2.position.set(1.1, -0.25, 0);
        const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), cloudMat);
        s3.position.set(-1.1, -0.28, 0);
        grp.add(s1, s2, s3);
        grp.position.set(-22 + i * 9, 13 + (i % 3) * 2.1, -18 - (i % 2) * 8);
        grp.userData.speed = 0.25 + (i % 3) * 0.14;
        scene.add(grp);
        clouds.push(grp);
      }
    }

    const particles = [];
    function burstStars(origin) {
      const pos = origin || new THREE.Vector3(0, 3, 0);
      const starGeo = new THREE.OctahedronGeometry(0.28, 0);
      const palette = [0xFBBF24, 0x38BDF8, 0x22C55E, 0xFB7185, 0xFFFFFF];
      const maxP = perfLow ? 12 : 28;
      for (let i = 0; i < maxP; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: palette[i % palette.length],
          emissive: palette[i % palette.length],
          emissiveIntensity: 0.45
        });
        const mesh = new THREE.Mesh(starGeo, mat);
        mesh.position.copy(pos);
        const angle = (Math.PI * 2 * i) / maxP;
        const speed = 2.5 + Math.random() * 4.5;
        mesh.userData = {
          vx: Math.cos(angle) * speed * (0.6 + Math.random() * 0.6),
          vy: 3.5 + Math.random() * 4.5,
          vz: Math.sin(angle) * speed * (0.6 + Math.random() * 0.6),
          life: 1.5
        };
        scene.add(mesh);
        particles.push(mesh);
      }
    }

    const clickables = [];
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function registerClickable(meshOrGroup, callback) {
      clickables.push({ target: meshOrGroup, callback });
    }

    function clearClickables() {
      clickables.length = 0;
    }

    function handlePointerDown(ev) {
      if (!clickables.length || !renderer) return;
      const rect = canvasEl.getBoundingClientRect();
      const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(x, y);
      raycaster.setFromCamera(pointer, camera);
      const targets = clickables.map((c) => c.target);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj) {
          const found = clickables.find((c) => c.target === obj);
          if (found) {
            found.callback(obj, hits[0]);
            break;
          }
          obj = obj.parent;
        }
      }
    }

    if (canvasEl) {
      canvasEl.addEventListener('pointerdown', handlePointerDown);
    }

    function resize() {
      if (!renderer || !canvasEl) return;
      const parent = canvasEl.parentElement;
      const w = canvasEl.clientWidth || (parent ? parent.clientWidth : 640) || 640;
      const h = canvasEl.clientHeight || (parent ? parent.clientHeight : 380) || 380;
      renderer.setSize(w, h, false);
      camera.aspect = Math.max(0.4, w / Math.max(1, h));
      camera.updateProjectionMatrix();
    }

    resize();
    window.addEventListener('resize', resize);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && canvasEl) {
      ro = new ResizeObserver(resize);
      ro.observe(canvasEl);
    }

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let elapsed = 0;
    const listeners = [];

    function onUpdate(fn) { listeners.push(fn); }

    function tick(now) {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        lastTs = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      clouds.forEach((c) => {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 28) c.position.x = -28;
      });

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.userData.vy -= 9.5 * dt;
        p.position.x += p.userData.vx * dt;
        p.position.y += p.userData.vy * dt;
        p.position.z += p.userData.vz * dt;
        p.rotation.y += 4 * dt;
        p.rotation.x += 3 * dt;
        p.userData.life -= dt;
        const s = Math.max(0.01, p.userData.life);
        p.scale.setScalar(s);
        if (p.userData.life <= 0) {
          scene.remove(p);
          particles.splice(i, 1);
        }
      }

      for (const fn of listeners) {
        try { fn(dt, elapsed); } catch (_e) {}
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(tick);

    function dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (ro) ro.disconnect();
      if (canvasEl) canvasEl.removeEventListener('pointerdown', handlePointerDown);
      if (renderer) renderer.dispose();
    }

    return {
      isWebGL: true,
      THREE,
      scene,
      camera,
      renderer,
      resize,
      onUpdate,
      burstStars,
      registerClickable,
      clearClickables,
      getTexture,
      dispose
    };
  }

  // بديل آمن إذا تعذر تشغيل WebGL في المتصفح كي لا تنهار أي لعبة
  function createFallbackHost(canvasEl, ctx, opts) {
    let disposed = false;
    let rafId = 0;
    const listeners = [];
    let lastTs = performance.now();
    let elapsed = 0;

    function resize() {
      if (!canvasEl || !canvasEl.parentElement) return;
      canvasEl.width = canvasEl.parentElement.clientWidth || 640;
      canvasEl.height = canvasEl.parentElement.clientHeight || 360;
    }
    resize();
    window.addEventListener('resize', resize);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && canvasEl && canvasEl.parentElement) {
      ro = new ResizeObserver(resize);
      ro.observe(canvasEl.parentElement);
    }

    function loop(now) {
      if (disposed) return;
      rafId = requestAnimationFrame(loop);
      if (document.hidden || !ctx) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      const w = canvasEl.width, h = canvasEl.height;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#FFE4F3');
      grad.addColorStop(0.6, '#FDF2F8');
      grad.addColorStop(1, '#FBCFE8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      listeners.forEach((fn) => { try { fn(dt, elapsed, ctx, w, h); } catch (_e) {} });
    }
    rafId = requestAnimationFrame(loop);

    return {
      isWebGL: false,
      scene: { add: () => {}, remove: () => {} },
      camera: { position: { set: () => {} }, lookAt: () => {} },
      onUpdate: (fn) => listeners.push(fn),
      burstStars: () => {},
      registerClickable: () => {},
      clearClickables: () => {},
      getTexture: () => null,
      resize,
      dispose: () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
      }
    };
  }

  global.RNScene3D = {
    createSceneHost,
    getTexture
  };
})(window);
