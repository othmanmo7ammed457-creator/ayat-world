/* ==========================================================================
   شاشة البداية 3D — ayat-world
   ========================================================================== */
(function (global) {
  'use strict';

  let _startHost = null;
  let _pointerBound = false;
  let _pointerTarget = { x: 0, y: 0 };

  function disposeStartScene() {
    if (_startHost) {
      try { _startHost.dispose(); } catch (_e) {}
      _startHost = null;
    }
  }

  function buildBevelHeart3D(T, colorHex, size) {
    const s = size || 0.42;
    const shape = new T.Shape();
    shape.moveTo(0, -0.35 * s);
    shape.bezierCurveTo(0.42 * s, -0.05 * s, 0.72 * s, 0.42 * s, 0.36 * s, 0.72 * s);
    shape.bezierCurveTo(0.16 * s, 0.88 * s, 0.02 * s, 0.72 * s, 0, 0.56 * s);
    shape.bezierCurveTo(-0.02 * s, 0.72 * s, -0.16 * s, 0.88 * s, -0.36 * s, 0.72 * s);
    shape.bezierCurveTo(-0.72 * s, 0.42 * s, -0.42 * s, -0.05 * s, 0, -0.35 * s);
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.18 * s,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.08 * s,
      bevelThickness: 0.08 * s
    });
    geo.center();
    const mat = new T.MeshStandardMaterial({
      color: colorHex || 0xF472B6,
      emissive: 0xDB2777,
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.18
    });
    return new T.Mesh(geo, mat);
  }

  function buildHangingLantern3D(T, scale) {
    const sc = scale || 1;
    const grp = new T.Group();
    const goldMat = new T.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.65, roughness: 0.25 });
    const glowMat = new T.MeshStandardMaterial({
      color: 0xFEF08A,
      emissive: 0xFBBF24,
      emissiveIntensity: 1.1,
      roughness: 0.2
    });
    const chain = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 2.2, 8), goldMat);
    chain.position.y = 1.6;
    const dome = new T.Mesh(new T.ConeGeometry(0.45, 0.42, 8), goldMat);
    dome.position.y = 0.42;
    const body = new T.Mesh(new T.CylinderGeometry(0.36, 0.28, 0.72, 8), glowMat);
    const base = new T.Mesh(new T.CylinderGeometry(0.34, 0.16, 0.28, 8), goldMat);
    base.position.y = -0.48;
    const finial = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), goldMat);
    finial.position.y = -0.68;
    grp.add(chain, dome, body, base, finial);
    grp.scale.setScalar(sc);
    return grp;
  }

  function buildCrescentMoon3D(T, scale) {
    const sc = scale || 1;
    const grp = new T.Group();
    const shape = new T.Shape();
    shape.absarc(0, 0, 1.0, 0.42, Math.PI * 1.65, false);
    shape.absarc(0.38, 0.12, 0.76, Math.PI * 1.56, 0.56, true);
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.08,
      bevelThickness: 0.08
    });
    geo.center();
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({
      color: 0xFBBF24,
      emissive: 0xF59E0B,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.22
    }));
    grp.add(mesh);
    grp.scale.setScalar(sc);
    return grp;
  }

  function buildPinkCloud3D(T, scale) {
    const grp = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: 0xFFF5FA, emissive: 0xFBCFE8, emissiveIntensity: 0.25, roughness: 0.7 });
    const parts = [
      [0, 0, 0, 1.05],
      [0.95, -0.18, 0.05, 0.78],
      [-0.95, -0.2, 0.05, 0.75],
      [0.45, 0.22, -0.1, 0.72]
    ];
    parts.forEach(([px, py, pz, r]) => {
      const m = new T.Mesh(new T.SphereGeometry(r, 14, 12), mat);
      m.position.set(px, py, pz);
      grp.add(m);
    });
    grp.scale.setScalar(scale || 1);
    return grp;
  }

  function renderStartScene3D() {
    disposeStartScene();
    const canvas = document.getElementById('start-3d-canvas');
    if (!canvas || !global.THREE) return;

    const child = global.RNProfiles.getActiveChild();

    _startHost = global.RNScene3D.createSceneHost(canvas, {
      transparentBg: true,
      noClouds: true,
      cameraPos: [0, 1.4, 11.4],
      lookAt: [0, 0.9, 0]
    });

    const T = global.THREE;
    const warmLight = new T.PointLight(0xFFD6E8, 0.9, 32);
    warmLight.position.set(0, 3.2, 4.5);
    _startHost.scene.add(warmLight);

    // عناصر ثلاثية الأبعاد وردية ومضيئة (قلوب + نجوم + سحب + جزيئات متلألئة) تتكامل مع الخلفية البمبي دون حجب المصحف أو القمر
    const sceneGroup = new T.Group();

    // قلوب وردية ثلاثية الأبعاد لامعة ونجوم ذهبية متلألئة على الجانبين
    const floaters = [];
    const heartCoords = [
      [-6.35, 1.45, 0.3, 0.62, 0xFF5EA8],
      [6.35, 1.5, 0.3, 0.62, 0xFF5EA8],
      [-5.1, -0.35, 1.1, 0.45, 0xF472B6],
      [5.1, -0.35, 1.1, 0.45, 0xF472B6]
    ];
    heartCoords.forEach(([hx, hy, hz, hs, col], idx) => {
      const h = buildBevelHeart3D(T, col, hs);
      h.position.set(hx, hy, hz);
      sceneGroup.add(h);
      floaters.push({ mesh: h, baseX: hx, baseY: hy, phase: idx * 1.3, spin: 0.9, amp: 0.22 });
    });

    const starCount = Math.min(12, Math.max(8, Math.floor((child.stars || 3) / 3) + 8));
    const starGeo = new T.OctahedronGeometry(0.18, 0);
    const starMat = new T.MeshStandardMaterial({
      color: 0xFBBF24,
      emissive: 0xF59E0B,
      emissiveIntensity: 0.72,
      metalness: 0.45,
      roughness: 0.2
    });
    for (let i = 0; i < starCount; i++) {
      const s = new T.Mesh(starGeo, starMat);
      const side = i % 2 === 0 ? -1 : 1;
      const sx = side * (3.6 + (i % 4) * 1.05);
      const sy = 0.5 + (i % 3) * 1.25;
      const sz = -0.8 + (i % 2) * 1.1;
      s.position.set(sx, sy, sz);
      sceneGroup.add(s);
      floaters.push({ mesh: s, baseX: sx, baseY: sy, phase: i * 0.9, spin: 1.8, amp: 0.26 });
    }

    // سحب وردية ناعمة ثلاثية الأبعاد على الحواف الجانبية
    const cLeft = buildPinkCloud3D(T, 0.88);
    cLeft.position.set(-7.3, -1.25, -2.5);
    const cRight = buildPinkCloud3D(T, 0.9);
    cRight.position.set(7.3, -1.2, -2.4);
    sceneGroup.add(cLeft, cRight);

    _startHost.scene.add(sceneGroup);

    const heroEl = document.getElementById('screen-start');
    if (heroEl && !_pointerBound) {
      _pointerBound = true;
      heroEl.addEventListener('pointermove', (ev) => {
        const rect = heroEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        _pointerTarget.x = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
        _pointerTarget.y = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
      });
      heroEl.addEventListener('pointerdown', (ev) => {
        if (!_startHost || (ev.target && ev.target.closest('button, a, input, select, .hero-card-main, .profiles-stage-card'))) return;
        _startHost.burstStars(new T.Vector3(_pointerTarget.x * 4, 2.2, 0.5));
      });
    }

    _startHost.onUpdate((dt, t) => {
      const isNarrow = window.innerWidth < 700;
      const targetCamX = _pointerTarget.x * 0.75;
      const targetCamY = 1.4 - _pointerTarget.y * 0.35;
      _startHost.camera.position.x += (targetCamX - _startHost.camera.position.x) * Math.min(1, dt * 4);
      _startHost.camera.position.y += (targetCamY - _startHost.camera.position.y) * Math.min(1, dt * 4);
      _startHost.camera.position.z = isNarrow ? 12.6 : 11.4;
      _startHost.camera.lookAt(0, 0.9, 0);

      cLeft.position.x = -7.3 + Math.sin(t * 0.4) * 0.45;
      cRight.position.x = 7.3 - Math.sin(t * 0.4) * 0.45;

      floaters.forEach((f) => {
        f.mesh.position.y = f.baseY + Math.sin(t * 1.9 + f.phase) * f.amp;
        f.mesh.rotation.y = Math.sin(t * f.spin + f.phase) * 0.65;
      });
    });
  }

  function renderProfileCards() {
    const container = document.getElementById('start-child-cards');
    const progressOverview = document.getElementById('start-progress-overview');
    if (!container) return;

    const escSt = (v) => String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    const st = global.RNStorage.getState();
    const active = global.RNProfiles.getActiveChild();

    container.innerHTML = st.children.map((c) => {
      const sum = global.RNProfiles.getChildSummary(c);
      const isAct = c.id === active.id;
      const lastAct = c.achievements && c.achievements[0] ? c.achievements[0].title : 'بداية الرحلة';
      return `
        <button type="button" class="child-profile-card ${isAct ? 'is-active' : ''}" data-select-child="${escSt(c.id)}">
          <img class="child-companion-badge" src="${escSt(sum.hero.companionImg)}" alt="${escSt(sum.hero.companionName)}" />
          <div class="child-card-head">
            <img class="child-avatar-ring" src="${escSt(sum.hero.avatarImg)}" alt="${escSt(c.nickname)}" />
            <div>
              <div style="font-weight:900;font-size:1rem;color:#0F2942;">${escSt(c.nickname)}</div>
              <div style="font-size:0.82rem;font-weight:800;color:#BE185D;">${escSt(sum.rank.title)}</div>
            </div>
          </div>
          <div class="child-card-stats">
            <span class="stat-chip">⭐ ${Number(c.stars) || 0} نجمة</span>
            ${(global.RNGameCatalog || []).length ? `<span class="stat-chip">🎮 ${Number(sum.completedGamesCount) || 0}/${global.RNGameCatalog.length}</span>` : `<span class="stat-chip">📖 ${c.masteredSurahs.length} متقنة</span>`}
            <span class="stat-chip">📊 ${Number(sum.overallScorePct) || 0}%</span>
          </div>
          <div class="trend-chip ${escSt(sum.trend.badgeClass)}">${escSt(sum.trend.summaryText)}</div>
          <div style="font-size:0.78rem;color:#47637D;">آخر نشاط: ${escSt(lastAct)}</div>
        </button>
      `;
    }).join('');

    container.querySelectorAll('[data-select-child]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-select-child');
        global.RNProfiles.setActiveChild(cid);
        global.RNAudio.playChime('good');
        renderProfileCards();
        renderStartScene3D();
        global.RNApp.refreshTopBar();
      });
    });

    if (progressOverview) {
      const sum = global.RNProfiles.getChildSummary(active);
      const qData = global.RNQuran.getSurahMeta((active.workingSurahs && active.workingSurahs[0]) || 1);
      progressOverview.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <img src="${escSt(sum.rank.badgeImg)}" alt="${escSt(sum.rank.title)}" style="width:52px;height:52px;object-fit:contain;" />
          <div style="flex:1;min-width:180px;">
            <div style="font-weight:900;font-size:1rem;">تقدّم ${escSt(active.nickname)}: ${Number(sum.overallScorePct) || 0}% (${escSt(sum.rank.title)})</div>
            <div style="font-size:0.85rem;color:#47637D;">
              السور المتقنة بتقييم المعلم: <strong>${active.masteredSurahs.length}</strong> • يعمل على: <strong>${escSt(qData ? qData.name : 'سورة الفاتحة')}</strong> • بحاجة لمراجعة: <strong>${active.reviewQueue.length}</strong>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.max(0, Math.min(100, Number(sum.overallScorePct) || 0))}%;"></div></div>
          </div>
        </div>
      `;
    }
  }

  function render() {
    renderProfileCards();
    renderStartScene3D();
  }

  global.RNStartScreen = {
    render,
    renderProfileCards,
    disposeStartScene
  };
})(window);
