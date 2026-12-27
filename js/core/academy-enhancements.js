/* ==========================================================================
   إضافات بوابة الأكاديمية:
   1) مكتبة كتب ومناهج PDF للمالكة فقط (حفظ في IndexedDB + عرض فوري 100% HD)
   2) ربط مشغل جميع القراء (247+ قارئ) وجميع القراءات والروايات (20 رواية) بالمصحف
   ========================================================================== */
(function (global) {
  'use strict';

  let _books = [];
  let _activeBookId = null;
  let _activePdfDoc = null;
  let _activeNourBufDoc = null;
  let _renderSeq = 0;

  function isOwner() {
    if (global.AyatAuthGate && typeof global.AyatAuthGate.isOwner === 'function') {
      return global.AyatAuthGate.isOwner();
    }
    return typeof global.isOwnerEditAllowed === 'function' ? global.isOwnerEditAllowed() : false;
  }

  function hasActiveHdDoc() {
    return Boolean(_activePdfDoc || _activeNourBufDoc);
  }

  function activeDoc() {
    return _activePdfDoc || _activeNourBufDoc || null;
  }

  async function openBookById(bookId) {
    const rec = _books.find((b) => b.id === bookId);
    if (!rec || !rec.data || !global.AyatPdfHd) return false;
    _activeBookId = rec.id;
    renderShelfUi();
    setStatus(`⏳ جاري فتح كتاب «${rec.title}» بجودة 100%...`);
    if (typeof global.setNourDisplayMode === 'function') global.setNourDisplayMode('pdf');
    _activePdfDoc = await global.AyatPdfHd.openPdfDocument(rec.data).catch(() => null);
    if (!_activePdfDoc) {
      setStatus('⚠️ تعذر تشغيل محرك PDF.js الآن — تأكدي من الاتصال بالإنترنت ثم أعيدي المحاولة.');
      return false;
    }
    const targetPage = Math.max(1, Number(rec.currentPage) || 1);
    const pi = document.getElementById('nour-page-input');
    if (pi) {
      pi.max = String(_activePdfDoc.numPages || 500);
      pi.value = String(targetPage);
    }
    if (typeof global.nourOverlay !== 'undefined' && global.nourOverlay && global.nourOverlay.syncPage) {
      global.nourOverlay.syncPage(targetPage);
    }
    const ok = await renderCurrentBookPage(targetPage);
    setStatus(`✅ «${rec.title}» (${_activePdfDoc.numPages} صفحة) — جودة الطباعة الفائقة 100% مفعّلة ✓`);
    return ok;
  }

  async function loadPrimaryNourHdBuffer(fileName, arrayBuffer) {
    if (!global.AyatPdfHd || !arrayBuffer) return false;
    _activeBookId = null;
    _activePdfDoc = null;
    _activeNourBufDoc = await global.AyatPdfHd.openPdfDocument(arrayBuffer).catch(() => null);
    renderShelfUi();
    if (!_activeNourBufDoc) return false;
    if (typeof global.setNourDisplayMode === 'function') global.setNourDisplayMode('pdf');
    await renderCurrentBookPage(1);
    setStatus(`✅ تم رفع وتشغيل «${fileName}» بجودة 100% فورية ✓`);
    return true;
  }

  async function renderCurrentBookPage(pageNum) {
    const doc = activeDoc();
    const canvas = document.getElementById('nour-pdfjs-canvas');
    const frame = document.getElementById('nour-frame');
    const vpEl = document.getElementById('nour-pdf-viewport');
    const empty = document.getElementById('nour-empty-state');
    const drawCv = document.getElementById('nour-draw-canvas');
    if (!doc || !canvas) return false;

    const mySeq = ++_renderSeq;
    if (empty) empty.classList.add('hidden');
    if (frame) frame.classList.add('hidden');
    canvas.classList.remove('hidden');
    if (drawCv) drawCv.classList.remove('hidden');

    const zoomSel = document.getElementById('nour-zoom-select');
    const zoomRaw = zoomSel ? zoomSel.value : 'FitH';
    const baseW = Math.max(480, (vpEl && vpEl.clientWidth ? vpEl.clientWidth - 20 : 880));
    let targetW = baseW;
    if (zoomRaw === 'Fit') targetW = Math.max(420, Math.round(baseW * 0.78));
    else if (zoomRaw === 'FitH') targetW = baseW;
    else {
      const pct = Number(zoomRaw);
      if (pct > 0) targetW = Math.round(baseW * (pct / 100));
    }

    const res = await global.AyatPdfHd.renderPageUltraHd(doc, pageNum, canvas, targetW);
    if (mySeq !== _renderSeq) return false;
    if (res && res.ok) {
      if (drawCv) {
        drawCv.style.width = `${res.cssWidth}px`;
        drawCv.style.height = `${res.cssHeight}px`;
      }
      const totEl = document.getElementById('owner-book-page-meta');
      if (totEl) totEl.textContent = `صفحة ${res.pageNum} / ${res.numPages}`;
      if (_activeBookId && isOwner()) {
        global.AyatPdfHd.updateBookPage(_activeBookId, res.pageNum);
      }
    }
    return Boolean(res && res.ok);
  }

  function setStatus(msg) {
    const st = document.getElementById('nour-status');
    if (st) st.textContent = msg || '';
  }

  async function handleNourUpload(event) {
    if (!isOwner()) return;
    const file = event && event.target && event.target.files && event.target.files[0];
    if (!file || !file.arrayBuffer) return;
    setStatus(`⏳ جاري تجهيز «${file.name}» بجودة 100%...`);
    const buf = await file.arrayBuffer();
    if (typeof global.sabooraSaveIdbKey === 'function') {
      await global.sabooraSaveIdbKey('nour_pdf_file', { name: file.name, type: file.type || 'application/pdf', data: buf });
    }
    const ok = await loadPrimaryNourHdBuffer(file.name, buf);
    if (!ok) {
      const blobUrl = URL.createObjectURL(new Blob([buf], { type: file.type || 'application/pdf' }));
      if (typeof global.setNourSource === 'function') {
        global.setNourSource(blobUrl, false, `تم فتح ${file.name}`);
      }
    }
    if (typeof global.saveAllBookWorkNow === 'function') global.saveAllBookWorkNow();
  }

  async function handleCustomBookUpload(event) {
    if (!isOwner()) return;
    const file = event && event.target && event.target.files && event.target.files[0];
    if (!file || !global.AyatPdfHd) return;
    const titleInp = document.getElementById('owner-book-title-input');
    const customTitle = (titleInp ? titleInp.value : '').trim() || file.name.replace(/\.pdf$/i, '');
    setStatus(`⏳ جاري رفع كتاب «${customTitle}» من جهازك بجودة 100%...`);
    try {
      const buf = await file.arrayBuffer();
      const doc = await global.AyatPdfHd.openPdfDocument(buf);
      const numPages = doc ? (doc.numPages || 1) : 1;
      const saved = await global.AyatPdfHd.saveBook({
        title: customTitle,
        fileName: file.name,
        numPages,
        currentPage: 1,
        data: buf
      });
      if (titleInp) titleInp.value = '';
      event.target.value = '';
      _books = await global.AyatPdfHd.listBooks();
      await openBookById(saved.id);
    } catch (err) {
      setStatus('⚠️ ' + (err && err.message ? err.message : 'تعذر رفع الكتاب'));
    }
  }

  async function deleteActiveCustomBook() {
    if (!isOwner() || !_activeBookId || !global.AyatPdfHd) return;
    const target = _books.find((b) => b.id === _activeBookId);
    if (!target || !global.confirm(`هل تريدين حذف كتاب "${target.title}"؟`)) return;
    await global.AyatPdfHd.deleteBook(_activeBookId);
    _activeBookId = null;
    _activePdfDoc = null;
    _books = await global.AyatPdfHd.listBooks();
    renderShelfUi();
    if (_books.length) {
      await openBookById(_books[0].id);
    } else if (typeof global.setNourDisplayMode === 'function') {
      global.setNourDisplayMode('lessons');
      setStatus('تم حذف الكتاب.');
    }
  }

  function renderShelfUi() {
    const shelf = document.getElementById('owner-books-shelf');
    if (!shelf) return;
    const owner = isOwner();

    shelf.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
          <span style="font-weight:900;color:#5b21b6;">📚 مكتبة الكتب المرفوعة:</span>
          <button type="button" id="shelf-btn-nour-default" style="padding:4px 10px;border-radius:10px;border:1.5px solid ${!_activeBookId ? '#7c3aed' : '#cbd5e1'};background:${!_activeBookId ? '#ede9fe' : '#fff'};font-weight:800;cursor:pointer;">📘 نور البيان / الدروس</button>
          ${_books.map((b) => `
            <button type="button" data-book-id="${b.id}" style="padding:4px 10px;border-radius:10px;border:1.5px solid ${_activeBookId === b.id ? '#7c3aed' : '#cbd5e1'};background:${_activeBookId === b.id ? '#7c3aed' : '#fff'};color:${_activeBookId === b.id ? '#fff' : '#0f172a'};font-weight:800;cursor:pointer;">📖 ${b.title} (${b.numPages}ص)</button>
          `).join('')}
          <span id="owner-book-page-meta" style="font-weight:800;color:#0f766e;"></span>
        </div>
        ${owner ? `
          <div class="owner-only-ctl" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
            <input id="owner-book-title-input" type="text" placeholder="اسم الكتاب (اختياري)..." style="padding:4px 8px;border-radius:9px;border:1.5px solid #cbd5e1;background:#fff;font-size:11.5px;width:140px;" />
            <label style="padding:5px 11px;border-radius:10px;background:#7c3aed;color:#fff;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:4px;">
              ➕ إضافة أي كتاب PDF من جهازي (جودة 100%)
              <input id="owner-book-file-input" type="file" accept="application/pdf,.pdf" class="hidden" />
            </label>
            ${_activeBookId ? '<button type="button" id="owner-book-delete-btn" style="padding:5px 10px;border-radius:10px;border:1.5px solid #fca5a5;background:#fef2f2;color:#b91c1c;font-weight:800;cursor:pointer;">🗑️ حذف الكتاب</button>' : ''}
          </div>
        ` : '<span style="padding:3px 9px;border-radius:999px;background:#ecfdf5;color:#065f46;font-weight:800;font-size:11px;">🔒 عرض بجودة 100% (الإضافة والحذف للمالكة فقط)</span>'}
      </div>
    `;

    shelf.querySelector('#shelf-btn-nour-default')?.addEventListener('click', () => {
      _activeBookId = null;
      _activePdfDoc = null;
      renderShelfUi();
      if (_activeNourBufDoc && typeof global.setNourDisplayMode === 'function') {
        global.setNourDisplayMode('pdf');
        renderCurrentBookPage(1);
      } else if (typeof global.setNourDisplayMode === 'function') {
        global.setNourDisplayMode('lessons');
      }
    });

    shelf.querySelectorAll('[data-book-id]').forEach((btn) => {
      btn.addEventListener('click', () => openBookById(btn.dataset.bookId));
    });

    shelf.querySelector('#owner-book-file-input')?.addEventListener('change', handleCustomBookUpload);
    shelf.querySelector('#owner-book-delete-btn')?.addEventListener('click', deleteActiveCustomBook);
  }

  async function init() {
    if (global.AyatPdfHd) {
      _books = await global.AyatPdfHd.listBooks().catch(() => []);
    }
    renderShelfUi();
    const recDock = document.getElementById('academy-reciters-dock');
    if (recDock && global.AyatReciters && typeof global.AyatReciters.mountPlayerWidget === 'function') {
      global.AyatReciters.mountPlayerWidget(recDock, {
        surah: typeof global.currentSurahNum === 'number' ? global.currentSurahNum : 1,
        onSurahChange: (sNum) => {
          if (typeof global.selectSurahByNumber === 'function') global.selectSurahByNumber(String(sNum));
        }
      });
    }
  }

  global.AyatAcademyEnhancements = {
    init,
    renderShelfUi,
    hasActiveHdDoc,
    loadPrimaryNourHdBuffer,
    renderCurrentBookPage,
    handleNourUpload,
    openBookById
  };
})(window);
