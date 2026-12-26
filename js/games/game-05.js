/* ==========================================================================
   اللعبة 5: كنز اللؤلؤ في أعماق البحر — غواصة 3D وأصداف تفتح لتكشف اللآلئ
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(5, {
    sceneOptions: {
      skyColor: 0x0369A1,
      fogColor: 0x075985,
      fogNear: 12,
      fogFar: 46,
      backdropImg: 'assets/images/world-ocean.jpg',
      cameraPos: [0, 3.2, 13.5],
      lookAt: [0, 0.5, 0],
      noClouds: true
    },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const seaBed = new T.Mesh(
        new T.CylinderGeometry(11, 10, 0.8, 28),
        new T.MeshStandardMaterial({ color: 0xFDE68A, roughness: 0.88 })
      );
      seaBed.position.y = -3.6;
      api.host.scene.add(seaBed);

      const sub = global.RNModels3D.buildSubmarine3D();
      sub.position.set(-4.5, 2.5, 0);
      api.host.scene.add(sub);

      const clams = [];
      const pearlsFound = [];
      steps.forEach((_, idx) => {
        const clam = global.RNModels3D.buildClam3D();
        const xPos = -3 + idx * 2.5;
        clam.position.set(xPos, -3.1, 0);
        if (clam.userData.lid) clam.userData.lid.rotation.z = 0.05; // مغلقة في البداية
        if (clam.userData.pearl) clam.userData.pearl.visible = false;
        api.host.scene.add(clam);
        clams.push(clam);
        pearlsFound.push(false);
      });

      // فقاعات بحرية متحركة 3D
      const bubbles = [];
      const bubGeo = new T.SphereGeometry(0.16, 8, 8);
      const bubMat = new T.MeshStandardMaterial({ color: 0xE0F2FE, transparent: true, opacity: 0.65 });
      for (let i = 0; i < 12; i++) {
        const b = new T.Mesh(bubGeo, bubMat);
        b.position.set(-7 + i * 1.4, -3 + Math.random() * 6, -2 + (i % 3));
        api.host.scene.add(b);
        bubbles.push(b);
      }

      let curIdx = 0;
      let tries = 0;
      const targetSubPos = new T.Vector3(-4.5, 2.0, 0);

      api.host.onUpdate((dt, t) => {
        if (sub.userData.prop) sub.userData.prop.rotation.x += dt * 16;
        sub.position.lerp(targetSubPos, Math.min(1, dt * 3));
        sub.position.y += Math.sin(t * 2.5) * 0.008;

        bubbles.forEach((b) => {
          b.position.y += dt * 1.25;
          if (b.position.y > 5) b.position.y = -3.2;
        });

        clams.forEach((c, i) => {
          if (pearlsFound[i] && c.userData.lid) {
            c.userData.lid.rotation.z += (0.85 - c.userData.lid.rotation.z) * Math.min(1, dt * 4);
            if (c.userData.pearl) {
              c.userData.pearl.visible = true;
              c.userData.pearl.position.y = 0.5 + Math.sin(t * 3 + i) * 0.12;
            }
          }
        });
      });

      function renderDiveStep() {
        const ayah = steps[curIdx];
        api.setProgress(`الغوص للّؤلؤة: ${curIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `آية رقم ﴿${ayah.n}﴾ — ${ayah.t}`);
        const words = global.RNChallenge.buildOrderWords(ayah, 5);
        const firstWord = words[0];
        const choices = global.RNChallenge.shuffle([
          { label: `تبدأ بكلمة: "${firstWord}"`, ok: true },
          { label: `تبدأ بكلمة: "${words[words.length - 1] || 'النور'}" (خيار للتأكد)`, ok: words.length === 1 }
        ]);
        if (choices.length < 3) {
          const dAyah = global.RNQuran.getDistractorAyahs(api.qData.surah.number, ayah.n, 1)[0];
          choices.push({ label: `تبدأ بكلمة: "${dAyah ? dAyah.t.split(/\s+/)[0] : 'الحمد'}"`, ok: false });
        }
        const finalOpts = global.RNChallenge.shuffle(choices);

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0369A1;">افتح الصدفة رقم ${curIdx + 1} بتحديد بداية المقطع الموثوق:</div>
          <div class="option-grid">
            ${finalOpts.map((o, i) => `<button type="button" class="option-tile" data-dive-opt="${i}">🦪 ${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-dive-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = finalOpts[Number(b.getAttribute('data-dive-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              pearlsFound[curIdx] = true;
              const clamPos = clams[curIdx].position;
              targetSubPos.set(clamPos.x, Math.max(-0.5, 1.5 - curIdx * 0.5), 1.0);
              api.host.burstStars(new T.Vector3(clamPos.x, -1.8, 0));
              api.cheer('لؤلؤة جديدة تلمع في قاع البحر!');
              const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              curIdx += 1;
              if (curIdx >= steps.length) {
                api.schedule(() => api.complete(pct, 'استخرجت كل اللآلئ من أعماق المحيط!'), 950);
              } else {
                api.schedule(renderDiveStep, 750);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('تحقق من الكلمة الأولى في الآية ثم غُص من جديد.');
            }
          });
        });
      }

      renderDiveStep();
    }
  });
})(window);

