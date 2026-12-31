/* ==========================================================================
   محرك الكتب والمصحف PDF بدقة فائقة 100% + مكتبة الكتب المرفوعة للمالكة فقط
   يحفظ الكتب في IndexedDB ويعرضها فور الرفع بوضوح فيكتور عالي بدون بكسلة
   ========================================================================== */
(function (global) {
  'use strict';

  const DB_NAME = 'ayat_books_hd_db_v1';
  const STORE = 'books';
  let _dbPromise = null;
  let _pdfLibPromise = null;
  const _activeRenderTasks = new WeakMap();

  function isOwnerAllowed() {
    if (global.AyatAuthGate && typeof global.AyatAuthGate.isOwner === 'function') {
      return global.AyatAuthGate.isOwner();
    }
    return global.__SABOORA_OWNER_MODE__ === true;
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      try {
        const s = document.createElement('script');
        s.src = src;
        s.onload = () => resolve(true);
        s.onerror = () => resolve(false);
        document.head.appendChild(s);
      } catch (_e) { resolve(false); }
    });
  }

  function ensurePdfJs() {
    if (global.pdfjsLib) return Promise.resolve(global.pdfjsLib);
    if (_pdfLibPromise) return _pdfLibPromise;
    _pdfLibPromise = (async () => {
      const bases = [
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174',
        'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build',
        'https://unpkg.com/pdfjs-dist@3.11.174/build'
      ];
      for (const base of bases) {
        if (!global.pdfjsLib) await loadScript(base + '/pdf.min.js');
        if (global.pdfjsLib) {
          if (!global.pdfjsWorker) await loadScript(base + '/pdf.worker.min.js');
          if (global.pdfjsLib.GlobalWorkerOptions) {
            if (global.location && global.location.protocol === 'file:' && global.pdfjsWorker) {
              global.pdfjsLib.GlobalWorkerOptions.workerSrc = '';
            } else {
              global.pdfjsLib.GlobalWorkerOptions.workerSrc = base + '/pdf.worker.min.js';
            }
          }
          return global.pdfjsLib;
        }
      }
      _pdfLibPromise = null;
      return null;
    })();
    return _pdfLibPromise;
  }

  function openDb() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve) => {
      if (!global.indexedDB) return resolve(null);
      try {
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (_e) { resolve(null); }
    });
    return _dbPromise;
  }

  async function listBooks() {
    const db = await openDb();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)));
        req.onerror = () => resolve([]);
      } catch (_e) { resolve([]); }
    });
  }

  async function saveBook({ id, title, fileName, numPages, currentPage, data }) {
    if (!isOwnerAllowed()) throw new Error('رفع وحفظ الكتب متاح لمالكة المنصة فقط.');
    const db = await openDb();
    if (!db) throw new Error('التخزين المحلي غير متاح.');
    const rec = {
      id: id || ('bk_' + Date.now().toString(36)),
      title: String(title || fileName || 'كتاب تعليمي').replace(/\.pdf$/i, ''),
      fileName: String(fileName || 'book.pdf'),
      numPages: Math.max(1, Number(numPages) || 1),
      currentPage: Math.max(1, Number(currentPage) || 1),
      data,
      addedAt: Date.now()
    };
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(rec);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(new Error('تعذر حفظ الكتاب في IndexedDB.'));
    });
    return rec;
  }

  async function updateBookPage(id, pageNum) {
    if (!isOwnerAllowed() || !id) return false;
    const db = await openDb();
    if (!db) return false;
    const books = await listBooks();
    const hit = books.find((b) => b.id === id);
    if (!hit) return false;
    hit.currentPage = Math.max(1, Number(pageNum) || 1);
    await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(hit);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
    return true;
  }

  async function deleteBook(id) {
    if (!isOwnerAllowed()) throw new Error('حذف الكتب متاح لمالكة المنصة فقط.');
    const db = await openDb();
    if (!db || !id) return false;
    await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
    return true;
  }

  async function openPdfDocument(arrayBuffer) {
    const lib = await ensurePdfJs();
    if (!lib) return null;
    const bytes = arrayBuffer instanceof ArrayBuffer ? new Uint8Array(arrayBuffer.slice(0)) : new Uint8Array(arrayBuffer);
    return await lib.getDocument({ data: bytes }).promise;
  }

  async function renderPageUltraHd(pdfDoc, pageNum, canvasEl, targetCssWidth) {
    if (!pdfDoc || !canvasEl) return { ok: false };
    const safePage = Math.max(1, Math.min(pdfDoc.numPages || 1, Number(pageNum) || 1));
    const page = await pdfDoc.getPage(safePage);
    const vp1 = page.getViewport({ scale: 1 });
    const cssW = Math.max(320, Number(targetCssWidth) || 920);
    const cssScale = cssW / vp1.width;
    const isMobile = (global.innerWidth || 1280) <= 768;
    const ultraDpr = isMobile
      ? Math.min(1.75, Math.max(1.25, global.devicePixelRatio || 1))
      : Math.max(3, Math.min(4, (global.devicePixelRatio || 1) * 2.5));
    const maxPhysW = isMobile ? 2200 : 9000;
    const renderScale = Math.min(maxPhysW / vp1.width, cssScale * ultraDpr);
    const vp = page.getViewport({ scale: renderScale });

    canvasEl.width = Math.round(vp.width);
    canvasEl.height = Math.round(vp.height);
    canvasEl.style.width = `${Math.round(cssW)}px`;
    canvasEl.style.height = `${Math.round(cssW * (vp1.height / vp1.width))}px`;

    const ctx = canvasEl.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);

    const prevTask = _activeRenderTasks.get(canvasEl);
    if (prevTask && typeof prevTask.cancel === 'function') {
      try { prevTask.cancel(); } catch (_e) {}
    }

    const task = page.render({ canvasContext: ctx, viewport: vp });
    _activeRenderTasks.set(canvasEl, task);
    try {
      await task.promise;
    } catch (err) {
      if (err && err.name === 'RenderingCancelledException') return { ok: false, cancelled: true };
      throw err;
    } finally {
      if (_activeRenderTasks.get(canvasEl) === task) _activeRenderTasks.delete(canvasEl);
    }
    return {
      ok: true,
      pageNum: safePage,
      numPages: pdfDoc.numPages || 1,
      cssWidth: Math.round(cssW),
      cssHeight: Math.round(cssW * (vp1.height / vp1.width))
    };
  }

  async function renderFilePageToDataUrl(file, pageNum = 1, targetPx = 2200) {
    if (!isOwnerAllowed()) throw new Error('رفع الصفحات والكتب متاح لمالكة المنصة فقط.');
    const buf = await file.arrayBuffer();
    const doc = await openPdfDocument(buf);
    if (!doc) throw new Error('تعذر تحميل محرك PDF.js عالي الجودة. تأكد من الاتصال بالإنترنت.');
    const p = Math.max(1, Math.min(doc.numPages || 1, Number(pageNum) || 1));
    const page = await doc.getPage(p);
    const vp1 = page.getViewport({ scale: 1 });
    const scale = Math.min(4.5, Math.max(2.5, targetPx / Math.max(1, vp1.width)));
    const vp = page.getViewport({ scale });
    const cv = document.createElement('canvas');
    cv.width = Math.round(vp.width);
    cv.height = Math.round(vp.height);
    const ctx = cv.getContext('2d', { alpha: false });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    return { dataUrl: cv.toDataURL('image/png'), width: cv.width, height: cv.height, numPages: doc.numPages || 1 };
  }

  // تحميل مسبق بعد اكتمال تحميل الصفحة حتى لا يؤخر فتح الشاشة
  if (global.location && global.location.protocol !== 'file:') {
    global.addEventListener('load', () => { setTimeout(() => { ensurePdfJs(); }, 300); });
  }

  global.AyatPdfHd = {
    isOwnerAllowed,
    ensurePdfJs,
    listBooks,
    saveBook,
    updateBookPage,
    deleteBook,
    openPdfDocument,
    renderPageUltraHd,
    renderFilePageToDataUrl
  };
})(window);
