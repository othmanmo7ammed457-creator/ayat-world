/**
 * Digital Library Engine (المكتبة الإلكترونية)
 * Persistent PDF storage (local IndexedDB + Cloud Firestore chunks),
 * automatic cover rendering/compression, PDF bookmark/Arabic heading extraction,
 * and Admin-only mutation guards.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'ayat_digital_library_db_v1';
  const STORE_NAME = 'books';
  const DB_VERSION = 1;
  const CHUNK_RAW_BYTES = 680 * 1024; // 680 KB raw -> ~907 KB Base64 (< 950 KB limit & < 1 MiB Firestore limit)
  const MAX_CLOUD_CHUNKS = 3000; // Up to ~2 GB cloud chunks
  const CLOUD_CHUNK_CONCURRENCY = 6;
  const MAX_OUTLINE_ITEMS = 500;
  const BOOKS_COL = 'ayat_library_books';
  const CHUNKS_COL = 'ayat_library_chunks';
  const SS_PUB_CACHE = 'ayat_pub_books_cache_v1';
  const PUB_CACHE_TTL_MS = 180 * 1000; // 3-min catalog cache cuts Firestore reads for 1M+ visitors
  const _recentBytesCache = new Map();
  let _prefetchPromise = null;

  function rememberRecentBytes(bookId, data) {
    if (!bookId || !data) return;
    if (_recentBytesCache.has(bookId)) _recentBytesCache.delete(bookId);
    _recentBytesCache.set(bookId, data);
    while (_recentBytesCache.size > 2) {
      const oldestKey = _recentBytesCache.keys().next().value;
      _recentBytesCache.delete(oldestKey);
    }
  }

  function readPubBooksCache() {
    try {
      const raw = global.sessionStorage && global.sessionStorage.getItem(SS_PUB_CACHE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.books)) return null;
      if ((Date.now() - Number(parsed.at || 0)) >= PUB_CACHE_TTL_MS) return null;
      return parsed.books;
    } catch (_e) { return null; }
  }

  function writePubBooksCache(books) {
    try {
      if (!global.sessionStorage) return;
      const safe = (Array.isArray(books) ? books : []).slice(0, 200).map((b) => ({ ...b, data: undefined }));
      global.sessionStorage.setItem(SS_PUB_CACHE, JSON.stringify({ at: Date.now(), books: safe }));
    } catch (_e) {}
  }

  function invalidatePubBooksCache() {
    try { if (global.sessionStorage) global.sessionStorage.removeItem(SS_PUB_CACHE); } catch (_e) {}
  }

  function getCurrentUserEmail() {
    const u = global.AyatAuthGate && typeof global.AyatAuthGate.getCurrentUserSync === 'function'
      ? global.AyatAuthGate.getCurrentUserSync()
      : null;
    return u && u.email ? String(u.email).trim().toLowerCase() : '';
  }

  function isAdminUser() {
    return Boolean(global.AyatAuthGate && typeof global.AyatAuthGate.isOwner === 'function' && global.AyatAuthGate.isOwner());
  }

  function isCloudAdminReady() {
    return Boolean(global.AyatAuthGate && typeof global.AyatAuthGate.isCloudAdminVerified === 'function' && global.AyatAuthGate.isCloudAdminVerified());
  }

  function canManageBook(book) {
    if (!book) return false;
    if (isAdminUser()) return true;
    // Visitors can NEVER edit or delete admin/academy books or other users' books.
    // On their own browser, visitors may only remove their own local copy without affecting Admin's cloud library.
    const scope = (book.scope === 'visitor_private' || book.scope === 'personal') ? book.scope : 'academy';
    const curEmail = getCurrentUserEmail();
    return scope !== 'academy' && Boolean(curEmail) && String(book.ownerEmail || '').trim().toLowerCase() === curEmail;
  }

  function assertAdminAction(actionLabel) {
    if (!isAdminUser()) {
      throw new Error(`غير مصرح: صلاحية ${actionLabel || 'تعديل المكتبة'} متاحة لمديرة المنصة (Admin) فقط.`);
    }
  }

  async function ensurePdfJs() {
    if (global.pdfjsLib && global.pdfjsLib.getDocument) return global.pdfjsLib;
    if (global.AyatPdfHd && typeof global.AyatPdfHd.ensurePdfJs === 'function') {
      const lib = await global.AyatPdfHd.ensurePdfJs();
      if (lib && lib.getDocument) return lib;
      if (global.pdfjsLib && global.pdfjsLib.getDocument) return global.pdfjsLib;
    }
    throw new Error('مكتبة عرض PDF غير متاحة حالياً — يرجى التحقق من الاتصال.');
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('المتصفح لا يدعم التخزين المحلي الدائم IndexedDB.'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const st = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          st.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('تعذر فتح قاعدة بيانات المكتبة.'));
    });
  }

  async function idbGetAll() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const st = tx.objectStore(STORE_NAME);
      const req = st.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(record) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDelete(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  function sanitizeOutline(items, numPages) {
    const maxP = Math.max(1, Number(numPages) || 1);
    const out = [];
    for (const raw of Array.isArray(items) ? items : []) {
      if (!raw) continue;
      const title = String(raw.title || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      const page = Math.max(1, Math.min(maxP, Math.round(Number(raw.page) || 1)));
      const level = Math.max(0, Math.min(3, Math.round(Number(raw.level) || 0)));
      if (!title) continue;
      out.push({ title, page, level });
      if (out.length >= MAX_OUTLINE_ITEMS) break;
    }
    return out;
  }

  async function resolvePdfDestPage(pdfDoc, dest) {
    try {
      let arr = dest;
      if (typeof dest === 'string') {
        arr = await pdfDoc.getDestination(dest);
      }
      if (!Array.isArray(arr) || !arr.length) return null;
      const ref = arr[0];
      if (typeof ref === 'number') return ref + 1;
      if (ref && typeof ref === 'object') {
        const idx = await pdfDoc.getPageIndex(ref);
        return idx + 1;
      }
    } catch (_e) {}
    return null;
  }

  async function extractBookmarkOutline(pdfDoc) {
    const rawOutline = await pdfDoc.getOutline().catch(() => null);
    if (!Array.isArray(rawOutline) || !rawOutline.length) return [];
    const items = [];
    async function walk(nodes, level) {
      for (const node of nodes || []) {
        if (!node || items.length >= MAX_OUTLINE_ITEMS) return;
        const page = node.dest ? await resolvePdfDestPage(pdfDoc, node.dest) : null;
        const title = String(node.title || '').replace(/\s+/g, ' ').trim().slice(0, 140);
        if (title) {
          items.push({ title, page: page || 1, level: Math.min(2, level) });
        }
        if (Array.isArray(node.items) && node.items.length) {
          await walk(node.items, level + 1);
        }
      }
    }
    await walk(rawOutline, 0);
    return sanitizeOutline(items, pdfDoc.numPages);
  }

  async function extractTextHeadingsOutline(pdfDoc) {
    const numPages = pdfDoc.numPages || 0;
    const scanLimit = Math.min(numPages, 650);
    const found = [];
    const headingRegex = /^(سورة\s+[^\s]{2,}(?:\s+[^\s]+){0,3}|الجزء\s+[^\s]{2,}(?:\s+[^\s]+){0,3}|الفصل\s+[^\n]{2,40}|الباب\s+[^\n]{2,40}|الوحدة\s+[^\n]{2,40}|الدرس\s+[^\n]{2,40}|المقدمة|الفهرس|الخاتمة)/;
    const seenKeys = new Set();

    // Fast-path: check first 3 pages; if image-scanned PDF with 0 text items, skip full scan
    let sampleTextCount = 0;
    for (let sp = 1; sp <= Math.min(3, numPages); sp++) {
      try {
        const spPage = await pdfDoc.getPage(sp);
        const stc = await spPage.getTextContent();
        if (stc && Array.isArray(stc.items)) sampleTextCount += stc.items.length;
      } catch (_e) {}
    }
    if (numPages > 20 && sampleTextCount === 0) return [];

    for (let p = 1; p <= scanLimit; p++) {
      if (found.length >= MAX_OUTLINE_ITEMS) break;
      try {
        const page = await pdfDoc.getPage(p);
        const tc = await page.getTextContent();
        const strs = (tc && tc.items ? tc.items : []).map((it) => String(it.str || '').trim()).filter(Boolean);
        const joined = strs.slice(0, 20).join(' ');
        for (const chunk of strs.slice(0, 16)) {
          const m = chunk.match(headingRegex);
          if (m) {
            const label = m[0].replace(/\s+/g, ' ').trim().slice(0, 90);
            const key = `${label}::${p}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              found.push({ title: label, page: p, level: 0 });
              break;
            }
          }
        }
        if (joined && found.length === 0) {
          const mj = joined.match(headingRegex);
          if (mj) {
            const label = mj[0].replace(/\s+/g, ' ').trim().slice(0, 90);
            const key = `${label}::${p}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              found.push({ title: label, page: p, level: 0 });
            }
          }
        }
      } catch (_e) {}
    }
    return sanitizeOutline(found, numPages);
  }

  function buildFallbackPageOutline(numPages, isQuranLike) {
    const n = Math.max(1, Number(numPages) || 1);
    const out = [];
    if (isQuranLike && n >= 580 && n <= 630) {
      // Standard Madani Mushaf approximate juz starts for instant navigation when bookmarks are absent
      const juzStarts = [
        1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
        201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
        402, 422, 442, 462, 482, 502, 522, 542, 562, 582
      ];
      for (let i = 0; i < juzStarts.length; i++) {
        if (juzStarts[i] <= n) {
          out.push({ title: `الجزء ${i + 1}`, page: juzStarts[i], level: 0 });
        }
      }
      return out;
    }
    const step = n <= 12 ? 1 : n <= 40 ? 2 : n <= 120 ? 5 : n <= 300 ? 10 : 20;
    for (let p = 1; p <= n; p += step) {
      out.push({ title: `صفحة ${p}`, page: p, level: 0 });
      if (out.length >= 120) break;
    }
    if (out[out.length - 1] && out[out.length - 1].page !== n) {
      out.push({ title: `صفحة ${n}`, page: n, level: 0 });
    }
    return out;
  }

  async function renderFirstPageCover(pdfDoc) {
    try {
      const page = await pdfDoc.getPage(1);
      const baseVp = page.getViewport({ scale: 1 });
      const targetWidth = 420;
      const scale = Math.max(0.4, Math.min(2.0, targetWidth / Math.max(1, baseVp.width)));
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      let dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      if (dataUrl.length > 350000) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.65);
      }
      return dataUrl.length <= 440000 ? dataUrl : '';
    } catch (_e) {
      return '';
    }
  }

  async function drawBitmapOrImgToJpegDataUrl(source, wRaw, hRaw) {
    const maxW = 480;
    const maxH = 640;
    const srcW = Math.max(1, Number(wRaw) || 480);
    const srcH = Math.max(1, Number(hRaw) || 640);
    const ratio = Math.min(maxW / srcW, maxH / srcH, 1);
    const w = Math.max(80, Math.round(srcW * ratio));
    const h = Math.max(80, Math.round(srcH * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff9fb';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    let out = canvas.toDataURL('image/jpeg', 0.84);
    if (out.length > 380000) out = canvas.toDataURL('image/jpeg', 0.68);
    if (out.length > 440000) out = canvas.toDataURL('image/jpeg', 0.5);
    return out.slice(0, 445000);
  }

  function loadImageFromSrc(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const out = await drawBitmapOrImgToJpegDataUrl(img, img.naturalWidth || img.width || 480, img.naturalHeight || img.height || 640);
          resolve(out);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Image decode failed'));
      img.src = src;
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
      reader.readAsDataURL(file);
    });
  }

  async function compressCoverImageFile(file) {
    if (!file) return '';

    // 0. If the user accidentally selected a PDF file as cover, render page 1 via URL/stream without copying into RAM
    if (file.type === 'application/pdf' || /\.pdf$/i.test(String(file.name || ''))) {
      const pdfUrl = URL.createObjectURL(file);
      try {
        const lib = await ensurePdfJs();
        const pdfDoc = await lib.getDocument({ url: pdfUrl }).promise;
        const pdfCover = await renderFirstPageCover(pdfDoc);
        try { await pdfDoc.destroy(); } catch (_e) {}
        if (pdfCover) return pdfCover;
      } catch (_e) {
      } finally {
        try { URL.revokeObjectURL(pdfUrl); } catch (_e) {}
      }
    }

    // 1. Try native ImageBitmap decoder (supports WebP, BMP, ICO, PNG, JPG, GIF)
    if (typeof global.createImageBitmap === 'function') {
      try {
        const bmp = await global.createImageBitmap(file);
        const out = await drawBitmapOrImgToJpegDataUrl(bmp, bmp.width, bmp.height);
        try { if (bmp.close) bmp.close(); } catch (_e) {}
        return out;
      } catch (_e) {}
    }

    // 2. Try FileReader Data URL -> Image
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (dataUrl) {
        return await loadImageFromSrc(dataUrl);
      }
    } catch (_e) {}

    // 3. Fallback: Blob ObjectURL -> Image
    const blobUrl = URL.createObjectURL(file);
    try {
      return await loadImageFromSrc(blobUrl);
    } catch (_e) {
      throw new Error('تعذر قراءة ملف صورة الغلاف المختار (استخدمي صورة JPG أو PNG أو WebP، أو اتركي الغلاف التلقائي من المصحف).');
    } finally {
      try { URL.revokeObjectURL(blobUrl); } catch (_e) {}
    }
  }

  async function inspectPdfBytes(source, hintName) {
    const lib = await ensurePdfJs();
    let pdfDoc = null;
    let blobUrl = '';
    try {
      if (typeof Blob !== 'undefined' && source instanceof Blob) {
        blobUrl = URL.createObjectURL(source);
        pdfDoc = await lib.getDocument({ url: blobUrl }).promise;
      } else {
        const copy = new Uint8Array(source.byteLength);
        copy.set(new Uint8Array(source));
        pdfDoc = await lib.getDocument({ data: copy }).promise;
      }
      const numPages = pdfDoc.numPages || 1;
      let outline = await extractBookmarkOutline(pdfDoc);
      let outlineSource = outline.length ? 'bookmarks' : '';
      if (!outline.length) {
        outline = await extractTextHeadingsOutline(pdfDoc);
        if (outline.length) outlineSource = 'headings';
      }
      const looksQuran = /مصحف|قرآن|quran|mushaf/i.test(String(hintName || '')) || (numPages >= 580 && numPages <= 630);
      if (!outline.length) {
        outline = buildFallbackPageOutline(numPages, looksQuran);
        outlineSource = 'pages';
      }
      const autoCoverDataUrl = await renderFirstPageCover(pdfDoc);
      return {
        numPages,
        outline,
        outlineSource,
        autoCoverDataUrl
      };
    } finally {
      if (pdfDoc) {
        try { await pdfDoc.destroy(); } catch (_e) {}
      }
      if (blobUrl) {
        try { URL.revokeObjectURL(blobUrl); } catch (_e) {}
      }
    }
  }

  function uint8ToBase64(u8) {
    let bin = '';
    const sliceSize = 0x8000;
    for (let i = 0; i < u8.length; i += sliceSize) {
      const sub = u8.subarray(i, i + sliceSize);
      bin += String.fromCharCode.apply(null, sub);
    }
    return global.btoa(bin);
  }

  function base64ToUint8(b64) {
    const bin = global.atob(b64);
    const len = bin.length;
    const u8 = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      u8[i] = bin.charCodeAt(i);
    }
    return u8;
  }

  function toCloudMetaDoc(book) {
    const scope = (book.scope === 'visitor_private' || book.scope === 'personal') ? 'visitor_private' : 'academy';
    const doc = {
      id: String(book.id).slice(0, 128),
      title: String(book.title || 'كتاب PDF').trim().slice(0, 200) || 'كتاب PDF',
      category: String(book.category || 'المصحف').trim().slice(0, 80) || 'المصحف',
      fileName: String(book.fileName || 'book.pdf').trim().slice(0, 255) || 'book.pdf',
      coverDataUrl: String(book.coverDataUrl || '').slice(0, 445000),
      numPages: Math.max(0, Math.min(10000, Math.round(Number(book.numPages) || 0))),
      outline: sanitizeOutline(book.outline, book.numPages || 1),
      published: scope === 'visitor_private' ? false : Boolean(book.published),
      totalChunks: Math.max(0, Math.min(MAX_CLOUD_CHUNKS, Math.round(Number(book.totalChunks) || 0))),
      sizeBytes: Math.max(0, Math.min(2000000000, Math.round(Number(book.sizeBytes) || 0))),
      scope,
      addedAt: String(book.addedAt || new Date().toISOString()).slice(0, 64),
      updatedAt: String(book.updatedAt || new Date().toISOString()).slice(0, 64)
    };
    if (book.ownerEmail) {
      doc.ownerEmail = String(book.ownerEmail).trim().toLowerCase().slice(0, 160);
    }
    return doc;
  }

  async function getFbCtx() {
    if (!global.AyatAuthGate || !global.AyatAuthGate.loadFirebaseIfConfigured) return null;
    await global.AyatAuthGate.loadFirebaseIfConfigured().catch(() => null);
    const h = global.AyatAuthGate.getFirebaseHandles ? global.AyatAuthGate.getFirebaseHandles() : null;
    if (!h || !h.db || !h.mods) return null;
    return h;
  }

  async function readSliceAsUint8(dataSource, start, end) {
    if (typeof Blob !== 'undefined' && dataSource instanceof Blob) {
      const ab = await dataSource.slice(start, end).arrayBuffer();
      return new Uint8Array(ab);
    }
    const u8 = dataSource instanceof Uint8Array ? dataSource : new Uint8Array(dataSource || 0);
    return u8.subarray(start, end);
  }

  async function pushBookRecordToCloud(record, onProgress) {
    const admin = isAdminUser();
    const isVisitorSubmission = !admin && (record.scope === 'visitor_private' || record.scope === 'personal');
    if (!admin && !isVisitorSubmission) {
      throw new Error('غير مصرح برفع كتب الأكاديمية إلا لمديرة المنصة.');
    }
    const fb = await getFbCtx();
    if (!fb || !fb.auth || !fb.auth.currentUser) {
      return { synced: false, reason: 'auth_required' };
    }
    if (admin && !isCloudAdminReady()) {
      return { synced: false, reason: 'admin_google_required' };
    }
    const { db, mods } = fb;
    const totalBytes = (typeof Blob !== 'undefined' && record.data instanceof Blob)
      ? record.data.size
      : (record.data ? (record.data.byteLength || 0) : 0);
    if (!totalBytes) return { synced: false, reason: 'empty_pdf' };
    const totalChunks = Math.ceil(totalBytes / CHUNK_RAW_BYTES);
    if (totalChunks > MAX_CLOUD_CHUNKS) {
      return { synced: false, reason: 'local_only_huge_file' };
    }
    const nowIso = new Date().toISOString();
    const fbEmail = String(fb.auth.currentUser.email || record.ownerEmail || getCurrentUserEmail()).trim().toLowerCase();
    const metaPayload = toCloudMetaDoc({
      ...record,
      scope: isVisitorSubmission ? 'visitor_private' : 'academy',
      ownerEmail: record.ownerEmail || fbEmail,
      published: isVisitorSubmission ? false : Boolean(record.published),
      totalChunks,
      sizeBytes: totalBytes,
      updatedAt: nowIso
    });

    // Upload parent metadata first so security rule check passes for chunks
    await mods.setDoc(mods.doc(db, BOOKS_COL, metaPayload.id), metaPayload);

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_RAW_BYTES;
      const end = Math.min(totalBytes, start + CHUNK_RAW_BYTES);
      const chunkU8 = await readSliceAsUint8(record.data, start, end);
      const chunkId = `${metaPayload.id}_c${i}`;
      const chunkPayload = {
        id: chunkId,
        bookId: metaPayload.id,
        index: i,
        dataB64: uint8ToBase64(chunkU8),
        published: Boolean(metaPayload.published),
        scope: metaPayload.scope,
        ownerEmail: metaPayload.ownerEmail || '',
        updatedAt: nowIso
      };
      await mods.setDoc(mods.doc(db, CHUNKS_COL, chunkId), chunkPayload);
      if (onProgress) onProgress({ step: 'upload', current: i + 1, total: totalChunks, silent: isVisitorSubmission });
    }

    const updated = { ...record, scope: metaPayload.scope, totalChunks, updatedAt: nowIso, cloudSynced: true };
    await idbPut(updated);
    return { synced: true, totalChunks };
  }

  async function saveNewBook({ title, category, file, coverFile, outline, published, preInspected }, onProgress) {
    const curEmail = getCurrentUserEmail();
    if (!curEmail) throw new Error('يجب تسجيل الدخول أولاً لإضافة كتاب.');
    const admin = isAdminUser();
    const scope = admin ? 'academy' : 'visitor_private';
    if (!file) throw new Error('يرجى اختيار ملف PDF من جهازك أولاً.');
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) throw new Error('يرجى كتابة اسم الكتاب أو المصحف.');

    if (onProgress) onProgress({ step: 'read', message: '📖 جاري حفظ وتجهيز ملف PDF بالكامل...' });
    const inspected = (preInspected && preInspected.numPages)
      ? preInspected
      : await inspectPdfBytes(file, cleanTitle || file.name);
    let coverDataUrl = inspected.autoCoverDataUrl || '';
    if (coverFile) {
      try {
        const customCover = await compressCoverImageFile(coverFile);
        if (customCover) coverDataUrl = customCover;
      } catch (_coverErr) {
        // Never block saving the book if custom cover fails; fallback smoothly to auto first-page cover
      }
    }

    const finalOutline = Array.isArray(outline) && outline.length
      ? sanitizeOutline(outline, inspected.numPages)
      : inspected.outline;
    const fileSize = Number(file.size || file.byteLength || 0);
    const totalChunks = Math.ceil(fileSize / CHUNK_RAW_BYTES);
    const nowIso = new Date().toISOString();
    const id = (admin ? 'lib-' : 'vlib-') + Date.now() + '-' + Math.random().toString(36).slice(2, 7);

    // Store native File/Blob directly in IndexedDB to support arbitrarily large books without RAM spikes
    const record = {
      id,
      scope,
      ownerEmail: curEmail,
      title: cleanTitle.slice(0, 200),
      category: String(category || 'المصحف').trim().slice(0, 80) || 'المصحف',
      fileName: String(file.name || 'book.pdf').slice(0, 255),
      coverDataUrl,
      numPages: inspected.numPages,
      outline: finalOutline,
      // Strict privacy lock: visitor uploads are NEVER published to other visitors, ONLY visible to Admin!
      published: admin ? (published !== false) : false,
      totalChunks,
      sizeBytes: fileSize,
      currentPage: 1,
      data: file,
      cloudSynced: false,
      addedAt: nowIso,
      updatedAt: nowIso
    };

    await idbPut(record);
    rememberRecentBytes(id, file);
    invalidatePubBooksCache();
    let cloudRes = { synced: false, reason: 'local_only' };
    try {
      cloudRes = await pushBookRecordToCloud(record, onProgress);
    } catch (err) {
      cloudRes = { synced: false, reason: err && err.message ? err.message : 'cloud_error' };
    }
    return { book: await idbGet(id), cloud: cloudRes };
  }

  async function updateBookMetadata(bookId, patch) {
    const rec = await idbGet(bookId);
    let baseRec = rec;
    if (!baseRec) {
      const all = await listBooks();
      baseRec = all.find((x) => x.id === bookId);
      if (!baseRec) throw new Error('الكتاب غير موجود.');
    }
    if (!canManageBook(baseRec)) {
      throw new Error('غير مصرح: لا يمكنك تعديل كتب الأكاديمية أو كتب المستخدمين الآخرين.');
    }
    const admin = isAdminUser();
    const scope = (baseRec.scope === 'visitor_private' || baseRec.scope === 'personal') ? 'visitor_private' : 'academy';
    let nextCover = baseRec.coverDataUrl || '';
    if (patch.coverFile) {
      try {
        const customCover = await compressCoverImageFile(patch.coverFile);
        if (customCover) nextCover = customCover;
      } catch (_coverErr) {}
    } else if (patch.coverDataUrl !== undefined) {
      nextCover = String(patch.coverDataUrl || '').slice(0, 445000);
    }
    const nowIso = new Date().toISOString();
    const updated = {
      ...baseRec,
      scope: (admin && baseRec.scope === 'visitor_private' && patch.published) ? 'academy' : scope,
      ownerEmail: (admin && baseRec.scope === 'visitor_private' && patch.published) ? '' : (baseRec.ownerEmail || getCurrentUserEmail()),
      title: patch.title !== undefined ? String(patch.title).trim().slice(0, 200) || baseRec.title : baseRec.title,
      category: patch.category !== undefined ? String(patch.category).trim().slice(0, 80) || baseRec.category : baseRec.category,
      coverDataUrl: nextCover,
      outline: patch.outline !== undefined ? sanitizeOutline(patch.outline, baseRec.numPages || 1) : baseRec.outline,
      published: admin
        ? (patch.published !== undefined ? Boolean(patch.published) : Boolean(baseRec.published))
        : false,
      updatedAt: nowIso
    };
    if (updated.data) {
      await idbPut(updated);
    }
    invalidatePubBooksCache();
    let cloudUpdated = false;
    if (admin) {
      const fb = await getFbCtx();
      if (fb && isCloudAdminReady()) {
        const meta = toCloudMetaDoc(updated);
        await fb.mods.setDoc(fb.mods.doc(fb.db, BOOKS_COL, bookId), meta);
        if (patch.published !== undefined && updated.totalChunks > 0) {
          const pubFlag = Boolean(updated.published);
          for (let i = 0; i < updated.totalChunks; i++) {
            const cid = `${bookId}_c${i}`;
            await fb.mods.setDoc(
              fb.mods.doc(fb.db, CHUNKS_COL, cid),
              { published: pubFlag, scope: meta.scope, updatedAt: nowIso },
              { merge: true }
            ).catch(() => {});
          }
        }
        if (updated.data) {
          await idbPut({ ...updated, cloudSynced: true });
        }
        cloudUpdated = true;
      }
    }
    return { book: updated, cloudUpdated };
  }

  async function deleteBook(bookId) {
    const localRec = await idbGet(bookId).catch(() => null);
    const admin = isAdminUser();
    if (localRec) {
      if (!canManageBook(localRec)) {
        throw new Error('غير مصرح: لا يمكنك حذف كتب الأكاديمية أو كتب المستخدمين الآخرين.');
      }
    } else if (!admin) {
      throw new Error('غير مصرح: لا يمكنك حذف كتب الأكاديمية.');
    }
    await idbDelete(bookId).catch(() => {});
    _recentBytesCache.delete(bookId);
    invalidatePubBooksCache();
    if (admin) {
      const fb = await getFbCtx();
      if (fb && isCloudAdminReady()) {
        const { db, mods } = fb;
        const chunkCount = (localRec && localRec.totalChunks) ? localRec.totalChunks : 0;
        let maxChunks = chunkCount;
        if (!maxChunks) {
          const snap = await mods.getDoc(mods.doc(db, BOOKS_COL, bookId)).catch(() => null);
          if (snap && snap.exists()) maxChunks = Number(snap.data().totalChunks || 0);
        }
        for (let i = 0; i < maxChunks; i++) {
          await mods.deleteDoc(mods.doc(db, CHUNKS_COL, `${bookId}_c${i}`)).catch(() => {});
        }
        await mods.deleteDoc(mods.doc(db, BOOKS_COL, bookId)).catch(() => {});
      }
    }
    return true;
  }

  async function syncPendingBooksToCloud(onProgress) {
    assertAdminAction('مزامنة المكتبة السحابية');
    const fb = await getFbCtx();
    if (!fb || !isCloudAdminReady()) {
      if (global.AyatAuthGate && global.AyatAuthGate.loginWithGoogle) {
        await global.AyatAuthGate.loginWithGoogle();
      }
    }
    const localAll = await idbGetAll();
    const pending = localAll.filter((b) => b && b.data && !b.cloudSynced && b.scope !== 'personal');
    let syncedCount = 0;
    for (const book of pending) {
      const res = await pushBookRecordToCloud(book, onProgress);
      if (res.synced) syncedCount++;
    }
    return { syncedCount, totalPending: pending.length };
  }

  async function listLocalCachedBooks() {
    const admin = isAdminUser();
    const curEmail = getCurrentUserEmail();
    const byId = new Map();
    try {
      const localList = await idbGetAll();
      for (const b of localList) {
        if (!b || !b.id) continue;
        const scope = (b.scope === 'visitor_private' || b.scope === 'personal') ? 'visitor_private' : 'academy';
        if (scope === 'visitor_private') {
          if (!admin && (!curEmail || String(b.ownerEmail || '').trim().toLowerCase() !== curEmail)) continue;
        } else if (!admin && !b.published) {
          continue;
        }
        byId.set(b.id, {
          ...b,
          scope,
          hasLocalBytes: Boolean(b.data && (b.data.size || b.data.byteLength)),
          data: undefined
        });
      }
    } catch (_e) {}
    const cachedCloud = !admin ? readPubBooksCache() : null;
    if (cachedCloud) {
      for (const d of cachedCloud) {
        if (!d || !d.id) continue;
        const docScope = (d.scope === 'visitor_private' || d.scope === 'personal') ? 'visitor_private' : 'academy';
        if (!d.published || docScope !== 'academy') continue;
        const prev = byId.get(d.id);
        byId.set(d.id, {
          ...d,
          scope: docScope,
          hasLocalBytes: prev ? prev.hasLocalBytes : false,
          currentPage: prev ? prev.currentPage : 1,
          cloudSynced: true
        });
      }
    }
    return Array.from(byId.values()).sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
  }

  async function listBooks() {
    const admin = isAdminUser();
    const curEmail = getCurrentUserEmail();
    const byId = new Map();

    // 1. Local IndexedDB books
    // Admin sees ALL books (including visitor submissions). Non-admins only see published Academy books
    // plus their own locally added copy (strictly isolated per email; zero cross-visitor visibility).
    try {
      const localList = await idbGetAll();
      for (const b of localList) {
        if (!b || !b.id) continue;
        const scope = (b.scope === 'visitor_private' || b.scope === 'personal') ? 'visitor_private' : 'academy';
        if (scope === 'visitor_private') {
          if (!admin && (!curEmail || String(b.ownerEmail || '').trim().toLowerCase() !== curEmail)) continue;
        } else {
          if (!admin && !b.published) continue;
        }
        byId.set(b.id, {
          ...b,
          scope,
          hasLocalBytes: Boolean(b.data && (b.data.size || b.data.byteLength)),
          data: undefined // keep metadata lightweight in list
        });
      }
    } catch (_e) {}

    // 2. Cloud Firestore books
    // Admin fetches ALL documents (capped with limit(500)).
    // Visitors query published academy books ONLY (capped limit(200) + 3-min session cache for 1M+ scale).
    const cachedCloud = !admin ? readPubBooksCache() : null;
    if (cachedCloud) {
      for (const d of cachedCloud) {
        if (!d || !d.id) continue;
        const docScope = (d.scope === 'visitor_private' || d.scope === 'personal') ? 'visitor_private' : 'academy';
        if (!d.published || docScope !== 'academy') continue;
        const prev = byId.get(d.id);
        byId.set(d.id, {
          ...d,
          scope: docScope,
          hasLocalBytes: prev ? prev.hasLocalBytes : false,
          currentPage: prev ? prev.currentPage : 1,
          cloudSynced: true
        });
      }
    } else {
      try {
        const fb = await getFbCtx();
        if (fb && fb.auth && fb.auth.currentUser) {
          const { db, mods } = fb;
          const colRef = mods.collection(db, BOOKS_COL);
          const q = admin
            ? (mods.limit ? mods.query(colRef, mods.limit(500)) : colRef)
            : (mods.limit
              ? mods.query(colRef, mods.where('published', '==', true), mods.limit(200))
              : mods.query(colRef, mods.where('published', '==', true)));
          const snap = await mods.getDocs(q).catch(() => null);
          if (snap) {
            const pubCloudList = [];
            snap.forEach((docSnap) => {
              const d = docSnap.data();
              if (!d || !d.id) return;
              const docScope = (d.scope === 'visitor_private' || d.scope === 'personal') ? 'visitor_private' : 'academy';
              if (!admin && (!d.published || docScope !== 'academy')) return;
              if (docScope === 'academy' && d.published) pubCloudList.push(d);
              const prev = byId.get(d.id);
              byId.set(d.id, {
                ...d,
                scope: docScope,
                hasLocalBytes: prev ? prev.hasLocalBytes : false,
                currentPage: prev ? prev.currentPage : 1,
                cloudSynced: true
              });
            });
            if (!admin) writePubBooksCache(pubCloudList);
          }
        }
      } catch (_e) {}
    }

    return Array.from(byId.values()).sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
  }

  async function getBookBytes(book, onProgress) {
    if (!book || !book.id) throw new Error('بيانات الكتاب غير مكتملة.');
    const curEmail = getCurrentUserEmail();
    const isPriv = book.scope === 'visitor_private' || book.scope === 'personal';
    if (isPriv) {
      if (!isAdminUser() && (!curEmail || String(book.ownerEmail || '').trim().toLowerCase() !== curEmail)) {
        throw new Error('هذا الكتاب غير متاح للعرض.');
      }
    } else if (!isAdminUser() && !book.published) {
      throw new Error('هذا الكتاب غير متاح للعرض حالياً.');
    }
    const memHit = _recentBytesCache.get(book.id);
    if (memHit && (memHit.size || memHit.byteLength)) {
      return memHit;
    }
    const localRec = await idbGet(book.id).catch(() => null);
    if (localRec && localRec.data && (localRec.data.size || localRec.data.byteLength)) {
      rememberRecentBytes(book.id, localRec.data);
      return localRec.data;
    }

    const fb = await getFbCtx();
    if (!fb || !fb.auth || !fb.auth.currentUser) {
      throw new Error('يرجى تسجيل الدخول لتحميل صفحات هذا الكتاب من السحابة.');
    }
    const total = Math.max(1, Number(book.totalChunks || 0));
    const parts = new Array(total);
    let doneCount = 0;

    // Parallel batched downloads cut cloud PDF fetch time ~5-6x!
    for (let base = 0; base < total; base += CLOUD_CHUNK_CONCURRENCY) {
      const end = Math.min(total, base + CLOUD_CHUNK_CONCURRENCY);
      const batchPromises = [];
      for (let i = base; i < end; i++) {
        const idx = i;
        batchPromises.push((async () => {
          const cid = `${book.id}_c${idx}`;
          const snap = await fb.mods.getDoc(fb.mods.doc(fb.db, CHUNKS_COL, cid));
          if (!snap || !snap.exists()) {
            throw new Error(`تعذر تحميل الجزء (${idx + 1}/${total}) من السحابة.`);
          }
          const d = snap.data();
          parts[idx] = base64ToUint8(d.dataB64 || '');
          doneCount += 1;
          if (onProgress) onProgress({ step: 'download', current: doneCount, total });
        })());
      }
      await Promise.all(batchPromises);
    }

    const blob = new Blob(parts, { type: 'application/pdf' });
    rememberRecentBytes(book.id, blob);
    // Cache locally for instant future opens without granting edit permissions
    await idbPut({
      ...book,
      data: blob,
      hasLocalBytes: true,
      cloudSynced: true
    }).catch(() => {});
    return blob;
  }

  async function prefetchPublishedBooksIdle() {
    if (_prefetchPromise) return _prefetchPromise;
    _prefetchPromise = (async () => {
      try {
        const list = await listBooks();
        const candidates = list.filter((b) =>
          b && !b.hasLocalBytes && b.published && b.scope === 'academy' && Number(b.totalChunks || 0) > 0 && Number(b.totalChunks || 0) <= 85
        ).slice(0, 3);
        for (const bk of candidates) {
          await getBookBytes(bk).catch(() => null);
        }
      } catch (_e) {}
    })().finally(() => {
      _prefetchPromise = null;
    });
    return _prefetchPromise;
  }

  async function openPdfDocument(source) {
    const lib = await ensurePdfJs();
    if (typeof Blob !== 'undefined' && source instanceof Blob) {
      const url = URL.createObjectURL(source);
      const pdfDoc = await lib.getDocument({ url, enableXfa: false }).promise;
      pdfDoc.__ayatBlobUrl = url;
      return pdfDoc;
    }
    const copy = new Uint8Array(source.byteLength);
    copy.set(new Uint8Array(source));
    return lib.getDocument({ data: copy, enableXfa: false }).promise;
  }

  async function closePdfDocument(pdfDoc) {
    if (!pdfDoc) return;
    if (pdfDoc.__ayatBlobUrl) {
      try { URL.revokeObjectURL(pdfDoc.__ayatBlobUrl); } catch (_e) {}
      pdfDoc.__ayatBlobUrl = '';
    }
    try { await pdfDoc.destroy(); } catch (_e) {}
  }

  async function renderPdfPageHd(pdfDoc, pageNum, canvas, zoom = 1.35) {
    const page = await pdfDoc.getPage(pageNum);
    const isMobile = (global.innerWidth || 1280) <= 768;
    const rawDpr = global.devicePixelRatio || 1;
    let dpr = isMobile ? Math.min(1.55, Math.max(1.2, rawDpr)) : Math.max(1.5, Math.min(2.2, rawDpr * 1.25));
    const viewport = page.getViewport({ scale: zoom });
    const basePx = Math.max(1, viewport.width * viewport.height);
    const maxPxBudget = isMobile ? 1900000 : 4800000;
    if (basePx * dpr * dpr > maxPxBudget) {
      dpr = Math.max(1, Math.sqrt(maxPxBudget / basePx));
    }
    canvas.width = Math.round(viewport.width * dpr);
    canvas.height = Math.round(viewport.height * dpr);
    canvas.style.width = `${Math.round(viewport.width)}px`;
    canvas.style.height = `${Math.round(viewport.height)}px`;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, Math.round(viewport.width), Math.round(viewport.height));
    const task = page.render({ canvasContext: ctx, viewport, intent: 'display' });
    await task.promise;
    return { width: viewport.width, height: viewport.height };
  }

  async function updateCurrentPageLocal(bookId, pageNum) {
    try {
      const rec = await idbGet(bookId);
      if (rec) {
        rec.currentPage = Math.max(1, Math.round(Number(pageNum) || 1));
        await idbPut(rec);
      }
    } catch (_e) {}
  }

  global.AyatDigitalLibrary = {
    getCurrentUserEmail,
    isAdminUser,
    isCloudAdminReady,
    canManageBook,
    ensurePdfJs,
    inspectPdfBytes,
    compressCoverImageFile,
    listLocalCachedBooks,
    listBooks,
    saveNewBook,
    updateBookMetadata,
    deleteBook,
    syncPendingBooksToCloud,
    getBookBytes,
    prefetchPublishedBooksIdle,
    openPdfDocument,
    closePdfDocument,
    renderPdfPageHd,
    updateCurrentPageLocal
  };
})(window);
