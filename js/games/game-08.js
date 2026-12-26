/* ==========================================================================
   اللعبة 8: تحدي الذاكرة الذكية — بطاقات 3D مقلوبة ومطابقة ثنائيات موثقة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(8, {
    sceneOptions: { backdropImg: 'assets/images/world-start.jpg', cameraPos: [0, 8.5, 11.5], lookAt: [0, 0.2, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const pairCount = api.difficulty === 'hard' ? 5 : api.difficulty === 'medium' ? 4 : 3;

      // ثنائيات موثقة: اسم السورة <-> عدد آياتها ومعلوماتها
      const baseMeta = api.qData.meta || global.RNQuran.getSurahMeta(1);
      const others = global.RNQuran.getDistractorSurahs(baseMeta.number, pairCount - 1);
      const surahs = [baseMeta].concat(others).slice(0, pairCount);

      const cardsData = [];
      surahs.forEach((m, pid) => {
        cardsData.push({ id: `s-${pid}`, pairId: pid, text: m.name, side: 'السورة' });
        cardsData.push({ id: `c-${pid}`, pairId: pid, text: `${m.ayahCount} آية • ${m.revelationType}`, side: 'عدد الآيات' });
      });
      const deck = global.RNChallenge.shuffle(cardsData);

      // بناء طاولة البطاقات ثلاثية الأبعاد
      const table = new T.Mesh(
        new T.CylinderGeometry(8.5, 8.8, 0.5, 32),
        new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.45 })
      );
      table.position.y = -0.35;
      api.host.scene.add(table);

      const cardMeshes = [];
      const cols = Math.min(4, Math.ceil(deck.length / 2));
      deck.forEach((card, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = (c - (cols - 1) / 2) * 2.55;
        const z = (r - 0.5) * 2.8;
        const grp = new T.Group();
        const front = new T.Mesh(
          new T.BoxGeometry(1.9, 0.18, 2.35),
          new T.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.3 })
        );
        const back = new T.Mesh(
          new T.BoxGeometry(1.75, 0.21, 2.2),
          new T.MeshStandardMaterial({ color: 0x38BDF8, roughness: 0.35 })
        );
        grp.add(front, back);
        grp.position.set(x, 0.25, z);
        grp.userData = { idx: i, targetRot: 0, matched: false };
        api.host.scene.add(grp);
        cardMeshes.push(grp);
        api.host.registerClickable(grp, () => flipCard(i));
      });

      let flippedIndices = [];
      let matchedPairs = 0;
      let tries = 0;
      let locked = false;

      api.host.onUpdate((dt, t) => {
        cardMeshes.forEach((m, idx) => {
          m.rotation.z += (m.userData.targetRot - m.rotation.z) * Math.min(1, dt * 10);
          m.position.y = (m.userData.matched ? 0.65 : 0.25) + Math.sin(t * 2 + idx) * 0.05;
        });
      });

      function renderDeckUI() {
        api.setProgress(`المطابقة: ${matchedPairs} / ${pairCount}`);
        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0B7C7B;">اقلب بطاقتين متطابقتين (السورة ↔ عدد آياتها الموثق):</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:8px;">
            ${deck.map((c, idx) => {
              const isOpen = flippedIndices.includes(idx) || cardMeshes[idx].userData.matched;
              const isDone = cardMeshes[idx].userData.matched;
              return `
                <button type="button" class="option-tile ${isDone ? 'is-correct' : isOpen ? 'is-retry' : ''}" data-mem-idx="${idx}" style="text-align:center;min-height:68px;padding:8px;">
                  ${isOpen ? `<div style="font-size:0.72rem;color:#0B7C7B;">${c.side}</div><div>${c.text}</div>` : `<div>🌟 بطاقة ${idx + 1}</div>`}
                </button>
              `;
            }).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-mem-idx]').forEach((b) => {
          b.addEventListener('click', () => flipCard(Number(b.getAttribute('data-mem-idx'))));
        });
      }

      function flipCard(idx) {
        if (locked) return;
        const m = cardMeshes[idx];
        if (!m || m.userData.matched || flippedIndices.includes(idx)) return;

        flippedIndices.push(idx);
        m.userData.targetRot = Math.PI;
        global.RNAudio.playChime('soft');
        renderDeckUI();

        if (flippedIndices.length === 2) {
          tries += 1;
          const [i1, i2] = flippedIndices;
          if (deck[i1].pairId === deck[i2].pairId) {
            cardMeshes[i1].userData.matched = true;
            cardMeshes[i2].userData.matched = true;
            flippedIndices = [];
            matchedPairs += 1;
            api.host.burstStars(cardMeshes[i2].position.clone());
            api.cheer('تطابق رائع في الذاكرة الذكية!');
            const pct = Math.max(70, Math.round((pairCount / Math.max(pairCount, tries)) * 100));
            api.setScore(pct);
            renderDeckUI();
            if (matchedPairs >= pairCount) {
              api.schedule(() => api.complete(pct, 'طابقت جميع بطاقات الذاكرة الذكية بمهارة!'), 850);
            }
          } else {
            locked = true;
            api.gentleRetry('ليستا متطابقتين، ركّز في مواضعهما!');
            api.schedule(() => {
              cardMeshes[i1].userData.targetRot = 0;
              cardMeshes[i2].userData.targetRot = 0;
              flippedIndices = [];
              locked = false;
              renderDeckUI();
            }, 900);
          }
        }
      }

      api.setVerse(baseMeta.name, `طابق كل سورة ببياناتها الصحيحة من السور الـ 114`);
      renderDeckUI();
    }
  });
})(window);

