/**
 * Games Section Controller (قسم الألعاب 🎮)
 * Displays the Games Hub as interactive 3D circular medallions on entry
 * (no game pre-opened), and opens the selected game edge-to-edge fullscreen.
 */
(function (global) {
  'use strict';

  let _mounted = false;
  let _statusBound = false;
  let _remotePanelOpen = false;
  let _outsideBound = false;
  let _activeGameKey = null; // null = hub (3D circles) | 'car-letters' | 'quran-train'

  const GAME_META = {
    'car-letters': {
      title: '🚗 مغامرة سيارة الحروف 3D'
    },
    'quran-train': {
      title: '🚂 قطار الآيات 3D — رحلة الاستماع'
    }
  };

  function isRemoteStudentMode() {
    return Boolean(global.AyatGamesRemote && global.AyatGamesRemote.isStudentMode());
  }

  function placeRemoteOrb(slotId) {
    const orbWrap = document.getElementById('games-remote-orb-wrap');
    const slot = document.getElementById(slotId);
    if (orbWrap && slot && orbWrap.parentElement !== slot) {
      slot.appendChild(orbWrap);
    }
  }

  function updateFullscreenUi() {
    const sec = document.getElementById('screen-games');
    const hub = document.getElementById('games-hub-view');
    const fsStage = document.getElementById('games-stage-fullscreen');
    const fsTitle = document.getElementById('games-fs-active-title');
    const isOpen = Boolean(_activeGameKey);

    if (sec) sec.classList.toggle('is-game-open', isOpen);
    document.body.classList.toggle('ayat-game-fullscreen', isOpen);
    if (hub) hub.classList.toggle('hidden', isOpen);
    if (fsStage) fsStage.classList.toggle('hidden', !isOpen);

    if (isOpen) {
      placeRemoteOrb('games-fs-orb-slot');
      if (fsTitle && GAME_META[_activeGameKey]) {
        fsTitle.textContent = GAME_META[_activeGameKey].title;
      }
    } else {
      placeRemoteOrb('games-hub-orb-slot');
    }

    const carBtn = document.getElementById('games-pick-car-letters');
    const trainBtn = document.getElementById('games-pick-quran-train');
    if (carBtn) carBtn.classList.toggle('is-active', _activeGameKey === 'car-letters');
    if (trainBtn) trainBtn.classList.toggle('is-active', _activeGameKey === 'quran-train');
  }

  function pushActiveGameSnapshot(tag) {
    if (_activeGameKey === 'quran-train' && global.AyatQuranTrainGame && typeof global.AyatQuranTrainGame.pushRemoteSnapshot === 'function') {
      global.AyatQuranTrainGame.pushRemoteSnapshot(tag);
      return;
    }
    if (_activeGameKey === 'car-letters' && global.AyatListenLetterGame && typeof global.AyatListenLetterGame.pushRemoteSnapshot === 'function') {
      global.AyatListenLetterGame.pushRemoteSnapshot(tag);
    }
  }

  function closeGameToHub() {
    _activeGameKey = null;
    if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.dispose === 'function') {
      global.AyatListenLetterGame.dispose();
    }
    if (global.AyatQuranTrainGame && typeof global.AyatQuranTrainGame.dispose === 'function') {
      global.AyatQuranTrainGame.dispose();
    }
    const host = document.getElementById('lcl-game-host');
    if (host) host.innerHTML = '';
    setRemotePanelOpen(false);
    updateFullscreenUi();
    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  function selectGame(nextKey, opts) {
    const key = nextKey === 'quran-train' ? 'quran-train' : 'car-letters';
    const options = opts || {};
    const changed = key !== _activeGameKey;
    const hostEl = document.getElementById('lcl-game-host');
    const alreadyMounted = Boolean(hostEl && hostEl.children.length > 0 && !changed);
    _activeGameKey = key;
    mountShell();
    updateFullscreenUi();
    if (options.fromRemote && alreadyMounted) return;

    if (key === 'quran-train') {
      if (global.AyatListenLetterGame && typeof global.AyatListenLetterGame.dispose === 'function') {
        global.AyatListenLetterGame.dispose();
      }
      if ((!options.fromRemote || changed) && global.AyatQuranTrainGame && typeof global.AyatQuranTrainGame.mountInGamesSection === 'function') {
        global.AyatQuranTrainGame.mountInGamesSection('lcl-game-host');
      }
    } else {
      if (global.AyatQuranTrainGame && typeof global.AyatQuranTrainGame.dispose === 'function') {
        global.AyatQuranTrainGame.dispose();
      }
      if ((!options.fromRemote || changed) && global.AyatListenLetterGame && typeof global.AyatListenLetterGame.mountInGamesSection === 'function') {
        global.AyatListenLetterGame.mountInGamesSection('lcl-game-host');
      }
    }
    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  function setRemotePanelOpen(nextOpen) {
    _remotePanelOpen = Boolean(nextOpen);
    const bar = document.getElementById('games-remote-bar');
    const orb = document.getElementById('games-remote-fab-btn');
    if (bar) bar.classList.toggle('hidden', !_remotePanelOpen);
    if (orb) orb.setAttribute('aria-expanded', _remotePanelOpen ? 'true' : 'false');
    if (orb) orb.classList.toggle('is-open', _remotePanelOpen);
  }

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
    const orbWrap = document.getElementById('games-remote-orb-wrap');
    const orbBtn = document.getElementById('games-remote-fab-btn');
    const tBar = document.getElementById('games-remote-bar');
    const sBar = document.getElementById('games-student-remote-bar');
    if (orbWrap) orbWrap.classList.toggle('hidden', isStu);
    if (orbBtn) {
      orbBtn.classList.toggle('is-enabled', Boolean(status.enabled));
      orbBtn.classList.toggle('is-student-online', Boolean(status.studentOnline));
      orbBtn.setAttribute('title', status.enabled ? 'التحكم عن بُعد (مفعّل)' : 'التحكم عن بُعد (متوقف)');
    }
    if (tBar) tBar.classList.toggle('hidden', isStu || !_remotePanelOpen);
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
          ? 'يمكنكِ الآن اللعب والتحكم في اللعبة من جهازك (الموبايل أو اللابتوب) كأنها مفتوحة عندك مباشرة.'
          : status.hasRemoteState
            ? 'أوقفت المعلمة الريموت مؤقتاً — يمكنكِ البقاء على نفس الرابط وسيُفتح التحكم تلقائياً فور سماح المعلمة.'
            : 'انتظري حتى تضغط المعلمة على «السماح وتفعيل الريموت» على جهازها لتبدأي التحكم مباشرة من نفس الرابط الثابت.';
      }
    }
  }

  function mountShell() {
    const sec = document.getElementById('screen-games');
    if (!sec) return null;
    if (_mounted && sec.querySelector('#games-hub-view') && sec.querySelector('#lcl-game-host')) return sec;
    _mounted = true;

    const remote = global.AyatGamesRemote;
    const isStu = Boolean(remote && remote.isStudentMode());
    if (remote) remote.ensureStarted();
    const fixedUrl = (remote && remote.getFixedRemoteUrl()) || '';

    sec.innerHTML = `
      <div class="games-sec-container">
        <!-- واجهة اختيار الألعاب عبر الدوائر ثلاثية الأبعاد -->
        <div id="games-hub-view" class="games-hub-view">
          <div class="games-sec-hero">
            <div>
              <h1 class="games-sec-title">🎮 قسم الألعاب التعليمية 3D</h1>
              <p class="games-sec-sub">اختاري أي لعبة من الدوائر ثلاثية الأبعاد لتُفتح لكِ بملء الشاشة الكاملة</p>
            </div>
            <div id="games-hub-orb-slot" class="games-selector-strip">
              <div id="games-remote-orb-wrap" class="games-remote-orb-wrap ${isStu ? 'hidden' : ''}" dir="rtl">
                <button type="button" id="games-remote-fab-btn" class="games-remote-orb-btn" aria-expanded="false" aria-controls="games-remote-bar" title="التحكم عن بُعد للطالب">
                  <span class="games-remote-orb-shine" aria-hidden="true"></span>
                  <span class="games-remote-orb-ico" aria-hidden="true">📡</span>
                  <span class="games-remote-orb-dot" aria-hidden="true"></span>
                </button>

                <!-- لوحة تحكم المعلمة المنبثقة من الدائرة ثلاثية الأبعاد -->
                <div id="games-remote-bar" class="games-remote-card games-remote-popover hidden" dir="rtl">
                  <div class="games-remote-top">
                    <div class="games-remote-head">
                      <strong>📡 رابط التحكم عن بُعد للطالب</strong>
                      <span>رابط ثابت واحد يعمل على الموبايل واللابتوب.</span>
                    </div>
                    <div class="games-remote-badges">
                      <span id="games-remote-status-badge" class="games-remote-badge is-off">⛔ الريموت متوقف حالياً</span>
                      <span id="games-remote-student-badge" class="games-remote-badge is-wait">⚪ في انتظار دخول الطالب</span>
                      <button type="button" id="games-remote-close-btn" class="games-remote-close-x" aria-label="إغلاق">✕</button>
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
              </div>
            </div>
          </div>

          <div class="games-circles-grid" role="list" aria-label="الألعاب التعليمية 3D">
            <button type="button" id="games-pick-car-letters" class="game-circle-3d game-circle-3d--pink" role="listitem">
              <span class="game-circle-3d-shine" aria-hidden="true"></span>
              <span class="game-circle-3d-ring" aria-hidden="true"></span>
              <span class="game-circle-3d-badge">أ ب ت</span>
              <span class="game-circle-3d-media game-circle-3d-media--contain">
                <img src="assets/images/car-yellow-rear.png?v=20261230w" alt="مغامرة سيارة الحروف 3D" />
              </span>
              <span class="game-circle-3d-title">🚗 سيارة الحروف 3D</span>
              <span class="game-circle-3d-tag">اضغطي للفتح بملء الشاشة</span>
            </button>

            <button type="button" id="games-pick-quran-train" class="game-circle-3d game-circle-3d--sky" role="listitem">
              <span class="game-circle-3d-shine" aria-hidden="true"></span>
              <span class="game-circle-3d-ring" aria-hidden="true"></span>
              <span class="game-circle-3d-badge">٣D 🚂</span>
              <span class="game-circle-3d-media">
                <img src="assets/images/train-toy-ref.jpg?v=20270101h" alt="قطار الآيات 3D" />
              </span>
              <span class="game-circle-3d-title">🚂 قطار الآيات 3D</span>
              <span class="game-circle-3d-tag">اضغطي للفتح بملء الشاشة</span>
            </button>
          </div>
        </div>

        <!-- مسرح اللعبة بملء الشاشة الكاملة من أولها لآخرها -->
        <div id="games-stage-fullscreen" class="games-stage-fullscreen hidden">
          <div id="games-fs-topbar" class="games-fs-topbar" dir="rtl">
            <div class="games-fs-topbar-right">
              <button type="button" id="games-back-to-hub-btn" class="games-fs-back-btn">
                ⬅️ العودة إلى الألعاب
              </button>
              <strong id="games-fs-active-title" class="games-fs-active-title"></strong>
            </div>
            <div id="games-fs-orb-slot" class="games-selector-strip"></div>
          </div>

          <!-- شريط وضع الطالب عن بُعد -->
          <div id="games-student-remote-bar" class="games-student-remote-card ${isStu ? '' : 'hidden'}" dir="rtl">
            <span id="games-student-remote-pill" class="games-remote-badge is-off">⏳ جاري الاتصال...</span>
            <span id="games-student-remote-text" class="games-student-remote-desc">انتظري تفعيل المعلمة للريموت على نفس الرابط الثابت.</span>
          </div>

          <div id="lcl-game-host"></div>
        </div>
      </div>
    `;

    document.getElementById('games-pick-car-letters')?.addEventListener('click', () => {
      selectGame('car-letters');
    });

    document.getElementById('games-pick-quran-train')?.addEventListener('click', () => {
      selectGame('quran-train');
    });

    document.getElementById('games-back-to-hub-btn')?.addEventListener('click', () => {
      closeGameToHub();
    });

    document.getElementById('games-remote-fab-btn')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      setRemotePanelOpen(!_remotePanelOpen);
    });

    document.getElementById('games-remote-close-btn')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      setRemotePanelOpen(false);
    });

    if (!_outsideBound) {
      _outsideBound = true;
      document.addEventListener('click', (ev) => {
        if (!_remotePanelOpen) return;
        const wrap = document.getElementById('games-remote-orb-wrap');
        if (wrap && !wrap.contains(ev.target)) {
          setRemotePanelOpen(false);
        }
      });
    }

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
      pushActiveGameSnapshot('remote-enabled');
      renderRemoteStatusUi();
      if (global.RNApp && typeof global.RNApp.showToast === 'function') {
        global.RNApp.showToast('✅ تم السماح وتفعيل الريموت — يمكن للطالب التحكم الآن!', 'success');
      }
    });

    document.getElementById('games-remote-stop-btn')?.addEventListener('click', () => {
      if (!remote) return;
      remote.setEnabled(false);
      pushActiveGameSnapshot('remote-stopped');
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
    if (isRemoteStudentMode()) {
      const snap = global.AyatGamesRemote && global.AyatGamesRemote.getStatus().lastSnapshot;
      const targetKey = (snap && snap.activeGame === 'quran-train') ? 'quran-train' : 'car-letters';
      selectGame(targetKey, { fromRemote: _activeGameKey === targetKey });
      return;
    }
    closeGameToHub();
  }

  function disposeGamesSection() {
    closeGameToHub();
  }

  global.AyatGamesScreen = {
    refreshGamesSection,
    disposeGamesSection,
    closeGameToHub,
    selectGame,
    getActiveGameKey: () => _activeGameKey,
    isFullscreenOpen: () => Boolean(_activeGameKey)
  };
})(window);
