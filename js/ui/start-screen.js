/* ==========================================================================
   شاشة البداية 3D — ayat-world: مغامرات مع القرآن الكريم
   ========================================================================== */
(function (global) {
  'use strict';

  let _startHost = null;

  function disposeStartScene() {
    if (_startHost) {
      try { _startHost.dispose(); } catch (_e) {}
      _startHost = null;
    }
  }

  function renderStartScene3D() {
    disposeStartScene();
    const canvas = document.getElementById('start-3d-canvas');
    if (!canvas || !global.THREE) return;

    const child = global.RNProfiles.getActiveChild();
    const hero = global.RNStorage.AVATARS[child.heroId] || global.RNStorage.AVATARS.noor;

    _startHost = global.RNScene3D.createSceneHost(canvas, {
      transparentBg: true,
      noClouds: true,
      cameraPos: [0, 3.2, 11.2],
      lookAt: [0, 1.35, 0]
    });

    const T = global.THREE;
    // منصة جزيرة ثلاثية الأبعاد تدور بلطف في الخلفية
    const island = new T.Group();
    const grass = new T.Mesh(
      new T.CylinderGeometry(4.2, 3.4, 0.7, 28),
      new T.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.75 })
    );
    grass.position.y = -0.35;
    grass.receiveShadow = true;
    const soil = new T.Mesh(
      new T.CylinderGeometry(3.4, 1.9, 1.4, 24),
      new T.MeshStandardMaterial({ color: 0xB47B48, roughness: 0.9 })
    );
    soil.position.y = -1.35;
    island.add(grass, soil);

    const t1 = global.RNModels3D.buildTree3D(0.95);
    t1.position.set(-2.5, 0, -1.5);
    const t2 = global.RNModels3D.buildTree3D(0.75);
    t2.position.set(2.6, 0, -1.2);
    island.add(t1, t2);

    const standee = global.RNModels3D.buildHeroStandee3D(hero.fullImg, 3.3);
    standee.position.set(0, 0, 0.4);
    const compStandee = global.RNModels3D.buildHeroStandee3D(hero.companionImg, 1.45);
    compStandee.position.set(-1.45, 0, 1.2);
    island.add(standee, compStandee);

    // نجوم ذهبية محيطة تعبّر عن إنجازات الطفل الحالي
    const orbStars = [];
    const starGeo = new T.OctahedronGeometry(0.28, 0);
    const starMat = new T.MeshStandardMaterial({ color: 0xFBBF24, emissive: 0xF59E0B, emissiveIntensity: 0.55 });
    const starCount = Math.min(10, Math.max(3, Math.floor((child.stars || 3) / 3) + 3));
    for (let i = 0; i < starCount; i++) {
      const s = new T.Mesh(starGeo, starMat);
      s.userData.ang = (i / starCount) * Math.PI * 2;
      island.add(s);
      orbStars.push(s);
    }

    island.position.set(0, 1.35, -2.0);
    _startHost.scene.add(island);

    _startHost.onUpdate((_dt, t) => {
      const isNarrow = window.innerWidth < 700;
      _startHost.camera.position.z = isNarrow ? 11.8 : 11.0;
      island.position.y = (isNarrow ? 1.15 : 1.35) + Math.sin(t * 1.1) * 0.16;
      island.rotation.y = Math.sin(t * 0.35) * 0.22;
      standee.position.y = Math.abs(Math.sin(t * 2.1)) * 0.12;
      compStandee.position.y = Math.abs(Math.sin(t * 2.8 + 1)) * 0.18;
      orbStars.forEach((s, idx) => {
        const a = s.userData.ang + t * 0.7;
        s.position.set(Math.cos(a) * 3.1, 1.6 + Math.sin(t * 2 + idx) * 0.35, Math.sin(a) * 2.4);
        s.rotation.y = t * 2;
      });
    });
  }

  function renderProfileCards() {
    const container = document.getElementById('start-child-cards');
    const progressOverview = document.getElementById('start-progress-overview');
    if (!container) return;

    const st = global.RNStorage.getState();
    const active = global.RNProfiles.getActiveChild();

    container.innerHTML = st.children.map((c) => {
      const sum = global.RNProfiles.getChildSummary(c);
      const isAct = c.id === active.id;
      const lastAct = c.achievements && c.achievements[0] ? c.achievements[0].title : 'بداية الرحلة';
      return `
        <button type="button" class="child-profile-card ${isAct ? 'is-active' : ''}" data-select-child="${c.id}">
          <img class="child-companion-badge" src="${sum.hero.companionImg}" alt="${sum.hero.companionName}" />
          <div class="child-card-head">
            <img class="child-avatar-ring" src="${sum.hero.avatarImg}" alt="${c.nickname}" />
            <div>
              <div style="font-weight:900;font-size:1rem;color:#0F2942;">${c.nickname}</div>
              <div style="font-size:0.82rem;font-weight:800;color:#0B7C7B;">${sum.rank.title}</div>
            </div>
          </div>
          <div class="child-card-stats">
            <span class="stat-chip">⭐ ${c.stars} نجمة</span>
            ${(global.RNGameCatalog || []).length ? `<span class="stat-chip">🎮 ${sum.completedGamesCount}/${global.RNGameCatalog.length}</span>` : `<span class="stat-chip">📖 ${c.masteredSurahs.length} متقنة</span>`}
            <span class="stat-chip">📊 ${sum.overallScorePct}%</span>
          </div>
          <div class="trend-chip ${sum.trend.badgeClass}">${sum.trend.summaryText}</div>
          <div style="font-size:0.78rem;color:#47637D;">آخر نشاط: ${lastAct}</div>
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
          <img src="${sum.rank.badgeImg}" alt="${sum.rank.title}" style="width:52px;height:52px;object-fit:contain;" />
          <div style="flex:1;min-width:180px;">
            <div style="font-weight:900;font-size:1rem;">تقدّم ${active.nickname}: ${sum.overallScorePct}% (${sum.rank.title})</div>
            <div style="font-size:0.85rem;color:#47637D;">
              السور المتقنة بتقييم المعلم: <strong>${active.masteredSurahs.length}</strong> • يعمل على: <strong>${qData ? qData.name : 'سورة الفاتحة'}</strong> • بحاجة لمراجعة: <strong>${active.reviewQueue.length}</strong>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${sum.overallScorePct}%;"></div></div>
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
