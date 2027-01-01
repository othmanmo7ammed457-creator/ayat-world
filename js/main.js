/* ==========================================================================
   نقطة تشغيل المنصة وتنسيق الشاشات وإعدادات الصوت والأداء
   ========================================================================== */
(function (global) {
  'use strict';

  let _toastTimer = 0;

  function isRemoteStudentMode() {
    return Boolean(
      (global.AyatGamesRemote && global.AyatGamesRemote.isStudentMode())
      || (global.AyatAuthGate && typeof global.AyatAuthGate.isGamesRemoteMode === 'function' && global.AyatAuthGate.isGamesRemoteMode())
    );
  }

  function showView(viewName) {
    const targetView = isRemoteStudentMode() ? 'games' : viewName;
    ['start', 'game', 'games', 'teacher', 'whiteboard', 'library', 'ceremony'].forEach((name) => {
      const el = document.getElementById(`screen-${name}`);
      if (el) el.classList.toggle('hidden', name !== targetView);
    });
    document.body.classList.toggle('ayat-hide-wa-float', targetView !== 'start');
    if (targetView !== 'games') {
      document.body.classList.remove('ayat-game-fullscreen');
      if (global.AyatGamesScreen && typeof global.AyatGamesScreen.disposeGamesSection === 'function') {
        global.AyatGamesScreen.disposeGamesSection();
      }
    }
    if (targetView !== 'start' && global.RNStartScreen && typeof global.RNStartScreen.disposeStartScene === 'function') {
      global.RNStartScreen.disposeStartScene();
    }
    if (targetView !== 'whiteboard' && global.WBRewards) {
      global.WBRewards.stopButterflies();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function refreshTopBar() {
    const child = global.RNProfiles.getActiveChild();
    const sum = global.RNProfiles.getChildSummary(child);
    const avEl = document.getElementById('nav-active-avatar');
    const nameEl = document.getElementById('nav-active-name');
    const starEl = document.getElementById('nav-active-stars');
    if (avEl) avEl.src = sum.hero.avatarImg;
    if (nameEl) nameEl.textContent = child.nickname;
    if (starEl) starEl.textContent = `${child.stars}`;

    const st = global.RNStorage.getState();
    document.body.classList.toggle('low-spec-mode', Boolean(st.settings.lowSpecMode));
    const soundBtn = document.getElementById('nav-sound-toggle');
    if (soundBtn) soundBtn.textContent = st.settings.soundEnabled ? '🔊 الصوت: مفعل' : '🔇 الصوت: مكتوم';
  }

  function showToast(msg, kind) {
    const el = document.getElementById('rn-toast');
    if (!el) return;
    el.textContent = msg;
    el.style.background = kind === 'warn' ? '#B45309' : kind === 'success' ? '#0B7C7B' : '#0F2942';
    el.classList.remove('hidden');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => el.classList.add('hidden'), 3600);
  }

  function bindGlobalUi() {
    document.getElementById('nav-home-btn')?.addEventListener('click', () => {
      global.RNGameShell.destroyActiveGame();
      showView('start');
      global.RNStartScreen.render();
    });

    document.getElementById('nav-teacher-btn')?.addEventListener('click', () => global.RNTeacherPanel.openTeacherPanel());
    document.getElementById('nav-whiteboard-btn')?.addEventListener('click', () => global.RNWhiteboard.openWhiteboard());
    document.getElementById('nav-games-btn')?.addEventListener('click', () => {
      global.RNGameShell.destroyActiveGame();
      showView('games');
      if (global.AyatGamesScreen && typeof global.AyatGamesScreen.refreshGamesSection === 'function') {
        global.AyatGamesScreen.refreshGamesSection();
      }
    });
    document.getElementById('nav-library-btn')?.addEventListener('click', () => {
      global.RNGameShell.destroyActiveGame();
      showView('library');
      if (global.AyatLibraryScreen && typeof global.AyatLibraryScreen.refreshLibrary === 'function') {
        global.AyatLibraryScreen.refreshLibrary();
      }
    });
    document.getElementById('nav-ceremony-btn')?.addEventListener('click', () => {
      global.RNGameShell.destroyActiveGame();
      showView('ceremony');
      if (global.AyatCeremonyScreen && typeof global.AyatCeremonyScreen.refreshCeremony === 'function') {
        global.AyatCeremonyScreen.refreshCeremony();
      }
    });
    document.getElementById('tp-open-whiteboard-btn')?.addEventListener('click', () => global.RNWhiteboard.openWhiteboard());
    document.getElementById('btn-open-teacher')?.addEventListener('click', () => global.RNTeacherPanel.openTeacherPanel());
    document.getElementById('btn-view-progress')?.addEventListener('click', () => global.RNTeacherPanel.openTeacherPanel());

    document.getElementById('nav-sound-toggle')?.addEventListener('click', () => {
      const st = global.RNStorage.getState();
      st.settings.soundEnabled = !st.settings.soundEnabled;
      global.RNStorage.saveState();
      refreshTopBar();
      if (global.RNAudio && typeof global.RNAudio.unlockAudio === 'function') global.RNAudio.unlockAudio();
      if (st.settings.soundEnabled) global.RNAudio.playChime('good');
      global.dispatchEvent(new CustomEvent('ayat:sound-changed', { detail: { enabled: st.settings.soundEnabled } }));
    });

    // نافذة إعدادات الصوت والأداء
    document.getElementById('btn-open-settings')?.addEventListener('click', () => {
      const st = global.RNStorage.getState();
      document.getElementById('set-sound-chk').checked = Boolean(st.settings.soundEnabled);
      document.getElementById('set-speech-chk').checked = Boolean(st.settings.encouragementSpeech);
      document.getElementById('set-lowspec-chk').checked = Boolean(st.settings.lowSpecMode);
      document.getElementById('set-vol-range').value = String(st.settings.volume ?? 0.8);
      document.getElementById('set-diff-select').value = st.settings.defaultDifficulty || 'easy';
      document.getElementById('settings-modal').classList.remove('hidden');
    });

    document.getElementById('settings-save-btn')?.addEventListener('click', () => {
      const st = global.RNStorage.getState();
      st.settings.soundEnabled = document.getElementById('set-sound-chk').checked;
      st.settings.encouragementSpeech = document.getElementById('set-speech-chk').checked;
      st.settings.lowSpecMode = document.getElementById('set-lowspec-chk').checked;
      st.settings.volume = Number(document.getElementById('set-vol-range').value);
      st.settings.defaultDifficulty = document.getElementById('set-diff-select').value;
      st.teacherConfig.difficulty = st.settings.defaultDifficulty;
      global.RNStorage.saveState();
      refreshTopBar();
      if (global.RNAudio && typeof global.RNAudio.unlockAudio === 'function') global.RNAudio.unlockAudio();
      global.dispatchEvent(new CustomEvent('ayat:sound-changed', { detail: { enabled: st.settings.soundEnabled } }));
      document.getElementById('settings-modal').classList.add('hidden');
      showToast('تم حفظ إعدادات الصوت والأداء.', 'success');
    });
    document.getElementById('settings-close-btn')?.addEventListener('click', () => {
      document.getElementById('settings-modal').classList.add('hidden');
    });

    // نافذة إضافة طفل سريع من شاشة البداية
    document.getElementById('btn-quick-add-child')?.addEventListener('click', () => {
      document.getElementById('add-child-modal').classList.remove('hidden');
    });
    document.getElementById('add-child-cancel')?.addEventListener('click', () => {
      document.getElementById('add-child-modal').classList.add('hidden');
    });
    document.querySelectorAll('.avatar-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.avatar-choice').forEach((x) => x.classList.remove('is-selected'));
        btn.classList.add('is-selected');
      });
    });
    document.getElementById('add-child-confirm')?.addEventListener('click', () => {
      const nick = document.getElementById('quick-child-nickname').value;
      const sel = document.querySelector('.avatar-choice.is-selected');
      const heroId = sel ? sel.getAttribute('data-hero') : 'noor';
      global.RNProfiles.addChild(nick, heroId);
      document.getElementById('quick-child-nickname').value = '';
      document.getElementById('add-child-modal').classList.add('hidden');
      refreshTopBar();
      global.RNStartScreen.render();
      showToast('تم إنشاء ملف الطفل المستقل بنجاح!', 'success');
    });
  }

  async function loadLocalSpritesIfNeeded() {
    if (window.location.protocol !== 'file:' || global.RN_SPRITES_DATA_URI) return;
    await new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'data/sprites-bundle.js';
      s.onload = resolve;
      s.onerror = resolve;
      document.head.appendChild(s);
    });
  }

  function syncNavAccessUi() {
    if (isRemoteStudentMode()) {
      document.body.classList.add('is-student-remote-mode');
      const userPill = document.getElementById('nav-user-pill');
      const logoutBtn = document.getElementById('nav-logout-btn');
      const wbBar = document.getElementById('wb-owner-bar');
      if (userPill) {
        userPill.textContent = '📡 وضع تحكم الطالب عن بُعد';
        userPill.classList.remove('hidden');
      }
      if (logoutBtn) logoutBtn.classList.add('hidden');
      if (wbBar) wbBar.classList.add('hidden');
      return;
    }
    if (!global.AyatAuthGate) return;
    global.AyatAuthGate.applyProtectionLocks();
    const owner = global.AyatAuthGate.isOwner();
    const u = global.AyatAuthGate.getCurrentUserSync();
    const userPill = document.getElementById('nav-user-pill');
    const logoutBtn = document.getElementById('nav-logout-btn');
    if (userPill) {
      if (u) {
        userPill.textContent = owner
          ? ('👑 ' + (u.name || 'المالكة'))
          : ('🔒 ' + (u.name || u.email) + (u.daysLeft != null ? (' · ' + u.daysLeft + ' يوم') : ''));
        userPill.classList.remove('hidden');
      } else {
        userPill.classList.add('hidden');
      }
    }
    if (logoutBtn) logoutBtn.classList.toggle('hidden', !u);
    const wbBar = document.getElementById('wb-owner-bar');
    if (wbBar) wbBar.classList.toggle('hidden', !owner);
    if (global.RNWhiteboard && typeof global.RNWhiteboard.syncPermissions === 'function') {
      global.RNWhiteboard.syncPermissions();
    }
    const libScreen = document.getElementById('screen-library');
    if (libScreen && !libScreen.classList.contains('hidden') && global.AyatLibraryScreen && typeof global.AyatLibraryScreen.refreshLibrary === 'function') {
      global.AyatLibraryScreen.refreshLibrary();
    }
  }

  async function boot() {
    if ('serviceWorker' in navigator && window.location && /^https?:$/i.test(window.location.protocol)) {
      navigator.serviceWorker.register('sw.js?v=20270101k').catch(() => {});
    }
    await global.RNStorage.initStorage();
    // Kick off Quran JSON & PDF engine pre-warming asynchronously without blocking initial navigation!
    if (global.RNQuran && typeof global.RNQuran.initQuranLibrary === 'function') {
      global.RNQuran.initQuranLibrary().catch(() => {});
    }
    loadLocalSpritesIfNeeded().catch(() => {});

    bindGlobalUi();
    document.getElementById('nav-reciters-btn')?.addEventListener('click', () => {
      if (global.AyatReciters && typeof global.AyatReciters.openModal === 'function') {
        global.AyatReciters.openModal();
      }
    });
    document.getElementById('nav-logout-btn')?.addEventListener('click', () => {
      if (global.AyatAuthGate) {
        global.AyatAuthGate.logout();
        global.location.reload();
      }
    });
    global.RNTeacherPanel.bindEvents();
    global.RNGameShell.bindShellControls();
    refreshTopBar();
    if (isRemoteStudentMode()) {
      document.body.classList.add('is-student-remote-mode');
      showView('games');
      if (global.AyatGamesScreen && typeof global.AyatGamesScreen.refreshGamesSection === 'function') {
        global.AyatGamesScreen.refreshGamesSection();
      }
    } else {
      showView('start');
      global.RNStartScreen.render();
    }

    const warmBackgroundCaches = () => {
      if (global.AyatPdfHd && typeof global.AyatPdfHd.ensurePdfJs === 'function') {
        global.AyatPdfHd.ensurePdfJs().catch(() => {});
      }
      if (global.AyatDigitalLibrary && typeof global.AyatDigitalLibrary.prefetchPublishedBooksIdle === 'function') {
        global.AyatDigitalLibrary.prefetchPublishedBooksIdle().catch(() => {});
      }
    };

    if (global.AyatAuthGate && typeof global.AyatAuthGate.requireAuth === 'function') {
      if (global.AyatAuthGate.getCurrentUserSync && global.AyatAuthGate.getCurrentUserSync()) {
        syncNavAccessUi();
      }
      await global.AyatAuthGate.requireAuth({
        page: 'main',
        onReady: () => {
          syncNavAccessUi();
          refreshTopBar();
          setTimeout(warmBackgroundCaches, 250);
          if (isRemoteStudentMode()) {
            showView('games');
            if (global.AyatGamesScreen && typeof global.AyatGamesScreen.refreshGamesSection === 'function') {
              global.AyatGamesScreen.refreshGamesSection();
            }
            return;
          }
          global.RNStartScreen.render();
          try {
            const sp = new URLSearchParams(global.location ? global.location.search : '');
            if (sp.get('ceremony') && global.AyatCeremonyScreen && typeof global.AyatCeremonyScreen.refreshCeremony === 'function') {
              showView('ceremony');
              global.AyatCeremonyScreen.refreshCeremony();
            }
          } catch (_e) {}
        }
      });
    } else {
      syncNavAccessUi();
      setTimeout(warmBackgroundCaches, 250);
    }
  }

  global.RNApp = {
    boot,
    showView,
    refreshTopBar,
    showToast
  };

  window.addEventListener('DOMContentLoaded', boot);
})(window);
