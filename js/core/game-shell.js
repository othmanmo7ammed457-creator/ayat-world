/* ==========================================================================
   الإطار الموحد للألعاب الـ 20 — شاشة شرح، مستوى صعوبة، تلاوة معزولة، وتقييم المعلم
   ========================================================================== */
(function (global) {
  'use strict';

  const _registry = {};
  let _activeHost = null;
  let _activeCleanup = null;
  let _currentGameId = 1;
  let _currentDifficulty = 'easy';
  let _sessionToken = 0;
  let _sessionTimers = [];

  function registerGame(id, moduleApi) {
    _registry[Number(id)] = moduleApi;
  }

  function clearSessionTimers() {
    while (_sessionTimers.length) {
      clearTimeout(_sessionTimers.pop());
    }
  }

  function destroyActiveGame() {
    _sessionToken += 1;
    clearSessionTimers();
    if (global.RNAudio) global.RNAudio.stopRecitation();
    if (_activeCleanup) {
      try { _activeCleanup(); } catch (_e) {}
      _activeCleanup = null;
    }
    if (_activeHost) {
      try { _activeHost.dispose(); } catch (_e) {}
      _activeHost = null;
    }
  }

  function setCompanionSpeech(text) {
    const el = document.getElementById('game-companion-speech');
    if (el) el.textContent = text;
  }

  function launchGame(gameId) {
    destroyActiveGame();
    _currentGameId = Number(gameId) || 1;
    const cat = (global.RNGameCatalog || []).find((g) => g.id === _currentGameId);
    const child = global.RNProfiles.getActiveChild();
    const hero = global.RNStorage.AVATARS[child.heroId] || global.RNStorage.AVATARS.noor;
    const st = global.RNStorage.getState();
    _currentDifficulty = st.teacherConfig.difficulty || st.settings.defaultDifficulty || 'easy';

    global.RNApp.showView('game');

    document.getElementById('game-title-heading').textContent = cat ? `${cat.id}. ${cat.title}` : `مغامرة #${_currentGameId}`;
    document.getElementById('game-world-badge').textContent = cat ? `العالم: ${cat.world}` : '';
    document.getElementById('game-diff-select').value = _currentDifficulty;

    const compImg = document.getElementById('game-companion-img');
    if (compImg) {
      compImg.src = hero.companionImg;
      compImg.alt = hero.companionName;
    }

    const qData = global.RNQuran.getTeacherSelectionAyahs(_currentDifficulty);
    document.getElementById('game-surah-label').textContent = `${qData.surah.name} — الآيات (${qData.ayahs[0]?.n || 1} إلى ${qData.ayahs[qData.ayahs.length - 1]?.n || 1})`;
    const previewAyah = qData.ayahs[0];
    document.getElementById('game-verse-preview').textContent = previewAyah ? previewAyah.t : 'اختر السورة من لوحة المعلم.';

    setCompanionSpeech(`أهلاً يا ${child.nickname}! ${cat ? cat.desc : 'هيا نبدأ المغامرة معاً.'}`);

    // تحديث شريط التلاوة المعزول
    const recStatus = document.getElementById('recitation-status');
    if (recStatus) recStatus.textContent = 'التلاوة متوقفة — المؤثرات التعليمية متاحة';

    // عرض نافذة التعليمات السريعة قبل بدء الجولة أو التشغيل المباشر حسب الاختيار
    renderDifficultyAndStart(_currentGameId, _currentDifficulty, qData, child, hero, cat);
  }

  function renderDifficultyAndStart(gameId, difficulty, qData, child, hero, cat) {
    const mod = _registry[gameId];
    const stageCanvas = document.getElementById('game-3d-canvas');
    const panelEl = document.getElementById('game-interaction-box');
    const progressEl = document.getElementById('game-hud-progress');
    const scoreEl = document.getElementById('game-hud-score');
    if (!panelEl) return;

    destroyActiveGame();

    if (scoreEl) scoreEl.textContent = 'النتيجة: 0%';
    if (progressEl) progressEl.textContent = `المرحلة 1`;

    // تطبيق خلفية عالم Gemini الشاملة خلف طبقة WebGL الشفافة لتكامل بصري تام
    const vp = stageCanvas ? stageCanvas.parentElement : null;
    const baseSceneOpts = Object.assign({ transparentBg: true }, mod && mod.sceneOptions ? mod.sceneOptions : {});
    const bgUrl = (mod && mod.sceneOptions && mod.sceneOptions.backdropImg) || (cat && cat.thumb) || 'assets/images/site-bg-pink.jpg';
    if (vp) {
      vp.style.backgroundImage = `url('${bgUrl}')`;
      vp.style.backgroundSize = 'cover';
      vp.style.backgroundPosition = 'center';
    }
    _activeHost = global.RNScene3D.createSceneHost(stageCanvas, baseSceneOpts);

    if (!mod) {
      panelEl.innerHTML = `<div class="teacher-notice">وحدة اللعبة رقم ${gameId} قيد التحميل...</div>`;
      return;
    }

    const startRound = () => {
      const roundToken = _sessionToken;
      const isAlive = () => roundToken === _sessionToken;
      const api = {
        host: _activeHost,
        panelEl,
        child,
        hero,
        cat,
        difficulty: _currentDifficulty,
        qData,
        isAlive,
        schedule: (fn, ms) => {
          const tid = setTimeout(() => {
            if (isAlive()) fn();
          }, ms);
          _sessionTimers.push(tid);
          return tid;
        },
        setProgress: (txt) => { if (isAlive() && progressEl) progressEl.textContent = txt; },
        setScore: (pct) => { if (isAlive() && scoreEl) scoreEl.textContent = `النتيجة: ${pct}%`; },
        setVerse: (surahTitle, verseText) => {
          if (!isAlive()) return;
          document.getElementById('game-surah-label').textContent = surahTitle;
          document.getElementById('game-verse-preview').textContent = verseText;
        },
        cheer: (msg) => {
          if (!isAlive()) return;
          global.RNAudio.playChime('good');
          const p = global.RNAudio.speakEncouragement(msg, false);
          setCompanionSpeech(msg || p);
        },
        gentleRetry: (msg) => {
          if (!isAlive()) return;
          global.RNAudio.playChime('soft');
          const p = msg || global.RNAudio.pickPhrase(true);
          setCompanionSpeech(p);
        },
        complete: (scorePct, customSummary) => {
          if (!isAlive()) return;
          global.RNAudio.playChime('win');
          if (_activeHost) _activeHost.burstStars();
          const finalMsg = global.RNAudio.speakEncouragement('ما شاء الله! أنهيت المغامرة بنجاح!', false);
          setCompanionSpeech(finalMsg);
          const stars = scorePct >= 85 ? 3 : scorePct >= 55 ? 2 : 1;
          const summary = global.RNProfiles.recordGameSession({
            gameId,
            difficulty: _currentDifficulty,
            surahNumber: qData.surah.number,
            ayahFrom: qData.ayahs[0]?.n || 1,
            ayahTo: qData.ayahs[qData.ayahs.length - 1]?.n || 1,
            scorePct,
            starsEarned: stars,
            verdict: 'activity'
          });
          global.RNApp.refreshTopBar();
          showCelebrationModal(cat, scorePct, stars, customSummary, summary);
        },
        onCleanup: (fn) => { _activeCleanup = fn; }
      };
      mod.start(api);
    };

    // شاشة الترحيب والشرح المبسط لكل لعبة مع بدء العالم ثلاثي الأبعاد حيّاً أمام الطفل
    if (mod.preview) {
      try { _activeCleanup = mod.preview(_activeHost, { child, hero, cat }); } catch (_e) {}
    }

    panelEl.innerHTML = `
      <div class="quran-verse-card" style="background:linear-gradient(135deg,#ECFEFF,#FFFBEB);border-color:#99F6E4;">
        <h3 style="margin:0 0 8px;color:#0F2942;font-weight:900;">${cat ? cat.title : 'مغامرة'}</h3>
        <p style="margin:0 0 12px;line-height:1.7;color:#334E68;font-size:0.96rem;">${cat ? cat.desc : ''}</p>
        <div style="font-size:0.86rem;font-weight:800;color:#0B7C7B;margin-bottom:14px;">
          المستوى الحالي: <strong>${_currentDifficulty === 'easy' ? 'سهل' : _currentDifficulty === 'medium' ? 'متوسط' : 'متقدم'}</strong> • المقطع: ${qData.surah.name}
        </div>
        <button id="game-intro-start-btn" class="btn-3d btn-lg btn-3d--green" style="width:100%;">
          ابدأ المغامرة الآن
        </button>
      </div>
    `;
    document.getElementById('game-intro-start-btn').addEventListener('click', () => {
      destroyActiveGame();
      if (vp) {
        vp.style.backgroundImage = `url('${bgUrl}')`;
        vp.style.backgroundSize = 'cover';
        vp.style.backgroundPosition = 'center';
      }
      _activeHost = global.RNScene3D.createSceneHost(stageCanvas, baseSceneOpts);
      startRound();
    });
  }

  function showCelebrationModal(cat, scorePct, stars, customSummary, summary) {
    const modal = document.getElementById('celebration-modal');
    if (!modal) return;
    document.getElementById('cel-title').textContent = `أحسنت! اكتملت مغامرة ${cat ? cat.title : ''}`;
    document.getElementById('cel-stars').innerHTML = '⭐'.repeat(stars);
    document.getElementById('cel-score-line').textContent = `نتيجتك في هذا المستوى: ${scorePct}% (+${stars} نجوم إضافية)`;
    document.getElementById('cel-rank-line').textContent = summary
      ? `مستواك الكلي الآن: ${summary.overallScorePct}% — ${summary.rank.title}`
      : '';
    document.getElementById('cel-detail').textContent = customSummary || 'استمر في المراجعة لفتح المزيد من الجزر والأوسمة!';
    const badgeImg = document.getElementById('cel-badge-img');
    if (badgeImg && summary) badgeImg.src = summary.rank.badgeImg;

    modal.classList.remove('hidden');
  }

  function submitTeacherVerdict(verdict) {
    const cat = (global.RNGameCatalog || []).find((g) => g.id === _currentGameId);
    const qData = global.RNQuran.getTeacherSelectionAyahs(_currentDifficulty);
    const isCorrect = verdict === 'correct';
    const starsEarned = isCorrect ? 3 : 1;
    const scorePct = isCorrect ? 100 : 70;

    const summary = global.RNProfiles.recordGameSession({
      gameId: _currentGameId,
      difficulty: _currentDifficulty,
      surahNumber: qData.surah.number,
      ayahFrom: qData.ayahs[0]?.n || 1,
      ayahTo: qData.ayahs[qData.ayahs.length - 1]?.n || 1,
      scorePct,
      starsEarned,
      verdict,
      markSurahMastered: isCorrect
    });
    global.RNApp.refreshTopBar();

    if (isCorrect) {
      global.RNAudio.playChime('win');
      if (_activeHost) _activeHost.burstStars();
      setCompanionSpeech('ما شاء الله! اعتمد المعلم إتقانك للتسميع وأُضيء عالمك بالنجوم!');
      showCelebrationModal(cat, scorePct, starsEarned, `سُجّل إتقان ${qData.surah.name} بتقييم المعلم المباشر.`, summary);
    } else {
      global.RNAudio.playChime('soft');
      setCompanionSpeech('لا بأس يا بطل! سنراجع هذا المقطع معاً بهدوء وتستمر نجومك محفوظة.');
      global.RNApp.showToast('تم حفظ المقطع في قائمة المراجعة وتُشجَّع المحاولة مرة أخرى.', 'info');
    }
  }

  function bindShellControls() {
    document.getElementById('game-retry-btn')?.addEventListener('click', () => launchGame(_currentGameId));
    document.getElementById('game-back-btn')?.addEventListener('click', () => {
      destroyActiveGame();
      if (global.RNChildHub && global.RNChildHub.openHub) global.RNChildHub.openHub();
      else {
        global.RNApp.showView('start');
        global.RNStartScreen.render();
      }
    });
    document.getElementById('game-diff-select')?.addEventListener('change', (e) => {
      _currentDifficulty = e.target.value;
      const st = global.RNStorage.getState();
      st.teacherConfig.difficulty = _currentDifficulty;
      global.RNStorage.saveState();
      launchGame(_currentGameId);
    });

    document.getElementById('recite-play-btn')?.addEventListener('click', () => {
      const qData = global.RNQuran.getTeacherSelectionAyahs(_currentDifficulty);
      const nums = qData.ayahs.map((a) => a.n);
      global.RNAudio.startRecitationQueue(qData.surah.number, nums.length ? nums : [1], updateReciteStatus);
    });
    document.getElementById('recite-pause-btn')?.addEventListener('click', () => global.RNAudio.togglePauseRecitation());
    document.getElementById('recite-replay-btn')?.addEventListener('click', () => global.RNAudio.replayRecitation());
    document.getElementById('recite-next-btn')?.addEventListener('click', () => global.RNAudio.nextRecitationSegment());
    document.getElementById('recite-local-file')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) global.RNAudio.loadLocalRecitationFile(f, updateReciteStatus);
    });

    document.getElementById('verdict-correct-btn')?.addEventListener('click', () => submitTeacherVerdict('correct'));
    document.getElementById('verdict-review-btn')?.addEventListener('click', () => submitTeacherVerdict('review'));

    document.getElementById('cel-retry-btn')?.addEventListener('click', () => {
      document.getElementById('celebration-modal').classList.add('hidden');
      launchGame(_currentGameId);
    });
    document.getElementById('cel-next-btn')?.addEventListener('click', () => {
      document.getElementById('celebration-modal').classList.add('hidden');
      const nextId = _currentGameId >= 20 ? 1 : _currentGameId + 1;
      launchGame(nextId);
    });
    document.getElementById('cel-hub-btn')?.addEventListener('click', () => {
      document.getElementById('celebration-modal').classList.add('hidden');
      destroyActiveGame();
      if (global.RNChildHub && global.RNChildHub.openHub) global.RNChildHub.openHub();
      else {
        global.RNApp.showView('start');
        global.RNStartScreen.render();
      }
    });
  }

  function updateReciteStatus(st) {
    const el = document.getElementById('recitation-status');
    if (!el) return;
    if (st.error) {
      el.textContent = st.error;
    } else if (st.playing) {
      el.textContent = `جاري تشغيل التلاوة (${(st.index || 0) + 1} / ${st.total || 1}) — المؤثرات الكرتونية متوقفة تلقائياً`;
    } else if (st.ended) {
      el.textContent = 'اكتمل تشغيل المقطع بنجاح.';
    } else {
      el.textContent = 'التلاوة متوقفة مؤقتاً.';
    }
  }

  global.RNGameShell = {
    registerGame,
    launchGame,
    destroyActiveGame,
    bindShellControls,
    submitTeacherVerdict
  };
})(window);
