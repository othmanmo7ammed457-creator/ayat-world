/**
 * Games Section Controller (قسم الألعاب 🎮)
 * Standalone modular Games Hub hosting interactive 3D games including
 * «مغامرة سيارة الحروف 3D 🚗🌳» without altering or depending on any removed Child Hub views.
 */
(function (global) {
  'use strict';

  let _mounted = false;
  let _statusBound = false;

  function renderRemoteStatusUi(st) {
    const r = global.AyatGamesRemote;
    const status = st || (r && r.getStatus()) || {
      isStudent: false,
      enabled: false,
      hasRemoteState: false,
      studentOnline: false,
      studentDeviceLabel: '',
      remoteUrl: ''
    };
    const isStu = Boolean(status.isStudent);
    const tBar = document.getElementById('games-remote-bar');
    const sBar = document.getElementById('games-student-remote-bar');
    if (tBar) tBar.classList.toggle('hidden', isStu);
    if (sBar) sBar.classList.toggle('hidden', !isStu);

    if (!isStu) {
      const urlInp = document.getElementById('games-remote-url');
      if (urlInp && status.remoteUrl && urlInp.value !== status.remoteUrl) {
        urlInp.value = status.remoteUrl;
      }
      const badge = document.getElementById('games-remote-status-badge');
      if (badge) {
        badge.className = `games-remote-badge ${status.enabled ? 'is-on' : 'is-off'}`;
        badge.textContent = status.enabled
          ? '🟢 الريموت مفعّل ومسموح — الطالب يتحكم الآن'
          : '⛔ الريموت متوقف حالياً (الطالب محظور من التحكم)';
      }
      const stuBadge = document.getElementById('games-remote-student-badge');
      if (stuBadge) {
        stuBadge.className = `games-remote-badge ${status.studentOnline ? 'is-live' : 'is-wait'}`;
        stuBadge.textContent = status.studentOnline
          ? `${status.studentDeviceLabel || '📱 جهاز الطالب'} متصل الآن`
          : '⚪ في انتظار دخول الطالب عبر الرابط الثابت';
      }
      const allowBtn = document.getElementById('games-remote-allow-btn');
      const stopBtn = document.getElementById('games-remote-stop-btn');
      if (allowBtn) {
        allowBtn.classList.toggle('is-current', status.enabled);
        allowBtn.textContent = status.enabled ? '✅ الريموت مفعّل الآن' : '✅ السماح وتفعيل الريموت';
      }
      if (stopBtn) {
        stopBtn.classList.toggle('is-current', !status.enabled);
        stopBtn.textContent = !status.enabled ? '⛔ الريموت متوقف الآن' : '⛔ إيقاف الريموت فوراً';
      }
    } else {
      const stuTxt = document.getElementById('games-student-remote-text');
      const stuPill = document.getElementById('games-student-remote-pill');
      if (stuPill) {
        stuPill.className = `games-remote-badge ${status.enabled ? 'is-on' : 'is-off'}`;
        stuPill.textContent = status.enabled
          ? '🟢 الريموت مفعّل'
          : status.hasRemoteState ? '⛔ أُوقف الريموت مؤقتاً' : '⏳ في انتظار تفعيل المعلمة';
      }
      if (stuTxt) {
        stuTxt.textContent = status.enabled
          ? 'يمكنكِ الآن اللعب والتحكم في مغامرة سيارة الحروف من جهازك (الموبايل أو اللابتوب) كأنها مفتوحة عندك مباشرة.'
          : status.hasRemoteState
            ? 'أوقفت المعلمة الريموت مؤقتاً — يمكنكِ البقاء على نفس الرابط وسيُفتح التحكم تلقائياً فور سماح المعلمة.'
            : 'انتظري حتى تضغط المعلمة على «السماح وتفعيل الريموت» على جهازها لتبدأي التحكم مباشرة من نفس الرابط الثابت.';
      }
    }
  }

  function mountShell() {
    const sec = document.getElementById('screen-games');
    if (!sec) return null;
    if (_mounted && sec.querySelector('#lcl-game-host')) return sec;
    _mounted = true;

    const remote = global.AyatGamesRemote;
    const isStu = Boolean(remote && remote.isStudentMode());
    if (remote) remote.ensureStarted();
    const fixedUrl = (remote && remote.getFixedRemoteUrl()) || '';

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

        <!-- لوحة تحكم المعلمة في رابط الريموت الثابت للطالب -->
        <div id="games-remote-bar" class="games-remote-card ${isStu ? 'hidden' : ''}" dir="rtl">
          <div class="games-remote-top">
            <div class="games-remote-head">
              <strong>📡 رابط التحكم عن بُعد للطالب (يعمل على الموبايل واللابتوب)</strong>
              <span>هذا الرابط واحد وثابت لا يتغير أبداً — أرسليه للطالب ليتحكم في اللعبة كأنها مفتوحة عنده، ويمكنكِ إيقافه أو السماح به وتفعيله في أي وقت.</span>
            </div>
            <div class="games-remote-badges">
              <span id="games-remote-status-badge" class="games-remote-badge is-off">⛔ الريموت متوقف حالياً</span>
              <span id="games-remote-student-badge" class="games-remote-badge is-wait">⚪ في انتظار دخول الطالب</span>
            </div>
          </div>

          <div class="games-remote-actions">
            <div class="games-remote-link-wrap">
              <input id="games-remote-url" type="text" readonly dir="ltr" class="games-remote-url-inp" value="${fixedUrl.replace(/"/g, '&quot;')}" aria-label="رابط الريموت الثابت للطالب" />
              <button type="button" id="games-remote-copy-btn" class="lcl-small-btn games-remote-btn-copy">📋 نسخ الرابط الثابت</button>
              <button type="button" id="games-remote-wa-btn" class="lcl-small-btn games-remote-btn-wa">💬 إرسال واتساب</button>
            </div>
            <div class="games-remote-switch-wrap">
              <button type="button" id="games-remote-allow-btn" class="games-remote-toggle-btn is-allow">✅ السماح وتفعيل الريموت</button>
              <button type="button" id="games-remote-stop-btn" class="games-remote-toggle-btn is-stop">⛔ إيقاف الريموت فوراً</button>
            </div>
          </div>
        </div>

        <!-- شريط وضع الطالب عن بُعد -->
        <div id="games-student-remote-bar" class="games-student-remote-card ${isStu ? '' : 'hidden'}" dir="rtl">
          <span id="games-student-remote-pill" class="games-remote-badge is-off">⏳ جاري الاتصال...</span>
          <span id="games-student-remote-text" class="games-student-remote-desc">انتظري تفعيل المعلمة للريموت على نفس الرابط الثابت.</span>
        </div>

        <div id="lcl-game-host"></div>
      </div>
    `;

    document.getElementById('games-pick-car-letters')?.addEventListener('click', () => {
      if (global.AyatListenLetterGame) {
        global.AyatListenLetterGame.mountInGamesSection('lcl-game-host');
      }
    });

    document.getElementById('games-remote-copy-btn')?.addEventListener('click', async () => {
      const inp = document.getElementById('games-remote-url');
      const link = (inp && inp.value) || (remote && remote.getFixedRemoteUrl()) || '';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(link);
        } else if (inp) {
          inp.select();
          document.execCommand('copy');
        }
      } catch (_e) {}
      if (global.RNApp && typeof global.RNApp.showToast === 'function') {
        global.RNApp.showToast('✅ تم نسخ رابط الريموت الثابت للطالب!', 'success');
      }
    });

    document.getElementById('games-remote-wa-btn')?.addEventListener('click', () => {
      const link = (remote && remote.getFixedRemoteUrl()) || document.getElementById('games-remote-url')?.value || '';
      const msg = `🎮 تفضل رابط اللعبة التفاعلية للتحكم المباشر من الموبايل أو اللابتوب:\n${link}`;
      global.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    });

    document.getElementById('games-remote-allow-btn')?.addEventListener('click', () => {
      if (!remote) return;
      remote.setEnabled(true);
      if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.pushRemoteSnapshot === 'function') {
        global.AyatListenLetterGame.pushRemoteSnapshot('remote-enabled');
      }
      renderRemoteStatusUi();
      if (global.RNApp && typeof global.RNApp.showToast === 'function') {
        global.RNApp.showToast('✅ تم السماح وتفعيل الريموت — يمكن للطالب التحكم الآن!', 'success');
      }
    });

    document.getElementById('games-remote-stop-btn')?.addEventListener('click', () => {
      if (!remote) return;
      remote.setEnabled(false);
      if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.pushRemoteSnapshot === 'function') {
        global.AyatListenLetterGame.pushRemoteSnapshot('remote-stopped');
      }
      renderRemoteStatusUi();
      if (global.RNApp && typeof global.RNApp.showToast === 'function') {
        global.RNApp.showToast('⛔ تم إيقاف الريموت فوراً — توقف تحكم الطالب.', 'warn');
      }
    });

    if (remote && !_statusBound) {
      _statusBound = true;
      remote.onStatus((st) => renderRemoteStatusUi(st));
    } else {
      renderRemoteStatusUi();
    }

    return sec;
  }

  function refreshGamesSection() {
    mountShell();
    renderRemoteStatusUi();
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
