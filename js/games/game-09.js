/* ==========================================================================
   اللعبة 9: أحجية الصور والمغامرات — تركيب قطع 3D لتكوين المشهد وفتح عالم جديد
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(9, {
    sceneOptions: { backdropImg: 'assets/images/world-meadow.jpg', cameraPos: [0, 4.5, 11.5], lookAt: [0, 2, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);
      const count = steps.length;
      const tex = api.host.getTexture('assets/images/world-start.jpg');

      const board = new T.Mesh(
        new T.BoxGeometry(9.2, 5.4, 0.3),
        new T.MeshStandardMaterial({ color: 0x0F2942, roughness: 0.7 })
      );
      board.position.set(0, 2.5, -0.4);
      api.host.scene.add(board);

      const pieces = [];
      const placed = [];
      for (let i = 0; i < count; i++) {
        const pw = 8.4 / count;
        const geo = new T.BoxGeometry(pw * 0.96, 4.6, 0.35);
        // خريطة عرض متدرجة على كل قطعة لتركيب الصورة
        const mat = new T.MeshStandardMaterial({
          color: 0x38BDF8,
          map: tex,
          roughness: 0.35
        });
        const p = new T.Mesh(geo, mat);
        const destX = -4.2 + pw * 0.5 + i * pw;
        p.userData = {
          dest: new T.Vector3(destX, 2.5, 0),
          scatter: new T.Vector3((i - count / 2) * 2.4, -0.9, 3.2),
          done: false
        };
        p.position.copy(p.userData.scatter);
        p.rotation.z = (i % 2 === 0 ? 0.25 : -0.25);
        api.host.scene.add(p);
        pieces.push(p);
        placed.push(false);
      }

      api.host.onUpdate((dt) => {
        pieces.forEach((p) => {
          const tgt = p.userData.done ? p.userData.dest : p.userData.scatter;
          p.position.lerp(tgt, Math.min(1, dt * 6));
          const rotZ = p.userData.done ? 0 : (p.rotation.z);
          p.rotation.z += (rotZ - p.rotation.z) * Math.min(1, dt * 6);
          if (p.userData.done) {
            p.rotation.z *= 0.85;
            p.material.color.setHex(0xFFFFFF);
          }
        });
      });

      let curIdx = 0;
      let tries = 0;

      function renderPieceTask() {
        const ayah = steps[curIdx];
        const words = global.RNChallenge.buildOrderWords(ayah, 6);
        const missingIdx = Math.min(words.length - 1, 1);
        const correctWord = words[missingIdx];
        const maskedText = words.map((w, idx) => (idx === missingIdx ? 'ã€” ....... ã€•' : w)).join(' ');

        const poolWords = [];
        words.forEach((w, idx) => { if (idx !== missingIdx) poolWords.push(w); });
        const dAyah = global.RNQuran.getDistractorAyahs(api.qData.surah.number, ayah.n, 2);
        const distWords = [];
        dAyah.forEach((da) => {
          const w = da.t.split(/\s+/)[0];
          if (w && w !== correctWord) distWords.push(w);
        });
        const choices = global.RNChallenge.shuffle([
          { label: correctWord, ok: true },
          { label: distWords[0] || poolWords[0] || 'الحمد', ok: false },
          { label: distWords[1] || poolWords[poolWords.length - 1] || 'المستقيم', ok: false }
        ]);

        api.setProgress(`قطع الأحجية: ${curIdx + 1} / ${count}`);
        api.setVerse(api.qData.surah.name, maskedText);

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0B7C7B;">أكمل الكلمة الناقصة في الموضع لتركيب القطعة رقم ${curIdx + 1}:</div>
          <div class="option-grid">
            ${choices.map((o, i) => `<button type="button" class="option-tile" data-puz-opt="${i}">🧩 ${o.label}</button>`).join('')}
          </div>
        `;
        api.panelEl.querySelectorAll('[data-puz-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = choices[Number(b.getAttribute('data-puz-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              pieces[curIdx].userData.done = true;
              api.host.burstStars(pieces[curIdx].userData.dest);
              api.cheer('قطعة جميلة ركّبتها في مكانها!');
              const pct = Math.max(65, Math.round((count / Math.max(count, tries)) * 100));
              api.setScore(pct);
              curIdx += 1;
              if (curIdx >= count) {
                api.schedule(() => api.complete(pct, 'اكتملت لوحة الأحجية وانفتحت منطقة مغامرة جديدة!'), 950);
              } else {
                api.schedule(renderPieceTask, 700);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('انظر لسياق الكلمات ثم اختر الكلمة المطابقة.');
            }
          });
        });
      }

      renderPieceTask();
    }
  });
})(window);

