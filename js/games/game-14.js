/* ==========================================================================
   اللعبة 14: قفز الضفدع — قفزات قوسية 3D فوق أوراق الزنبق المتسلسلة في البركة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(14, {
    sceneOptions: { backdropImg: 'assets/images/world-meadow.jpg', cameraPos: [0, 7.5, 13], lookAt: [0, 0.5, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const pond = new T.Mesh(new T.CircleGeometry(14, 32), new T.MeshStandardMaterial({ color: 0x0EA5E9, roughness: 0.2, metalness: 0.12 }));
      pond.rotation.x = -Math.PI / 2;
      pond.position.y = -0.05;
      api.host.scene.add(pond);

      const frog = global.RNModels3D.buildHeroStandee3D('assets/images/comp-frog.png', 1.9);
      frog.position.set(-7.5, 0.1, 0);
      api.host.scene.add(frog);

      const pads = [];
      for (let i = 0; i < 3; i++) {
        const pad = new T.Mesh(
          new T.CylinderGeometry(1.4, 1.4, 0.15, 22),
          new T.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.65 })
        );
        pad.position.set(-3.5 + i * 3.8, 0.08, (i % 2 === 0 ? -1.4 : 1.4));
        api.host.scene.add(pad);
        pads.push(pad);
      }

      let curIdx = 0;
      let tries = 0;
      let jumpStart = new T.Vector3(-7.5, 0.1, 0);
      let jumpEnd = new T.Vector3(-7.5, 0.1, 0);
      let jumpProgress = 1;

      api.host.onUpdate((dt, t) => {
        pads.forEach((p, idx) => { p.position.y = 0.08 + Math.sin(t * 2.5 + idx) * 0.05; });
        if (jumpProgress < 1) {
          jumpProgress = Math.min(1, jumpProgress + dt * 2.2);
          frog.position.lerpVectors(jumpStart, jumpEnd, jumpProgress);
          frog.position.y = 0.15 + Math.sin(jumpProgress * Math.PI) * 2.4;
        }
      });

      function renderHopStep() {
        const ayah = steps[curIdx];
        api.setProgress(`قفزة ${curIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `ترتيب القفز فوق الزنبق: اختر الآية ﴿${ayah.n}﴾:`);
        const opts = global.RNChallenge.buildAyahChoices(ayah, api.qData.surah.number, 3);

        api.host.clearClickables();
        pads.forEach((p, idx) => {
          api.host.registerClickable(p, () => onChoose(idx, opts));
        });

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#15803D;">🐸 انقر على الورقة الصحيحة للآية رقم ﴿${ayah.n}﴾ ليقفز الضفدع:</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-frog-opt="${i}">🪷 ورقة ${i + 1}: ${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-frog-opt]').forEach((b) => {
          b.addEventListener('click', () => onChoose(Number(b.getAttribute('data-frog-opt')), opts, b));
        });
      }

      function onChoose(idx, opts, btnEl) {
        tries += 1;
        if (opts[idx] && opts[idx].ok) {
          if (btnEl) btnEl.classList.add('is-correct');
          jumpStart = frog.position.clone();
          jumpEnd = pads[idx].position.clone().setY(0.15);
          jumpProgress = 0;
          api.host.burstStars(jumpEnd.clone().setY(1.2));
          api.cheer('قفزة رائعة فوق الماء!');
          const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
          api.setScore(pct);
          curIdx += 1;
          if (curIdx >= steps.length) {
            api.schedule(() => api.complete(pct, 'عبر الضفدع البركة كلها من ورقة إلى أخرى بنجاح!'), 950);
          } else {
            api.schedule(renderHopStep, 750);
          }
        } else {
          if (btnEl) btnEl.classList.add('is-retry');
          api.gentleRetry('اختر ورقة الزنبق الموافقة لترتيب الآية!');
        }
      }

      renderHopStep();
    }
  });
})(window);

