/* ==========================================================================
   أدوات بناء التحديات من النص القرآني الموثوق فقط — دون تأليف أو تحريف
   ========================================================================== */
(function (global) {
  'use strict';

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function stepCountFor(difficulty) {
    return difficulty === 'hard' ? 5 : difficulty === 'medium' ? 4 : 3;
  }

  function buildConsecutiveSteps(qData, difficulty) {
    const count = stepCountFor(difficulty);
    const all = (qData && qData.ayahs && qData.ayahs.length) ? qData.ayahs : global.RNQuran.getAyahRange(1, 1, 7);
    const picks = [];
    for (let i = 0; i < count; i++) {
      picks.push(all[i % all.length]);
    }
    return picks;
  }

  function buildAyahChoices(correctAyah, surahNumber, totalOpts) {
    const needed = Math.max(2, (totalOpts || 3) - 1);
    const dist = global.RNQuran.getDistractorAyahs(surahNumber, correctAyah.n, needed);
    const opts = [{ label: `${correctAyah.t} ﴿${correctAyah.n}﴾`, ok: true }].concat(
      dist.map((d) => ({ label: `${d.t} (${d.surahName.replace(/^سُورَةُ\s+/, '')})`, ok: false }))
    );
    return shuffle(opts);
  }

  function buildSurahChoices(correctMeta, totalOpts) {
    const needed = Math.max(2, (totalOpts || 3) - 1);
    const dist = global.RNQuran.getDistractorSurahs(correctMeta.number, needed);
    const opts = [{ label: `${correctMeta.name} — (${correctMeta.ayahCount} آية • ${correctMeta.revelationType})`, ok: true }].concat(
      dist.map((m) => ({ label: `${m.name} — (${m.ayahCount} آية • ${m.revelationType})`, ok: false }))
    );
    return shuffle(opts);
  }

  function buildOrderWords(ayahObj, maxWords) {
    const rawWords = String(ayahObj.t || '').trim().split(/\s+/).filter(Boolean);
    const sliceLen = Math.min(rawWords.length, maxWords || rawWords.length);
    return rawWords.slice(0, sliceLen);
  }

  global.RNChallenge = {
    shuffle,
    stepCountFor,
    buildConsecutiveSteps,
    buildAyahChoices,
    buildSurahChoices,
    buildOrderWords
  };
})(window);
