/* ==========================================================================
   اللعبة 15: النحلة والزهور — تصنيف ومطابقة بين بستانين مختلفين في مرج 3D
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(15, {
    sceneOptions: { backdropImg: 'assets/images/world-meadow.jpg', cameraPos: [0, 6.2, 13], lookAt: [0, 1.5, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const metaList = global.RNQuran.getAllMeta();
      const roundCount = api.difficulty === 'hard' ? 6 : api.difficulty === 'medium' ? 5 : 4;

      const grass = new T.Mesh(new T.CylinderGeometry(9.5, 8.5, 0.7, 28), new T.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.85 }));
      grass.position.y = -0.35;
      api.host.scene.add(grass);

      function makeFlowerBed(x, petalColor) {
        const grp = new T.Group();
        const center = new T.Mesh(new T.CylinderGeometry(1.1, 1.2, 0.35, 16), new T.MeshStandardMaterial({ color: 0xFBBF24 }));
        grp.add(center);
        for (let i = 0; i < 6; i++) {
          const p = new T.Mesh(new T.SphereGeometry(0.62, 10, 8), new T.MeshStandardMaterial({ color: petalColor }));
          const a = (i / 6) * Math.PI * 2;
          p.position.set(Math.cos(a) * 1.45, 0.2, Math.sin(a) * 1.45);
          grp.add(p);
        }
        grp.position.set(x, 0.25, 0);
        return grp;
      }

      const bedMakki = makeFlowerBed(-4.5, 0xFB7185);
      const bedMadani = makeFlowerBed(4.5, 0x38BDF8);
      api.host.scene.add(bedMakki, bedMadani);

      const bee = global.RNModels3D.buildHeroStandee3D('assets/images/comp-bee.png', 1.8);
      bee.position.set(0, 2.5, 0.5);
      api.host.scene.add(bee);

      // سلة السور الموثوقة للتصنيف (مكية مقابل مدنية، أو قصيرة مقابل طويلة)
      const meccans = global.RNChallenge.shuffle(metaList.filter((m) => m.revelationType === 'مكية')).slice(0, Math.ceil(roundCount / 2));
      const medinans = global.RNChallenge.shuffle(metaList.filter((m) => m.revelationType === 'مدنية')).slice(0, Math.floor(roundCount / 2));
      const deck = global.RNChallenge.shuffle(meccans.concat(medinans));

      let idx = 0;
      let tries = 0;
      let targetBee = new T.Vector3(0, 2.8, 0.5);

      api.host.onUpdate((dt, t) => {
        bee.position.lerp(targetBee, Math.min(1, dt * 4));
        bee.position.y += Math.sin(t * 5) * 0.015;
        if (bee.userData.wings) {
          bee.userData.wings[0].rotation.z = Math.sin(t * 32) * 0.35;
          bee.userData.wings[1].rotation.z = -Math.sin(t * 32) * 0.35;
        }
      });

      function renderFlowerTask() {
        const sMeta = deck[idx];
        const firstAyah = global.RNQuran.getAyahRange(sMeta.number, 1, 1)[0];
        api.setProgress(`تصنيف الأزهار: ${idx + 1} / ${deck.length}`);
        api.setVerse(`${sMeta.name} (${sMeta.ayahCount} آية)`, firstAyah ? firstAyah.t : '');

        api.host.clearClickables();
        api.host.registerClickable(bedMakki, () => pickSanctuary('مكية'));
        api.host.registerClickable(bedMadani, () => pickSanctuary('مدنية'));

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#B45309;">🐝 وجّه النحلة إلى البستان المطابق لمعلومات السورة الموثقة:</div>
          <div class="option-grid">
            <button type="button" class="option-tile" id="bee-pick-makki">🌸 بستان السور المكية (${sMeta.revelationType === 'مكية' ? 'تصنيف: مكية' : 'تصنيف: مكية'})</button>
            <button type="button" class="option-tile" id="bee-pick-madani">🌺 بستان السور المدنية (${sMeta.revelationType === 'مدنية' ? 'تصنيف: مدنية' : 'تصنيف: مدنية'})</button>
          </div>
          <div style="font-size:0.84rem;color:#47637D;">بيانات السورة الرسمية في المصحف: عدد آياتها ${sMeta.ayahCount} آية.</div>
        `;
        document.getElementById('bee-pick-makki').addEventListener('click', (e) => pickSanctuary('مكية', e.currentTarget));
        document.getElementById('bee-pick-madani').addEventListener('click', (e) => pickSanctuary('مدنية', e.currentTarget));
      }

      function pickSanctuary(kind, btnEl) {
        tries += 1;
        const sMeta = deck[idx];
        if (sMeta.revelationType === kind) {
          if (btnEl) btnEl.classList.add('is-correct');
          targetBee.set(kind === 'مكية' ? -4.5 : 4.5, 2.2, 0.2);
          api.host.burstStars(targetBee.clone());
          api.cheer('جميل! وصلت النحلة للزهرة المطابقة وأينع البستان!');
          const pct = Math.max(65, Math.round((deck.length / Math.max(deck.length, tries)) * 100));
          api.setScore(pct);
          idx += 1;
          if (idx >= deck.length) {
            api.schedule(() => api.complete(pct, 'أزهرت كل ورود الحديقة بتصنيفك الموفق!'), 950);
          } else {
            api.schedule(() => {
              targetBee.set(0, 2.8, 0.5);
              renderFlowerTask();
            }, 750);
          }
        } else {
          if (btnEl) btnEl.classList.add('is-retry');
          api.gentleRetry('هذا البستان للسورة الأخرى! جرّب الزهرة المقابلة.');
        }
      }

      renderFlowerTask();
    }
  });
})(window);

