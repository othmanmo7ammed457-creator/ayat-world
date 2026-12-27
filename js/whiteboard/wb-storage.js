/* ==========================================================================
   تخزين السبورة الذكية التلقائي (IndexedDB + LocalStorage Fallback)
   يحفظ جميع الصفحات، الرسمات، الصور، الملاحظات اللاصقة، أسماء العجلة، والمفضلة
   ========================================================================== */
(function (global) {
  'use strict';

  const DB_NAME = 'ayat_world_wb_db_v1';
  const STORE_NAME = 'wb_store';
  const LS_KEY = 'ayat_world_wb_state_v1';

  let _db = null;
  let _saveTimer = 0;

  function isOwnerMode() {
    return Boolean(global.AyatAuthGate && global.AyatAuthGate.isOwner());
  }

  function makePageId() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function createEmptyPage(index) {
    return {
      id: makePageId(),
      title: `صفحة ${index || 1}`,
      bg: 'white',
      inkDataUrl: '',
      view: { panX: 0, panY: 0, zoom: 1 },
      strokes: [],
      objects: []
    };
  }

  function getDefaultState() {
    return {
      lang: 'ar',
      activePageIdx: 0,
      pages: [createEmptyPage(1)],
      favoriteColors: ['#FF1476', '#0EA5E9', '#0F172A', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444'],
      wheelStudents: [
        { id: 'w1', name: 'نور', color: '#FF1F7A' },
        { id: 'w2', name: 'كريم', color: '#0EA5E9' },
        { id: 'w3', name: 'سالم', color: '#F59E0B' },
        { id: 'w4', name: 'ليان', color: '#8B5CF6' }
      ],
      smartDrawEnabled: true,
      smoothHandwriting: true,
      rewardsEnabled: true
    };
  }

  let _state = getDefaultState();

  function openIdb() {
    return new Promise((resolve) => {
      if (!global.indexedDB) return resolve(null);
      try {
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (_e) {
        resolve(null);
      }
    });
  }

  function idbGet(key) {
    return new Promise((resolve) => {
      if (!_db) return resolve(null);
      try {
        const tx = _db.transaction(STORE_NAME, 'readonly');
        const r = tx.objectStore(STORE_NAME).get(key);
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      } catch (_e) {
        resolve(null);
      }
    });
  }

  function idbPut(key, val) {
    return new Promise((resolve) => {
      if (!_db) return resolve(false);
      try {
        const tx = _db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_e) {
        resolve(false);
      }
    });
  }

  function sanitizeLoadedState(raw) {
    const def = getDefaultState();
    if (!raw || typeof raw !== 'object') return def;
    const pages = Array.isArray(raw.pages) && raw.pages.length
      ? raw.pages.map((p, idx) => {
          const rv = (p && p.view) || {};
          return {
            id: p && p.id ? String(p.id) : makePageId(),
            title: p && p.title ? String(p.title) : `صفحة ${idx + 1}`,
            bg: (p && p.bg) || 'white',
            inkDataUrl: (p && p.inkDataUrl) || '',
            view: {
              panX: Number.isFinite(Number(rv.panX)) ? Number(rv.panX) : 0,
              panY: Number.isFinite(Number(rv.panY)) ? Number(rv.panY) : 0,
              zoom: Number.isFinite(Number(rv.zoom)) && Number(rv.zoom) >= 0.15 && Number(rv.zoom) <= 6 ? Number(rv.zoom) : 1
            },
            strokes: Array.isArray(p && p.strokes) ? p.strokes : [],
            objects: Array.isArray(p && p.objects) ? p.objects : []
          };
        })
      : def.pages;
    return {
      lang: raw.lang === 'en' ? 'en' : 'ar',
      activePageIdx: Math.max(0, Math.min(pages.length - 1, Number(raw.activePageIdx) || 0)),
      pages,
      favoriteColors: Array.isArray(raw.favoriteColors) && raw.favoriteColors.length ? raw.favoriteColors : def.favoriteColors,
      wheelStudents: Array.isArray(raw.wheelStudents) ? raw.wheelStudents : def.wheelStudents,
      smartDrawEnabled: raw.smartDrawEnabled !== false,
      smoothHandwriting: raw.smoothHandwriting !== false,
      rewardsEnabled: raw.rewardsEnabled !== false
    };
  }

  async function init() {
    _db = await openIdb();
    const owner = isOwnerMode();
    let cloudMaster = null;
    if (global.AyatAuthGate && typeof global.AyatAuthGate.loadMasterBoardJson === 'function') {
      cloudMaster = await global.AyatAuthGate.loadMasterBoardJson().catch(() => null);
    }

    if (owner) {
      let loaded = await idbGet('main');
      if (!loaded) {
        try {
          const ls = global.localStorage.getItem(LS_KEY);
          if (ls) loaded = JSON.parse(ls);
        } catch (_e) {}
      }
      if (cloudMaster && Array.isArray(cloudMaster.pages) && cloudMaster.pages.length) {
        const localUpdated = Number(loaded && loaded.updatedAt) || 0;
        const cloudUpdated = Number(cloudMaster.updatedAt) || 0;
        const localEmpty = !loaded || !Array.isArray(loaded.pages) || loaded.pages.every((p) => (!p.strokes || !p.strokes.length) && (!p.objects || !p.objects.length));
        if (localEmpty || cloudUpdated > localUpdated) {
          loaded = cloudMaster;
        }
      }
      _state = sanitizeLoadedState(loaded);
      return _state;
    }

    // للزوار: عرض محتوى أصل المالكة فقط مع طبقة كتابة مستقلة ومؤقتة للزائر لا تمس الأصل
    let source = (cloudMaster && Array.isArray(cloudMaster.pages) && cloudMaster.pages.length) ? cloudMaster : null;
    if (!source) {
      let localOwnerCopy = await idbGet('main');
      if (!localOwnerCopy) {
        try {
          const ls = global.localStorage.getItem(LS_KEY);
          if (ls) localOwnerCopy = JSON.parse(ls);
        } catch (_e) {}
      }
      if (localOwnerCopy && Array.isArray(localOwnerCopy.pages) && localOwnerCopy.pages.length) {
        source = localOwnerCopy;
      }
    }
    const base = sanitizeLoadedState(source);
    base.pages = base.pages.map((p) => ({
      ...p,
      _masterStrokes: Array.isArray(p.strokes) ? JSON.parse(JSON.stringify(p.strokes)) : [],
      strokes: [],
      objects: (Array.isArray(p.objects) ? p.objects : []).map((o) => ({ ...o, ownerLocked: true }))
    }));
    _state = base;
    return _state;
  }

  function buildCleanMasterPayload() {
    return {
      version: 1,
      updatedAt: Date.now(),
      lang: _state.lang,
      activePageIdx: _state.activePageIdx,
      favoriteColors: _state.favoriteColors,
      wheelStudents: _state.wheelStudents,
      smartDrawEnabled: _state.smartDrawEnabled,
      smoothHandwriting: _state.smoothHandwriting,
      rewardsEnabled: _state.rewardsEnabled,
      pages: _state.pages.map((p) => ({
        id: p.id,
        title: p.title,
        bg: p.bg || 'white',
        view: p.view || { panX: 0, panY: 0, zoom: 1 },
        strokes: Array.isArray(p.strokes) ? p.strokes : [],
        objects: (Array.isArray(p.objects) ? p.objects : []).map((o) => {
          const copy = { ...o };
          delete copy.ownerLocked;
          return copy;
        })
      }))
    };
  }

  async function saveMasterNow() {
    if (!isOwnerMode()) return { ok: false, cloud: false };
    saveNow();
    const payload = buildCleanMasterPayload();
    let cloud = false;
    if (global.AyatAuthGate && typeof global.AyatAuthGate.saveMasterBoardCloud === 'function') {
      cloud = await global.AyatAuthGate.saveMasterBoardCloud(payload).catch(() => false);
    }
    return { ok: true, cloud };
  }

  function exportMasterBoardJson() {
    if (!isOwnerMode()) return false;
    const payload = buildCleanMasterPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'master-board.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }

  function saveNow() {
    clearTimeout(_saveTimer);
    if (!isOwnerMode()) return;
    _state.updatedAt = Date.now();
    try {
      global.localStorage.setItem(LS_KEY, JSON.stringify(_state));
    } catch (_quotaErr) {
      // في حال كبر حجم الصور في LocalStorage نحفظ النسخة المخففة فيه والكاملة في IndexedDB
      try {
        const lite = {
          updatedAt: _state.updatedAt,
          lang: _state.lang,
          activePageIdx: _state.activePageIdx,
          favoriteColors: _state.favoriteColors,
          wheelStudents: _state.wheelStudents,
          smartDrawEnabled: _state.smartDrawEnabled,
          smoothHandwriting: _state.smoothHandwriting,
          rewardsEnabled: _state.rewardsEnabled,
          pages: _state.pages.map((p) => ({
            id: p.id,
            title: p.title,
            bg: p.bg,
            inkDataUrl: '',
            strokes: p.strokes || [],
            objects: (p.objects || []).filter((o) => o.kind !== 'image')
          }))
        };
        global.localStorage.setItem(LS_KEY, JSON.stringify(lite));
      } catch (_e2) {}
    }
    idbPut('main', _state).then(() => {
      const badge = document.getElementById('wb-save-indicator');
      if (badge && global.WBI18n) badge.textContent = global.WBI18n.t('savedAuto');
    });
  }

  function scheduleSave() {
    clearTimeout(_saveTimer);
    if (!isOwnerMode()) return;
    _saveTimer = setTimeout(saveNow, 360);
  }

  function getState() {
    return _state;
  }

  function getActivePage() {
    if (!_state.pages.length) _state.pages.push(createEmptyPage(1));
    if (_state.activePageIdx >= _state.pages.length) _state.activePageIdx = _state.pages.length - 1;
    return _state.pages[_state.activePageIdx];
  }

  global.addEventListener('beforeunload', () => saveNow());
  global.addEventListener('pagehide', () => saveNow());

  global.WBStorage = {
    init,
    getState,
    getActivePage,
    createEmptyPage,
    saveNow,
    scheduleSave,
    saveMasterNow,
    exportMasterBoardJson
  };
})(window);
