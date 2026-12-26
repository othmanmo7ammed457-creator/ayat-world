/* ==========================================================================
   اللعبة 4: حديقة الإنجازات — تطور ثلاثي الأبعاد: بذرة ← برعم ← زهرة ← شجرة مثمرة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(4, {
    sceneOptions: { backdropImg: 'assets/images/world-meadow.jpg', cameraPos: [0, 6, 13], lookAt: [0, 1.4, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const soilFloor = new T.Mesh(
        new T.CylinderGeometry(14, 14, 0.5, 28),
        new T.MeshStandardMaterial({ color: 0x86EFAC, roughness: 0.85 })
      );
      soilFloor.position.y = -0.25;
      api.host.scene.add(soilFloor);

      // حوض تربة مركزي + إبريق ريّ ثلاثي الأبعاد
      const pot = new T.Mesh(
        new T.CylinderGeometry(1.9, 1.3, 1.1, 20),
        new T.MeshStandardMaterial({ color: 0xB45309, roughness: 0.8 })
      );
      pot.position.set(0, 0.55, 0);
      const dirt = new T.Mesh(
        new T.CylinderGeometry(1.75, 1.75, 0.2, 20),
        new T.MeshStandardMaterial({ color: 0x5C3A21, roughness: 0.95 })
      );
      dirt.position.set(0, 1.05, 0);
      api.host.scene.add(pot, dirt);

      // مراحل النمو الأربعة داخل مجموعة النبات 3D
      const plantGrp = new T.Group();
      plantGrp.position.set(0, 1.1, 0);
      api.host.scene.add(plantGrp);

      // إبريق سقاية 3D
      const canGrp = new T.Group();
      const canBody = new T.Mesh(new T.CylinderGeometry(0.45, 0.52, 0.9, 14), new T.MeshStandardMaterial({ color: 0x38BDF8, roughness: 0.35 }));
      const canSpout = new T.Mesh(new T.CylinderGeometry(0.08, 0.14, 0.9, 10), new T.MeshStandardMaterial({ color: 0x0284C7 }));
      canSpout.rotation.z = Math.PI / 3;
      canSpout.position.set(-0.6, 0.2, 0);
      canGrp.add(canBody, canSpout);
      canGrp.position.set(2.8, 3.3, 0);
      api.host.scene.add(canGrp);

      let stage = 0; // 0 seed -> 1 sprout -> 2 flower -> 3 tree
      let pouring = 0;
      let tries = 0;

      function rebuildPlantMesh(lvl) {
        while (plantGrp.children.length) plantGrp.remove(plantGrp.children[0]);
        if (lvl === 0) {
          const seed = new T.Mesh(new T.SphereGeometry(0.24, 10, 10), new T.MeshStandardMaterial({ color: 0xD97706 }));
          plantGrp.add(seed);
        } else if (lvl === 1) {
          const stem = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 1.1, 10), new T.MeshStandardMaterial({ color: 0x22C55E }));
          stem.position.y = 0.55;
          const leafL = new T.Mesh(new T.SphereGeometry(0.26, 10, 8), new T.MeshStandardMaterial({ color: 0x4ADE80 }));
          leafL.scale.set(1.4, 0.3, 0.7);
          leafL.position.set(-0.35, 0.9, 0);
          const leafR = leafL.clone();
          leafR.position.x = 0.35;
          plantGrp.add(stem, leafL, leafR);
        } else if (lvl === 2) {
          const stem = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 1.8, 10), new T.MeshStandardMaterial({ color: 0x16A34A }));
          stem.position.y = 0.9;
          const center = new T.Mesh(new T.SphereGeometry(0.32, 12, 10), new T.MeshStandardMaterial({ color: 0xFBBF24 }));
          center.position.y = 1.9;
          plantGrp.add(stem, center);
          for (let i = 0; i < 6; i++) {
            const p = new T.Mesh(new T.SphereGeometry(0.26, 10, 8), new T.MeshStandardMaterial({ color: 0xF43F5E }));
            const a = (i / 6) * Math.PI * 2;
            p.position.set(Math.cos(a) * 0.48, 1.9, Math.sin(a) * 0.48);
            plantGrp.add(p);
          }
        } else {
          const tree = global.RNModels3D.buildTree3D(1.55);
          // إضافة ثمار ذهبية للمكافأة النهائية
          [[-0.7, 2.3, 0.6], [0.7, 2.5, -0.5], [0, 3.1, 0.6]].forEach(([x, y, z]) => {
            const f = new T.Mesh(new T.SphereGeometry(0.18, 10, 10), new T.MeshStandardMaterial({ color: 0xF59E0B, emissive: 0xF59E0B, emissiveIntensity: 0.3 }));
            f.position.set(x, y, z);
            tree.add(f);
          });
          plantGrp.add(tree);
        }
      }

      rebuildPlantMesh(0);

      api.host.onUpdate((dt, t) => {
        plantGrp.rotation.y = Math.sin(t * 0.9) * 0.25;
        if (pouring > 0) {
          pouring -= dt;
          canGrp.rotation.z = 0.55;
          canGrp.position.x = 1.8;
        } else {
          canGrp.rotation.z = Math.sin(t * 2) * 0.06;
          canGrp.position.x = 2.8;
        }
      });

      function nextWaterTask() {
        const ayah = steps[Math.min(stage, steps.length - 1)];
        const sMeta = api.qData.meta || global.RNQuran.getSurahMeta(api.qData.surah.number);
        api.setProgress(`نمو النبتة: مرحلة ${stage + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, ayah.t);

        const opts = global.RNChallenge.shuffle([
          { label: `اسم السورة: ${sMeta.name} — وعدد آياتها ${sMeta.ayahCount}`, ok: true },
          ...global.RNQuran.getDistractorSurahs(sMeta.number, 2).map((d) => ({
            label: `اسم السورة: ${d.name} — وعدد آياتها ${d.ayahCount}`, ok: false
          }))
        ]);

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#15803D;">طابق المقطع الصحيح لسقاية النبتة وتطويرها:</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-garden-opt="${i}">💧 ${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-garden-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const picked = opts[Number(b.getAttribute('data-garden-opt'))];
            if (picked.ok) {
              b.classList.add('is-correct');
              pouring = 0.9;
              stage += 1;
              const visualLvl = stage >= steps.length ? 3 : Math.min(2, stage);
              rebuildPlantMesh(visualLvl);
              api.host.burstStars(new T.Vector3(0, 2.5, 0));
              api.cheer('ما شاء الله! تنمو حديقة إنجازاتك بالماء والجد!');
              const pct = Math.max(70, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              if (stage >= steps.length) {
                api.schedule(() => api.complete(pct, 'أثمرت شجرتك المباركة في حديقة الإنجازات!'), 900);
              } else {
                api.schedule(nextWaterTask, 850);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('راجع اسم السورة جيداً لنَسقي النبتة!');
            }
          });
        });
      }

      nextWaterTask();
    }
  });
})(window);

