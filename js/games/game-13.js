/* ==========================================================================
   اللعبة 13: سباق السلحفاة الذكية — تقدم هادئ مريح دون ضغط وقت أو عقاب
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(13, {
    sceneOptions: { backdropImg: 'assets/images/world-meadow.jpg', cameraPos: [0, 6.2, 13.5], lookAt: [0, 1.2, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const grass = new T.Mesh(new T.PlaneGeometry(60, 40), new T.MeshStandardMaterial({ color: 0x86EFAC, roughness: 0.85 }));
      grass.rotation.x = -Math.PI / 2;
      api.host.scene.add(grass);

      const track = new T.Mesh(new T.BoxGeometry(24, 0.16, 4.2), new T.MeshStandardMaterial({ color: 0xFDE68A, roughness: 0.8 }));
      track.position.y = 0.08;
      api.host.scene.add(track);

      // عقبات خشبية لطيفة وخط نهاية
      for (let i = 0; i < steps.length; i++) {
        const log = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 3.6, 10), new T.MeshStandardMaterial({ color: 0x92400E }));
        log.rotation.x = Math.PI / 2;
        log.position.set(-5 + i * (16 / steps.length), 0.25, 0);
        api.host.scene.add(log);
      }

      const finishArch = new T.Mesh(
        new T.TorusGeometry(2.1, 0.22, 10, 22, Math.PI),
        new T.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.35 })
      );
      finishArch.rotation.y = Math.PI / 2;
      finishArch.position.set(10.5, 0.3, 0);
      api.host.scene.add(finishArch);

      const turtle = global.RNModels3D.buildHeroStandee3D('assets/images/comp-turtle.png', 2.0);
      turtle.position.set(-10, 0.16, 0);
      api.host.scene.add(turtle);

      let curIdx = 0;
      let tries = 0;
      let targetX = -10;
      let hop = 0;

      api.host.onUpdate((dt, _t) => {
        const dx = targetX - turtle.position.x;
        if (Math.abs(dx) > 0.05) {
          hop += dt * 10;
          turtle.position.x += dx * Math.min(1, dt * 3.5);
          turtle.position.y = 0.16 + Math.abs(Math.sin(hop)) * 0.65;
        } else {
          turtle.position.y = 0.16;
        }
      });

      function renderCalmStep() {
        const ayah = steps[curIdx];
        const words = global.RNChallenge.buildOrderWords(ayah, 4);
        api.setProgress(`الخطوة الهادئة: ${curIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `خذ وقتك كاملاً! أيّ من الخيارات يطابق بداية الآية ﴿${ayah.n}﴾؟`);

        const dist = global.RNQuran.getDistractorAyahs(api.qData.surah.number, ayah.n, 2);
        const opts = global.RNChallenge.shuffle([
          { label: words.join(' '), ok: true },
          { label: (dist[0]?.t.split(/\s+/).slice(0, 4).join(' ')) || 'مثال للمقارنة', ok: false },
          { label: (dist[1]?.t.split(/\s+/).slice(0, 4).join(' ')) || 'مقطع آخر', ok: false }
        ]);

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#15803D;">🐢 خطوة مطمئنة (بلا عجلة أو مؤقّت): اختر بداية الآية ﴿${ayah.n}﴾:</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-turt-opt="${i}">${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-turt-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = opts[Number(b.getAttribute('data-turt-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              curIdx += 1;
              targetX = -10 + (curIdx / steps.length) * 20;
              api.host.burstStars(new T.Vector3(targetX, 1.5, 0));
              api.cheer('هدوء وإتقان! السلحفاة تتقدم بثقة على المسار!');
              const pct = Math.max(70, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              if (curIdx >= steps.length) {
                api.schedule(() => api.complete(pct, 'وصلت السلحفاة الذكية إلى خط النهاية بهدوء وثقة!'), 950);
              } else {
                api.schedule(renderCalmStep, 750);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('لا بأس أبداً! فكّر على مهلك واختر الخيار المطابق للآية.');
            }
          });
        });
      }

      renderCalmStep();
    }
  });
})(window);

