/* ==========================================================================
   إدارة التخزين المحلي (IndexedDB + LocalStorage Mirror) والنسخ الاحتياطي JSON
   مع التزام الخصوصية الكاملة وعدم حفظ أي بيانات شخصية حساسة للأطفال
   ========================================================================== */
(function (global) {
  'use strict';

  const LS_KEY = 'ayat_world_state_v1';
  const LEGACY_LS_KEY = 'rehlat_noor_state_v1';
  const DB_NAME = 'ayat_world_db';
  const STORE_NAME = 'app_state';
  const RECORD_KEY = 'main_state';

  const DEFAULT_AVATARS = {
    noor: {
      id: 'noor',
      label: 'نور',
      avatarImg: 'assets/images/avatar-noor.jpg',
      fullImg: 'assets/images/char-noor-full.png',
      companion: 'turtle',
      companionImg: 'assets/images/comp-turtle.png',
      companionName: 'السلحفاة الذكية'
    },
    kareem: {
      id: 'kareem',
      label: 'كريم',
      avatarImg: 'assets/images/avatar-kareem.jpg',
      fullImg: 'assets/images/char-kareem-full.png',
      companion: 'bunny',
      companionImg: 'assets/images/comp-bunny.png',
      companionName: 'الأرنب المغامر'
    },
    salem: {
      id: 'salem',
      label: 'سالم',
      avatarImg: 'assets/images/avatar-salem.jpg',
      fullImg: 'assets/images/char-salem-full.png',
      companion: 'bee',
      companionImg: 'assets/images/comp-bee.png',
      companionName: 'النحلة النشيطة'
    },
    layan: {
      id: 'layan',
      label: 'ليان',
      avatarImg: 'assets/images/avatar-layan.jpg',
      fullImg: 'assets/images/char-layan-full.png',
      companion: 'frog',
      companionImg: 'assets/images/comp-frog.png',
      companionName: 'الضفدع القافز'
    }
  };

  function getMonthKey(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function prevMonthKey(offsetMonths) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - offsetMonths);
    return getMonthKey(d);
  }

  function createInitialState() {
    const now = new Date();
    const mPrev = prevMonthKey(1);
    const mCurr = getMonthKey(now);
    const isoPrev = `${mPrev}-15T10:00:00.000Z`;
    const isoCurr = now.toISOString();

    return {
      version: 1,
      activeChildId: 'child-noor-1',
      settings: {
        soundEnabled: true,
        encouragementSpeech: true,
        volume: 0.8,
        lowSpecMode: false,
        defaultDifficulty: 'easy'
      },
      children: [
        {
          id: 'child-noor-1',
          nickname: 'نور الصغيرة',
          heroId: 'noor',
          stars: 18,
          workingSurahs: [1, 112, 113, 114],
          masteredSurahs: [1, 114],
          reviewQueue: [
            { surahNumber: 112, surahName: 'سورة الإخلاص', ayahFrom: 1, ayahTo: 4, note: 'مراجعة هادئة للمقطع', dateISO: isoCurr }
          ],
          achievements: [
            { id: 'ach-1', title: 'انطلاق المغامرة الأولى', dateISO: isoPrev },
            { id: 'ach-2', title: 'إتقان سورة الفاتحة بتقييم المعلم', dateISO: isoCurr }
          ],
          gameScores: {
            1: { bestPct: 92, stars: 3, plays: 2, lastScore: 92, lastDate: isoCurr },
            3: { bestPct: 86, stars: 3, plays: 1, lastScore: 86, lastDate: isoCurr },
            18: { bestPct: 95, stars: 3, plays: 2, lastScore: 95, lastDate: isoCurr }
          },
          sessions: [
            { id: 's-1', dateISO: isoPrev, monthKey: mPrev, gameId: 1, difficulty: 'easy', surahNumber: 1, ayahFrom: 1, ayahTo: 7, scorePct: 78, starsEarned: 2, verdict: 'correct', notes: 'قراءة طيبة' },
            { id: 's-2', dateISO: isoPrev, monthKey: mPrev, gameId: 3, difficulty: 'easy', surahNumber: 114, ayahFrom: 1, ayahTo: 6, scorePct: 80, starsEarned: 2, verdict: 'correct', notes: '' },
            { id: 's-3', dateISO: isoCurr, monthKey: mCurr, gameId: 1, difficulty: 'easy', surahNumber: 1, ayahFrom: 1, ayahTo: 7, scorePct: 92, starsEarned: 3, verdict: 'correct', notes: 'تحسن واضح' },
            { id: 's-4', dateISO: isoCurr, monthKey: mCurr, gameId: 18, difficulty: 'medium', surahNumber: 114, ayahFrom: 1, ayahTo: 6, scorePct: 95, starsEarned: 3, verdict: 'correct', notes: 'إتقان التسميع' }
          ],
          lastActivityISO: isoCurr
        },
        {
          id: 'child-kareem-2',
          nickname: 'كريم البطل',
          heroId: 'kareem',
          stars: 9,
          workingSurahs: [108, 109, 110],
          masteredSurahs: [108],
          reviewQueue: [
            { surahNumber: 109, surahName: 'سورة الكافرون', ayahFrom: 1, ayahTo: 6, note: 'إعادة الاستماع مرتين', dateISO: isoCurr }
          ],
          achievements: [
            { id: 'ach-3', title: 'إنجاز سورة الكوثر', dateISO: isoCurr }
          ],
          gameScores: {
            1: { bestPct: 84, stars: 2, plays: 1, lastScore: 84, lastDate: isoCurr },
            5: { bestPct: 80, stars: 2, plays: 1, lastScore: 80, lastDate: isoCurr }
          },
          sessions: [
            { id: 's-5', dateISO: isoPrev, monthKey: mPrev, gameId: 5, difficulty: 'easy', surahNumber: 108, ayahFrom: 1, ayahTo: 3, scorePct: 75, starsEarned: 2, verdict: 'review', notes: '' },
            { id: 's-6', dateISO: isoCurr, monthKey: mCurr, gameId: 1, difficulty: 'easy', surahNumber: 108, ayahFrom: 1, ayahTo: 3, scorePct: 84, starsEarned: 2, verdict: 'correct', notes: 'تقدم ممتاز' }
          ],
          lastActivityISO: isoCurr
        }
      ],
      teacherConfig: {
        selectedSurah: 1,
        ayahFrom: 1,
        ayahTo: 7,
        reviewMode: 'range',
        selectedGameId: 1,
        difficulty: 'easy',
        reciterUrl: '',
        lastExportISO: null
      }
    };
  }

  let _dbPromise = null;
  function openIdb() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve) => {
      if (!global.indexedDB) return resolve(null);
      try {
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
    return _dbPromise;
  }

  async function idbGet() {
    const db = await openIdb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(RECORD_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_e) {
        resolve(null);
      }
    });
  }

  async function idbSet(data) {
    const db = await openIdb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(data, RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_e) {
        resolve();
      }
    });
  }

  function sanitizeState(raw) {
    const base = createInitialState();
    if (!raw || typeof raw !== 'object') return base;
    const merged = {
      version: 1,
      activeChildId: typeof raw.activeChildId === 'string' ? raw.activeChildId : base.activeChildId,
      settings: Object.assign({}, base.settings, raw.settings || {}),
      children: Array.isArray(raw.children) && raw.children.length ? raw.children.map((c) => ({
        id: String(c.id || ('child-' + Date.now())),
        nickname: String(c.nickname || 'بطل صغير').slice(0, 40),
        heroId: DEFAULT_AVATARS[c.heroId] ? c.heroId : 'noor',
        stars: Math.max(0, Number(c.stars) || 0),
        workingSurahs: Array.isArray(c.workingSurahs) ? c.workingSurahs : [],
        masteredSurahs: Array.isArray(c.masteredSurahs) ? c.masteredSurahs : [],
        reviewQueue: Array.isArray(c.reviewQueue) ? c.reviewQueue : [],
        achievements: Array.isArray(c.achievements) ? c.achievements : [],
        gameScores: c.gameScores && typeof c.gameScores === 'object' ? c.gameScores : {},
        sessions: Array.isArray(c.sessions) ? c.sessions : [],
        lastActivityISO: c.lastActivityISO || new Date().toISOString()
      })) : base.children,
      teacherConfig: Object.assign({}, base.teacherConfig, raw.teacherConfig || {})
    };
    if (!merged.children.some((c) => c.id === merged.activeChildId)) {
      merged.activeChildId = merged.children[0].id;
    }
    return merged;
  }

  let _state = createInitialState();

  async function initStorage() {
    let loaded = null;
    try {
      const lsRaw = global.localStorage ? (global.localStorage.getItem(LS_KEY) || global.localStorage.getItem(LEGACY_LS_KEY)) : null;
      if (lsRaw) loaded = JSON.parse(lsRaw);
    } catch (_e) { /* ignore parse errors */ }

    const fromIdb = await idbGet();
    if (fromIdb && (!loaded || (fromIdb.children && fromIdb.children.length >= (loaded.children ? loaded.children.length : 0)))) {
      loaded = fromIdb;
    }
    _state = sanitizeState(loaded);
    saveState();
    return _state;
  }

  function getState() {
    return _state;
  }

  function saveState() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(LS_KEY, JSON.stringify(_state));
      }
    } catch (_e) { /* quota fallback handled by IDB */ }
    idbSet(_state);
  }

  function exportBackupJson() {
    _state.teacherConfig.lastExportISO = new Date().toISOString();
    saveState();
    return JSON.stringify(_state, null, 2);
  }

  function importBackupJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.children)) {
      throw new Error('ملف النسخة الاحتياطية غير صالح.');
    }
    _state = sanitizeState(parsed);
    saveState();
    return _state;
  }

  global.RNStorage = {
    AVATARS: DEFAULT_AVATARS,
    initStorage,
    getState,
    saveState,
    getMonthKey,
    exportBackupJson,
    importBackupJson
  };
})(window);
