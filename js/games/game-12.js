/* ==========================================================================
   اللعبة 12: رحلة الفضاء — صاروخ 3D يتنقل بين الكواكب الحلقية ويزرع الأوسمة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(12, {
    sceneOptions: {
      skyColor: 0x0B132B,
      fogColor: 0x1C2541,
      fogNear: 25,
      fogFar: 95,
      backdropImg: 'assets/images/world-space.jpg',
      cameraPos: [0, 5.5, 16.5],
      lookAt: [0, 1.5, 0],
      noClouds: true
    },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const planetPalette = [0x38BDF8, 0xA855F7, 0xF59E0B, 0x22C55E, 0xFB7185];
      const planets = [];
      const coords = [];
      steps.forEach((_, idx) => {
        const x = -7.5 + (idx * 15) / Math.max(1, steps.length - 1);
        const y = idx % 2 === 0 ? 1.0 : 3.2;
        const pos = new T.Vector3(x, y, -1);
        coords.push(pos);

        const grp = new T.Group();
        const sphere = new T.Mesh(
          new T.SphereGeometry(1.15, 18, 16),
          new T.MeshStandardMaterial({ color: planetPalette[idx % planetPalette.length], roughness: 0.45 })
        );
        const ring = new T.Mesh(
          new T.TorusGeometry(1.75, 0.12, 8, 28),
          new T.MeshStandardMaterial({ color: 0xFDE68A, roughness: 0.35 })
        );
        ring.rotation.x = Math.PI / 2.6;
        const flag = new T.Mesh(new T.BoxGeometry(0.65, 0.45, 0.1), new T.MeshStandardMaterial({ color: 0xFBBF24 }));
        flag.position.set(0, 1.55, 0);
        flag.visible = false;
        grp.add(sphere, ring, flag);
        grp.position.copy(pos);
        grp.userData.flag = flag;
        grp.userData.ring = ring;
        api.host.scene.add(grp);
        planets.push(grp);
      });

      const rocket = global.RNModels3D.buildRocket3D();
      rocket.position.set(-10.5, 1.2, 1.2);
      rocket.rotation.z = -0.35;
      api.host.scene.add(rocket);

      let curIdx = 0;
      let tries = 0;
      let targetRocket = coords[0].clone().add(new T.Vector3(-1.4, 0.6, 1.5));

      api.host.onUpdate((dt, t) => {
        rocket.position.lerp(targetRocket, Math.min(1, dt * 3));
        rocket.position.y += Math.sin(t * 3) * 0.01;
        planets.forEach((p, idx) => {
          p.rotation.y = t * 0.35 + idx;
          if (p.userData.ring) p.userData.ring.rotation.z = Math.sin(t + idx) * 0.15;
        });
      });

      function nextPlanetMission() {
        const ayah = steps[curIdx];
        const sMeta = api.qData.meta || global.RNQuran.getSurahMeta(api.qData.surah.number);
        api.setProgress(`استكشاف الكوكب ${curIdx + 1} / ${steps.length}`);
        api.setVerse(sMeta.name, `ترتيب المهمة: ما هو الترتيب الصحيح للآية التالية بعد: "${curIdx > 0 ? steps[curIdx - 1].t : ayah.t}"؟`);

        const opts = global.RNChallenge.buildAyahChoices(ayah, sMeta.number, 3);
        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#4338CA;">🚀 أطلق الصاروخ نحو الكوكب ${curIdx + 1} (الآية ﴿${ayah.n}﴾):</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-space-opt="${i}">${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-space-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = opts[Number(b.getAttribute('data-space-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              planets[curIdx].userData.flag.visible = true;
              api.host.burstStars(coords[curIdx]);
              api.cheer('إطلاق رائع! تم زرع الوسام على الكوكب الجديد!');
              const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
              api.setScore(pct);
              curIdx += 1;
              if (curIdx >= steps.length) {
                api.schedule(() => api.complete(pct, 'استكشفت كل كواكب المجرة ورفعت الأوسمة الذهبية!'), 950);
              } else {
                targetRocket = coords[curIdx].clone().add(new T.Vector3(0, 1.8, 1.5));
                api.schedule(nextPlanetMission, 750);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('افحص إحداثيات الآية ثم أعد إطلاق الصاروخ.');
            }
          });
        });
      }

      nextPlanetMission();
    }
  });
})(window);

