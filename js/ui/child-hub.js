/* ==========================================================================
   عالم الطفل المستقل ثلاثي الأبعاد + خريطة الألعاب العشرين التفاعلية
   ========================================================================== */
(function (global) {
  'use strict';

  let _hubHost = null;
  let _explorer = null;
  let _comp = null;
  let _stationPos = [];
  let _currentIdx = 0;
  let _targetIdx = 0;
  let _walkT = 0;
  let _activeFilter = 'الكل';

  function disposeHubScene() {
    if (_hubHost) {
      try { _hubHost.dispose(); } catch (_e) {}
      _hubHost = null;
    }
    if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.dispose === 'function') {
      try { global.AyatListenLetterGame.dispose(); } catch (_e) {}
    }
  }

  function openHub() {
    global.RNStartScreen.disposeStartScene();
    global.RNApp.showView('hub');
    renderHubSummary();
    if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.mountInChildHub === 'function') {
      global.AyatListenLetterGame.mountInChildHub();
    }
    renderGameCards();
  }

  function renderHubSummary() {
    const child = global.RNProfiles.getActiveChild();
    const sum = global.RNProfiles.getChildSummary(child);

    document.getElementById('hub-hero-full').src = sum.hero.fullImg;
    document.getElementById('hub-comp-full').src = sum.hero.companionImg;
    document.getElementById('hub-child-title').textContent = `عالم مغامرات ${child.nickname}`;
    document.getElementById('hub-rank-badge').src = sum.rank.badgeImg;
    const catLen = (global.RNGameCatalog || []).length;
    document.getElementById('hub-kpis').innerHTML = `
      <span class="stat-chip">🏅 ${sum.rank.title}</span>
      <span class="stat-chip">⭐ ${child.stars} نجمة</span>
      <span class="stat-chip">📊 المستوى الكلي: ${sum.overallScorePct}%</span>
      ${catLen ? `<span class="stat-chip">🏝️ المحطات المنجزة: ${sum.completedGamesCount} / ${catLen}</span>` : ''}
      <span class="stat-chip">📖 سور متقنة: ${child.masteredSurahs.length}</span>
      <span class="trend-chip ${sum.trend.badgeClass}">${sum.trend.summaryText}</span>
    `;
    document.getElementById('hub-progress-fill').style.width = `${Math.max(5, sum.overallScorePct)}%`;

    const revEl = document.getElementById('hub-review-banner');
    if (revEl) {
      if (child.reviewQueue.length) {
        const r = child.reviewQueue[0];
        revEl.classList.remove('hidden');
        revEl.textContent = `مقطع مقترح للمراجعة الهادئة مع المعلم: ${r.surahName} (من الآية ${r.ayahFrom} إلى ${r.ayahTo})`;
      } else {
        revEl.classList.add('hidden');
      }
    }
  }

  function renderHub3DWorld() {
    disposeHubScene();
    const canvas = document.getElementById('hub-3d-canvas');
    if (!canvas || !global.THREE) return;

    const child = global.RNProfiles.getActiveChild();
    const sum = global.RNProfiles.getChildSummary(child);
    const catalog = global.RNGameCatalog || [];

    _hubHost = global.RNScene3D.createSceneHost(canvas, {
      transparentBg: true,
      noClouds: true,
      cameraPos: [0, 9.5, 20.5],
      lookAt: [0, 0.8, 0]
    });

    const T = global.THREE;
    // منصة سحاب وردي ثلاثية الأبعاد عائمة متكاملة الحواف بدل الخلفية الخضراء
    const rimOcean = new T.Mesh(
      new T.CylinderGeometry(16.2, 14.5, 0.45, 40),
      new T.MeshStandardMaterial({ color: 0xFDF2F8, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.88 })
    );
    rimOcean.position.y = -0.85;
    _hubHost.scene.add(rimOcean);

    // القاعدة الوردية اللؤلؤية المتدرجة لجزيرة الطفل الخاصة
    const base1 = new T.Mesh(
      new T.CylinderGeometry(13.5, 15.2, 1.4, 36),
      new T.MeshStandardMaterial({ color: 0xFBCFE8, roughness: 0.65 })
    );
    base1.position.y = -0.4;
    base1.receiveShadow = true;
    _hubHost.scene.add(base1);

    const base2 = new T.Mesh(
      new T.CylinderGeometry(6.8, 8.2, 1.3, 30),
      new T.MeshStandardMaterial({ color: 0xF9A8D4, roughness: 0.55 })
    );
    base2.position.y = 0.85;
    base2.receiveShadow = true;
    _hubHost.scene.add(base2);

    // قلعة الإتقان في القمة تكبر وتتوهج حسب السور المتقنة
    const crownScale = 1 + Math.min(0.45, child.masteredSurahs.length * 0.08);
    const citadel = new T.Group();
    const keep = new T.Mesh(
      new T.CylinderGeometry(1.5, 1.8, 2.5, 12),
      new T.MeshStandardMaterial({ color: 0xFFFBEB, roughness: 0.45 })
    );
    keep.position.y = 1.25;
    const dome = new T.Mesh(
      new T.SphereGeometry(1.45, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new T.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.3, metalness: 0.4 })
    );
    dome.position.y = 2.4;
    citadel.add(keep, dome);
    citadel.position.set(0, 1.5, 0);
    citadel.scale.setScalar(crownScale);
    _hubHost.scene.add(citadel);

    // توزيع المحطات المتاحة (أو جزيرة هادئة مهيأة لاستقبال الألعاب الجديدة)
    _stationPos = [];
    const beacons = [];
    const hudWrap = document.querySelector('.hub-world-hud');
    const dpadWrap = document.querySelector('.hub-dpad');
    const count = catalog.length;
    if (hudWrap) hudWrap.classList.toggle('hidden', count === 0);
    if (dpadWrap) dpadWrap.classList.toggle('hidden', count === 0);

    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0;
      const angle = t * Math.PI * 3.1 - Math.PI * 0.5;
      const radius = 11.4 - t * 6.8;
      const y = i < 11 ? 0.35 : 1.55;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const pos = new T.Vector3(x, y, z);
      _stationPos.push(pos);

      const gScore = child.gameScores ? child.gameScores[String(catalog[i].id)] : null;
      const stars = gScore ? (gScore.stars || 0) : 0;

      const stationGrp = new T.Group();
      stationGrp.position.copy(pos);

      const padColor = stars >= 3 ? 0xF59E0B : stars >= 1 ? 0x22C55E : 0x38BDF8;
      const pad = new T.Mesh(
        new T.CylinderGeometry(0.88, 1.0, 0.32, 16),
        new T.MeshStandardMaterial({ color: padColor, roughness: 0.35 })
      );
      pad.receiveShadow = true;
      stationGrp.add(pad);

      if (stars >= 1) {
        const starOrb = new T.Mesh(
          new T.OctahedronGeometry(0.32, 0),
          new T.MeshStandardMaterial({ color: 0xFBBF24, emissive: 0xF59E0B, emissiveIntensity: 0.5 })
        );
        starOrb.position.y = 1.05;
        stationGrp.add(starOrb);
        beacons.push({ mesh: starOrb, phase: i });

        const miniTree = global.RNModels3D.buildTree3D(0.5);
        miniTree.position.set(x > 0 ? 1.05 : -1.05, -0.1, 0);
        stationGrp.add(miniTree);
      }

      _hubHost.scene.add(stationGrp);
      const gameNum = catalog[i].id;
      const gameTitle = catalog[i].title;
      _hubHost.registerClickable(stationGrp, () => {
        moveExplorerTo(i, true, gameNum, gameTitle);
      });
    }

    if (!_stationPos.length) {
      _stationPos.push(new T.Vector3(-4.2, 0.35, 6.2));
      const starGemMat = new T.MeshStandardMaterial({ color: 0xEC4899, emissive: 0xDB2777, emissiveIntensity: 0.35, roughness: 0.25 });
      const gem1 = new T.Mesh(new T.OctahedronGeometry(0.85, 0), starGemMat);
      gem1.position.set(5.5, 1.25, 4.5);
      const gem2 = new T.Mesh(new T.OctahedronGeometry(0.7, 0), new T.MeshStandardMaterial({ color: 0xFBBF24, emissive: 0xF59E0B, emissiveIntensity: 0.45 }));
      gem2.position.set(-6.2, 1.15, -3.5);
      _hubHost.scene.add(gem1, gem2);
    }

    _currentIdx = count ? Math.min(count - 1, Math.max(0, child.sessions ? (child.sessions.length % count) : 0)) : 0;
    _targetIdx = _currentIdx;

    _explorer = global.RNModels3D.buildHeroStandee3D(sum.hero.fullImg, 2.75);
    _explorer.position.copy(_stationPos[_currentIdx]);
    _hubHost.scene.add(_explorer);

    _comp = global.RNModels3D.buildHeroStandee3D(sum.hero.companionImg, 1.25);
    _comp.position.copy(_stationPos[_currentIdx]).add(new T.Vector3(1.1, 0, 0.8));
    _hubHost.scene.add(_comp);

    updateStationHud(_currentIdx);

    let pendingOpenGameId = null;

    function moveExplorerTo(idx, autoLaunch, gameId, gameTitle) {
      _targetIdx = Math.max(0, Math.min(19, idx));
      _walkT = 0;
      pendingOpenGameId = autoLaunch ? gameId : null;
      updateStationHud(_targetIdx);
      if (gameTitle) {
        global.RNAudio.playChime('good');
      }
    }

    global.RNChildHub._moveTo = moveExplorerTo;

    _hubHost.onUpdate((dt, elapsed) => {
      rimOcean.position.y = -0.85 + Math.sin(elapsed * 1.4) * 0.08;
      beacons.forEach((b) => {
        b.mesh.rotation.y = elapsed * 2.2;
        b.mesh.position.y = 1.05 + Math.sin(elapsed * 2.5 + b.phase) * 0.14;
      });

      const targetPos = _stationPos[_targetIdx];
      if (targetPos && _explorer) {
        const dist = _explorer.position.distanceTo(targetPos);
        if (dist > 0.15) {
          _walkT += dt;
          _explorer.position.lerp(targetPos, Math.min(1, dt * 4.5));
          _explorer.position.y = targetPos.y + Math.abs(Math.sin(elapsed * 12)) * 0.28;
          _comp.position.lerp(new T.Vector3(targetPos.x + 1.15, targetPos.y, targetPos.z + 0.8), Math.min(1, dt * 3.8));
          _comp.position.y = targetPos.y + Math.abs(Math.sin(elapsed * 13 + 1)) * 0.32;
        } else {
          _explorer.position.y = targetPos.y + Math.sin(elapsed * 2.2) * 0.06;
          _comp.position.y = targetPos.y + Math.abs(Math.sin(elapsed * 3.2)) * 0.14;
          if (pendingOpenGameId !== null) {
            const gid = pendingOpenGameId;
            pendingOpenGameId = null;
            global.RNGameShell.launchGame(gid);
          }
        }
        // حركة كاميرا سينمائية تتبع خطوات البطل عبر الجزيرة
        _hubHost.camera.position.lerp(new T.Vector3(targetPos.x * 0.55, 11.5, targetPos.z * 0.55 + 17.5), Math.min(1, dt * 2.2));
        _hubHost.camera.lookAt(_explorer.position.x * 0.65, _explorer.position.y + 0.8, _explorer.position.z * 0.65);
      }
    });
  }

  function updateStationHud(idx) {
    const cat = (global.RNGameCatalog || [])[idx];
    const lbl = document.getElementById('hub-station-label');
    if (lbl && cat) {
      lbl.textContent = `المحطة ${cat.id}: ${cat.title} (${cat.world})`;
    }
    const openBtn = document.getElementById('hub-enter-station-btn');
    if (openBtn && cat) {
      openBtn.setAttribute('data-game-id', String(cat.id));
    }
  }

  function renderGameCards() {
    const grid = document.getElementById('hub-games-grid');
    const filterBar = document.getElementById('hub-filter-pills');
    if (!grid) return;

    const child = global.RNProfiles.getActiveChild();
    const catalog = global.RNGameCatalog || [];
    const bar = document.getElementById('hub-extra-games-bar');
    if (bar) bar.classList.toggle('hidden', !catalog.length);
    if (!catalog.length) {
      if (filterBar) filterBar.innerHTML = '';
      grid.innerHTML = '';
      return;
    }
    const cats = ['الكل', 'ترتيب', 'توجيه', 'استكشاف', 'إتقان', 'ذاكرة', 'تركيب', 'تسميع', 'استماع', 'نمو'];

    if (filterBar) {
      filterBar.innerHTML = cats.map((f) => `
        <button type="button" class="filter-pill ${_activeFilter === f ? 'is-active' : ''}" data-filter="${f}">${f}</button>
      `).join('');
      filterBar.querySelectorAll('[data-filter]').forEach((b) => {
        b.addEventListener('click', () => {
          _activeFilter = b.getAttribute('data-filter');
          renderGameCards();
        });
      });
    }

    const filtered = _activeFilter === 'الكل' ? catalog : catalog.filter((g) => g.category === _activeFilter);

    grid.innerHTML = filtered.map((g) => {
      const sc = child.gameScores ? child.gameScores[String(g.id)] : null;
      const stars = sc ? (sc.stars || 0) : 0;
      const best = sc ? `${sc.bestPct}%` : 'مغامرة جديدة';
      return `
        <article class="game-world-card">
          <div class="game-card-thumb" style="background-image:url('${g.thumb}');">
            <span class="game-card-num">مغامرة ${g.id}</span>
            <span class="game-card-stars">${stars ? '⭐'.repeat(stars) : '✨ جاهزة'}</span>
          </div>
          <div class="game-card-body">
            <h3 class="game-card-title">${g.title}</h3>
            <p class="game-card-desc">${g.desc}</p>
            <div class="game-card-meta">
              <span>${g.world} • ${g.category}</span>
              <span>${best}</span>
            </div>
            <button type="button" class="btn-3d btn-sm" data-launch-game="${g.id}" style="width:100%;">
              دخول إلى العالم 3D
            </button>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-launch-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gid = Number(btn.getAttribute('data-launch-game'));
        global.RNGameShell.launchGame(gid);
      });
    });
  }

  function bindHubControls() {
    document.getElementById('hub-step-next-btn')?.addEventListener('click', () => {
      const next = (_targetIdx + 1) % 20;
      if (global.RNChildHub._moveTo) global.RNChildHub._moveTo(next, false);
    });
    document.getElementById('hub-step-prev-btn')?.addEventListener('click', () => {
      const prev = (_targetIdx + 19) % 20;
      if (global.RNChildHub._moveTo) global.RNChildHub._moveTo(prev, false);
    });
    document.getElementById('hub-enter-station-btn')?.addEventListener('click', (e) => {
      const gid = Number(e.currentTarget.getAttribute('data-game-id') || (_targetIdx + 1));
      global.RNGameShell.launchGame(gid);
    });
  }

  global.RNChildHub = {
    openHub,
    disposeHubScene,
    bindHubControls,
    renderHubSummary,
    renderGameCards,
    _moveTo: null
  };
})(window);
