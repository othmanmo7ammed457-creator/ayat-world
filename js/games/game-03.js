/* ==========================================================================
   اللعبة 3: الأرنب والجزر السحري — أرنب 3D مفصلي يقفز ويكبر حجمه مع الإنجاز
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(3, {
    sceneOptions: { backdropImg: 'assets/images/world-meadow.jpg', cameraPos: [0, 5.2, 12.8], lookAt: [0, 1.6, 0] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);

      const meadow = new T.Mesh(
        new T.CylinderGeometry(10.5, 9.2, 0.8, 32),
        new T.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.8 })
      );
      meadow.position.y = -0.4;
      meadow.receiveShadow = true;
      const earthRim = new T.Mesh(
        new T.CylinderGeometry(9.2, 6.2, 1.2, 28),
        new T.MeshStandardMaterial({ color: 0x9A6B3F, roughness: 0.9 })
      );
      earthRim.position.y = -1.35;
      api.host.scene.add(meadow, earthRim);

      // أرنب حقيقي من رسوم Gemini التفاعلية يتحرك ويقفز ويكبر تدريجياً في مشهد ثلاثي الأبعاد
      const bunny = global.RNModels3D.buildHeroStandee3D('assets/images/comp-bunny.png', 2.4);
      bunny.position.set(0, 0, 2.2);
      bunny.scale.setScalar(0.8);
      api.host.scene.add(bunny);

      const carrots = [];
      const carrotX = [-4.5, 0, 4.5];
      carrotX.forEach((x) => {
        const c = global.RNModels3D.buildCarrot3D();
        c.position.set(x, 0.1, -2.5);
        api.host.scene.add(c);
        carrots.push(c);
      });

      const gardenTrees = [];
      let bunnyScale = 0.75;
      let stepIdx = 0;
      let tries = 0;
      let targetPos = new T.Vector3(0, 0, 2.2);
      let hopTime = 0;

      api.host.onUpdate((dt, t) => {
        const curScale = bunny.scale.x + (bunnyScale - bunny.scale.x) * Math.min(1, dt * 4);
        bunny.scale.setScalar(curScale);

        const dist = bunny.position.distanceTo(targetPos);
        if (dist > 0.12) {
          hopTime += dt * 7;
          bunny.position.lerp(targetPos, Math.min(1, dt * 5));
          bunny.position.y = Math.abs(Math.sin(hopTime)) * 1.15;
          bunny.lookAt(targetPos.x, bunny.position.y, targetPos.z - 2);
        } else {
          bunny.position.y = Math.abs(Math.sin(t * 2.4)) * 0.14;
        }
        carrots.forEach((c, idx) => {
          c.rotation.y = t * 1.8 + idx;
          c.position.y = 0.18 + Math.sin(t * 3 + idx) * 0.12;
        });
      });

      function renderRound() {
        const target = steps[stepIdx];
        api.setProgress(`جزر الحديقة: ${curStepLabel(stepIdx, steps.length)}`);
        api.setVerse(api.qData.surah.name, `أطعم الأرنب بالاختيار الصحيح من آيات ${api.qData.surah.name}:`);
        const opts = global.RNChallenge.buildAyahChoices(target, api.qData.surah.number, 3);

        carrots.forEach((c) => { c.visible = true; });
        api.host.clearClickables();
        carrots.forEach((c, idx) => api.host.registerClickable(c, () => handlePick(idx, opts)));

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#15803D;">أكمل القراءة لاختيار الجزرة الصحيحة (الآية ${target.n}):</div>
          <div class="option-grid">
            ${opts.map((o, idx) => `<button type="button" class="option-tile" data-bunny-opt="${idx}">🥕 ${o.label}</button>`).join('')}
          </div>
          <div id="bunny-status" style="font-size:0.86rem;color:#47637D;">كل جزرة تكبّر الأرنب وتزرع شجرة جديدة في حديقته!</div>
        `;

        api.panelEl.querySelectorAll('[data-bunny-opt]').forEach((b) => {
          b.addEventListener('click', () => handlePick(Number(b.getAttribute('data-bunny-opt')), opts, b));
        });
      }

      function curStepLabel(i, len) { return `${i + 1} / ${len}`; }

      function handlePick(idx, opts, btnEl) {
        tries += 1;
        const chosen = opts[idx];
        if (chosen && chosen.ok) {
          if (btnEl) btnEl.classList.add('is-correct');
          targetPos.set(carrotX[idx], 0, -2.1);
          api.schedule(() => { carrots[idx].visible = false; }, 350);
          bunnyScale += 0.22;
          const newTree = global.RNModels3D.buildTree3D(0.75 + stepIdx * 0.12);
          newTree.position.set(-6 + stepIdx * 3.8, 0, -5.8);
          api.host.scene.add(newTree);
          gardenTrees.push(newTree);
          api.host.burstStars(new T.Vector3(carrotX[idx], 1.5, -2.2));
          api.cheer('يم يم! كبر الأرنب وأزهرت الحديقة!');
          const pct = Math.max(65, Math.round((steps.length / Math.max(steps.length, tries)) * 100));
          api.setScore(pct);
          stepIdx += 1;
          if (stepIdx >= steps.length) {
            api.schedule(() => api.complete(pct, 'كبر الأرنب بنشاط وازدهرت حديقته بالنجاح!'), 900);
          } else {
            api.schedule(renderRound, 800);
          }
        } else {
          if (btnEl) btnEl.classList.add('is-retry');
          api.gentleRetry('جرب جزرة أخرى تالية للآية!');
        }
      }

      renderRound();
    }
  });
})(window);

