/* ==========================================================================
   اللعبة 6: متاهة النور — متاهة 3D بممرات وحواجز نور تعيدك لنقطة أمان عند الخطأ
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(6, {
    sceneOptions: { backdropImg: 'assets/images/world-start.jpg', cameraPos: [0, 12, 13], lookAt: [0, 0, -1] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const floor = new T.Mesh(
        new T.BoxGeometry(22, 0.5, 22),
        new T.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.85 })
      );
      floor.position.y = -0.25;
      floor.receiveShadow = true;
      api.host.scene.add(floor);

      const wallMat = new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.55 });
      const wallLayouts = [
        [-7, -4, 6, 1.8, 1], [7, -4, 6, 1.8, 1],
        [-7, 2, 6, 1.8, 1], [7, 2, 6, 1.8, 1],
        [-10, 0, 1, 2, 20], [10, 0, 1, 2, 20],
        [-3.2, -1, 1, 1.8, 6], [3.2, -1, 1, 1.8, 6]
      ];
      wallLayouts.forEach(([x, z, w, h, d]) => {
        const wall = new T.Mesh(new T.BoxGeometry(w, h, d), wallMat);
        wall.position.set(x, h / 2, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        api.host.scene.add(wall);
      });

      // بوابة الخروج المضيئة في عمق المتاهة
      const exitGate = new T.Mesh(
        new T.TorusGeometry(1.7, 0.25, 12, 24, Math.PI),
        new T.MeshStandardMaterial({ color: 0xFBBF24, emissive: 0xF59E0B, emissiveIntensity: 0.6 })
      );
      exitGate.position.set(0, 0.5, -8.5);
      api.host.scene.add(exitGate);

      // نقطة الأمان الفانوسية
      const lantern = new T.Mesh(
        new T.SphereGeometry(0.42, 12, 10),
        new T.MeshStandardMaterial({ color: 0xFDE047, emissive: 0xFBBF24, emissiveIntensity: 0.7 })
      );
      lantern.position.set(0, 0.8, 7.2);
      api.host.scene.add(lantern);

      const heroMesh = global.RNModels3D.buildHeroStandee3D(api.hero.fullImg, 2.2);
      heroMesh.position.set(0, 0, 6.8);
      api.host.scene.add(heroMesh);

      const checkpoints = [
        new T.Vector3(0, 0, 6.8),
        new T.Vector3(-5.2, 0, 4.2),
        new T.Vector3(0, 0, 1.0),
        new T.Vector3(5.2, 0, -2.5),
        new T.Vector3(0, 0, -6.2),
        new T.Vector3(0, 0, -8.2)
      ];
      let stepIdx = 0;
      let tries = 0;
      let targetPos = checkpoints[0].clone();

      api.host.onUpdate((dt, t) => {
        heroMesh.position.lerp(targetPos, Math.min(1, dt * 4.5));
        exitGate.scale.setScalar(1 + Math.sin(t * 2.6) * 0.05);
      });

      function renderMazeStep() {
        const ayah = steps[stepIdx];
        api.setProgress(`ممر النور: ${stepIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `ترتيب المسار الآمن — حدّد الآية رقم ﴿${ayah.n}﴾:`);

        const opts = global.RNChallenge.buildAyahChoices(ayah, api.qData.surah.number, 3);
        const dirs = ['الممر الأيمن', 'الممر الأوسط', 'الممر الأيسر'];

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0B7C7B;">اختر الممر الصحيح للعبور من بوابة النور رقم ${stepIdx + 1}:</div>
          <div class="option-grid">
            ${opts.map((o, idx) => `
              <button type="button" class="option-tile" data-maze-opt="${idx}">
                <strong>${dirs[idx]}:</strong> ${o.label}
              </button>`).join('')}
          </div>
          <div id="maze-msg" style="font-size:0.86rem;color:#47637D;">عند اختيار طريق غير صحيح نعود معك بلطف لنقطة الأمان المضيئة.</div>
        `;

        api.panelEl.querySelectorAll('[data-maze-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const picked = opts[Number(b.getAttribute('data-maze-opt'))];
            if (picked.ok) {
              b.classList.add('is-correct');
              stepIdx += 1;
              targetPos = checkpoints[Math.min(stepIdx, checkpoints.length - 1)].clone();
              lantern.position.copy(targetPos).setY(1.2);
              api.host.burstStars(targetPos.clone().setY(1.8));
              api.cheer('ممر مضيء! اقتربت من مخرج المتاهة!');
              const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              if (stepIdx >= steps.length) {
                targetPos = checkpoints[checkpoints.length - 1].clone();
                api.schedule(() => api.complete(pct, 'خرجت من متاهة النور بنجاح!'), 900);
              } else {
                api.schedule(renderMazeStep, 700);
              }
            } else {
              b.classList.add('is-retry');
              // عودة آمنة لنقطة الأمان ثم استكمال
              const prevPos = targetPos.clone();
              targetPos = checkpoints[0].clone();
              api.gentleRetry('طريق مختلف! نعود بهدوء لنقطة الأمان ونجرب من جديد.');
              api.schedule(() => { targetPos = prevPos; }, 750);
            }
          });
        });
      }

      renderMazeStep();
    }
  });
})(window);

