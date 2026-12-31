/**
 * Games Section Controller (قسم الألعاب 🎮)
 * Standalone modular Games Hub hosting interactive 3D games including
 * «مغامرة سيارة الحروف 3D 🚗🌳» without altering or depending on any removed Child Hub views.
 */
(function (global) {
  'use strict';

  let _mounted = false;

  function mountShell() {
    const sec = document.getElementById('screen-games');
    if (!sec) return null;
    if (_mounted && sec.querySelector('#lcl-game-host')) return sec;
    _mounted = true;

    sec.innerHTML = `
      <div class="games-sec-container">
        <div class="games-sec-hero">
          <div>
            <h1 class="games-sec-title">🎮 قسم الألعاب التعليمية 3D</h1>
            <p class="games-sec-sub">ألعاب تفاعلية ثلاثية الأبعاد مبهجة لتعليم أصوات الحروف العربية بالحركات والسكون والتنوين بأسلوب اللعب والقيادة</p>
          </div>
          <div class="games-selector-strip">
            <button type="button" id="games-pick-car-letters" class="games-catalog-pill" style="display:inline-flex;align-items:center;gap:8px;">
              <img src="assets/images/car-yellow-rear.png?v=20261230w" alt="سيارة الحروف" style="height:24px;width:auto;" />
              <span>مغامرة سيارة الحروف 3D</span>
            </button>
          </div>
        </div>

        <div id="lcl-game-host"></div>
      </div>
    `;

    document.getElementById('games-pick-car-letters')?.addEventListener('click', () => {
      if (global.AyatListenLetterGame) {
        global.AyatListenLetterGame.mountInGamesSection('lcl-game-host');
      }
    });

    return sec;
  }

  function refreshGamesSection() {
    mountShell();
    if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.mountInGamesSection === 'function') {
      global.AyatListenLetterGame.mountInGamesSection('lcl-game-host');
    }
  }

  function disposeGamesSection() {
    if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.dispose === 'function') {
      global.AyatListenLetterGame.dispose();
    }
  }

  global.AyatGamesScreen = {
    refreshGamesSection,
    disposeGamesSection
  };
})(window);
