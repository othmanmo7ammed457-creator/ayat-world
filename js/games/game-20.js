/* ==========================================================================
   اللعبة 20: بوابة البطل – التحدي الكبير (6 محطات متنوعة + تتويج القلعة 3D)
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(20, {
    sceneOptions: {
      skyColor: 0x1E293B,
      fogColor: 0x0EA5A4,
      fogNear: 28,
      fogFar: 95,
      backdropImg: 'assets/images/world-space.jpg',
      cameraPos: [0, 7.5, 16.5],
      lookAt: [0, 2.2, 0]
    },
    start: (api) => {
      const T = api.host.THREE;
      const sMeta = api.qData.meta || global.RNQuran.getSurahMeta(api.qData.surah.number);
      const ayahs = api.qData.ayahs;

      // قلعة البطل الكبرى وبواباتها المضيئة الست
      const floor = new T.Mesh(new T.CylinderGeometry(10.5, 8.5, 0.9, 32), new T.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.8 }));
      floor.position.y = -0.45;
      api.host.scene.add(floor);

      const castle = new T.Group();
      const wall = new T.Mesh(new T.BoxGeometry(7.2, 4.2, 4.5), new T.MeshStandardMaterial({ color: 0xFDE68A, roughness: 0.65 }));
      wall.position.y = 2.1;
      const gateArch = new T.Mesh(new T.BoxGeometry(2.2, 2.8, 4.7), new T.MeshStandardMaterial({ color: 0x0F2942, roughness: 0.4 }));
      gateArch.position.y = 1.4;
      const trim = new T.Mesh(new T.BoxGeometry(7.5, 0.45, 4.8), new T.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.35 }));
      trim.position.y = 4.25;
      const towerL = new T.Mesh(new T.CylinderGeometry(0.95, 1.1, 5.8, 12), new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.5 }));
      towerL.position.set(-4, 2.9, 2);
      const towerR = towerL.clone();
      towerR.position.x = 4;
      const crown = new T.Mesh(new T.OctahedronGeometry(0.95, 0), new T.MeshStandardMaterial({ color: 0xFBBF24, emissive: 0xF59E0B, emissiveIntensity: 0.65 }));
      crown.position.set(0, 5.6, 0);
      castle.add(wall, gateArch, trim, towerL, towerR, crown);
      castle.position.set(0, 0, -4.5);
      api.host.scene.add(castle);

      // 6 مشاعل كريستالية تضيء مع كل تحدٍّ ينجزه البطل
      const torches = [];
      for (let i = 0; i < 6; i++) {
        const x = -5.5 + i * 2.2;
        const orb = new T.Mesh(
          new T.SphereGeometry(0.45, 12, 10),
          new T.MeshStandardMaterial({ color: 0x64748B, emissive: 0x0F172A, emissiveIntensity: 0.2 })
        );
        orb.position.set(x, 1.6, 2.2);
        api.host.scene.add(orb);
        torches.push(orb);
      }

      const hero = global.RNModels3D.buildHeroStandee3D(api.hero.fullImg, 3.0);
      hero.position.set(0, 0, 5.5);
      api.host.scene.add(hero);

      api.host.onUpdate((_dt, t) => {
        crown.rotation.y = t * 1.4;
        crown.position.y = 5.6 + Math.sin(t * 2.5) * 0.22;
        hero.position.y = Math.abs(Math.sin(t * 2.2)) * 0.14;
      });

      let stage = 0; // 0..5 (6 stages)
      let tries = 0;

      function lightTorch(idx) {
        if (torches[idx]) {
          torches[idx].material.color.setHex(0xFBBF24);
          torches[idx].material.emissive.setHex(0xF59E0B);
          torches[idx].material.emissiveIntensity = 0.85;
          api.host.burstStars(torches[idx].position.clone());
        }
      }

      function renderStage() {
        api.setProgress(`بوابة البطل: تحدي ${stage + 1} / 6`);
        const pctNow = Math.max(60, Math.round((Math.max(1, stage) / Math.max(1, tries)) * 100));
        if (stage > 0) api.setScore(Math.min(100, pctNow));

        const a0 = ayahs[0];
        const aLast = ayahs[ayahs.length - 1];

        if (stage === 0) {
          // 1. التعرّف على السورة
          api.setVerse('التحدي 1: التعرّف على السورة', a0.t);
          const opts = global.RNChallenge.buildSurahChoices(sMeta, 3);
          renderOptions('حدّد اسم السورة المباركة من الاختيارات:', opts);
        } else if (stage === 1) {
          // 2. ترتيب المقاطع
          const targetA = ayahs[Math.min(1, ayahs.length - 1)];
          api.setVerse('التحدي 2: ترتيب الآيات', `ما الآية رقم ﴿${targetA.n}﴾ في ${sMeta.name}؟`);
          const opts = global.RNChallenge.buildAyahChoices(targetA, sMeta.number, 3);
          renderOptions('اختر الترتيب الموثوق للآية:', opts);
        } else if (stage === 2) {
          // 3. الاستماع والانتباه
          api.setVerse('التحدي 3: الاستماع والانتباه', `استمع لتلاوة ${sMeta.name} ثم طابق الكلمة الأولى:`);
          const w0 = global.RNChallenge.buildOrderWords(a0, 3)[0];
          const dA = global.RNQuran.getDistractorAyahs(sMeta.number, a0.n, 2);
          const opts = global.RNChallenge.shuffle([
            { label: `تبدأ بـ "${w0}"`, ok: true },
            { label: `تبدأ بـ "${dA[0]?.t.split(/\s+/)[0] || 'قل'}"`, ok: false },
            { label: `تبدأ بـ "${dA[1]?.t.split(/\s+/)[0] || 'الحمد'}"`, ok: false }
          ]);
          renderOptions('اختر مطابقة الاستماع (مع زر التلاوة بالأسفل):', opts, () => {
            global.RNAudio.startRecitationQueue(sMeta.number, [a0.n]);
          });
        } else if (stage === 3) {
          // 4. اختيار التكملة الصحيحة
          const words = global.RNChallenge.buildOrderWords(aLast, 5);
          const miss = words[words.length - 1];
          api.setVerse('التحدي 4: اختيار التكملة الصحيحة', `${words.slice(0, words.length - 1).join(' ')} ...`);
          const dA = global.RNQuran.getDistractorAyahs(sMeta.number, aLast.n, 2);
          const opts = global.RNChallenge.shuffle([
            { label: miss, ok: true },
            { label: dA[0]?.t.split(/\s+/).pop() || 'العالمين', ok: false },
            { label: dA[1]?.t.split(/\s+/).pop() || 'الكوثر', ok: false }
          ]);
          renderOptions('اختر التكملة الموثوقة للآية:', opts);
        } else if (stage === 4) {
          // 5. مراجعة ما حفظه
          api.setVerse('التحدي 5: معلومات السورة الموثقة', sMeta.name);
          const opts = global.RNChallenge.shuffle([
            { label: `${sMeta.revelationType} — عدد آياتها ${sMeta.ayahCount} آية`, ok: true },
            { label: `${sMeta.revelationType === 'مكية' ? 'مدنية' : 'مكية'} — عدد آياتها ${sMeta.ayahCount + 7} آية`, ok: false },
            { label: `عدد آياتها ${Math.max(1, sMeta.ayahCount + 3)} آية`, ok: false }
          ]);
          renderOptions('راجع بيانات السورة الصحيحة لفتح القوس الخامس:', opts);
        } else {
          // 6. جلسة تسميع يقيّمها المعلم مباشرة
          api.setVerse('التحدي 6: التسميع النهائي مع المعلم', ayahs.map((a) => `${a.t} ﴿${a.n}﴾`).join(' '));
          api.panelEl.innerHTML = `
            <div style="font-weight:900;color:#15803D;">👑 المحطة السادسة والأخيرة — تقييم المعلم بعد التسميع:</div>
            <button type="button" class="btn-3d btn-3d--green" id="h20-master-ok">✅ أحسنت، التسميع صحيح — افتح تاج البطل!</button>
            <button type="button" class="btn-3d btn-3d--gold" id="h20-master-rev">🔁 نحتاج إلى مراجعة هذا المقطع</button>
          `;
          document.getElementById('h20-master-ok').addEventListener('click', () => {
            lightTorch(5);
            const finalPct = Math.max(85, Math.min(100, Math.round((5 / Math.max(5, tries)) * 100)));
            api.setScore(finalPct);
            global.RNProfiles.recordGameSession({
              gameId: 20,
              difficulty: api.difficulty,
              surahNumber: sMeta.number,
              ayahFrom: ayahs[0].n,
              ayahTo: aLast.n,
              scorePct: finalPct,
              starsEarned: 3,
              verdict: 'correct',
              markSurahMastered: true
            });
            api.complete(finalPct, 'اجتزت جميع البوابات الست في التحدي الكبير وحصلت على تاج البطل!');
          });
          document.getElementById('h20-master-rev').addEventListener('click', () => {
            global.RNGameShell.submitTeacherVerdict('review');
          });
        }
      }

      function renderOptions(title, opts, onAudioBtn) {
        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0F2942;">⚔️ ${title}</div>
          ${onAudioBtn ? '<button type="button" class="btn-3d btn-sm btn-3d--sky" id="h20-play-audio">🔊 تشغيل التلاوة</button>' : ''}
          <div class="option-grid">
            ${opts.map((o, i) => `<button type="button" class="option-tile" data-h20-opt="${i}">${o.label}</button>`).join('')}
          </div>
        `;
        if (onAudioBtn) document.getElementById('h20-play-audio')?.addEventListener('click', onAudioBtn);
        api.panelEl.querySelectorAll('[data-h20-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            tries += 1;
            const ok = opts[Number(b.getAttribute('data-h20-opt'))].ok;
            if (ok) {
              b.classList.add('is-correct');
              lightTorch(stage);
              api.cheer('أضاءت بوابة جديدة من قلعة البطل!');
              stage += 1;
              api.schedule(renderStage, 700);
            } else {
              b.classList.add('is-retry');
              api.gentleRetry('بسيطة! أعد المحاولة لتفتح البوابة التالية.');
            }
          });
        });
      }

      renderStage();
    }
  });
})(window);

