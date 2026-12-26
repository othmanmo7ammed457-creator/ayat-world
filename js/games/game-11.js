/* ==========================================================================
   اللعبة 11: سفينة الجزر — إبحار ثلاثي الأبعاد وتحدٍّ مختلف في كل جزيرة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(11, {
    sceneOptions: { backdropImg: 'assets/images/world-ocean.jpg', cameraPos: [0, 8.5, 16], lookAt: [0, 0.8, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const sea = new T.Mesh(
        new T.CylinderGeometry(14, 14, 0.5, 32),
        new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.85 })
      );
      sea.position.y = -0.35;
      api.host.scene.add(sea);

      const islands = [];
      const islandCoords = steps.map((_, i) => new T.Vector3(-8 + (i * 16) / Math.max(1, steps.length - 1), 0, i % 2 === 0 ? -2.2 : 2.2));
      islandCoords.forEach((pos, idx) => {
        const g = new T.Group();
        const sand = new T.Mesh(new T.CylinderGeometry(2.0, 2.5, 0.6, 20), new T.MeshStandardMaterial({ color: 0xFDE68A, roughness: 0.85 }));
        const tr = global.RNModels3D.buildTree3D(0.75);
        tr.position.set(0.6, 0.3, -0.5);
        const flag = new T.Mesh(new T.BoxGeometry(0.6, 0.4, 0.08), new T.MeshStandardMaterial({ color: idx === 0 ? 0x22C55E : 0x64748B }));
        flag.position.set(-0.5, 1.3, 0);
        const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.5, 8), new T.MeshStandardMaterial({ color: 0x78350F }));
        pole.position.set(-0.5, 0.75, 0);
        g.add(sand, tr, pole, flag);
        g.position.copy(pos);
        g.userData.flag = flag;
        api.host.scene.add(g);
        islands.push(g);
      });

      const ship = global.RNModels3D.buildShip3D();
      ship.position.set(-10.5, -0.2, 0);
      api.host.scene.add(ship);

      let curIsland = 0;
      let tries = 0;
      let targetShipPos = islandCoords[0].clone().add(new T.Vector3(-1.4, -0.1, 1.2));

      api.host.onUpdate((dt, t) => {
        ship.position.lerp(targetShipPos, Math.min(1, dt * 2.5));
        ship.position.y = -0.15 + Math.sin(t * 3) * 0.1;
        ship.rotation.z = Math.cos(t * 2.4) * 0.07;
        ship.rotation.x = Math.sin(t * 2) * 0.04;
      });

      function renderIslandTrial() {
        const ayah = steps[curIsland];
        const trialMode = curIsland % 3;
        api.setProgress(`جزيرة ${curIsland + 1} / ${steps.length}`);

        let promptTitle = '';
        let opts = [];

        if (trialMode === 0) {
          promptTitle = `تحدي الميناء: تعرّف على الآية رقم ﴿${ayah.n}﴾`;
          api.setVerse(api.qData.surah.name, `ترتيب الإبحار — الآية رقم ﴿${ayah.n}﴾`);
          opts = global.RNChallenge.buildAyahChoices(ayah, api.qData.surah.number, 3);
        } else if (trialMode === 1) {
          const sMeta = api.qData.meta || global.RNQuran.getSurahMeta(api.qData.surah.number);
          promptTitle = 'تحدي المنارة: حدّد السورة الصحيحة لهذا المقطع:';
          api.setVerse('استكشاف السورة', ayah.t);
          opts = global.RNChallenge.buildSurahChoices(sMeta, 3);
        } else {
          const words = global.RNChallenge.buildOrderWords(ayah, 6);
          const first = words[0];
          const last = words[words.length - 1];
          promptTitle = 'تحدي الشراع: بأي كلمة تنتهي العبارة المعروضة؟';
          api.setVerse(api.qData.surah.name, words.slice(0, words.length - 1).join(' ') + ' ...');
          const dist = global.RNQuran.getDistractorAyahs(api.qData.surah.number, ayah.n, 2);
          opts = global.RNChallenge.shuffle([
            { label: last, ok: true },
            { label: dist[0]?.t.split(/\s+/).pop() || first, ok: false },
            { label: dist[1]?.t.split(/\s+/)[0] || 'النور', ok: false }
          ]);
        }

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0284C7;">⛵ ${promptTitle}</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-ship-opt="${i}">${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-ship-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = opts[Number(b.getAttribute('data-ship-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              islands[curIsland].userData.flag.material.color.setHex(0xF59E0B);
              api.host.burstStars(islandCoords[curIsland].clone().setY(2));
              api.cheer('أبحرت السفينة بأمان نحو الجزيرة التالية!');
              const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              curIsland += 1;
              if (curIsland >= steps.length) {
                api.schedule(() => api.complete(pct, 'أكملت رحلة الأرخبيل عبر جميع الجزر بنجاح!'), 950);
              } else {
                targetShipPos = islandCoords[curIsland].clone().add(new T.Vector3(-1.2, -0.1, 1.4));
                api.schedule(renderIslandTrial, 800);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('راجع البوصلة وحاول فتح الميناء مرة أخرى.');
            }
          });
        });
      }

      renderIslandTrial();
    }
  });
})(window);

