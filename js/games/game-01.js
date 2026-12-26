/* ==========================================================================
   اللعبة 1: قطار الحفظ السحري — إصلاح سكة الحديد وبناء القطع المتسلسلة 3D
   ========================================================================== */
(function (global) {
  'use strict';

  function buildTrackWorld(host, stepsCount) {
    const T = host.THREE;
    const islandTop = new T.Mesh(
      new T.BoxGeometry(27, 0.9, 10.5),
      new T.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.78 })
    );
    islandTop.position.y = -0.45;
    islandTop.receiveShadow = true;
    const cliff = new T.Mesh(
      new T.BoxGeometry(25.8, 1.4, 9.2),
      new T.MeshStandardMaterial({ color: 0x9A6B3F, roughness: 0.9 })
    );
    cliff.position.y = -1.5;
    host.scene.add(islandTop, cliff);

    // نهر أزرق تحت الجسر
    const river = new T.Mesh(
      new T.BoxGeometry(4.2, 0.12, 10.7),
      new T.MeshStandardMaterial({ color: 0x38BDF8, roughness: 0.25 })
    );
    river.position.set(1.5, 0.02, 0);
    host.scene.add(river);

    // أشجار محيطة
    for (let i = 0; i < 6; i++) {
      const tr = global.RNModels3D.buildTree3D(0.85 + (i % 2) * 0.25);
      tr.position.set(-14 + i * 5.8, 0, i % 2 === 0 ? -7 : 7.5);
      host.scene.add(tr);
    }

    // قوس الوصول الذهبي عند المحطة النهائية
    const arch = new T.Group();
    const pillarMat = new T.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.35, roughness: 0.3 });
    const p1 = new T.Mesh(new T.CylinderGeometry(0.28, 0.32, 4.4, 12), pillarMat);
    p1.position.set(0, 2.2, -2.2);
    const p2 = p1.clone();
    p2.position.z = 2.2;
    const top = new T.Mesh(new T.TorusGeometry(2.2, 0.26, 10, 22, Math.PI), pillarMat);
    top.rotation.y = Math.PI / 2;
    top.position.set(0, 4.2, 0);
    arch.add(p1, p2, top);
    arch.position.set(11.5, 0, 0);
    host.scene.add(arch);

    // قضبان السكة المتصلة + فجوات قابلة للإصلاح
    const railPieces = [];
    const span = 22 / stepsCount;
    for (let i = 0; i < stepsCount; i++) {
      const seg = new T.Group();
      const sleeperMat = new T.MeshStandardMaterial({ color: 0x92400E, roughness: 0.85 });
      const railMat = new T.MeshStandardMaterial({ color: 0x94A3B8, metalness: 0.65, roughness: 0.25 });
      const len = span * 0.92;
      const r1 = new T.Mesh(new T.BoxGeometry(len, 0.14, 0.16), railMat);
      r1.position.set(0, 0.22, -0.8);
      const r2 = r1.clone();
      r2.position.z = 0.8;
      seg.add(r1, r2);
      for (let k = -1; k <= 1; k++) {
        const sl = new T.Mesh(new T.BoxGeometry(0.35, 0.12, 2.2), sleeperMat);
        sl.position.set(k * (len * 0.32), 0.1, 0);
        seg.add(sl);
      }
      seg.position.set(-10 + span * 0.5 + i * span, -2.5, 0);
      seg.visible = false;
      host.scene.add(seg);
      railPieces.push(seg);
    }

    const train = global.RNModels3D.buildTrain3D();
    train.rotation.y = Math.PI / 2;
    train.position.set(-11, 0, 0);
    host.scene.add(train);

    const steamPuffs = [];
    for (let i = 0; i < 4; i++) {
      const sp = new T.Mesh(new T.SphereGeometry(0.32, 10, 8), new T.MeshStandardMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.78 }));
      train.add(sp);
      steamPuffs.push({ mesh: sp, offset: i * 0.5 });
    }

    return { train, railPieces, steamPuffs, span };
  }

  global.RNGameShell.registerGame(1, {
    sceneOptions: { backdropImg: 'assets/images/world-train.jpg', cameraPos: [0, 6.2, 15.5], lookAt: [0, 1.3, 0] },
    preview: (host) => {
      const { train, railPieces } = buildTrackWorld(host, 3);
      railPieces.forEach((r) => { r.visible = true; r.position.y = 0; });
      host.onUpdate((dt, t) => {
        train.position.x = -10 + ((t * 2.2) % 20);
        (train.userData.wheels || []).forEach((w) => { w.rotation.x += dt * 4; });
      });
    },
    start: (api) => {
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);
      const { train, railPieces, steamPuffs, span } = buildTrackWorld(api.host, steps.length);

      let curStep = 0;
      let attempts = 0;
      let mistakes = 0;
      let targetTrainX = -11;

      api.host.onUpdate((dt, t) => {
        const dx = targetTrainX - train.position.x;
        if (Math.abs(dx) > 0.05) {
          train.position.x += dx * Math.min(1, dt * 2.8);
          (train.userData.wheels || []).forEach((w) => { w.rotation.x += dt * 6; });
        }
        railPieces.forEach((seg) => {
          if (seg.visible && seg.position.y < 0) {
            seg.position.y = Math.min(0, seg.position.y + dt * 6);
          }
        });
        steamPuffs.forEach((p, idx) => {
          const cycle = (t * 1.4 + p.offset) % 1;
          p.mesh.position.set(-1.1 - cycle * 1.6, 2.9 + cycle * 2.2, 0);
          p.mesh.scale.setScalar(0.5 + cycle * 0.9);
          p.mesh.material.opacity = (1 - cycle) * 0.7;
        });
      });

      function renderStep() {
        const target = steps[curStep];
        api.setProgress(`إصلاح السكة: ${curStep + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `اختر القطعة المطابقة للآية رقم ﴿${target.n}﴾ لإكمال السكة:`);

        const opts = global.RNChallenge.buildAyahChoices(target, api.qData.surah.number, api.difficulty === 'easy' ? 3 : 4);
        api.panelEl.innerHTML = `
          <div style="font-weight:900;font-size:0.95rem;color:#0B7C7B;">الآية المطلوبة لتركيب القضبان (${curStep + 1} من ${steps.length}): الآية رقم ${target.n}</div>
          <div class="option-grid">
            ${opts.map((o, idx) => `<button type="button" class="option-tile" data-opt="${idx}">${o.label}</button>`).join('')}
          </div>
          <div id="train-hint" style="font-size:0.86rem;color:#47637D;">ركّب كل قطع السكة لينطلق القطار نحو قوس النصر!</div>
        `;

        api.panelEl.querySelectorAll('[data-opt]').forEach((btn) => {
          btn.addEventListener('click', () => {
            attempts += 1;
            const picked = opts[Number(btn.getAttribute('data-opt'))];
            if (picked.ok) {
              btn.classList.add('is-correct');
              railPieces[curStep].visible = true;
              targetTrainX = -10 + (curStep + 1) * span;
              api.host.burstStars(new api.host.THREE.Vector3(targetTrainX, 2, 0));
              api.cheer();
              curStep += 1;
              const pct = Math.max(60, Math.round((steps.length / Math.max(steps.length, attempts)) * 100));
              api.setScore(pct);
              if (curStep >= steps.length) {
                targetTrainX = 11.8;
                api.schedule(() => api.complete(pct, 'أصلحت جميع قضبان السكة ووصل القطار إلى قوس النجوم!'), 950);
              } else {
                api.schedule(renderStep, 650);
              }
            } else {
              mistakes += 1;
              btn.classList.add('is-retry');
              api.gentleRetry('ليست هذه القطعة! تأكد من رقم الآية وأعد المحاولة.');
              document.getElementById('train-hint').textContent = `تلميح: نبحث عن الآية رقم ﴿${target.n}﴾ من ${api.qData.surah.name}.`;
            }
          });
        });
      }

      renderStep();
    }
  });
})(window);

