/* ==========================================================================
   اللعبة 16: برج المعرفة — بناء برج 3D طابقاً فوق طابق عبر ترتيب كلمات الآية الموثقة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(16, {
    sceneOptions: { backdropImg: 'assets/images/world-train.jpg', cameraPos: [0, 5.5, 13], lookAt: [0, 2.8, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const plaza = new T.Mesh(new T.CylinderGeometry(11, 11, 0.5, 24), new T.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.8 }));
      plaza.position.y = -0.25;
      api.host.scene.add(plaza);

      const base = new T.Mesh(new T.BoxGeometry(4.2, 0.9, 4.2), new T.MeshStandardMaterial({ color: 0x0EA5A4 }));
      base.position.y = 0.45;
      api.host.scene.add(base);

      const floorMeshes = [];
      const floorPalette = [0x38BDF8, 0x22C55E, 0xF59E0B, 0xFB7185, 0x14B8A6];

      let curIdx = 0;
      let tries = 0;

      api.host.onUpdate((dt) => {
        floorMeshes.forEach((fm) => {
          fm.position.y += (fm.userData.targetY - fm.position.y) * Math.min(1, dt * 6);
        });
        const topY = 2.5 + floorMeshes.length * 1.1;
        api.host.camera.position.y += (topY + 3.2 - api.host.camera.position.y) * Math.min(1, dt * 2.5);
        api.host.camera.lookAt(0, topY * 0.65, 0);
      });

      function renderTowerTask() {
        const ayah = steps[curIdx];
        const maxWords = api.difficulty === 'hard' ? 6 : api.difficulty === 'medium' ? 5 : 4;
        const targetWords = global.RNChallenge.buildOrderWords(ayah, maxWords);
        const scrambled = global.RNChallenge.shuffle(targetWords.map((w, idx) => ({ w, origIdx: idx })));

        let picked = [];
        api.setProgress(`طوابق البرج: ${curIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, `رتّب كلمات الآية ﴿${ayah.n}﴾ بالترتيب الصحيح لبناء طابق جديد:`);

        function redrawWordBuilder() {
          api.panelEl.innerHTML = `
            <div style="font-weight:900;color:#0B7C7B;">اضغط الكلمات بالترتيب (${picked.length}/${targetWords.length}):</div>
            <div style="min-height:46px;padding:10px;border-radius:14px;background:#FFFDF7;border:2px dashed #E5D9B6;font-family:var(--rn-font-quran);font-size:1.25rem;">
              ${picked.map((p) => p.w).join(' ') || 'اختر الكلمة الأولى...'}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
              ${scrambled.map((item, i) => {
                const used = picked.some((p) => p.poolIdx === i);
                return `<button type="button" class="btn-3d btn-sm ${used ? 'btn-3d--soft' : 'btn-3d--sky'}" ${used ? 'disabled style="opacity:0.45;"' : ''} data-tw-idx="${i}">${item.w}</button>`;
              }).join('')}
            </div>
            <button type="button" class="btn-3d btn-sm btn-3d--soft" id="tw-reset-words">إعادة ترتيب هذا الطابق</button>
          `;
          api.panelEl.querySelectorAll('[data-tw-idx]').forEach((b) => {
            b.addEventListener('click', () => {
              const poolIdx = Number(b.getAttribute('data-tw-idx'));
              const item = scrambled[poolIdx];
              const nextExpected = targetWords[picked.length];
              if (item.w === nextExpected) {
                picked.push({ w: item.w, poolIdx });
                global.RNAudio.playChime('good');
                if (picked.length === targetWords.length) {
                  tries += 1;
                  const fl = new T.Mesh(
                    new T.BoxGeometry(Math.max(1.8, 3.8 - floorMeshes.length * 0.25), 1.1, Math.max(1.8, 3.8 - floorMeshes.length * 0.25)),
                    new T.MeshStandardMaterial({ color: floorPalette[floorMeshes.length % floorPalette.length], roughness: 0.35 })
                  );
                  const ty = 1.45 + floorMeshes.length * 1.15;
                  fl.position.set(0, ty + 7, 0);
                  fl.userData.targetY = ty;
                  fl.castShadow = true;
                  api.host.scene.add(fl);
                  floorMeshes.push(fl);
                  api.host.burstStars(new T.Vector3(0, ty + 0.8, 0));
                  api.cheer('عاش يا مهندس! ارتفع برج المعرفة طابقاً جديداً!');
                  const pct = Math.max(68, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
                  api.setScore(pct);
                  curIdx += 1;
                  if (curIdx >= steps.length) {
                    api.schedule(() => api.complete(pct, 'بنيت برج المعرفة شامخاً بكلمات القرآن الموثقة!'), 950);
                  } else {
                    api.schedule(renderTowerTask, 750);
                  }
                } else {
                  redrawWordBuilder();
                }
              } else {
                tries += 1;
                api.gentleRetry('راجع الكلمة التالية في الآية وحاول مرة أخرى!');
              }
            });
          });
          document.getElementById('tw-reset-words')?.addEventListener('click', () => {
            picked = [];
            redrawWordBuilder();
          });
        }

        redrawWordBuilder();
      }

      renderTowerTask();
    }
  });
})(window);

