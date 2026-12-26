/* ==========================================================================
   نظام ملفات الأطفال، المستويات، الإنجاز الكلي، وتتبع التحسن الشهري
   ========================================================================== */
(function (global) {
  'use strict';

  const RANKS = [
    { minScore: 0, minStars: 0, title: 'المستكشف الصغير', badgeImg: 'assets/images/badge-explorer.png' },
    { minScore: 25, minStars: 8, title: 'صديق القرآن', badgeImg: 'assets/images/badge-friend.png' },
    { minScore: 50, minStars: 18, title: 'بطل المراجعة', badgeImg: 'assets/images/badge-reviewer.png' },
    { minScore: 72, minStars: 32, title: 'نجم الاستمرار', badgeImg: 'assets/images/badge-star.png' },
    { minScore: 88, minStars: 50, title: 'بطل رحلة الإتقان', badgeImg: 'assets/images/badge-master.png' }
  ];

  const ARABIC_MONTHS = {
    '01': 'يناير', '02': 'فبراير', '03': 'مارس', '04': 'أبريل',
    '05': 'مايو', '06': 'يونيو', '07': 'يوليو', '08': 'أغسطس',
    '09': 'سبتمبر', '10': 'أكتوبر', '11': 'نوفمبر', '12': 'ديسمبر'
  };

  function formatMonthArabic(monthKey) {
    const parts = String(monthKey || '').split('-');
    if (parts.length !== 2) return monthKey;
    return `${ARABIC_MONTHS[parts[1]] || parts[1]} ${parts[0]}`;
  }

  function getActiveChild() {
    const st = global.RNStorage.getState();
    return st.children.find((c) => c.id === st.activeChildId) || st.children[0];
  }

  function setActiveChild(childId) {
    const st = global.RNStorage.getState();
    if (st.children.some((c) => c.id === childId)) {
      st.activeChildId = childId;
      global.RNStorage.saveState();
    }
    return getActiveChild();
  }

  function addChild(nickname, heroId) {
    const st = global.RNStorage.getState();
    const cleanName = String(nickname || '').trim().slice(0, 40) || 'بطل جديد';
    const validHero = global.RNStorage.AVATARS[heroId] ? heroId : 'noor';
    const child = {
      id: 'child-' + Date.now() + '-' + Math.floor(Math.random() * 999),
      nickname: cleanName,
      heroId: validHero,
      stars: 0,
      workingSurahs: [1],
      masteredSurahs: [],
      reviewQueue: [],
      achievements: [{ id: 'ach-' + Date.now(), title: 'انطلاق المغامرة في ayat-world', dateISO: new Date().toISOString() }],
      gameScores: {},
      sessions: [],
      lastActivityISO: new Date().toISOString()
    };
    st.children.push(child);
    st.activeChildId = child.id;
    global.RNStorage.saveState();
    return child;
  }

  function updateChild(childId, nickname, heroId) {
    const st = global.RNStorage.getState();
    const c = st.children.find((x) => x.id === childId);
    if (!c) return null;
    if (nickname && String(nickname).trim()) c.nickname = String(nickname).trim().slice(0, 40);
    if (heroId && global.RNStorage.AVATARS[heroId]) c.heroId = heroId;
    global.RNStorage.saveState();
    return c;
  }

  function deleteChild(childId) {
    const st = global.RNStorage.getState();
    if (st.children.length <= 1) return false;
    st.children = st.children.filter((x) => x.id !== childId);
    if (!st.children.some((x) => x.id === st.activeChildId)) {
      st.activeChildId = st.children[0].id;
    }
    global.RNStorage.saveState();
    return true;
  }

  function getMonthlyBreakdown(child) {
    const byMonth = {};
    (child.sessions || []).forEach((s) => {
      const mk = s.monthKey || global.RNStorage.getMonthKey(s.dateISO);
      if (!byMonth[mk]) {
        byMonth[mk] = { monthKey: mk, label: formatMonthArabic(mk), totalScore: 0, count: 0, stars: 0, correctCount: 0, reviewCount: 0 };
      }
      byMonth[mk].totalScore += Number(s.scorePct) || 0;
      byMonth[mk].count += 1;
      byMonth[mk].stars += Number(s.starsEarned) || 0;
      if (s.verdict === 'correct') byMonth[mk].correctCount += 1;
      if (s.verdict === 'review') byMonth[mk].reviewCount += 1;
    });
    const list = Object.values(byMonth).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    return list.map((m) => ({
      monthKey: m.monthKey,
      label: m.label,
      avgScore: m.count ? Math.round(m.totalScore / m.count) : 0,
      count: m.count,
      stars: m.stars,
      correctCount: m.correctCount,
      reviewCount: m.reviewCount
    }));
  }

  function getMonthlyTrend(child) {
    const months = getMonthlyBreakdown(child);
    if (!months.length) {
      return {
        months: [],
        status: 'first',
        deltaPct: 0,
        badgeClass: 'trend-flat',
        summaryText: 'جاهز لبدء التسجيل هذا الشهر'
      };
    }
    if (months.length === 1) {
      return {
        months,
        status: 'first',
        deltaPct: 0,
        badgeClass: 'trend-flat',
        summaryText: `بداية طيبة (${months[0].avgScore}% في ${months[0].label})`
      };
    }
    const curr = months[months.length - 1];
    const prev = months[months.length - 2];
    const delta = curr.avgScore - prev.avgScore;
    if (delta >= 3) {
      return {
        months,
        status: 'up',
        deltaPct: delta,
        badgeClass: 'trend-up',
        summaryText: `ارتفع المستوى (+${delta}% مقارنة بالشهر الماضي)`
      };
    }
    if (delta <= -3) {
      return {
        months,
        status: 'down',
        deltaPct: delta,
        badgeClass: 'trend-down',
        summaryText: `انخفاض بسيط (${delta}% مقارنة بالشهر الماضي) — يحتاج لمراجعة`
      };
    }
    return {
      months,
      status: 'flat',
      deltaPct: delta,
      badgeClass: 'trend-flat',
      summaryText: `مستوى مستقر (${curr.avgScore}% في ${curr.label})`
    };
  }

  function getChildSummary(child) {
    const catLen = (global.RNGameCatalog || []).length;
    const scores = Object.values(child.gameScores || {});
    const completedGamesCount = catLen ? scores.filter((s) => (s.stars || 0) >= 1).length : 0;
    const sessions = child.sessions || [];
    const avgSessionPct = sessions.length
      ? Math.round(sessions.reduce((acc, s) => acc + (Number(s.scorePct) || 0), 0) / sessions.length)
      : 0;
    const avgGamePct = scores.length
      ? Math.round(scores.reduce((acc, s) => acc + (s.bestPct || 0), 0) / scores.length)
      : avgSessionPct;
    const masteryBonus = Math.min(20, (child.masteredSurahs || []).length * 3);
    const completionPct = catLen ? Math.round((completedGamesCount / catLen) * 100) : 0;
    const overallScorePct = catLen
      ? Math.min(100, Math.round(avgGamePct * 0.65 + completionPct * 0.25 + masteryBonus * 0.5))
      : Math.min(100, Math.round(avgSessionPct * 0.8 + masteryBonus));

    let rank = RANKS[0];
    for (const r of RANKS) {
      if (overallScorePct >= r.minScore || (child.stars || 0) >= r.minStars) {
        rank = r;
      }
    }
    const nextRank = RANKS.find((r) => r.minStars > rank.minStars) || null;
    const hero = global.RNStorage.AVATARS[child.heroId] || global.RNStorage.AVATARS.noor;
    const trend = getMonthlyTrend(child);

    return {
      hero,
      completedGamesCount,
      avgGamePct,
      completionPct,
      overallScorePct,
      rank,
      nextRank,
      trend
    };
  }

  // تسجيل نتيجة نشاط أو تقييم معلم مع ضمان عدم سحب أي نجوم مكتسبة سابقاً
  function recordGameSession(params) {
    const child = params.childId
      ? global.RNStorage.getState().children.find((c) => c.id === params.childId)
      : getActiveChild();
    if (!child) return null;

    const nowISO = new Date().toISOString();
    const monthKey = global.RNStorage.getMonthKey(nowISO);
    const scorePct = Math.max(0, Math.min(100, Math.round(Number(params.scorePct) || 0)));
    const earnedStars = params.starsEarned != null
      ? Math.max(0, Number(params.starsEarned) || 0)
      : (scorePct >= 85 ? 3 : scorePct >= 60 ? 2 : 1);

    child.stars = (child.stars || 0) + earnedStars;
    child.lastActivityISO = nowISO;

    const gid = String(params.gameId || 0);
    let prev = { bestPct: 0, stars: 0, plays: 0, lastScore: 0, lastDate: nowISO };
    if (Number(params.gameId) > 0) {
      prev = child.gameScores[gid] || prev;
      child.gameScores[gid] = {
        bestPct: Math.max(prev.bestPct, scorePct),
        stars: Math.max(prev.stars, earnedStars),
        plays: prev.plays + 1,
        lastScore: scorePct,
        lastDate: nowISO
      };
    }

    const surahNum = Number(params.surahNumber) || 1;
    if (!child.workingSurahs.includes(surahNum)) {
      child.workingSurahs.push(surahNum);
    }

    if (params.verdict === 'correct' && params.markSurahMastered) {
      if (!child.masteredSurahs.includes(surahNum)) {
        child.masteredSurahs.push(surahNum);
        const sMeta = global.RNQuran ? global.RNQuran.getSurahMeta(surahNum) : null;
        child.achievements.unshift({
          id: 'ach-' + Date.now(),
          title: `إتقان ${sMeta ? sMeta.name : 'سورة ' + surahNum} بتقييم المعلم`,
          dateISO: nowISO
        });
      }
      child.reviewQueue = (child.reviewQueue || []).filter((r) => Number(r.surahNumber) !== surahNum);
    } else if (params.verdict === 'review') {
      const sMeta = global.RNQuran ? global.RNQuran.getSurahMeta(surahNum) : null;
      child.reviewQueue = (child.reviewQueue || []).filter((r) => Number(r.surahNumber) !== surahNum);
      child.reviewQueue.unshift({
        surahNumber: surahNum,
        surahName: sMeta ? sMeta.name : `سورة ${surahNum}`,
        ayahFrom: Number(params.ayahFrom) || 1,
        ayahTo: Number(params.ayahTo) || 1,
        note: params.notes || 'مقطع للمراجعة الهادئة',
        dateISO: nowISO
      });
    }

    child.sessions.push({
      id: 'sess-' + Date.now(),
      dateISO: nowISO,
      monthKey,
      gameId: Number(params.gameId),
      difficulty: params.difficulty || 'easy',
      surahNumber: surahNum,
      ayahFrom: Number(params.ayahFrom) || 1,
      ayahTo: Number(params.ayahTo) || 1,
      scorePct,
      starsEarned: earnedStars,
      verdict: params.verdict || 'activity',
      notes: params.notes || ''
    });

    // تشجيع تلقائي عند إكمال لعبة جديدة أول مرة
    if (Number(params.gameId) > 0 && prev.plays === 0) {
      const cat = global.RNGameCatalog ? global.RNGameCatalog.find((g) => g.id === Number(params.gameId)) : null;
      if (cat) {
        child.achievements.unshift({
          id: 'ach-g-' + Date.now(),
          title: `فتح عالم: ${cat.title}`,
          dateISO: nowISO
        });
      }
    }

    global.RNStorage.saveState();
    return getChildSummary(child);
  }

  global.RNProfiles = {
    RANKS,
    getActiveChild,
    setActiveChild,
    addChild,
    updateChild,
    deleteChild,
    getMonthlyBreakdown,
    getMonthlyTrend,
    getChildSummary,
    recordGameSession
  };
})(window);
