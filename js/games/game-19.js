/* ==========================================================================
   اللعبة 19: رحلة اكتشاف السور — متحف 3D بأبواب تفتح عند التعرّف على السورة
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(19, {
    sceneOptions: { backdropImg: 'assets/images/world-ocean.jpg', cameraPos: [0, 4.8, 12.5], lookAt: [0, 2.1, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const metaList = global.RNQuran.getAllMeta();
      const roundCount = api.difficulty === 'hard' ? 5 : api.difficulty === 'medium' ? 4 : 3;

      const hallFloor = new T.Mesh(new T.BoxGeometry(19, 0.6, 10), new T.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.5 }));
      hallFloor.position.y = -0.3;
      api.host.scene.add(hallFloor);

      // ثلاث غرف وبوابات متحفية تفتح أبوابها الذهبية 3D
      const doors = [];
      for (let i = 0; i < roundCount; i++) {
        const grp = new T.Group();
        const frame = new T.Mesh(new T.BoxGeometry(2.6, 3.6, 0.35), new T.MeshStandardMaterial({ color: 0x0EA5A4 }));
        frame.position.y = 1.8;
        const leaf = new T.Mesh(new T.BoxGeometry(2.1, 3.1, 0.16), new T.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.35 }));
        leaf.position.set(0, 1.6, 0.16);
        const relic = new T.Mesh(new T.OctahedronGeometry(0.42, 0), new T.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0284C7, emissiveIntensity: 0.5 }));
        relic.position.set(0, 1.5, -0.5);
        grp.add(frame, leaf, relic);
        grp.position.set(-((roundCount - 1) * 1.9) + i * 3.8, 0, -2.5);
        grp.userData = { leaf, open: false };
        api.host.scene.add(grp);
        doors.push(grp);
      }

      api.host.onUpdate((dt, t) => {
        doors.forEach((d) => {
          if (d.userData.open) {
            d.userData.leaf.rotation.y += (1.35 - d.userData.leaf.rotation.y) * Math.min(1, dt * 4);
            d.userData.leaf.position.x += (-1.0 - d.userData.leaf.position.x) * Math.min(1, dt * 4);
          }
        });
      });

      const museumSurahs = global.RNChallenge.shuffle(metaList.slice(0, 114)).slice(0, roundCount);
      let idx = 0;
      let tries = 0;

      function nextMuseumDoor() {
        const targetMeta = museumSurahs[idx];
        const sampleAyah = global.RNQuran.getAyahRange(targetMeta.number, 1, 1)[0] || { n: 1, t: '' };
        api.setProgress(`بوابة المتحف: ${idx + 1} / ${roundCount}`);
        api.setVerse('لغز المعرض القرآني', `${sampleAyah.t} ﴿${sampleAyah.n}﴾`);

        const opts = global.RNChallenge.buildSurahChoices(targetMeta, 3);
        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0F2942;">🏛️ استمع أو اقرأ المقطع لفتح بوابة المتحف رقم ${idx + 1}:</div>
          <button type="button" class="btn-3d btn-sm btn-3d--sky" id="m19-play">🔊 تشغيل التلاوة المعتمدة للمقطع</button>
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-mus-opt="${i}">${o.label}</button>`).join('')}
          </div>
        `;
        document.getElementById('m19-play').addEventListener('click', () => {
          global.RNAudio.startRecitationQueue(targetMeta.number, [1]);
        });
        api.panelEl.querySelectorAll('[data-mus-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = opts[Number(b.getAttribute('data-mus-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              doors[idx].userData.open = true;
              api.host.burstStars(doors[idx].position.clone().setY(2.2));
              api.cheer('انفتحت البوابة وكُشف الكنز داخل القاعة!');
              const pct = Math.max(68, Math.round((roundCount / Math.max(roundCount, tries)) * 100));
              api.setScore(pct);
              idx += 1;
              if (idx >= roundCount) {
                api.schedule(() => api.complete(pct, 'فتحت جميع قاعات متحف النور بنجاح!'), 950);
              } else {
                api.schedule(nextMuseumDoor, 800);
              }
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('اقرأ المقطع مرة أخرى أو استمع للتلاوة ثم أعد الاختيار.');
            }
          });
        });
      }

      nextMuseumDoor();
    }
  });
})(window);

