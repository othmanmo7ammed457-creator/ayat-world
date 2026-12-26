/* ==========================================================================
   اللعبة 2: مغامرة الطائرة الطائرة — توجيه ثلاثي الأبعاد عبر البوابات السماوية
   ========================================================================== */
(function (global) {
  'use strict';

  global.RNGameShell.registerGame(2, {
    sceneOptions: { backdropImg: 'assets/images/world-start.jpg', cameraPos: [0, 3.6, 12.5], lookAt: [0, 2, -6] },
    start: (api) => {
      const T = api.host.THREE;
      const steps = global.RNChallenge.buildConsecutiveSteps(api.qData, api.difficulty);
      const plane = global.RNModels3D.buildPlane3D();
      plane.position.set(0, 1.5, 4.5);
      api.host.scene.add(plane);

      const lanes = [-4.2, 0, 4.2];
      let currentLane = 1;
      let targetX = lanes[1];

      const gatesGrp = new T.Group();
      const rings = [];
      lanes.forEach((lx, idx) => {
        const ring = new T.Mesh(
          new T.TorusGeometry(1.55, 0.2, 12, 26),
          new T.MeshStandardMaterial({ color: idx === 0 ? 0x38BDF8 : idx === 1 ? 0xFBBF24 : 0x22C55E, roughness: 0.3 })
        );
        ring.position.set(lx, 2.0, -16);
        gatesGrp.add(ring);
        rings.push(ring);
        api.host.registerClickable(ring, () => pickLane(idx));
      });
      api.host.scene.add(gatesGrp);

      let stepIdx = 0;
      let roundCorrectIdx = 0;
      let gateZ = -18;
      let speed = api.difficulty === 'hard' ? 4.8 : api.difficulty === 'medium' ? 3.8 : 2.9;
      let roundDone = false;
      let hits = 0, tries = 0;

      const onKey = (e) => {
        if (e.key === 'ArrowRight') pickLane(Math.min(2, currentLane + 1));
        else if (e.key === 'ArrowLeft') pickLane(Math.max(0, currentLane - 1));
      };
      window.addEventListener('keydown', onKey);
      api.onCleanup(() => window.removeEventListener('keydown', onKey));

      function pickLane(idx) {
        currentLane = idx;
        targetX = lanes[idx];
        document.querySelectorAll('[data-lane-btn]').forEach((b) => {
          b.style.outline = Number(b.getAttribute('data-lane-btn')) === idx ? '3px solid #F59E0B' : 'none';
        });
      }

      function setupGateRound() {
        roundDone = false;
        gateZ = -18;
        const target = steps[stepIdx];
        api.setProgress(`الرحلة الجوية: ${stepIdx + 1} / ${steps.length}`);
        api.setVerse(api.qData.surah.name, target.t);

        const opts = global.RNChallenge.buildAyahChoices(target, api.qData.surah.number, 3);
        roundCorrectIdx = opts.findIndex((o) => o.ok);

        api.panelEl.innerHTML = `
          <div style="font-weight:900;color:#0284C7;">وجّه الطائرة نحو البوابة المطابقة للآية المعروضة (الأسهم أو اللمس):</div>
          <div class="option-grid">
            ${opts.map((o, i) => `
              <button type="button" class="option-tile" data-lane-btn="${i}">
                <strong>بوابة ${i === 0 ? 'اليسار' : i === 1 ? 'الوسط' : 'اليمين'}:</strong> ${o.label}
              </button>`).join('')}
          </div>
          <div class="touch-controls-pad">
            <button type="button" class="btn-3d btn-sm btn-3d--sky" id="plane-left">⬅️ انعطاف يسار</button>
            <button type="button" class="btn-3d btn-sm btn-3d--gold" id="plane-center">⬆️ مسار الوسط</button>
            <button type="button" class="btn-3d btn-sm btn-3d--green" id="plane-right">➡️ انعطاف يمين</button>
          </div>
          <button type="button" class="btn-3d btn-3d--gold" id="plane-pass-now">انطلق عبر البوابة المختارة ✈️</button>
        `;

        api.panelEl.querySelectorAll('[data-lane-btn]').forEach((b) => {
          b.addEventListener('click', () => {
            pickLane(Number(b.getAttribute('data-lane-btn')));
          });
        });
        document.getElementById('plane-left').addEventListener('click', () => pickLane(0));
        document.getElementById('plane-center').addEventListener('click', () => pickLane(1));
        document.getElementById('plane-right').addEventListener('click', () => pickLane(2));
        document.getElementById('plane-pass-now').addEventListener('click', () => {
          if (!roundDone) evaluatePass();
        });
        pickLane(currentLane);
      }

      function evaluatePass() {
        if (roundDone) return;
        roundDone = true;
        tries += 1;
        if (currentLane === roundCorrectIdx) {
          hits += 1;
          api.host.burstStars(plane.position.clone());
          api.cheer('رحلة موفقة! عبرت البوابة الصحيحة وسط السحاب!');
          const pct = Math.round((hits / tries) * 100);
          api.setScore(pct);
          stepIdx += 1;
          if (stepIdx >= steps.length) {
            api.schedule(() => api.complete(pct, 'تجاوزت الطائرة كل البوابات السماوية بنجاح!'), 750);
          } else {
            api.schedule(setupGateRound, 700);
          }
        } else {
          api.gentleRetry('بوابة مختلفة! حلّق بالمسار الصحيح وحاول مرة أخرى.');
          api.schedule(() => {
            gateZ = -18;
            roundDone = false;
          }, 800);
        }
      }

      api.host.onUpdate((dt, t) => {
        if (plane.userData.propeller) plane.userData.propeller.rotation.z += dt * 22;
        const diffX = targetX - plane.position.x;
        plane.position.x += diffX * Math.min(1, dt * 5);
        plane.rotation.z = -diffX * 0.18;
        plane.position.y = 1.65 + Math.sin(t * 2.5) * 0.22;

        gateZ += speed * dt;
        rings.forEach((r, idx) => {
          r.position.z = gateZ;
          r.rotation.y = Math.sin(t * 1.5 + idx) * 0.15;
        });
        if (!roundDone && gateZ >= 4.2) {
          evaluatePass();
        }
      });

      setupGateRound();
    }
  });
})(window);

