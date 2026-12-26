/* ==========================================================================
   اللعبة 17: رحلة القافلة — توصيل المحطات وترتيب السور وفق ترتيب المصحف 3D
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(17, {
    sceneOptions: {
      skyColor: 0x38BDF8,
      fogColor: 0xFEF3C7,
      fogNear: 24,
      fogFar: 90,
      backdropImg: 'assets/images/world-start.jpg',
      cameraPos: [0, 7.5, 15.5],
      lookAt: [0, 1.2, 0]
    },
    start: (api) => {
      const T = api.host.THREE;
      const roundCount = api.difficulty === 'hard' ? 5 : api.difficulty === 'medium' ? 4 : 3;
      const allMeta = global.RNQuran.getAllMeta();

      const sand = new T.Mesh(new T.BoxGeometry(22, 0.9, 10), new T.MeshStandardMaterial({ color: 0xFCD34D, roughness: 0.88 }));
      sand.position.y = -0.45;
      api.host.scene.add(sand);

      // واحات متتابعة 3D
      const oases = [];
      for (let i = 0; i <= roundCount; i++) {
        const grp = new T.Group();
        const pool = new T.Mesh(new T.CylinderGeometry(1.5, 1.6, 0.14, 18), new T.MeshStandardMaterial({ color: 0x0EA5A4 }));
        const tr = global.RNModels3D.buildTree3D(0.8);
        tr.position.set(1.2, 0, -0.6);
        grp.add(pool, tr);
        grp.position.set(-7.5 + (i * 15) / roundCount, 0.07, i % 2 === 0 ? -1.2 : 1.2);
        api.host.scene.add(grp);
        oases.push(grp);
      }

      // عربة قافلة 3D + بطل الرحلة
      const caravan = new T.Group();
      const cart = new T.Mesh(new T.BoxGeometry(2.2, 0.85, 1.3), new T.MeshStandardMaterial({ color: 0xB45309, roughness: 0.7 }));
      cart.position.y = 0.7;
      const canopy = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 2.0, 12, 1, false, 0, Math.PI), new T.MeshStandardMaterial({ color: 0xFFFBEB }));
      canopy.rotation.z = Math.PI / 2;
      canopy.position.y = 1.15;
      caravan.add(cart, canopy);
      caravan.position.copy(oases[0].position);
      api.host.scene.add(caravan);

      let curRound = 0;
      let tries = 0;
      let targetPos = oases[0].position.clone();

      api.host.onUpdate((dt, t) => {
        caravan.position.lerp(targetPos, Math.min(1, dt * 3));
        caravan.position.y = 0.12 + Math.abs(Math.sin(t * 5)) * 0.08;
      });

      function nextCaravanLeg() {
        // اختيار 3 سور موثوقة والسؤال عن السورة الأسبق ترتيباً في المصحف الشريف
        const trio = global.RNChallenge.shuffle(allMeta.slice()).slice(0, 3);
        const sorted = trio.slice().sort((a, b) => a.number - b.number);
        const earliest = sorted[0];

        api.setProgress(`محطة القافلة: ${curRound + 1} / ${roundCount}`);
        api.setVerse('ترتيب المصحف الشريف', `أيّ السور الآتية تأتي أولاً حسب ترتيب المصحف؟`);

        const opts = trio.map((m) => ({
          label: `${m.name} (${m.revelationType} — ${m.ayahCount} آية)`,
          ok: m.number === earliest.number,
          num: m.number
        }));

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#B45309;">🐪 قف بالترتيب الصحيح في المصحف الشريف للوصول للواحة التالية:</div>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-car-opt="${i}">${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-car-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const picked = opts[Number(b.getAttribute('data-car-opt'))];
            if (picked.ok) {
              b.classList.add('is-correct');
              curRound += 1;
              targetPos = oases[curRound].position.clone();
              api.host.burstStars(targetPos.clone().setY(2));
              api.cheer(`أحسنت! ترتيبها في المصحف رقم ${picked.num}.`);
              const pct = Math.max(68, Math.round((roundCount / Math.max(roundCount, tries)) * 100));
              api.setScore(pct);
              if (curRound >= roundCount) {
                api.schedule(() => api.complete(pct, 'أوصلت القافلة بسلام وفق ترتيب سور المصحف الشريف!'), 950);
              } else {
                api.schedule(nextCaravanLeg, 750);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('تذكّر ترتيب السور في المصحف الشريف وحاول مجدداً!');
            }
          });
        });
      }

      nextCaravanLeg();
    }
  });
})(window);

