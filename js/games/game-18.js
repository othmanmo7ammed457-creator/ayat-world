/* ==========================================================================
   اللعبة 18: تحدي الاستماع والتسميع — جلسة المعلم والطفل والتقييم اليدوي الصادق
   لا يدّعي النظام تقييم التجويد أو النطق آلياً إطلاقاً
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(18, {
    sceneOptions: { backdropImg: 'assets/images/world-start.jpg', cameraPos: [0, 5.2, 12.5], lookAt: [0, 1.8, 0] },
    start: (api) => {
      const T = api.host.THREE;

      const pavilionFloor = new T.Mesh(new T.CylinderGeometry(8.5, 9.2, 0.5, 28), new T.MeshStandardMaterial({ color: 0xFEF3C7, roughness: 0.7 }));
      pavilionFloor.position.y = -0.25;
      api.host.scene.add(pavilionFloor);

      // فوانيس المجلس الهادئة التي تضيء عند اعتماد إتقان التسميع
      const lanterns = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const lantern = new T.Mesh(
          new T.OctahedronGeometry(0.45, 0),
          new T.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0EA5A4, emissiveIntensity: 0.25 })
        );
        lantern.position.set(Math.cos(ang) * 5.2, 2.2, Math.sin(ang) * 5.2);
        api.host.scene.add(lantern);
        lanterns.push(lantern);
      }

      const hero = global.RNModels3D.buildHeroStandee3D(api.hero.fullImg, 3.0);
      hero.position.set(-1.5, 0, 0.5);
      const comp = global.RNModels3D.buildHeroStandee3D(api.hero.companionImg, 1.5);
      comp.position.set(1.6, 0, 0.9);
      api.host.scene.add(hero, comp);

      let litSuccess = false;
      api.host.onUpdate((_dt, t) => {
        lanterns.forEach((l, i) => {
          l.rotation.y = t * 0.9 + i;
          l.position.y = 2.2 + Math.sin(t * 2 + i) * 0.14;
          if (litSuccess) {
            l.material.color.setHex(0xFBBF24);
            l.material.emissive.setHex(0xF59E0B);
            l.material.emissiveIntensity = 0.85;
          }
        });
      });

      const ayahs = api.qData.ayahs;
      let cursor = 0;

      function renderReciteSession() {
        const curA = ayahs[cursor] || ayahs[0];
        api.setProgress(`جلسة التسميع: آية ${cursor + 1} / ${ayahs.length}`);
        api.setVerse(api.qData.surah.name, `${curA.t} ﴿${curA.n}﴾`);

        api.panelEl.innerHTML = `
          <div class="teacher-notice">
            <strong>ملاحظة التسميع الحقيقي:</strong> المعلم يستمع للطفل ويقيّم النطق ومخارج الحروف بنفسه؛ لا يحكم التطبيق آلياً على صحة التلاوة.
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="btn-3d btn-sm btn-3d--sky" id="r18-prev-ayah">◀ الآية السابقة</button>
            <button type="button" class="btn-3d btn-sm btn-3d--sky" id="r18-next-ayah">الآية التالية ▶</button>
            <button type="button" class="btn-3d btn-sm btn-3d--gold" id="r18-listen-ayah">🔊 استماع للتلاوة المعتمدة</button>
          </div>
          <div style="margin-top:8px;display:grid;gap:8px;">
            <button type="button" class="btn-3d btn-3d--green" id="r18-verdict-ok">✅ أتقن التسميع — أحسنت!</button>
            <button type="button" class="btn-3d btn-3d--gold" id="r18-verdict-rev">🔁 يحتاج إلى مراجعة هذا المقطع</button>
            <button type="button" class="btn-3d btn-3d--soft" id="r18-verdict-relisten">🎧 يحتاج إلى إعادة الاستماع والمحاولة</button>
          </div>
        `;

        document.getElementById('r18-prev-ayah').addEventListener('click', () => {
          cursor = Math.max(0, cursor - 1);
          renderReciteSession();
        });
        document.getElementById('r18-next-ayah').addEventListener('click', () => {
          cursor = Math.min(ayahs.length - 1, cursor + 1);
          renderReciteSession();
        });
        document.getElementById('r18-listen-ayah').addEventListener('click', () => {
          global.RNAudio.startRecitationQueue(api.qData.surah.number, [curA.n]);
        });
        document.getElementById('r18-verdict-ok').addEventListener('click', () => {
          litSuccess = true;
          api.host.burstStars(new T.Vector3(0, 2.5, 0));
          global.RNGameShell.submitTeacherVerdict('correct');
        });
        document.getElementById('r18-verdict-rev').addEventListener('click', () => {
          global.RNGameShell.submitTeacherVerdict('review');
        });
        document.getElementById('r18-verdict-relisten').addEventListener('click', () => {
          api.gentleRetry('هيا نستمع للمقطع الموثوق معاً ثم نعيد المحاولة بثقة!');
          global.RNAudio.startRecitationQueue(api.qData.surah.number, [curA.n]);
        });
      }

      renderReciteSession();
    }
  });
})(window);

