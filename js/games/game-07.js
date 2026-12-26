/* ==========================================================================
   اللعبة 7: سماء النجوم — عالم ليلي ثلاثي الأبعاد وتوصيل الكوكبات المضيئة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(7, {
    sceneOptions: {
      skyColor: 0x0F172A,
      fogColor: 0x1E293B,
      fogNear: 25,
      fogFar: 90,
      backdropImg: 'assets/images/world-space.jpg',
      cameraPos: [0, 2.5, 13.5],
      lookAt: [0, 2, 0],
      noClouds: true
    },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      // نجوم الكوكبة الموزعة بشكل قوس في السماء
      const starNodes = [];
      const coords = [];
      for (let i = 0; i <= steps.length; i++) {
        const t = i / steps.length;
        const x = -6 + t * 12;
        const y = 1 + Math.sin(t * Math.PI) * 4.2;
        const z = -1 + Math.cos(t * Math.PI * 2) * 1.4;
        coords.push(new T.Vector3(x, y, z));

        const star = new T.Mesh(
          new T.OctahedronGeometry(0.45, 0),
          new T.MeshStandardMaterial({
            color: i === 0 ? 0xFBBF24 : 0x64748B,
            emissive: i === 0 ? 0xF59E0B : 0x1E293B,
            emissiveIntensity: i === 0 ? 0.8 : 0.2
          })
        );
        star.position.set(x, y, z);
        api.host.scene.add(star);
        starNodes.push(star);
      }

      const lineMat = new T.LineBasicMaterial({ color: 0xFDE047, linewidth: 2 });
      const constellationLines = [];

      // نجوم خلفية متلألئة
      const bgStars = [];
      for (let i = 0; i < 36; i++) {
        const b = new T.Mesh(
          new T.SphereGeometry(0.08, 6, 6),
          new T.MeshBasicMaterial({ color: 0xFFFBEB })
        );
        b.position.set((Math.random() - 0.5) * 26, Math.random() * 10 - 1, -6 - Math.random() * 8);
        api.host.scene.add(b);
        bgStars.push(b);
      }

      api.host.onUpdate((_dt, t) => {
        starNodes.forEach((s, i) => {
          s.rotation.y = t * 1.4 + i;
          s.rotation.z = Math.sin(t + i) * 0.25;
        });
        bgStars.forEach((b, i) => {
          b.scale.setScalar(0.7 + Math.sin(t * 3 + i) * 0.45);
        });
      });

      let curIdx = 0;
      let tries = 0;

      function nextStarTask() {
        const target = steps[curIdx];
        api.setProgress(`الكوكبة المضيئة: نجمة ${curIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `اختر الآية رقم ﴿${target.n}﴾ لإضاءة النجمة التالية ورسم الكوكبة:`);

        const opts = global.RNChallenge.buildAyahChoices(target, api.qData.surah.number, 3);
        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0F2942;">توصيل النجمة رقم ${curIdx + 1}:</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-star-opt="${i}">🌟 ${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-star-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = opts[Number(b.getAttribute('data-star-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              const nxt = starNodes[curIdx + 1];
              if (nxt) {
                nxt.material.color.setHex(0xFBBF24);
                nxt.material.emissive.setHex(0xF59E0B);
                nxt.material.emissiveIntensity = 0.85;
                nxt.scale.setScalar(1.3);
              }
              const lineGeo = new T.BufferGeometry().setFromPoints([coords[curIdx], coords[curIdx + 1]]);
              const line = new T.Line(lineGeo, lineMat);
              api.host.scene.add(line);
              constellationLines.push(line);

              api.host.burstStars(coords[curIdx + 1]);
              api.cheer('أضاءت نجمة جديدة واكتمل شعاع الكوكبة!');
              const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              curIdx += 1;
              if (curIdx >= steps.length) {
                api.schedule(() => api.complete(pct, 'رسمت كوكبة النجوم كاملة في السماء الليلية!'), 950);
              } else {
                api.schedule(nextStarTask, 700);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('اختر النجمة الصحيحة لتصل الكوكبة!');
            }
          });
        });
      }

      nextStarTask();
    }
  });
})(window);

