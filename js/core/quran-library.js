/* ==========================================================================
   مكتبة القرآن الكريم الموثوقة (114 سورة بالرسم العثماني)
   بدون تأليف أو تعديل حرف واحد — مع قابلية استيراد قاعدة بيانات مراجعة
   ========================================================================== */
(function (global) {
  'use strict';

  let _surahs = [];
  let _meta = (global.RN_SURAHS_META_BUNDLE && Array.isArray(global.RN_SURAHS_META_BUNDLE.surahs))
    ? global.RN_SURAHS_META_BUNDLE.surahs
    : [];
  let _sourceLabel = 'لم يتم التحميل بعد';
  let _loaded = false;
  let _initPromise = null;

  function validateDataset(data) {
    if (!data || !Array.isArray(data.surahs) || data.surahs.length !== 114) {
      throw new Error('صيغة ملف القرآن غير مكتملة (يجب أن يحتوي على 114 سورة).');
    }
    const clean = [];
    const meta = [];
    data.surahs.forEach((s) => {
      if (!s || !Array.isArray(s.ayahs) || !s.ayahs.length) {
        throw new Error('بيانات آيات غير صالحة في السورة رقم ' + (s && s.number));
      }
      const ayahs = s.ayahs.map((a) => ({
        n: Number(a.n || a.numberInSurah),
        t: String(a.t || a.text || '').replace(/^\uFEFF/, ''),
        j: Number(a.j || a.juz || 1),
        p: Number(a.p || a.page || 1)
      }));
      clean.push({ number: Number(s.number), name: String(s.name), ayahs });
      meta.push({
        number: Number(s.number),
        name: String(s.name),
        shortName: String(s.name).replace(/^سُورَةُ\s+/, '').trim(),
        revelationType: s.revelationType === 'Meccan' || s.revelationType === 'مكية' ? 'مكية' : 'مدنية',
        ayahCount: ayahs.length
      });
    });
    return { surahs: clean, meta, source: data.source || 'قاعدة بيانات قرآنية مستوردة ومراجعة' };
  }

  async function initQuranLibrary() {
    if (_loaded) return true;
    if (_initPromise) return _initPromise;
    _initPromise = (async () => {
      const isFileProto = Boolean(global.location && global.location.protocol === 'file:');
      if (!isFileProto) {
        try {
          const [metaRes, qRes] = await Promise.all([
            fetch('data/surahs-meta.json'),
            fetch('data/quran-uthmani.json')
          ]);
          if (qRes.ok) {
            const qData = await qRes.json();
            const checked = validateDataset(qData);
            _surahs = checked.surahs;
            _meta = checked.meta;
            _sourceLabel = checked.source;
            if (metaRes.ok) {
              const mData = await metaRes.json();
              if (mData && Array.isArray(mData.surahs) && mData.surahs.length === 114) {
                _meta = mData.surahs;
              }
            }
            _loaded = true;
            return true;
          }
        } catch (_fetchErr) {
          // المتصفحات المحلية تحت بروتوكول file:// قد تمنع fetch؛ نحمّل الحزمة المضمنة ديناميكياً دون إبطاء الويب
        }
      }

      if (!global.RN_QURAN_UTHMANI_BUNDLE) {
        await new Promise((resolve) => {
          const s = document.createElement('script');
          s.src = 'data/quran-uthmani.js';
          s.onload = resolve;
          s.onerror = resolve;
          document.head.appendChild(s);
        });
      }

      if (global.RN_QURAN_UTHMANI_BUNDLE) {
        const checked = validateDataset(global.RN_QURAN_UTHMANI_BUNDLE);
        _surahs = checked.surahs;
        _meta = checked.meta;
        _sourceLabel = checked.source;
        if (global.RN_SURAHS_META_BUNDLE && Array.isArray(global.RN_SURAHS_META_BUNDLE.surahs)) {
          _meta = global.RN_SURAHS_META_BUNDLE.surahs;
        }
        _loaded = true;
        return true;
      }
      return false;
    })().finally(() => {
      _initPromise = null;
    });
    return _initPromise;
  }

  function importVerifiedJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    const checked = validateDataset(parsed);
    _surahs = checked.surahs;
    _meta = checked.meta;
    _sourceLabel = checked.source;
    _loaded = true;
    return { surahs: _surahs.length, source: _sourceLabel };
  }

  function isLoaded() { return _loaded; }
  function getSourceLabel() { return _sourceLabel; }
  function getAllMeta() { return _meta; }
  function getSurahMeta(num) { return _meta.find((s) => s.number === Number(num)) || null; }
  function getSurah(num) { return _surahs.find((s) => s.number === Number(num)) || null; }

  function getAyahRange(surahNum, fromAyah, toAyah) {
    const s = getSurah(surahNum);
    if (!s) return [];
    const maxN = s.ayahs.length;
    const f = Math.max(1, Math.min(maxN, Number(fromAyah) || 1));
    const t = Math.max(f, Math.min(maxN, Number(toAyah) || maxN));
    return s.ayahs.slice(f - 1, t);
  }

  function getTeacherSelectionAyahs(difficulty) {
    const st = global.RNStorage.getState();
    const cfg = st.teacherConfig || { selectedSurah: 1, ayahFrom: 1, ayahTo: 7, reviewMode: 'range' };
    let surahNum = Number(cfg.selectedSurah) || 1;
    if (cfg.reviewMode === 'random' && _surahs.length) {
      // تفضيل قصار السور للمستوى السهل عند المراجعة العشوائية
      const pool = difficulty === 'easy'
        ? _surahs.filter((s) => s.number >= 78 && s.ayahs.length <= 20)
        : _surahs;
      const pick = pool[Math.floor(Math.random() * pool.length)] || _surahs[0];
      surahNum = pick.number;
    }
    const s = getSurah(surahNum);
    if (!s) return { surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ' }, ayahs: [] };
    let ayahs;
    if (cfg.reviewMode === 'full' || cfg.reviewMode === 'random') {
      ayahs = s.ayahs.slice();
    } else {
      ayahs = getAyahRange(surahNum, cfg.ayahFrom, cfg.ayahTo);
    }
    return { surah: s, meta: getSurahMeta(surahNum), ayahs };
  }

  // توليد اختيارات مقارنة موثوقة دائماً من آيات حقيقية غير محرفة نهائياً
  function getDistractorAyahs(excludeSurah, excludeAyahN, count) {
    const out = [];
    const seen = new Set([`${excludeSurah}:${excludeAyahN}`]);
    const pool = _surahs.length ? _surahs : [];
    if (!pool.length) return out;
    let guard = 0;
    while (out.length < count && guard < 120) {
      guard += 1;
      const s = pool[Math.floor(Math.random() * pool.length)];
      const a = s.ayahs[Math.floor(Math.random() * s.ayahs.length)];
      const key = `${s.number}:${a.n}`;
      if (!seen.has(key) && a.t.length >= 8) {
        seen.add(key);
        out.push({ surahNumber: s.number, surahName: s.name, n: a.n, t: a.t });
      }
    }
    return out;
  }

  function getDistractorSurahs(excludeNumber, count) {
    const out = [];
    const seen = new Set([Number(excludeNumber)]);
    let guard = 0;
    while (out.length < count && guard < 200 && _meta.length) {
      guard += 1;
      const m = _meta[Math.floor(Math.random() * _meta.length)];
      if (!seen.has(m.number)) {
        seen.add(m.number);
        out.push(m);
      }
    }
    return out;
  }

  // رابط تلاوة اختياري وموثق من شبكة القرآن العالمية عند توفر الإنترنت فقط (ولا يُستخدم أبداً بديلاً اصطناعياً)
  function getTrustedAudioUrl(surahNumber, ayahNumber) {
    const st = global.RNStorage.getState();
    const customUrl = st.teacherConfig && st.teacherConfig.reciterUrl ? st.teacherConfig.reciterUrl.trim() : '';
    if (customUrl) return customUrl;
    if (global.AyatReciters && typeof global.AyatReciters.buildAyahAudioUrl === 'function') {
      return global.AyatReciters.buildAyahAudioUrl(global.AyatReciters.getActiveAyahEdition(), surahNumber, ayahNumber);
    }
    const s = String(surahNumber).padStart(3, '0');
    const a = String(ayahNumber).padStart(3, '0');
    return `https://everyayah.com/data/Alafasy_128kbps/${s}${a}.mp3`;
  }

  global.RNQuran = {
    initQuranLibrary,
    importVerifiedJson,
    isLoaded,
    getSourceLabel,
    getAllMeta,
    getSurahMeta,
    getSurah,
    getAyahRange,
    getTeacherSelectionAyahs,
    getDistractorAyahs,
    getDistractorSurahs,
    getTrustedAudioUrl
  };
})(window);
