/* ==========================================================================
   اللعبة 10: منطاد الاختيارات — تحليق وصعود بين السحب نحو جزيرة المكافآت 3D
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(10, {
    sceneOptions: { backdropImg: 'assets/images/world-start.jpg', cameraPos: [0, 3.5, 13], lookAt: [0, 2.5, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const balloon = global.RNModels3D.buildBalloon3D();
      balloon.position.set(0, -1.5, 0);
      api.host.scene.add(balloon);

      // جزيرة المكافآت العليا
      const rewardIsland = new T.Group();
      const pad = new T.Mesh(new T.CylinderGeometry(3.4, 2.0, 1.0, 20), new T.MeshStandardMaterial({ color: 0x4ADE80 }));
      const chest = new T.Mesh(new T.BoxGeometry(1.2, 0.8, 0.9), new T.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.4 }));
      chest.position.y = 0.9;
      rewardIsland.add(pad, chest);
      rewardIsland.position.set(3.2, 7.2, -3);
      api.host.scene.add(rewardIsland);

      let alt = -1.5;
      let burnerBoost = 0;
      let curIdx = 0;
      let tries = 0;

      api.host.onUpdate((dt, t) => {
        balloon.position.y += (alt - balloon.position.y) * Math.min(1, dt * 2.5);
        balloon.position.x = Math.sin(t * 0.85) * 0.6;
        balloon.rotation.z = Math.cos(t * 0.85) * 0.05;
        if (balloon.userData.flame) {
          burnerBoost = Math.max(0, burnerBoost - dt);
          const sc = burnerBoost > 0 ? 1.85 : 1 + Math.sin(t * 8) * 0.12;
          balloon.userData.flame.scale.setScalar(sc);
        }
        api.host.camera.position.y += (Math.max(3.5, balloon.position.y + 3) - api.host.camera.position.y) * Math.min(1, dt * 2);
        api.host.camera.lookAt(0, balloon.position.y + 2, 0);
      });

      function nextClimb() {
        const target = steps[curIdx];
        api.setProgress(`الارتفاع: ${curIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `ترتيب الارتفاع: حدّد الآية رقم ﴿${target.n}﴾ ليحلق المنطاد أعلى!`);
        const opts = global.RNChallenge.buildAyahChoices(target, api.qData.surah.number, 3);

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#EA580C;">اختر الإجابة لرفع المنطاد نحو جزيرة المكافآت:</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-bal-opt="${i}">🎈 ${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-bal-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = opts[Number(b.getAttribute('data-bal-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              burnerBoost = 1.0;
              alt += 8.2 / steps.length;
              api.host.burstStars(balloon.position.clone().add(new T.Vector3(0, 2, 0)));
              api.cheer('شعلة مضيئة! المنطاد يرتفع وسط السحاب!');
              const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              curIdx += 1;
              if (curIdx >= steps.length) {
                api.schedule(() => api.complete(pct, 'حطّ منطادك بسلام فوق جزيرة المكافآت السماوية!'), 950);
              } else {
                api.schedule(nextClimb, 700);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('نحلق بهدوء ونختار الآية الصحيحة للارتفاع!');
            }
          });
        });
      }

      nextClimb();
    }
  });
})(window);

