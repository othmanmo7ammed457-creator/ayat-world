/**
 * Digital Library Screen Controller (المكتبة الإلكترونية 📚)
 * - Strictly separates Admin authoring controls from Student/Teacher read-only browsing.
 * - Includes persistent local IndexedDB + Cloud Firestore sync,
 *   ultra-HD PDF reader, extracted/editable Table of Contents sidebar,
 *   and smooth centered collapsible edge arrow with persisted collapse state.
 */
(function (global) {
  'use strict';

  const LS_SIDEBAR_COLLAPSED = 'ayat_library_sidebar_collapsed_v1';
  const CATEGORY_DEFS = [
    { id: 'الكل', label: 'الكل', aliases: [] },
    { id: 'المصحف', label: '📖 المصحف', aliases: ['المصحف', 'المصاحف والتجويد'] },
    { id: 'نور البيان', label: '🌟 نور البيان', aliases: ['نور البيان', 'نور البيان والتأسيس'] },
    { id: 'القصص', label: '📚 القصص', aliases: ['القصص', 'القصص والأذكار'] },
    { id: 'كتب متنوعة', label: '📘 مناهج وكتب أخرى', aliases: ['كتب متنوعة', 'المناهج التعليمية'] }
  ];

  function normalizeCategoryId(rawCat) {
    const val = String(rawCat || '').trim();
    const match = CATEGORY_DEFS.find((c) => c.id === val || (c.aliases && c.aliases.includes(val)));
    return match && match.id !== 'الكل' ? match.id : 'المصحف';
  }

  let _books = [];
  let _activeCategory = 'الكل';
  let _searchQuery = '';
  let _currentBook = null;
  let _pdfDoc = null;
  let _currentPage = 1;
  let _zoom = 1.25;
  let _fitWidth = true;
  let _rendering = false;
  let _pendingRender = false;
  let _tocFilter = '';
  let _inspectedDraft = null;
  let _editingBookId = null;
  let _domMounted = false;

  // Integrated Quran Reciters + Uploaded Mushaf PDF Studio State
  const LS_MUSHAF_OFFSETS = 'ayat_mushaf_offsets_v1';
  const _qState = {
    studioOpen: false,
    readerMode: 'reciter', // 'reciter' | 'teacher'
    riwayaId: 'all',
    reciterSearch: '',
    reciterId: 123,
    moshafIdx: 1, // Default: Mishary Al-Afasy — Hafs المرتل الكامل (114/114)
    ayahEditionId: 'ar.alafasy',
    surahNum: 1,
    fromAyah: 1,
    toAyah: 7,
    repeatCount: 1,
    repeatScope: 'ayah', // 'ayah' (repeat each ayah N times) | 'range' (loop whole range N times)
    currentAyah: 1,
    currentRepeat: 1,
    isPlaying: false,
    pageOffset: 0,
    autoFollowPage: true,
    statusMsg: 'جاهز للتلاوة والمتابعة'
  };
  let _qAudio = null;
  let _surahWindows = null; // Cached [{ ayah, start, end }] when streaming full surah MP3
  let _surahWindowsKey = '';
  let _lastSeekingGuardAt = 0;
  let _pageTextCache = new Map();
  let _surahPageCache = new Map();
  let _renderedPages = new Set();
  let _renderQueueRunning = false;
  let _queuedRenderPage = null;
  let _queuedZoomChanged = false;
  let _pageAspectRatio = 1.414;
  let _pagePdfWidth = 612;
  let _scrollSyncRaf = 0;
  let _programmaticScrollUntil = 0;
  let _lastUserScrollAt = 0;
  let _pageNavEpoch = 0;

  function loadBookMushafOffset(bookId) {
    try {
      const map = JSON.parse(global.localStorage.getItem(LS_MUSHAF_OFFSETS) || '{}');
      return map && map[bookId] !== undefined ? Number(map[bookId]) : null;
    } catch (_e) {
      return null;
    }
  }

  function saveBookMushafOffset(bookId, offsetVal) {
    if (!bookId) return;
    try {
      const map = JSON.parse(global.localStorage.getItem(LS_MUSHAF_OFFSETS) || '{}');
      map[bookId] = Math.round(Number(offsetVal) || 0);
      global.localStorage.setItem(LS_MUSHAF_OFFSETS, JSON.stringify(map));
    } catch (_e) {}
  }

  function isOwner() {
    return Boolean(global.AyatDigitalLibrary && global.AyatDigitalLibrary.isAdminUser());
  }

  function canManageBook(book) {
    return Boolean(global.AyatDigitalLibrary && typeof global.AyatDigitalLibrary.canManageBook === 'function' && global.AyatDigitalLibrary.canManageBook(book));
  }

  function isCloudAdminReady() {
    return Boolean(global.AyatDigitalLibrary && global.AyatDigitalLibrary.isCloudAdminReady());
  }

  let _mobileSidebarCollapsed = true;

  function isMobileViewport() {
    return (global.innerWidth || 1280) <= 768;
  }

  function readSidebarCollapsed() {
    if (isMobileViewport()) return _mobileSidebarCollapsed;
    try {
      return global.localStorage.getItem(LS_SIDEBAR_COLLAPSED) === '1';
    } catch (_e) {
      return false;
    }
  }

  function saveSidebarCollapsed(collapsed) {
    if (isMobileViewport()) {
      _mobileSidebarCollapsed = Boolean(collapsed);
      return;
    }
    try {
      if (collapsed) global.localStorage.setItem(LS_SIDEBAR_COLLAPSED, '1');
      else global.localStorage.removeItem(LS_SIDEBAR_COLLAPSED);
    } catch (_e) {}
  }

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatOutlineToText(outline) {
    return (Array.isArray(outline) ? outline : [])
      .map((item) => `${item.title} | ${item.page}`)
      .join('\n');
  }

  function parseOutlineText(text, numPages) {
    const maxP = Math.max(1, Number(numPages) || 5000);
    const lines = String(text || '').split(/\r?\n/);
    const out = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parts = trimmed.split('|');
      if (parts.length >= 2) {
        const title = parts.slice(0, -1).join('|').trim().slice(0, 140);
        const page = Math.max(1, Math.min(maxP, Math.round(Number(parts[parts.length - 1].trim()) || 1)));
        if (title) out.push({ title, page, level: 0 });
      } else {
        out.push({ title: trimmed.slice(0, 140), page: 1, level: 0 });
      }
      if (out.length >= 500) break;
    }
    return out;
  }

  function mountShell() {
    const sec = document.getElementById('screen-library');
    if (!sec) return null;
    if (_domMounted && sec.querySelector('#lib-shelf-view')) return sec;
    _domMounted = true;

    sec.innerHTML = `
      <div class="lib-container">
        <!-- Shelf View -->
        <div id="lib-shelf-view">
          <div class="lib-hero-bar">
            <div>
              <h1 class="lib-hero-title">📚 المكتبة الإلكترونية</h1>
              <p class="lib-hero-sub" id="lib-hero-sub-text">مجموعة منتقاة من المصاحف والكتب التعليمية بتنسيق واضح وعالي الدقة</p>
            </div>
            <div class="lib-hero-actions" id="lib-hero-actions"></div>
          </div>

          <div id="lib-cloud-banner-slot"></div>

          <div class="lib-filter-bar" style="margin-top:14px;">
            <div class="lib-pills" id="lib-category-pills"></div>
            <div class="lib-search-wrap">
              <input type="search" id="lib-search-inp" class="lib-search-input" placeholder="🔍 ابحث عن كتاب أو مصحف..." />
            </div>
          </div>

          <div id="lib-shelf-grid" class="lib-shelf-grid" style="margin-top:16px;"></div>
        </div>

        <!-- Book Reader View -->
        <div id="lib-reader-view" class="lib-reader-shell hidden">
          <div class="lib-reader-topbar">
            <div class="lib-reader-left">
              <button type="button" id="lib-back-shelf-btn" class="lib-ctrl-btn">← العودة للمكتبة</button>
              <span id="lib-reader-book-title" class="lib-reader-title"></span>
            </div>

            <div class="lib-reader-center">
              <button type="button" id="lib-prev-page-btn" class="lib-ctrl-btn" title="الصفحة السابقة">◀ السابقة</button>
              <span style="font-weight:800;font-size:0.86rem;color:#831843;">
                صفحة <input type="number" id="lib-page-jump-input" class="lib-page-jump-input" min="1" value="1" />
                من <span id="lib-total-pages-lbl">1</span>
              </span>
              <button type="button" id="lib-next-page-btn" class="lib-ctrl-btn" title="الصفحة التالية">التالية ▶</button>
            </div>

            <div class="lib-reader-right">
              <button type="button" id="lib-q-studio-toggle-btn" class="lib-ctrl-btn" style="border-color:#38bdf8;color:#0369a1;">🎧 القراء والمقرأة</button>
              <button type="button" id="lib-zoom-out-btn" class="lib-ctrl-btn">➖</button>
              <span id="lib-zoom-lbl" style="font-weight:900;font-size:0.84rem;color:#9d174d;min-width:44px;text-align:center;">125%</span>
              <button type="button" id="lib-zoom-in-btn" class="lib-ctrl-btn">➕</button>
              <button type="button" id="lib-fit-width-btn" class="lib-ctrl-btn">⛶ ملائمة العرض</button>
            </div>
          </div>

          <!-- Integrated All-Reciters & Qiraat Studio inside Uploaded Mushaf -->
          <div id="lib-quran-studio" class="lib-quran-studio is-compact-hidden"></div>

          <div id="lib-reader-body" class="lib-reader-body">
            <!-- Sidebar Table of Contents -->
            <aside id="lib-sidebar" class="lib-sidebar" aria-label="فهرس الكتاب">
              <div class="lib-sidebar-head">
                <div class="lib-sidebar-head-row">
                  <h2 class="lib-sidebar-title">📑 الفهرس الجانبي</h2>
                  <span id="lib-sidebar-admin-slot"></span>
                </div>
                <input type="search" id="lib-toc-filter-inp" class="lib-toc-filter" placeholder="ابحث في السور أو العناوين..." />
              </div>
              <div id="lib-toc-list" class="lib-toc-list"></div>
            </aside>

            <!-- Smooth Centered Edge Arrow -->
            <button type="button" id="lib-sidebar-toggle-btn" class="lib-sidebar-edge-arrow" aria-label="إخفاء أو إظهار الفهرس" aria-expanded="true" title="إخفاء الفهرس">◀</button>

            <!-- Fixed Main Reading Column (Stage scrolls independently on zoom) -->
            <div class="lib-reader-main-col">
              <div id="lib-reader-stage" class="lib-reader-stage">
                <div id="lib-reader-status" class="lib-reader-loading hidden"></div>
                <div id="lib-pages-stack" class="lib-pages-stack"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Admin-Only Modal Mount (never populated unless isOwner()) -->
      <div id="lib-admin-modal-host"></div>
    `;

    bindStaticEvents();
    return sec;
  }

  function bindStaticEvents() {
    const searchInp = document.getElementById('lib-search-inp');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        _searchQuery = String(searchInp.value || '').trim().toLowerCase();
        renderShelfGrid();
      });
    }

    document.getElementById('lib-back-shelf-btn')?.addEventListener('click', closeBookReader);
    document.getElementById('lib-prev-page-btn')?.addEventListener('click', () => goToPage(_currentPage - 1));
    document.getElementById('lib-next-page-btn')?.addEventListener('click', () => goToPage(_currentPage + 1));

    const jumpInp = document.getElementById('lib-page-jump-input');
    if (jumpInp) {
      jumpInp.addEventListener('change', () => goToPage(Number(jumpInp.value) || 1));
      jumpInp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          goToPage(Number(jumpInp.value) || 1);
        }
      });
    }

    document.getElementById('lib-zoom-in-btn')?.addEventListener('click', () => {
      _fitWidth = false;
      _zoom = Math.min(2.8, Math.round((_zoom + 0.15) * 100) / 100);
      updateZoomLabel();
      scheduleRenderPage(true);
    });

    document.getElementById('lib-zoom-out-btn')?.addEventListener('click', () => {
      _fitWidth = false;
      _zoom = Math.max(0.5, Math.round((_zoom - 0.15) * 100) / 100);
      updateZoomLabel();
      scheduleRenderPage(true);
    });

    document.getElementById('lib-fit-width-btn')?.addEventListener('click', () => {
      _fitWidth = true;
      scheduleRenderPage(true);
    });

    document.getElementById('lib-q-studio-toggle-btn')?.addEventListener('click', () => {
      _qState.studioOpen = !_qState.studioOpen;
      renderQuranStudioUi();
      lockReaderShellViewport();
      drawBabyBluePdfHighlight();
    });

    // Ctrl + Wheel / Pinch inside stage zooms ONLY the book canvas without shifting sidebar or platform
    const stageEl = document.getElementById('lib-reader-stage');
    if (stageEl) {
      stageEl.addEventListener('wheel', (ev) => {
        if (!ev.ctrlKey && !ev.metaKey) return;
        ev.preventDefault();
        _fitWidth = false;
        const delta = ev.deltaY < 0 ? 0.12 : -0.12;
        _zoom = Math.max(0.5, Math.min(2.8, Math.round((_zoom + delta) * 100) / 100));
        updateZoomLabel();
        scheduleRenderPage(true);
      }, { passive: false });

      stageEl.addEventListener('scroll', () => {
        if (!_pdfDoc || Date.now() < _programmaticScrollUntil) return;
        _lastUserScrollAt = Date.now();
        syncCurrentPageFromScroll();
      }, { passive: true });
    }

    document.getElementById('lib-sidebar-toggle-btn')?.addEventListener('click', () => {
      const next = !readSidebarCollapsed();
      saveSidebarCollapsed(next);
      applySidebarCollapsedState(next);
      if (_fitWidth && _pdfDoc && !isMobileViewport()) {
        setTimeout(() => scheduleRenderPage(), 350);
      }
    });

    const tocFilterInp = document.getElementById('lib-toc-filter-inp');
    if (tocFilterInp) {
      tocFilterInp.addEventListener('input', () => {
        _tocFilter = String(tocFilterInp.value || '').trim().toLowerCase();
        renderSidebarOutline();
      });
    }

    global.addEventListener('resize', () => {
      const rv = document.getElementById('lib-reader-view');
      if (rv && !rv.classList.contains('hidden')) {
        lockReaderShellViewport();
        if (_pdfDoc && _fitWidth) {
          scheduleRenderPage(true);
        } else {
          drawBabyBluePdfHighlight();
        }
      }
    });
  }

  function lockReaderShellViewport() {
    const shell = document.getElementById('lib-reader-view');
    if (!shell || shell.classList.contains('hidden')) return;
    const rect = shell.getBoundingClientRect();
    if (rect.top >= 0 && global.innerHeight > 420) {
      const minH = isMobileViewport() ? 420 : 660;
      const targetH = Math.max(minH, Math.floor(global.innerHeight - rect.top - 10));
      shell.style.height = `${targetH}px`;
    }
  }

  /* =========================================================
     Integrated Mushaf Reciters Studio (247+ Reciters, 20 Qiraat,
     Open 1..100 Repeat, Reciter/Teacher Mode, Baby Blue Highlight)
  ========================================================= */

  function normArText(str) {
    return String(str || '')
      .normalize('NFKC')
      .replace(/\u0640/g, '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱٲٳٵ]/g, 'ا')
      .replace(/[ؤ]/g, 'و')
      .replace(/[ئ]/g, 'ي')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[﴿﴾۝۞،؛؟ـ«»]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function getNormalizedPageText(pageNum) {
    if (!_pdfDoc || pageNum < 1 || pageNum > _pdfDoc.numPages) return { items: [], fullNorm: '' };
    let cached = _pageTextCache.get(pageNum);
    if (cached && cached.fullNorm !== undefined) return cached;
    try {
      const page = await _pdfDoc.getPage(pageNum);
      const txtContent = await page.getTextContent().catch(() => null);
      const items = txtContent && Array.isArray(txtContent.items) ? txtContent.items : [];
      const joined = items.map((it) => it.str || '').join(' ');
      const fullNorm = normArText(joined);
      const rec = { items, fullNorm };
      _pageTextCache.set(pageNum, rec);
      return rec;
    } catch (_e) {
      return { items: [], fullNorm: '' };
    }
  }

  function buildAyahMatchTokens(ayahText) {
    const tokens = normArText(ayahText).split(' ').filter((w) => w.length >= 2);
    return tokens;
  }

  function textMatchesAyah(fullNorm, ayahText) {
    if (!fullNorm || !ayahText) return false;
    const words = buildAyahMatchTokens(ayahText);
    if (!words.length) return false;
    const revWords = words.map((w) => w.split('').reverse().join(''));
    let hits = 0;
    let revHits = 0;
    const sample = words.slice(0, 6);
    for (let i = 0; i < sample.length; i++) {
      if (fullNorm.includes(sample[i])) hits += 1;
      if (fullNorm.includes(revWords[i])) revHits += 1;
    }
    const need = sample.length >= 3 ? Math.ceil(sample.length * 0.65) : sample.length;
    return hits >= need || revHits >= need;
  }

  async function locateUploadedPdfPageForAyah(surahNum, ayahNum) {
    if (!_pdfDoc) return 1;
    const maxP = _pdfDoc.numPages;
    const sObj = global.RNQuran && global.RNQuran.getSurah ? global.RNQuran.getSurah(surahNum) : null;
    const targetAyahObj = sObj && Array.isArray(sObj.ayahs)
      ? (sObj.ayahs[Math.max(0, Math.min(sObj.ayahs.length - 1, Number(ayahNum || 1) - 1))] || sObj.ayahs[0])
      : null;

    // 1. Check baseline estimate from calibrated offset, PDF outline, or proportional page count in HER uploaded PDF
    const baselinePage = resolvePdfPageForAyah(surahNum, ayahNum);
    const cacheKey = `${_currentBook ? _currentBook.id : 'doc'}:${surahNum}:${ayahNum}`;
    if (_surahPageCache.has(cacheKey)) {
      return Math.max(1, Math.min(maxP, _surahPageCache.get(cacheKey)));
    }

    // 2. If HER uploaded PDF has a text layer, scan around baseline + proportional Mushaf position to find the exact Ayah text directly inside HER PDF!
    const probeSample = await getNormalizedPageText(baselinePage);
    if (targetAyahObj && probeSample.fullNorm.length > 15 && textMatchesAyah(probeSample.fullNorm, targetAyahObj.t)) {
      _surahPageCache.set(cacheKey, baselinePage);
      return baselinePage;
    }

    // Check if the uploaded PDF contains searchable Arabic text on nearby/cover pages
    const stdP = getStdPageForAyah(surahNum, ayahNum);
    const propPage = Math.max(1, Math.min(maxP, Math.round(((stdP - 1) / 603) * Math.max(1, maxP - 1)) + 1));
    const candidatePages = [];
    const seen = new Set();
    const pushCand = (p) => {
      if (p >= 1 && p <= maxP && !seen.has(p)) {
        seen.add(p);
        candidatePages.push(p);
      }
    };
    pushCand(baselinePage);
    pushCand(propPage);
    for (let d = 1; d <= 12; d++) {
      pushCand(baselinePage + d);
      pushCand(baselinePage - d);
      pushCand(propPage + d);
      pushCand(propPage - d);
    }

    const sMeta = global.RNQuran && global.RNQuran.getSurahMeta ? global.RNQuran.getSurahMeta(surahNum) : null;
    const surahNameNorm = sMeta ? normArText(sMeta.shortName || sMeta.name || '') : '';
    let hasAnyArabicText = /[\u0600-\u06FF]/.test(probeSample.fullNorm);
    let surahHeaderFallback = null;

    if (targetAyahObj) {
      for (const p of candidatePages) {
        const pt = await getNormalizedPageText(p);
        if (!pt.fullNorm) continue;
        if (/[\u0600-\u06FF]/.test(pt.fullNorm)) hasAnyArabicText = true;
        if (textMatchesAyah(pt.fullNorm, targetAyahObj.t)) {
          _surahPageCache.set(cacheKey, p);
          return p;
        }
        if (ayahNum <= 3 && !surahHeaderFallback && surahNameNorm && (pt.fullNorm.includes('سوره ' + surahNameNorm) || pt.fullNorm.includes(surahNameNorm))) {
          surahHeaderFallback = p;
        }
      }
    }

    if (surahHeaderFallback) {
      _surahPageCache.set(cacheKey, surahHeaderFallback);
      return surahHeaderFallback;
    }

    // Also scan full book sparsely if text-based PDF has large non-standard intro pages
    if (hasAnyArabicText && targetAyahObj && maxP <= 700) {
      for (let p = 1; p <= maxP; p++) {
        if (seen.has(p)) continue;
        const pt = await getNormalizedPageText(p);
        if (pt.fullNorm && textMatchesAyah(pt.fullNorm, targetAyahObj.t)) {
          _surahPageCache.set(cacheKey, p);
          return p;
        }
      }
    }

    return baselinePage;
  }

  function looksLikeMushafBook(book) {
    if (!book) return false;
    if (normalizeCategoryId(book.category) === 'المصحف') return true;
    const t = normArText(book.title || '');
    if (/مصحف|قران|تلاوه|جزء|سوره|حفص|ورش|قالون|شمرلي|مدينه|تجويد/i.test(t)) return true;
    return Number(book.numPages || 0) >= 300;
  }

  function autoDetectMushafOffset(book) {
    if (book && book.id) {
      const saved = loadBookMushafOffset(book.id);
      if (saved !== null && Number.isFinite(saved)) return saved;
    }
    const outline = Array.isArray(book && book.outline) ? book.outline : [];
    const knownPages = [
      { key: 'البقرة', std: 2 },
      { key: 'آل عمران', std: 50 },
      { key: 'النساء', std: 77 },
      { key: 'المائدة', std: 106 },
      { key: 'الفاتحة', std: 1 },
      { key: 'النبأ', std: 582 },
      { key: 'الناس', std: 604 }
    ];
    for (const kp of knownPages) {
      const hit = outline.find((o) => normArText(o.title || '').includes(normArText(kp.key)) && Number(o.page) > 0);
      if (hit) {
        return Math.round(Number(hit.page) - kp.std);
      }
    }
    if (Number(book && book.numPages) >= 604 && Number(book.numPages) <= 620) {
      return Number(book.numPages) - 604;
    }
    return 0;
  }

  function findSurahSpanFromOutline(book, surahNum) {
    const outline = Array.isArray(book && book.outline) ? book.outline : [];
    if (!outline.length) return null;
    const names = (global.AyatReciters && global.AyatReciters.SURAH_NAMES_AR) || [];
    const rawName = names[surahNum - 1];
    if (!rawName) return null;
    const targetNorm = normArText(rawName).replace(/^سوره\s+/, '');
    const idx = outline.findIndex((o) => {
      const t = normArText(o.title || '').replace(/^\d+[\s.\-:]*/, '').replace(/^سوره\s+/, '').trim();
      return t === targetNorm || (targetNorm.length >= 2 && t.includes(targetNorm));
    });
    if (idx < 0) return null;
    const startPage = Math.max(1, Number(outline[idx].page) || 1);
    let endPage = Number(book.numPages || startPage);
    if (surahNum < 114) {
      const nextRaw = names[surahNum];
      const nextNorm = nextRaw ? normArText(nextRaw).replace(/^سوره\s+/, '') : '';
      const nextOutline = outline.slice(idx + 1).find((o) => {
        const t = normArText(o.title || '').replace(/^\d+[\s.\-:]*/, '').replace(/^سوره\s+/, '').trim();
        return nextNorm && (t === nextNorm || (nextNorm.length >= 2 && t.includes(nextNorm)));
      }) || outline[idx + 1];
      if (nextOutline && Number(nextOutline.page) >= startPage) {
        endPage = Math.max(startPage, Number(nextOutline.page));
      }
    }
    return { startPage, endPage };
  }

  function buildSurahAyahWindows(surahNum, durationSec) {
    const dur = Math.max(1, Number(durationSec) || 0);
    const s = global.RNQuran && global.RNQuran.getSurah ? global.RNQuran.getSurah(surahNum) : null;
    if (!s || !Array.isArray(s.ayahs) || !s.ayahs.length) {
      return [{ ayah: 1, start: 0, end: dur }];
    }
    const introOffset = (Number(surahNum) === 1 || Number(surahNum) === 9) ? Math.min(0.4, dur * 0.02) : Math.min(4.8, dur * 0.05);
    const bodyDur = Math.max(0.8, dur - introOffset);
    const weights = s.ayahs.map((a) => Math.max(12, String(a.t || '').length + 14));
    const totalW = weights.reduce((acc, w) => acc + w, 0) || 1;
    let cursor = introOffset;
    return s.ayahs.map((a, idx) => {
      const slice = (weights[idx] / totalW) * bodyDur;
      const start = idx === 0 ? 0 : cursor;
      const end = idx === s.ayahs.length - 1 ? dur : (cursor + slice);
      cursor += slice;
      return { ayah: Number(a.n), start, end };
    });
  }

  function getStdPageForAyah(surahNum, ayahNum) {
    if (!global.RNQuran || typeof global.RNQuran.getSurah !== 'function') return 1;
    const s = global.RNQuran.getSurah(surahNum);
    if (!s || !Array.isArray(s.ayahs) || !s.ayahs.length) return 1;
    const idx = Math.max(0, Math.min(s.ayahs.length - 1, Number(ayahNum || 1) - 1));
    return Number(s.ayahs[idx].p || 1);
  }

  function resolvePdfPageForAyah(surahNum, ayahNum) {
    const maxP = _pdfDoc ? _pdfDoc.numPages : 1;
    if (!looksLikeMushafBook(_currentBook) && maxP < 20) {
      return Math.max(1, Math.min(maxP, _currentPage));
    }
    const savedCustomOff = _currentBook && _currentBook.id ? loadBookMushafOffset(_currentBook.id) : null;
    if (savedCustomOff === null && _currentBook && _currentBook.outline && _currentBook.outline.length) {
      const span = findSurahSpanFromOutline(_currentBook, surahNum);
      if (span) {
        const sObj = global.RNQuran && global.RNQuran.getSurah ? global.RNQuran.getSurah(surahNum) : null;
        if (sObj && Array.isArray(sObj.ayahs) && sObj.ayahs.length) {
          const firstP = Number(sObj.ayahs[0].p || 1);
          const lastP = Number(sObj.ayahs[sObj.ayahs.length - 1].p || firstP);
          const ayahP = getStdPageForAyah(surahNum, ayahNum);
          const frac = lastP > firstP ? (ayahP - firstP) / (lastP - firstP) : 0;
          const mappedOutline = Math.round(span.startPage + frac * Math.max(0, span.endPage - span.startPage - (span.endPage > span.startPage ? 1 : 0)));
          return Math.max(1, Math.min(maxP, mappedOutline));
        }
        return Math.max(1, Math.min(maxP, span.startPage));
      }
    }
    const stdP = getStdPageForAyah(surahNum, ayahNum);
    const off = Number(_qState.pageOffset || 0);
    if (savedCustomOff === null && maxP > 20 && (maxP < 580 || maxP > 640)) {
      const prop = Math.round(((stdP - 1) / 603) * Math.max(1, maxP - 1)) + 1 + off;
      return Math.max(1, Math.min(maxP, prop));
    }
    const mapped = stdP + off;
    return Math.max(1, Math.min(maxP, mapped));
  }

  function getSelectedRangeAyahs() {
    if (!global.RNQuran || typeof global.RNQuran.getAyahRange !== 'function') return [];
    return global.RNQuran.getAyahRange(_qState.surahNum, _qState.fromAyah, _qState.toAyah);
  }

  function ensureQuranAudio() {
    if (_qAudio) return _qAudio;
    _qAudio = new Audio();
    _qAudio.preload = 'metadata';

    _qAudio.addEventListener('play', () => {
      _qState.isPlaying = true;
      updateQuranStatusLine();
    });

    _qAudio.addEventListener('loadedmetadata', () => {
      if (!_qState.isPlaying || _qState.readerMode !== 'reciter') return;
      const meta = getEffectivePlaybackMeta();
      if (meta.mode !== 'surah-synced' || !Number.isFinite(_qAudio.duration) || _qAudio.duration <= 0) return;
      const key = `${meta.surahUrl}|${_qState.surahNum}`;
      if (_surahWindowsKey !== key || !_surahWindows) {
        _surahWindows = buildSurahAyahWindows(_qState.surahNum, _qAudio.duration);
        _surahWindowsKey = key;
      }
      const win = _surahWindows.find((w) => w.ayah === _qState.currentAyah) || _surahWindows[0];
      if (win && Math.abs((_qAudio.currentTime || 0) - win.start) > 0.35) {
        _lastSeekingGuardAt = Date.now();
        try { _qAudio.currentTime = Math.max(0, win.start); } catch (_e) {}
      }
    });

    _qAudio.addEventListener('timeupdate', () => {
      if (!_qState.isPlaying || _qState.readerMode !== 'reciter') return;
      if (!_surahWindows || Date.now() - _lastSeekingGuardAt < 250) return;
      const meta = getEffectivePlaybackMeta();
      if (meta.mode !== 'surah-synced') return;
      const t = _qAudio.currentTime || 0;

      if (_qState.repeatScope === 'ayah') {
        const curWin = _surahWindows.find((w) => w.ayah === _qState.currentAyah);
        if (curWin && t >= curWin.end - 0.08) {
          if (_qState.currentRepeat < _qState.repeatCount) {
            _qState.currentRepeat += 1;
            _lastSeekingGuardAt = Date.now();
            try { _qAudio.currentTime = curWin.start; } catch (_e) {}
            updateQuranStatusLine();
            renderAyahRibbon();
            return;
          }
          if (_qState.currentAyah < _qState.toAyah) {
            _qState.currentRepeat = 1;
            setActiveAyah(_qState.currentAyah + 1, true);
            const nxtWin = _surahWindows.find((w) => w.ayah === _qState.currentAyah);
            if (nxtWin) {
              _lastSeekingGuardAt = Date.now();
              try { _qAudio.currentTime = nxtWin.start; } catch (_e) {}
            }
            updateQuranStatusLine();
            return;
          }
          _qState.isPlaying = false;
          try { _qAudio.pause(); } catch (_e) {}
          _qState.statusMsg = `✅ تمت تلاوة المقطع (${_qState.fromAyah} إلى ${_qState.toAyah}) بتكرار ${_qState.repeatCount} بنجاح!`;
          updateQuranStatusLine();
          return;
        }
      } else {
        const fromWin = _surahWindows.find((w) => w.ayah === _qState.fromAyah) || _surahWindows[0];
        const toWin = _surahWindows.find((w) => w.ayah === _qState.toAyah) || _surahWindows[_surahWindows.length - 1];
        if (toWin && t >= toWin.end - 0.08) {
          if (_qState.currentRepeat < _qState.repeatCount) {
            _qState.currentRepeat += 1;
            _lastSeekingGuardAt = Date.now();
            setActiveAyah(_qState.fromAyah, true);
            try { _qAudio.currentTime = fromWin ? fromWin.start : 0; } catch (_e) {}
            updateQuranStatusLine();
            return;
          }
          _qState.isPlaying = false;
          try { _qAudio.pause(); } catch (_e) {}
          _qState.statusMsg = `✅ تمت تلاوة المقطع (${_qState.fromAyah} إلى ${_qState.toAyah}) بتكرار ${_qState.repeatCount} بنجاح!`;
          updateQuranStatusLine();
          return;
        }
        const hit = _surahWindows.find((w) => w.ayah >= _qState.fromAyah && w.ayah <= _qState.toAyah && t >= w.start && t < w.end);
        if (hit && hit.ayah !== _qState.currentAyah) {
          setActiveAyah(hit.ayah, true);
          _qState.statusMsg = `🔊 يتلو ${meta.reciterName} (${meta.moshafName}) — آية ${hit.ayah} • تكرار ${_qState.currentRepeat}/${_qState.repeatCount}`;
          updateQuranStatusLine();
        }
      }
    });

    _qAudio.addEventListener('ended', () => {
      if (!_qState.isPlaying || _qState.readerMode !== 'reciter') return;
      advanceRecitationAfterTrackEnd();
    });

    _qAudio.addEventListener('error', () => {
      _qState.isPlaying = false;
      _qState.statusMsg = '⚠️ تعذر تحميل صوت هذه التلاوة — تأكد من الاتصال أو اختر قارئاً/مصحفاً آخر.';
      updateQuranStatusLine();
    });

    return _qAudio;
  }

  function stopQuranAudio(resetPlayingFlag = true) {
    if (_qAudio) {
      try {
        _qAudio.pause();
        _qAudio.currentTime = 0;
      } catch (_e) {}
    }
    if (resetPlayingFlag) _qState.isPlaying = false;
    updateQuranStatusLine();
  }

  function getSelectedReciterAndMoshaf() {
    if (!global.AyatReciters) return null;
    const list = global.AyatReciters.getFilteredReciters(_qState.riwayaId, _qState.reciterSearch);
    const rec = list.find((r) => r.id === Number(_qState.reciterId)) || list[0];
    if (!rec) return null;
    const safeIdx = Math.min(_qState.moshafIdx, rec.moshafs.length - 1);
    let moshaf = rec.moshafs[safeIdx] || rec.moshafs[0];
    if (global.AyatReciters.moshafIncludesSurah && !global.AyatReciters.moshafIncludesSurah(moshaf, _qState.surahNum)) {
      const altIdx = global.AyatReciters.pickBestMoshafIndex(rec, _qState.riwayaId, _qState.surahNum);
      moshaf = rec.moshafs[altIdx] || moshaf;
      _qState.moshafIdx = altIdx;
    }
    return { rec, moshaf };
  }

  function getEffectivePlaybackMeta() {
    if (!global.AyatReciters) return { mode: 'ayah', source: 'islamicnet', editionId: 'ar.alafasy', reciterName: 'مشاري العفاسي', moshafName: 'حفص عن عاصم - مرتل' };
    const picked = getSelectedReciterAndMoshaf();
    if (!picked) return { mode: 'ayah', source: 'islamicnet', editionId: _qState.ayahEditionId || 'ar.alafasy', reciterName: 'مشاري العفاسي', moshafName: 'حفص عن عاصم - مرتل' };
    const { rec, moshaf } = picked;
    const rwId = moshaf ? moshaf.rw : 1;
    const mName = moshaf ? moshaf.name : '';

    const eaFolder = global.AyatReciters.mapReciterToEveryAyahFolder
      ? global.AyatReciters.mapReciterToEveryAyahFolder(rec.name, mName, rwId)
      : '';
    if (eaFolder) {
      return { mode: 'ayah', source: 'everyayah', folder: eaFolder, reciterName: rec.name, moshafName: mName };
    }

    const mappedAyahEd = global.AyatReciters.mapReciterToAyahEdition
      ? global.AyatReciters.mapReciterToAyahEdition(rec.name, rwId)
      : '';
    if (mappedAyahEd) {
      return { mode: 'ayah', source: 'islamicnet', editionId: mappedAyahEd, reciterName: rec.name, moshafName: mName };
    }

    const surahUrl = moshaf ? global.AyatReciters.buildSurahAudioUrl(moshaf.srv, _qState.surahNum) : '';
    return {
      mode: 'surah-synced',
      reciterName: rec.name,
      moshaf,
      moshafName: mName,
      surahUrl
    };
  }

  function playActiveQuranAudio() {
    if (_qState.readerMode !== 'reciter') {
      stopQuranAudio(true);
      _qState.statusMsg = `👩‍🏫 وضع قراءة المعلم — الآية ${_qState.currentAyah} (التكرار ${_qState.currentRepeat} من ${_qState.repeatCount})`;
      updateQuranStatusLine();
      renderAyahRibbon();
      drawBabyBluePdfHighlight();
      return;
    }
    if (!global.AyatReciters) return;
    const meta = getEffectivePlaybackMeta();
    const audio = ensureQuranAudio();
    _qState.isPlaying = true;
    if (meta.mode === 'ayah') {
      _surahWindows = null;
      _surahWindowsKey = '';
      audio.src = meta.source === 'everyayah'
        ? global.AyatReciters.buildEveryAyahUrl(meta.folder, _qState.surahNum, _qState.currentAyah)
        : global.AyatReciters.buildAyahAudioUrl(meta.editionId, _qState.surahNum, _qState.currentAyah);
      _qState.statusMsg = `🔊 يتلو ${meta.reciterName} (${meta.moshafName}) — آية ${_qState.currentAyah} • تكرار ${_qState.currentRepeat}/${_qState.repeatCount}`;
    } else {
      if (meta.moshaf && global.AyatReciters.moshafIncludesSurah && !global.AyatReciters.moshafIncludesSurah(meta.moshaf, _qState.surahNum)) {
        _qState.isPlaying = false;
        _qState.statusMsg = `⚠️ مصحف ${meta.reciterName} (${meta.moshafName}) لا يشمل هذه السورة؛ اختاري قارئاً آخر.`;
        updateQuranStatusLine();
        return;
      }
      const nextSrc = meta.surahUrl;
      if (audio.src !== nextSrc) {
        _surahWindows = null;
        _surahWindowsKey = '';
        audio.src = nextSrc;
      } else if (_surahWindows) {
        const curWin = _surahWindows.find((w) => w.ayah === _qState.currentAyah);
        if (curWin) {
          _lastSeekingGuardAt = Date.now();
          try { audio.currentTime = curWin.start; } catch (_e) {}
        }
      }
      _qState.statusMsg = `🔊 يتلو ${meta.reciterName} (${meta.moshafName}) — من آية ${_qState.fromAyah} إلى ${_qState.toAyah} • الآية ${_qState.currentAyah} • تكرار ${_qState.currentRepeat}/${_qState.repeatCount}`;
    }
    audio.play().catch(() => {
      _qState.statusMsg = '▶️ اضغطي تشغيل التلاوة للاستماع.';
      updateQuranStatusLine();
    });
    updateQuranStatusLine();
    renderAyahRibbon();
    drawBabyBluePdfHighlight();
  }

  function advanceRecitationAfterTrackEnd() {
    const meta = getEffectivePlaybackMeta();
    if (meta.mode === 'surah-synced') {
      if (_qState.currentRepeat < _qState.repeatCount) {
        _qState.currentRepeat += 1;
        setActiveAyah(_qState.fromAyah, true);
        playActiveQuranAudio();
      } else {
        _qState.isPlaying = false;
        _qState.statusMsg = `✅ تمت تلاوة المقطع (${_qState.fromAyah} إلى ${_qState.toAyah}) بتكرار ${_qState.repeatCount} بنجاح!`;
        updateQuranStatusLine();
      }
      return;
    }

    if (_qState.repeatScope === 'ayah') {
      if (_qState.currentRepeat < _qState.repeatCount) {
        _qState.currentRepeat += 1;
        playActiveQuranAudio();
        return;
      }
      if (_qState.currentAyah < _qState.toAyah) {
        _qState.currentRepeat = 1;
        setActiveAyah(_qState.currentAyah + 1, true);
        playActiveQuranAudio();
        return;
      }
    } else {
      if (_qState.currentAyah < _qState.toAyah) {
        setActiveAyah(_qState.currentAyah + 1, true);
        playActiveQuranAudio();
        return;
      }
      if (_qState.currentRepeat < _qState.repeatCount) {
        _qState.currentRepeat += 1;
        setActiveAyah(_qState.fromAyah, true);
        playActiveQuranAudio();
        return;
      }
    }
    _qState.isPlaying = false;
    _qState.statusMsg = `✅ تمت تلاوة المقطع (${_qState.fromAyah} إلى ${_qState.toAyah}) بتكرار ${_qState.repeatCount} بنجاح!`;
    updateQuranStatusLine();
  }

  async function setActiveAyah(ayahNum, syncPdfPage = true) {
    const fromA = Math.max(1, Number(_qState.fromAyah) || 1);
    const toA = Math.max(fromA, Number(_qState.toAyah) || fromA);
    _qState.currentAyah = Math.max(fromA, Math.min(toA, Math.round(Number(ayahNum) || fromA)));
    if (syncPdfPage && _qState.autoFollowPage && _pdfDoc) {
      const targetPage = await locateUploadedPdfPageForAyah(_qState.surahNum, _qState.currentAyah);
      if (targetPage !== _currentPage) {
        await goToPage(targetPage);
        return;
      }
    }
    await drawBabyBluePdfHighlight();
  }

  function stepAyahManual(delta) {
    if (delta > 0) {
      if (_qState.currentRepeat < _qState.repeatCount && _qState.repeatScope === 'ayah') {
        _qState.currentRepeat += 1;
      } else if (_qState.currentAyah < _qState.toAyah) {
        _qState.currentRepeat = 1;
        _qState.currentAyah += 1;
      } else if (_qState.currentRepeat < _qState.repeatCount) {
        _qState.currentRepeat += 1;
        _qState.currentAyah = _qState.fromAyah;
      }
    } else if (_qState.currentAyah > _qState.fromAyah) {
      _qState.currentAyah -= 1;
    }
    setActiveAyah(_qState.currentAyah, true);
    if (_qState.readerMode === 'reciter' && _qState.isPlaying) {
      playActiveQuranAudio();
    } else {
      _qState.statusMsg = `👩‍🏫 وضع قراءة المعلم — الآية ${_qState.currentAyah} (التكرار ${_qState.currentRepeat} من ${_qState.repeatCount})`;
      updateQuranStatusLine();
    }
  }

  function updateQuranStatusLine() {
    const el = document.getElementById('lib-q-status');
    if (el) el.textContent = _qState.statusMsg || '';
  }

  function renderAyahRibbon() {
    // Removed standalone text Mushaf ribbon above uploaded PDF per user request; highlight renders directly on PDF canvas.
  }

  let _hlMeasureCtx = null;
  function getHlMeasureCtx(fontPx) {
    if (!_hlMeasureCtx) {
      const c = document.createElement('canvas');
      _hlMeasureCtx = c.getContext('2d');
    }
    _hlMeasureCtx.font = `${Math.max(10, Math.round(fontPx || 16))}px "Amiri", "Traditional Arabic", "Simplified Arabic", "Tahoma", sans-serif`;
    return _hlMeasureCtx;
  }

  function measureSubFractions(str, startIdx, endIdx, fontPx) {
    const len = str.length;
    if (startIdx <= 0 && endIdx >= len) return [0, 1];
    const mCtx = getHlMeasureCtx(fontPx);
    const totalW = mCtx ? mCtx.measureText(str).width : 0;
    if (totalW > 0.2) {
      const w0 = mCtx.measureText(str.slice(0, startIdx)).width;
      const w1 = mCtx.measureText(str.slice(0, endIdx)).width;
      return [
        Math.max(0, Math.min(1, w0 / totalW)),
        Math.max(0, Math.min(1, w1 / totalW))
      ];
    }
    const baseWeight = (s) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length;
    const totB = Math.max(1, baseWeight(str));
    return [
      Math.max(0, Math.min(1, baseWeight(str.slice(0, startIdx)) / totB)),
      Math.max(0, Math.min(1, baseWeight(str.slice(0, endIdx)) / totB))
    ];
  }

  function normArSkeleton(str) {
    return String(str || '').replace(/ا/g, '');
  }

  function ayahTokensEquiv(pageNorm, targetNorm) {
    if (!pageNorm || !targetNorm) return 0;
    if (pageNorm === targetNorm) return 4;
    if (pageNorm.length >= 4 && targetNorm.length >= 4) {
      const skP = normArSkeleton(pageNorm);
      const skT = normArSkeleton(targetNorm);
      if (skP.length >= 2 && skP === skT) return 3;
    }
    return 0;
  }

  function extractLineSortedItems(items, vp) {
    const rawMapped = [];
    for (const it of items) {
      const raw = String((it && it.str) || '');
      if (!raw.trim()) continue;
      const tx = global.pdfjsLib.Util.transform(vp.transform, it.transform);
      const h = Math.max(10, Math.hypot(tx[2], tx[3]) || ((it.height || 14) * vp.scale));
      let w = (it.width && Math.abs(it.width) > 0) ? Math.abs(it.width) * vp.scale : 0;
      if (w <= 0.5) {
        const mc = getHlMeasureCtx(h);
        w = mc ? Math.max(2, mc.measureText(raw).width) : Math.max(2, raw.length * h * 0.45);
      }
      const xLeft = tx[4];
      const yTop = tx[5] - h * 0.84;
      const hBox = h * 1.08;
      rawMapped.push({
        raw,
        dir: String(it.dir || ''),
        xLeft,
        xRight: xLeft + w,
        w,
        yTop,
        h,
        hBox,
        midY: tx[5] - h * 0.3
      });
    }

    const lines = [];
    rawMapped.forEach((item) => {
      let line = lines.find((ln) => Math.abs(ln.midY - item.midY) < Math.max(item.h, ln.h) * 0.55);
      if (!line) {
        line = { midY: item.midY, h: item.h, items: [] };
        lines.push(line);
      }
      line.items.push(item);
    });
    lines.sort((a, b) => a.midY - b.midY);
    lines.forEach((ln) => {
      // Visual Arabic reading order: Right-to-Left (largest xRight first)
      ln.items.sort((a, b) => b.xRight - a.xRight);
    });
    return lines;
  }

  function buildPageWordStream(lines, reverseGlyphOrder) {
    const tokens = [];
    // Matches contiguous word clusters while cleanly excluding spaces, digits, and Quranic ayah ornaments
    const wordRe = /[^\s﴿﴾۝۞،؛؟«»()\[\]{}0-9\u0660-\u0669\u06F0-\u06F9]+/g;

    lines.forEach((ln, lineIdx) => {
      ln.items.forEach((item) => {
        const raw = item.raw;
        const scanStr = reverseGlyphOrder ? raw.split('').reverse().join('') : raw;
        const isLtrNonArabic = item.dir === 'ltr' && !/[\u0600-\u06FF]/.test(scanStr);
        let m;
        wordRe.lastIndex = 0;
        while ((m = wordRe.exec(scanStr)) !== null) {
          const piece = m[0];
          const nm = normArText(piece);
          if (!nm) continue;

          const startC = m.index;
          const endC = startC + piece.length;
          let xLeft;
          let xRight;

          if (reverseGlyphOrder) {
            const vis0 = raw.length - endC;
            const vis1 = raw.length - startC;
            const [f0, f1] = measureSubFractions(raw, vis0, vis1, item.h);
            xLeft = item.xLeft + f0 * item.w;
            xRight = item.xLeft + f1 * item.w;
          } else {
            const [f0, f1] = measureSubFractions(scanStr, startC, endC, item.h);
            if (isLtrNonArabic) {
              xLeft = item.xLeft + f0 * item.w;
              xRight = item.xLeft + f1 * item.w;
            } else {
              // Logical RTL Arabic string inside PDF box: index 0 sits at xRight -> advances left toward xLeft
              xRight = item.xLeft + (1 - f0) * item.w;
              xLeft = item.xLeft + (1 - f1) * item.w;
            }
          }

          tokens.push({
            norm: nm,
            lineIdx,
            midY: item.midY,
            yTop: item.yTop,
            hBox: item.hBox,
            xLeft: Math.min(xLeft, xRight),
            xRight: Math.max(xLeft, xRight)
          });
        }
      });
    });
    return tokens;
  }

  function findBestOrderedSpan(pageTokens, ayahWords, expectedRelPos) {
    const L = ayahWords.length;
    if (!L || !pageTokens.length) return null;
    const candidates = [];

    for (let s = 0; s < pageTokens.length; s++) {
      // Strict start anchor: first letter/word of the Ayah MUST match at index s (never start before!)
      let pCursor = s;
      let aCursor = 0;
      let score = 0;
      let matched = 0;

      const eqStart = ayahTokensEquiv(pageTokens[s].norm, ayahWords[0]);
      if (eqStart > 0) {
        score += eqStart + 2;
        matched = 1;
        aCursor = 1;
      } else if (L >= 2 && s + 1 < pageTokens.length && ayahTokensEquiv(pageTokens[s].norm + pageTokens[s + 1].norm, ayahWords[0]) > 0) {
        score += 5;
        matched = 1;
        aCursor = 1;
        pCursor = s + 1;
      } else if (L >= 2 && ayahTokensEquiv(pageTokens[s].norm, ayahWords[0] + ayahWords[1]) > 0) {
        score += 6;
        matched = 2;
        aCursor = 2;
      } else {
        continue;
      }

      if (L === 1 || aCursor >= L) {
        candidates.push({ s, e: pCursor, score, ratio: 1 });
        continue;
      }

      let endIdx = -1;
      let pSkipBudget = 1;
      let aSkipBudget = L >= 5 ? 1 : 0;
      const maxSearchP = Math.min(pageTokens.length - 1, s + L + 3);

      for (let p = pCursor + 1; p <= maxSearchP && aCursor < L; p++) {
        const ptNorm = pageTokens[p].norm;
        const eq = ayahTokensEquiv(ptNorm, ayahWords[aCursor]);
        if (eq > 0) {
          score += eq;
          matched += 1;
          endIdx = p;
          aCursor += 1;
          if (aCursor >= L) break;
          continue;
        }
        // Handle split token inside PDF ("ال" + "حمد")
        if (p + 1 <= maxSearchP && ayahTokensEquiv(ptNorm + pageTokens[p + 1].norm, ayahWords[aCursor]) > 0) {
          score += 3;
          matched += 1;
          endIdx = p + 1;
          p += 1;
          aCursor += 1;
          if (aCursor >= L) break;
          continue;
        }
        // Handle glued token in PDF ("بسمالله")
        if (aCursor + 1 < L && ayahTokensEquiv(ptNorm, ayahWords[aCursor] + ayahWords[aCursor + 1]) > 0) {
          score += 5;
          matched += 2;
          endIdx = p;
          aCursor += 2;
          if (aCursor >= L) break;
          continue;
        }
        // Tolerate 1 middle variation without ever skipping the FINAL word of the Ayah!
        if (aCursor < L - 1 && aSkipBudget > 0 && aCursor + 1 < L && ayahTokensEquiv(ptNorm, ayahWords[aCursor + 1]) > 0) {
          aSkipBudget -= 1;
          matched += 1;
          score += 2;
          endIdx = p;
          aCursor += 2;
          if (aCursor >= L) break;
          continue;
        }
        if (pSkipBudget > 0) {
          pSkipBudget -= 1;
          continue;
        }
        break;
      }

      if (aCursor >= L && endIdx >= s) {
        const ratio = matched / L;
        if (ratio >= 0.78) {
          candidates.push({ s, e: endIdx, score, ratio });
        }
      }
    }

    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const distA = Math.abs((a.s / Math.max(1, pageTokens.length)) - expectedRelPos);
      const distB = Math.abs((b.s / Math.max(1, pageTokens.length)) - expectedRelPos);
      return distA - distB;
    });
    return candidates[0];
  }

  function paintTranslucentAyahRows(ctx, rows, isActive) {
    ctx.fillStyle = isActive ? 'rgba(137, 207, 240, 0.20)' : 'rgba(186, 230, 253, 0.08)';
    ctx.strokeStyle = isActive ? 'rgba(56, 189, 248, 0.34)' : 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = isActive ? 1.15 : 0.8;
    for (const row of rows) {
      // Exact 0px horizontal overshoot so highlight starts strictly on the 1st letter and stops on the last letter
      const rx = Math.round(row.x);
      const rw = Math.max(2, Math.round(row.x + row.w) - rx);
      const ry = Math.round(row.y - 1);
      const rh = Math.max(8, Math.round(row.h + 2));
      const rad = Math.min(5, Math.floor(rh * 0.18));
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(rx, ry, rw, rh, rad);
      else ctx.rect(rx, ry, rw, rh);
      ctx.fill();
      ctx.stroke();
    }
  }

  function findAyahRowsInTextItems(items, vp, ayahText, hint) {
    const words = normArText(ayahText).split(' ').filter((w) => w.length >= 1 && !/^\d+$/.test(w));
    if (!words.length || !Array.isArray(items) || !items.length) return null;

    const lines = extractLineSortedItems(items, vp);
    const expectedRelPos = hint && Number.isFinite(hint.expectedRelPos) ? hint.expectedRelPos : 0.5;

    const logicalTokens = buildPageWordStream(lines, false);
    const logicalMatch = findBestOrderedSpan(logicalTokens, words, expectedRelPos);

    let chosenTokens = logicalTokens;
    let bestSpan = logicalMatch;

    if (!bestSpan) {
      const reversedTokens = buildPageWordStream(lines, true);
      const revMatch = findBestOrderedSpan(reversedTokens, words, expectedRelPos);
      if (revMatch) {
        chosenTokens = reversedTokens;
        bestSpan = revMatch;
      }
    }

    if (!bestSpan) return null;
    const matchedSlice = chosenTokens.slice(bestSpan.s, bestSpan.e + 1);
    if (!matchedSlice.length) return null;

    const rows = [];
    matchedSlice.forEach((tok) => {
      const existing = rows.find((row) => Math.abs(row.midY - tok.midY) < tok.hBox * 0.6);
      if (existing) {
        const minX = Math.min(existing.x, tok.xLeft);
        const maxX = Math.max(existing.x + existing.w, tok.xRight);
        existing.x = minX;
        existing.w = maxX - minX;
        const minY = Math.min(existing.y, tok.yTop);
        const maxB = Math.max(existing.y + existing.h, tok.yTop + tok.hBox);
        existing.y = minY;
        existing.h = maxB - minY;
      } else {
        rows.push({
          x: tok.xLeft,
          y: tok.yTop,
          w: Math.max(2, tok.xRight - tok.xLeft),
          h: tok.hBox,
          midY: tok.midY
        });
      }
    });
    return rows;
  }

  let _hlDrawSeq = 0;

  async function drawBabyBluePdfHighlight() {
    if (!_pdfDoc) return;
    const drawSeq = ++_hlDrawSeq;
    const expectedPage = _qState.studioOpen ? await locateUploadedPdfPageForAyah(_qState.surahNum, _qState.currentAyah) : _currentPage;
    if (drawSeq !== _hlDrawSeq || !_pdfDoc) return;
    const targetSlot = document.querySelector(`.lib-page-slot[data-page="${expectedPage}"]`)
      || document.querySelector(`.lib-page-slot[data-page="${_currentPage}"]`);
    const slotCanvas = targetSlot ? targetSlot.querySelector('.lib-slot-canvas') : document.getElementById('lib-pdf-canvas');
    let hlCanvas = document.getElementById('lib-pdf-hl-canvas');
    if (targetSlot) {
      if (!hlCanvas || hlCanvas.parentElement !== targetSlot) {
        if (hlCanvas) hlCanvas.remove();
        hlCanvas = document.createElement('canvas');
        hlCanvas.id = 'lib-pdf-hl-canvas';
        hlCanvas.className = 'lib-pdf-hl-overlay';
        targetSlot.appendChild(hlCanvas);
      }
    }
    if (!hlCanvas || !slotCanvas) return;

    const cssW = parseInt(slotCanvas.style.width, 10) || slotCanvas.clientWidth || 0;
    const cssH = parseInt(slotCanvas.style.height, 10) || slotCanvas.clientHeight || 0;
    if (!cssW || !cssH) return;

    if (!_qState.studioOpen || !_pdfDoc) {
      hlCanvas.width = cssW;
      hlCanvas.height = cssH;
      hlCanvas.style.width = `${cssW}px`;
      hlCanvas.style.height = `${cssH}px`;
      hlCanvas.getContext('2d').clearRect(0, 0, cssW, cssH);
      return;
    }
    const activePageNum = Number(targetSlot?.getAttribute('data-page') || _currentPage);
    if (expectedPage !== activePageNum && !_qState.forcePageBand) {
      hlCanvas.width = cssW;
      hlCanvas.height = cssH;
      hlCanvas.style.width = `${cssW}px`;
      hlCanvas.style.height = `${cssH}px`;
      hlCanvas.getContext('2d').clearRect(0, 0, cssW, cssH);
      return;
    }

    const sObj = global.RNQuran && global.RNQuran.getSurah ? global.RNQuran.getSurah(_qState.surahNum) : null;
    const ayahObj = sObj && sObj.ayahs ? sObj.ayahs[_qState.currentAyah - 1] : null;
    if (!ayahObj) return;

    let totalOnStdPage = 15;
    let idxOnStdPage = 0;
    let hasSurahHeaderTop = _qState.fromAyah === 1 || ayahObj.n === 1;
    try {
      const targetStdP = ayahObj.p;
      if (global.RNQuran && typeof global.RNQuran.getSurah === 'function') {
        const samePageAyahs = [];
        for (let sn = Math.max(1, _qState.surahNum - 1); sn <= Math.min(114, _qState.surahNum + 1); sn++) {
          const su = global.RNQuran.getSurah(sn);
          if (!su) continue;
          su.ayahs.forEach((a) => {
            if (a.p === targetStdP) samePageAyahs.push({ sn, n: a.n });
          });
        }
        if (samePageAyahs.length) {
          totalOnStdPage = samePageAyahs.length;
          const foundIdx = samePageAyahs.findIndex((x) => x.sn === _qState.surahNum && x.n === _qState.currentAyah);
          if (foundIdx >= 0) idxOnStdPage = foundIdx;
          hasSurahHeaderTop = samePageAyahs[0].n === 1;
        }
      }
    } catch (_e) {}

    // 1. Exact first-letter to last-letter match inside searchable PDF text layer
    try {
      const pt = await getNormalizedPageText(activePageNum);
      if (drawSeq !== _hlDrawSeq || !_pdfDoc) return;
      if (pt && Array.isArray(pt.items) && pt.items.length >= 1) {
        const page = await _pdfDoc.getPage(activePageNum);
        if (drawSeq !== _hlDrawSeq || !_pdfDoc) return;
        const vp = page.getViewport({ scale: cssW / Math.max(1, page.getViewport({ scale: 1 }).width) });
        const expectedRelPos = idxOnStdPage / Math.max(1, totalOnStdPage - 1);
        const activeRows = findAyahRowsInTextItems(pt.items, vp, ayahObj.t, { expectedRelPos });
        if (activeRows && activeRows.length) {
          hlCanvas.width = cssW;
          hlCanvas.height = cssH;
          hlCanvas.style.width = `${cssW}px`;
          hlCanvas.style.height = `${cssH}px`;
          const ctx = hlCanvas.getContext('2d');
          ctx.clearRect(0, 0, cssW, cssH);
          paintTranslucentAyahRows(ctx, activeRows, true);
          return;
        }
      }
    } catch (_e) {}

    if (drawSeq !== _hlDrawSeq || !_pdfDoc) return;
    hlCanvas.width = cssW;
    hlCanvas.height = cssH;
    hlCanvas.style.width = `${cssW}px`;
    hlCanvas.style.height = `${cssH}px`;
    const ctx = hlCanvas.getContext('2d');
    ctx.clearRect(0, 0, cssW, cssH);

    // 2. Tight scanned-image Baby Blue highlight clamped cleanly to printed calligraphy bounds
    const marginTop = cssH * (hasSurahHeaderTop ? 0.16 : 0.09);
    const usableH = cssH * (hasSurahHeaderTop ? 0.74 : 0.82);
    const bandH = Math.max(24, Math.min(48, usableH / Math.max(4, totalOnStdPage)));
    const bandY = marginTop + (idxOnStdPage / Math.max(1, totalOnStdPage)) * (usableH - bandH);
    let bandX = cssW * 0.08;
    let bandW = cssW * 0.84;

    try {
      const sCtx = slotCanvas.getContext('2d');
      if (sCtx && slotCanvas.width > 40 && slotCanvas.height > 40) {
        const sxRatio = slotCanvas.width / cssW;
        const syRatio = slotCanvas.height / cssH;
        const py0 = Math.max(0, Math.floor(bandY * syRatio));
        const ph = Math.max(4, Math.min(slotCanvas.height - py0, Math.ceil(bandH * syRatio)));
        const rowPixels = sCtx.getImageData(0, py0, slotCanvas.width, ph).data;
        let minCol = slotCanvas.width;
        let maxCol = -1;
        for (let x = Math.floor(slotCanvas.width * 0.04); x < Math.floor(slotCanvas.width * 0.96); x += 2) {
          let darkHits = 0;
          for (let y = 1; y < ph; y += 2) {
            const pIdx = (y * slotCanvas.width + x) * 4;
            if (rowPixels[pIdx + 3] > 60 && (rowPixels[pIdx] * 0.3 + rowPixels[pIdx + 1] * 0.59 + rowPixels[pIdx + 2] * 0.11) < 205) {
              darkHits += 1;
            }
          }
          if (darkHits >= 1) {
            if (x < minCol) minCol = x;
            if (x > maxCol) maxCol = x;
          }
        }
        if (maxCol > minCol + 12) {
          bandX = Math.max(0, minCol / sxRatio);
          bandW = Math.min(cssW - bandX, (maxCol - minCol) / sxRatio);
        }
      }
    } catch (_e) {}

    ctx.fillStyle = 'rgba(137, 207, 240, 0.20)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(Math.round(bandX), Math.round(bandY), Math.max(4, Math.round(bandW)), Math.round(bandH), 6);
    else ctx.rect(Math.round(bandX), Math.round(bandY), Math.max(4, Math.round(bandW)), Math.round(bandH));
    ctx.fill();
    ctx.stroke();
  }

  function renderQuranStudioUi() {
    const dock = document.getElementById('lib-quran-studio');
    if (!dock) return;
    dock.classList.toggle('is-compact-hidden', !_qState.studioOpen);
    const tBtn = document.getElementById('lib-q-studio-toggle-btn');
    if (tBtn) tBtn.style.background = _qState.studioOpen ? '#e0f2fe' : '#fff';
    if (!_qState.studioOpen) {
      renderAyahRibbon();
      return;
    }

    const cat = global.AyatReciters && global.AyatReciters.getCatalog ? global.AyatReciters.getCatalog() : { riwayat: [], reciters: [], ayahEditions: [] };
    const surahNames = (global.AyatReciters && global.AyatReciters.SURAH_NAMES_AR) || [];
    const surahCounts = (global.AyatReciters && global.AyatReciters.SURAH_COUNTS) || [];
    const filtered = global.AyatReciters && global.AyatReciters.getFilteredReciters
      ? global.AyatReciters.getFilteredReciters(_qState.riwayaId, _qState.reciterSearch)
      : [];
    if (filtered.length && !filtered.some((r) => r.id === Number(_qState.reciterId))) {
      _qState.reciterId = filtered[0].id;
      _qState.moshafIdx = global.AyatReciters.pickBestMoshafIndex
        ? global.AyatReciters.pickBestMoshafIndex(filtered[0], _qState.riwayaId, _qState.surahNum)
        : 0;
    }
    const curRec = filtered.find((r) => r.id === Number(_qState.reciterId));
    if (curRec && global.AyatReciters && global.AyatReciters.pickBestMoshafIndex) {
      const m = curRec.moshafs[_qState.moshafIdx];
      if (!m || !global.AyatReciters.moshafIncludesSurah(m, _qState.surahNum) || (_qState.riwayaId !== 'all' && String(m.rw) !== String(_qState.riwayaId))) {
        _qState.moshafIdx = global.AyatReciters.pickBestMoshafIndex(curRec, _qState.riwayaId, _qState.surahNum);
      }
    }
    const maxA = surahCounts[_qState.surahNum - 1] || 7;
    if (_qState.fromAyah > maxA) _qState.fromAyah = 1;
    if (_qState.toAyah > maxA || _qState.toAyah < _qState.fromAyah) _qState.toAyah = maxA;
    if (_qState.currentAyah < _qState.fromAyah || _qState.currentAyah > _qState.toAyah) _qState.currentAyah = _qState.fromAyah;

    dock.innerHTML = `
      <div class="lib-q-row" style="justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <strong style="color:#0c4a6e;font-size:0.84rem;">🎙️ وضع القراءة:</strong>
          <button type="button" id="lib-q-mode-reciter" class="lib-q-mode-pill ${_qState.readerMode === 'reciter' ? 'is-active' : ''}">🎙️ القارئ يقرأ</button>
          <button type="button" id="lib-q-mode-teacher" class="lib-q-mode-pill ${_qState.readerMode === 'teacher' ? 'is-active' : ''}">👩‍🏫 المعلم يقرأ</button>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <button type="button" id="lib-q-play-btn" class="lib-ctrl-btn" style="background:#0284c7;color:#fff;border-color:#0369a1;">▶️ تشغيل التلاوة</button>
          <button type="button" id="lib-q-stop-btn" class="lib-ctrl-btn">⏹️ إيقاف</button>
          <button type="button" id="lib-q-prev-ayah-btn" class="lib-ctrl-btn">◀ الآية السابقة</button>
          <button type="button" id="lib-q-next-ayah-btn" class="lib-ctrl-btn">الآية التالية ▶</button>
          <button type="button" id="lib-q-jump-btn" class="lib-ctrl-btn" title="الانتقال إلى صفحة السورة في المصحف">📖 اعرض الآية في المصحف</button>
        </div>
      </div>

      <div class="lib-q-row">
        <div class="lib-q-field" style="flex:1 1 145px;">
          <label for="lib-q-riwaya">📜 القراءة / الرواية (${cat.riwayat.length})</label>
          <select id="lib-q-riwaya" class="lib-q-sel">
            <option value="all" ${_qState.riwayaId === 'all' ? 'selected' : ''}>جميع القراءات والروايات</option>
            ${cat.riwayat.map((rw) => `<option value="${rw.id}" ${String(_qState.riwayaId) === String(rw.id) ? 'selected' : ''}>${escHtml(rw.name)}</option>`).join('')}
          </select>
        </div>

        <div class="lib-q-field" style="flex:1 1 120px;">
          <label for="lib-q-search">🔍 بحث باسم الشيخ</label>
          <input id="lib-q-search" type="search" class="lib-q-inp" value="${escHtml(_qState.reciterSearch)}" placeholder="الحصري، المنشاوي..." />
        </div>

        <div class="lib-q-field" style="flex:1.4 1 190px;">
          <label for="lib-q-reciter">🎧 القارئ (${filtered.length} من ${cat.reciters.length})</label>
          <select id="lib-q-reciter" class="lib-q-sel">
            ${filtered.map((r) => r.moshafs.map((m, mi) => `<option value="${r.id}:${mi}" ${r.id === _qState.reciterId && mi === _qState.moshafIdx ? 'selected' : ''}>${escHtml(r.name)} — ${escHtml(m.name)}</option>`).join('')).join('') || '<option value="">لا نتائج مطابقة</option>'}
          </select>
        </div>

        <div class="lib-q-field" style="flex:1 1 130px;">
          <label for="lib-q-surah">📖 السورة</label>
          <select id="lib-q-surah" class="lib-q-sel">
            ${surahNames.map((nm, i) => `<option value="${i + 1}" ${_qState.surahNum === i + 1 ? 'selected' : ''}>${i + 1}. ${escHtml(nm)}</option>`).join('')}
          </select>
        </div>

        <div class="lib-q-field" style="min-width:70px;">
          <label for="lib-q-from">من الآية</label>
          <input id="lib-q-from" type="number" min="1" max="${maxA}" value="${_qState.fromAyah}" class="lib-q-inp" style="width:70px;text-align:center;" />
        </div>

        <div class="lib-q-field" style="min-width:70px;">
          <label for="lib-q-to">إلى الآية</label>
          <input id="lib-q-to" type="number" min="1" max="${maxA}" value="${_qState.toAyah}" class="lib-q-inp" style="width:70px;text-align:center;" />
        </div>

        <div class="lib-q-field" style="min-width:155px;">
          <label for="lib-q-repeat">🔁 التكرار (مفتوح 1–100)</label>
          <div style="display:flex;gap:4px;align-items:center;">
            <input id="lib-q-repeat" type="number" min="1" max="100" value="${_qState.repeatCount}" placeholder="1 - 100" class="lib-q-inp" style="width:68px;text-align:center;" title="اكتب أي عدد للتكرار من 1 إلى 100" />
            <select id="lib-q-repeat-scope" class="lib-q-sel" style="width:90px;">
              <option value="ayah" ${_qState.repeatScope === 'ayah' ? 'selected' : ''}>لكل آية</option>
              <option value="range" ${_qState.repeatScope === 'range' ? 'selected' : ''}>للمقطع كامل</option>
            </select>
          </div>
        </div>

        <div class="lib-q-field" style="min-width:140px;">
          <label for="lib-q-offset">ضبط صفحة PDF</label>
          <div style="display:flex;gap:4px;align-items:center;">
            <button type="button" id="lib-q-off-dec" class="lib-ctrl-btn" style="padding:3px 7px;">-</button>
            <input id="lib-q-offset" type="number" min="-50" max="100" value="${_qState.pageOffset}" class="lib-q-inp" style="width:48px;text-align:center;" />
            <button type="button" id="lib-q-off-inc" class="lib-ctrl-btn" style="padding:3px 7px;">+</button>
            <button type="button" id="lib-q-align-page-btn" class="lib-ctrl-btn" style="padding:3px 7px;font-size:0.72rem;" title="تثبيت الصفحة المفتوحة حالياً كبداية الآية في مصحفك">📌 هنا</button>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:0.78rem;font-weight:800;color:#0369a1;">
        <span id="lib-q-status">${escHtml(_qState.statusMsg)}</span>
        <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
          <input type="checkbox" id="lib-q-autofollow" ${_qState.autoFollowPage ? 'checked' : ''} />
          <span>مزامنة صفحة المصحف مع الآية تلقائياً (يمكنكِ التمرير لأعلى وأسفل في كل الصفحات بحرية)</span>
        </label>
      </div>
    `;

    document.getElementById('lib-q-mode-reciter').onclick = () => {
      _qState.readerMode = 'reciter';
      renderQuranStudioUi();
      playActiveQuranAudio();
    };
    document.getElementById('lib-q-mode-teacher').onclick = () => {
      _qState.readerMode = 'teacher';
      stopQuranAudio(true);
      _qState.statusMsg = `👩‍🏫 وضع قراءة المعلم — الآية ${_qState.currentAyah} (التكرار ${_qState.currentRepeat} من ${_qState.repeatCount})`;
      renderQuranStudioUi();
      drawBabyBluePdfHighlight();
    };
    document.getElementById('lib-q-play-btn').onclick = () => {
      _qState.readerMode = 'reciter';
      renderQuranStudioUi();
      playActiveQuranAudio();
    };
    document.getElementById('lib-q-stop-btn').onclick = () => stopQuranAudio(true);
    document.getElementById('lib-q-prev-ayah-btn').onclick = () => stepAyahManual(-1);
    document.getElementById('lib-q-next-ayah-btn').onclick = () => stepAyahManual(1);
    document.getElementById('lib-q-jump-btn').onclick = () => setActiveAyah(_qState.currentAyah, true);

    document.getElementById('lib-q-riwaya').onchange = (e) => {
      _qState.riwayaId = e.target.value || 'all';
      _qState.moshafIdx = 0;
      renderQuranStudioUi();
      if (_qState.isPlaying && _qState.readerMode === 'reciter') playActiveQuranAudio();
    };
    const sInp = document.getElementById('lib-q-search');
    if (sInp) {
      sInp.oninput = () => {
        _qState.reciterSearch = sInp.value;
        renderQuranStudioUi();
        const nxt = document.getElementById('lib-q-search');
        if (nxt) { nxt.focus(); nxt.setSelectionRange(nxt.value.length, nxt.value.length); }
      };
    }
    document.getElementById('lib-q-reciter').onchange = (e) => {
      const [rid, mi] = String(e.target.value || '').split(':');
      _qState.reciterId = Number(rid) || 123;
      _qState.moshafIdx = Number(mi) || 0;
      renderQuranStudioUi();
      if (_qState.isPlaying && _qState.readerMode === 'reciter') playActiveQuranAudio();
    };
    document.getElementById('lib-q-surah').onchange = (e) => {
      _qState.surahNum = Math.max(1, Math.min(114, Number(e.target.value) || 1));
      const mx = surahCounts[_qState.surahNum - 1] || 7;
      _qState.fromAyah = 1;
      _qState.toAyah = mx;
      _qState.currentAyah = 1;
      _qState.currentRepeat = 1;
      _surahWindows = null;
      _surahWindowsKey = '';
      renderQuranStudioUi();
      setActiveAyah(1, true);
      if (_qState.isPlaying && _qState.readerMode === 'reciter') playActiveQuranAudio();
    };
    const syncFromRangeInputs = () => {
      const fRaw = String(document.getElementById('lib-q-from')?.value || '').trim();
      const tRaw = String(document.getElementById('lib-q-to')?.value || '').trim();
      if (!fRaw || !tRaw) return;
      _qState.fromAyah = Math.max(1, Math.min(maxA, Math.round(Number(fRaw) || 1)));
      _qState.toAyah = Math.max(_qState.fromAyah, Math.min(maxA, Math.round(Number(tRaw) || _qState.fromAyah)));
      _qState.currentAyah = _qState.fromAyah;
      _qState.currentRepeat = 1;
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-from').oninput = syncFromRangeInputs;
    document.getElementById('lib-q-to').oninput = syncFromRangeInputs;
    document.getElementById('lib-q-from').onchange = (e) => {
      _qState.fromAyah = Math.max(1, Math.min(maxA, Math.round(Number(e.target.value) || 1)));
      if (_qState.toAyah < _qState.fromAyah) _qState.toAyah = _qState.fromAyah;
      _qState.currentAyah = _qState.fromAyah;
      _qState.currentRepeat = 1;
      renderQuranStudioUi();
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-to').onchange = (e) => {
      _qState.toAyah = Math.max(_qState.fromAyah, Math.min(maxA, Math.round(Number(e.target.value) || maxA)));
      if (_qState.currentAyah > _qState.toAyah) _qState.currentAyah = _qState.fromAyah;
      renderQuranStudioUi();
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-repeat').oninput = (e) => {
      const raw = String(e.target.value || '').trim();
      if (!raw) return; // Let teacher clear field smoothly to type new multi-digit number!
      const val = Math.max(1, Math.min(100, Math.round(Number(raw) || 1)));
      _qState.repeatCount = val;
      if (_qState.currentRepeat > val) _qState.currentRepeat = val;
      renderAyahRibbon();
    };
    document.getElementById('lib-q-repeat').onchange = (e) => {
      const val = Math.max(1, Math.min(100, Math.round(Number(e.target.value) || 1)));
      e.target.value = String(val);
      _qState.repeatCount = val;
      if (_qState.currentRepeat > val) _qState.currentRepeat = val;
      renderQuranStudioUi();
    };
    document.getElementById('lib-q-repeat-scope').onchange = (e) => {
      _qState.repeatScope = e.target.value === 'range' ? 'range' : 'ayah';
      _qState.currentRepeat = 1;
      renderAyahRibbon();
    };
    document.getElementById('lib-q-offset').onchange = (e) => {
      _qState.pageOffset = Math.max(-50, Math.min(100, Math.round(Number(e.target.value) || 0)));
      if (_currentBook) saveBookMushafOffset(_currentBook.id, _qState.pageOffset);
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-off-dec').onclick = () => {
      _qState.pageOffset = Math.max(-50, Number(_qState.pageOffset || 0) - 1);
      if (_currentBook) saveBookMushafOffset(_currentBook.id, _qState.pageOffset);
      renderQuranStudioUi();
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-off-inc').onclick = () => {
      _qState.pageOffset = Math.min(100, Number(_qState.pageOffset || 0) + 1);
      if (_currentBook) saveBookMushafOffset(_currentBook.id, _qState.pageOffset);
      renderQuranStudioUi();
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-align-page-btn').onclick = () => {
      const stdP = getStdPageForAyah(_qState.surahNum, _qState.currentAyah);
      _qState.pageOffset = _currentPage - stdP;
      if (_currentBook) saveBookMushafOffset(_currentBook.id, _qState.pageOffset);
      _qState.statusMsg = `📌 تم ربط مصحفك المرفوع بدقة (إزاحة ${_qState.pageOffset >= 0 ? '+' : ''}${_qState.pageOffset} صفحة)`;
      renderQuranStudioUi();
      drawBabyBluePdfHighlight();
    };
    document.getElementById('lib-q-autofollow').onchange = (e) => {
      _qState.autoFollowPage = Boolean(e.target.checked);
    };

    renderAyahRibbon();
    drawBabyBluePdfHighlight();
  }

  function applySidebarCollapsedState(collapsed) {
    const body = document.getElementById('lib-reader-body');
    const btn = document.getElementById('lib-sidebar-toggle-btn');
    if (!body || !btn) return;
    body.classList.toggle('is-sidebar-collapsed', collapsed);
    btn.setAttribute('aria-expanded', String(!collapsed));
    // In RTL: when open, pointing right (▶) suggests collapsing right into the sidebar edge;
    // when collapsed on right edge, pointing left (◀) suggests expanding back into workspace.
    btn.textContent = collapsed ? '◀' : '▶';
    btn.title = collapsed ? 'إظهار الفهرس' : 'إخفاء الفهرس';
  }

  function renderAdminHeaderControls() {
    const actionsEl = document.getElementById('lib-hero-actions');
    const bannerSlot = document.getElementById('lib-cloud-banner-slot');
    const modalHost = document.getElementById('lib-admin-modal-host');
    if (!actionsEl || !bannerSlot || !modalHost) return;

    const admin = isOwner();

    if (!admin) {
      const curEmail = global.AyatDigitalLibrary && global.AyatDigitalLibrary.getCurrentUserEmail
        ? global.AyatDigitalLibrary.getCurrentUserEmail()
        : '';
      if (curEmail) {
        actionsEl.innerHTML = `
          <button type="button" id="lib-add-personal-book-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
            ➕ تحميل / إضافة كتاب جديد
          </button>
        `;
        document.getElementById('lib-add-personal-book-btn').onclick = () => openAdminBookModal(null);
      } else {
        actionsEl.innerHTML = '';
      }
      bannerSlot.innerHTML = '';
      if (!curEmail || document.getElementById('lib-book-pub-chk')) {
        modalHost.innerHTML = '';
      }
      return;
    }

    actionsEl.innerHTML = `
      <button type="button" id="lib-add-book-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
        ➕ إضافة كتاب جديد
      </button>
    `;
    document.getElementById('lib-add-book-btn').onclick = () => openAdminBookModal(null);

    const unsyncedCount = _books.filter((b) => b && b.scope !== 'visitor_private' && b.scope !== 'personal' && !b.cloudSynced).length;
    if (unsyncedCount > 0 || !isCloudAdminReady()) {
      bannerSlot.innerHTML = `
        <div class="lib-cloud-banner" style="margin-top:12px;">
          <span>☁️ ${unsyncedCount > 0
            ? `يوجد (${unsyncedCount}) كتاب/مصحف محفوظ محلياً ولم يُرفع للسحابة بعد ليشاهده الطلاب والمعلمون.`
            : 'اربطي حساب Google للمالكة لرفع الكتب الجديدة تلقائياً للطلاب والمعلمين على جميع الأجهزة.'}</span>
          <button type="button" id="lib-sync-cloud-btn" class="btn-3d btn-sm btn-3d--sky">☁️ ربط ومزامنة المكتبة سحابياً</button>
        </div>
      `;
      document.getElementById('lib-sync-cloud-btn').onclick = handleAdminCloudSyncClick;
    } else {
      bannerSlot.innerHTML = '';
    }
  }

  async function handleAdminCloudSyncClick() {
    if (!isOwner()) return;
    const btn = document.getElementById('lib-sync-cloud-btn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ جاري الربط والمزامنة...';
    }
    try {
      const res = await global.AyatDigitalLibrary.syncPendingBooksToCloud((p) => {
        if (btn && p && p.total) {
          btn.textContent = `☁️ جاري رفع الأجزاء (${p.current}/${p.total})...`;
        }
      });
      await refreshLibrary();
      alert(res.syncedCount > 0
        ? `✅ تم رفع ومزامنة ${res.syncedCount} كتاب/مصحف بنجاح — أصبح متاحاً الآن للطلاب والمعلمين المصرح لهم.`
        : '✅ حسابك مربوط ومحدّث مع السحابة.');
    } catch (err) {
      alert(err && err.message ? err.message : 'تعذرت المزامنة السحابية حالياً.');
    } finally {
      await refreshLibrary();
    }
  }

  function renderCategoryPills() {
    const pillsEl = document.getElementById('lib-category-pills');
    if (!pillsEl) return;
    pillsEl.innerHTML = CATEGORY_DEFS.map((cat) => `
      <button type="button" class="lib-pill-btn ${cat.id === _activeCategory ? 'is-active' : ''}" data-lib-cat="${escHtml(cat.id)}">${escHtml(cat.label)}</button>
    `).join('');
    pillsEl.querySelectorAll('[data-lib-cat]').forEach((b) => {
      b.onclick = () => {
        _activeCategory = b.getAttribute('data-lib-cat') || 'الكل';
        renderCategoryPills();
        renderShelfGrid();
      };
    });
  }

  function renderShelfGrid() {
    const grid = document.getElementById('lib-shelf-grid');
    if (!grid) return;
    const admin = isOwner();

    const visible = _books.filter((b) => {
      const isVisitorBook = b.scope === 'visitor_private' || b.scope === 'personal';
      if (isVisitorBook) {
        if (!admin && !canManageBook(b)) return false;
      } else if (!admin && !b.published) {
        return false;
      }
      const normalizedCat = normalizeCategoryId(b.category);
      if (_activeCategory !== 'الكل' && normalizedCat !== _activeCategory) return false;
      if (_searchQuery) {
        const hay = `${b.title || ''} ${normalizedCat} ${b.fileName || ''} ${admin ? (b.ownerEmail || '') : ''}`.toLowerCase();
        if (!hay.includes(_searchQuery)) return false;
      }
      return true;
    });

    if (!visible.length) {
      grid.innerHTML = `
        <div class="lib-empty-state">
          <div style="font-size:3rem;margin-bottom:10px;">📖</div>
          <h3 style="margin:0 0 8px;font-size:1.15rem;font-weight:900;">${_searchQuery ? 'لا توجد نتائج مطابقة للبحث' : 'المكتبة الإلكترونية بانتظار الكتب والمصاحف'}</h3>
          <p style="margin:0;color:#6b7280;font-weight:600;">
            ${admin
              ? 'اضغطي على زر «➕ إضافة كتاب جديد» بالأعلى لرفع مصحف أو كتاب PDF من جهازك مع الغلاف والفهرس التلقائي.'
              : 'اضغط على زر «➕ تحميل / إضافة كتاب جديد» لرفع كتاب أو استعرض الكتب المنشورة من إدارة المنصة.'}
          </p>
        </div>
      `;
      return;
    }

    grid.innerHTML = visible.map((b) => {
      const safeTitle = escHtml(b.title);
      const safeCat = escHtml(normalizeCategoryId(b.category));
      const pagesTxt = `${b.numPages || 1} صفحة`;
      const isVisitorBook = b.scope === 'visitor_private' || b.scope === 'personal';
      const canManageThis = canManageBook(b);
      const rawCover = String(b.coverDataUrl || '').trim();
      const safeCoverUrl = (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(rawCover) || /^https?:\/\//i.test(rawCover) || /^[a-z0-9_./-]+$/i.test(rawCover))
        ? rawCover
        : '';
      const coverHtml = safeCoverUrl
        ? `<img src="${escHtml(safeCoverUrl)}" alt="${safeTitle}" class="lib-book-cover-img" loading="lazy" />`
        : `<div class="lib-book-cover-fallback"><div style="font-size:2.4rem;">📖</div><div>${safeTitle}</div></div>`;

      const statusBadge = isVisitorBook
        ? (admin
          ? `<span class="lib-book-badge-status is-personal">📥 من زائر: ${escHtml(b.ownerEmail || 'زائر')}</span>`
          : '')
        : admin
          ? `<span class="lib-book-badge-status ${b.published ? 'is-pub' : 'is-hidden'}">${b.published ? '👁️ منشور' : '🔒 مخفي'}</span>`
          : '';

      const manageControls = canManageThis ? `
        <div class="lib-book-admin-row">
          ${admin ? `
            <button type="button" class="lib-mini-btn lib-mini-btn--publish" data-lib-toggle-pub="${escHtml(b.id)}">
              ${b.published ? '🔒 إخفاء' : '👁️ نشر للطلاب'}
            </button>
          ` : ''}
          <button type="button" class="lib-mini-btn" data-lib-edit="${escHtml(b.id)}">✏️ تعديل</button>
          <button type="button" class="lib-mini-btn lib-mini-btn--danger" data-lib-delete="${escHtml(b.id)}">🗑️</button>
        </div>
      ` : '';

      return `
        <article class="lib-book-card" data-lib-card="${escHtml(b.id)}" data-lib-scope="${isVisitorBook ? 'visitor_private' : 'academy'}">
          <div class="lib-book-cover-wrap" data-lib-open="${escHtml(b.id)}">
            ${coverHtml}
            ${statusBadge}
            <span class="lib-book-badge-pages">${pagesTxt}</span>
          </div>
          <span class="lib-book-cat">${safeCat}</span>
          <h3 class="lib-book-title">${safeTitle}</h3>
          <div class="lib-book-actions">
            <button type="button" class="btn-3d btn-sm btn-3d--sky" data-lib-open="${escHtml(b.id)}" style="width:100%;">📖 فتح وتصفح الكتاب</button>
            ${manageControls}
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-lib-open]').forEach((el) => {
      el.onclick = () => {
        const id = el.getAttribute('data-lib-open');
        const book = _books.find((x) => x.id === id);
        if (book) openBookReader(book);
      };
    });

    if (admin) {
      grid.querySelectorAll('[data-lib-toggle-pub]').forEach((el) => {
        el.onclick = async () => {
          const id = el.getAttribute('data-lib-toggle-pub');
          const book = _books.find((x) => x.id === id);
          if (!book) return;
          el.disabled = true;
          try {
            await global.AyatDigitalLibrary.updateBookMetadata(id, { published: !book.published });
            await refreshLibrary();
          } catch (err) {
            alert(err && err.message ? err.message : 'تعذر تحديث حالة النشر.');
          }
        };
      });
    }

    grid.querySelectorAll('[data-lib-edit]').forEach((el) => {
      el.onclick = () => {
        const id = el.getAttribute('data-lib-edit');
        const book = _books.find((x) => x.id === id);
        if (book && canManageBook(book)) openAdminBookModal(book);
      };
    });

    grid.querySelectorAll('[data-lib-delete]').forEach((el) => {
      el.onclick = async () => {
        const id = el.getAttribute('data-lib-delete');
        const book = _books.find((x) => x.id === id);
        if (!book || !canManageBook(book)) return;
        if (!global.confirm(`هل تريد حذف «${book.title}» نهائياً؟`)) return;
        el.disabled = true;
        try {
          await global.AyatDigitalLibrary.deleteBook(id);
          await refreshLibrary();
        } catch (err) {
          alert(err && err.message ? err.message : 'تعذر حذف الكتاب.');
        }
      };
    });
  }

  /* =========================================================
     Admin Add / Edit Book Modal (Rendered ONLY for Admin)
  ========================================================= */

  function openAdminBookModal(existingBook) {
    const admin = isOwner();
    const curEmail = global.AyatDigitalLibrary && global.AyatDigitalLibrary.getCurrentUserEmail
      ? global.AyatDigitalLibrary.getCurrentUserEmail()
      : '';
    if (!admin && !curEmail) return;
    if (existingBook && !canManageBook(existingBook)) return;
    _editingBookId = existingBook ? existingBook.id : null;
    _inspectedDraft = existingBook
      ? {
          file: null,
          coverFile: null,
          coverDataUrl: existingBook.coverDataUrl || '',
          autoCoverDataUrl: existingBook.coverDataUrl || '',
          numPages: existingBook.numPages || 1,
          outline: Array.isArray(existingBook.outline) ? existingBook.outline : []
        }
      : {
          file: null,
          coverFile: null,
          coverDataUrl: '',
          autoCoverDataUrl: '',
          numPages: 1,
          outline: []
        };

    const host = document.getElementById('lib-admin-modal-host');
    if (!host) return;

    const modalCats = CATEGORY_DEFS.filter((c) => c.id !== 'الكل');
    let chosenCategory = existingBook ? normalizeCategoryId(existingBook.category) : '';
    const catButtonsHtml = modalCats.map((c) => {
      const emoji = c.label.split(' ')[0];
      const textOnly = c.id;
      return `
        <button type="button"
          class="lib-cat-choice-btn ${chosenCategory === c.id ? 'is-selected' : ''}"
          data-lib-pick-cat="${escHtml(c.id)}">
          <span style="font-size:1.45rem;">${emoji}</span>
          <span>${escHtml(textOnly)}</span>
        </button>
      `;
    }).join('');

    host.innerHTML = `
      <div id="lib-book-modal" class="modal-backdrop">
        <div class="modal-card plush-card lib-modal-card anim-modal-in">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <h3 style="margin:0;color:#831843;font-size:1.2rem;font-weight:900;">
              ${existingBook ? '✏️ تعديل بيانات وفهرس الكتاب' : '➕ إضافة كتاب أو مصحف جديد'}
            </h3>
            <button type="button" id="lib-modal-close-btn" class="lib-ctrl-btn">✕</button>
          </div>

          <form id="lib-book-form" class="lib-form-grid">
            ${existingBook ? '' : `
              <div>
                <label class="lib-field-label" for="lib-pdf-file-inp">📄 ملف الكتاب أو المصحف (PDF من الكمبيوتر بأي حجم) *</label>
                <input type="file" id="lib-pdf-file-inp" accept="application/pdf,.pdf" class="lib-input" required />
                <div id="lib-pdf-inspect-msg" style="margin-top:6px;font-size:0.82rem;font-weight:800;color:#be185d;"></div>
              </div>
            `}

            <div>
              <label class="lib-field-label" for="lib-book-title-inp">📖 اسم الكتاب أو المصحف *</label>
              <input type="text" id="lib-book-title-inp" class="lib-input" required maxlength="200"
                value="${escHtml(existingBook ? existingBook.title : '')}" placeholder="مثال: مصحف التجويد الملون — رواية حفص" />
            </div>

            <div>
              <label class="lib-field-label">🏷️ أين تريدين إضافة الكتاب؟ اختاري القسم *</label>
              <div class="lib-cat-choice-grid" id="lib-cat-choice-grid">${catButtonsHtml}</div>
              <input type="hidden" id="lib-book-cat-inp" value="${escHtml(chosenCategory)}" />
            </div>

            <div>
              <label class="lib-field-label">🖼️ صورة الغلاف (اختياري)</label>
              <div class="lib-cover-preview-row">
                <img id="lib-cover-preview-img" class="lib-cover-thumb" src="${_inspectedDraft.coverDataUrl || ''}" alt="معاينة الغلاف" />
                <div style="flex:1;min-width:190px;display:grid;gap:6px;">
                  <input type="file" id="lib-cover-file-inp" accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.jfif,image/*,.pdf" class="lib-input" />
                  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                    <button type="button" id="lib-cover-reset-btn" class="lib-mini-btn" style="flex:0 0 auto;padding:4px 10px;">🔄 استخدام أول صفحة من المصحف كغلاف</button>
                  </div>
                  <div id="lib-cover-msg" style="font-size:0.78rem;color:#6b7280;font-weight:700;">يمكنكِ رفع صورة غلاف (JPG / PNG / WebP) أو الاعتماد تلقائياً على أول صفحة من ملف PDF.</div>
                </div>
              </div>
            </div>

            ${admin ? `
              <div>
                <label style="display:flex;align-items:center;gap:8px;font-weight:900;color:#065f46;cursor:pointer;background:#ecfdf5;border:1.5px solid #86efac;padding:10px 12px;border-radius:12px;">
                  <input type="checkbox" id="lib-book-pub-chk" ${(existingBook ? existingBook.published : true) ? 'checked' : ''} />
                  <span>👁️ السماح للطلاب والمعلمين بتصفح الكتاب في المكتبة</span>
                </label>
              </div>
            ` : ''}

            <div>
              <label class="lib-field-label" for="lib-book-outline-inp">📑 الفهرس الجانبي (كل سطر: العنوان | رقم الصفحة)</label>
              <textarea id="lib-book-outline-inp" rows="6" class="lib-input" style="font-size:0.84rem;line-height:1.55;"
                placeholder="مثال:\nسورة الفاتحة | 1\nسورة البقرة | 2\nالجزء الثاني | 22">${escHtml(formatOutlineToText(_inspectedDraft.outline))}</textarea>
              <small style="color:#6b7280;font-weight:700;">يُستخرج الفهرس تلقائياً من ملف PDF ويمكنكِ تعديله أو إضافة عناوين في أي وقت.</small>
            </div>

            <div id="lib-modal-progress" style="font-size:0.86rem;font-weight:900;color:#9d174d;"></div>

            <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:4px;">
              <button type="button" id="lib-modal-cancel-btn" class="lib-ctrl-btn">إلغاء</button>
              <button type="submit" id="lib-modal-submit-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
                ${existingBook ? '💾 حفظ التعديلات' : '💾 حفظ وإضافة للمكتبة'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    const close = () => {
      host.innerHTML = '';
      _inspectedDraft = null;
      _editingBookId = null;
    };
    document.getElementById('lib-modal-close-btn').onclick = close;
    document.getElementById('lib-modal-cancel-btn').onclick = close;

    const catGrid = document.getElementById('lib-cat-choice-grid');
    if (catGrid) {
      catGrid.querySelectorAll('[data-lib-pick-cat]').forEach((btn) => {
        btn.onclick = () => {
          chosenCategory = btn.getAttribute('data-lib-pick-cat') || '';
          const hiddenInp = document.getElementById('lib-book-cat-inp');
          if (hiddenInp) hiddenInp.value = chosenCategory;
          catGrid.querySelectorAll('[data-lib-pick-cat]').forEach((b) => {
            b.classList.toggle('is-selected', b === btn);
          });
        };
      });
    }

    const pdfInp = document.getElementById('lib-pdf-file-inp');
    if (pdfInp) {
      pdfInp.onchange = async () => {
        const f = pdfInp.files && pdfInp.files[0];
        if (!f) return;
        _inspectedDraft.file = f;
        const msg = document.getElementById('lib-pdf-inspect-msg');
        const titleInp = document.getElementById('lib-book-title-inp');
        if (titleInp && !titleInp.value.trim()) {
          titleInp.value = f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
        }
        if (msg) msg.textContent = '⏳ جاري قراءة عدد الصفحات والفهرس واستخراج الغلاف...';
        try {
          // Pass File/Blob directly without copying full gigabyte buffer into RAM
          const info = await global.AyatDigitalLibrary.inspectPdfBytes(f, titleInp ? titleInp.value : f.name);
          _inspectedDraft.preInspected = info;
          _inspectedDraft.numPages = info.numPages;
          _inspectedDraft.outline = info.outline;
          _inspectedDraft.autoCoverDataUrl = info.autoCoverDataUrl;
          if (!_inspectedDraft.coverFile) {
            _inspectedDraft.coverDataUrl = info.autoCoverDataUrl;
            const prevImg = document.getElementById('lib-cover-preview-img');
            if (prevImg && info.autoCoverDataUrl) prevImg.src = info.autoCoverDataUrl;
          }
          const outlineArea = document.getElementById('lib-book-outline-inp');
          if (outlineArea && info.outline && info.outline.length) {
            outlineArea.value = formatOutlineToText(info.outline);
          }
          if (msg) {
            msg.textContent = `✅ جاهز: ${info.numPages} صفحة • تم استخراج ${info.outline.length} عنوان في الفهرس`;
          }
        } catch (err) {
          if (msg) msg.textContent = `⚠️ تعذر تحليل الملف مسبقاً: ${err && err.message ? err.message : ''}`;
        }
      };
    }

    const coverInp = document.getElementById('lib-cover-file-inp');
    const coverMsg = document.getElementById('lib-cover-msg');
    const coverResetBtn = document.getElementById('lib-cover-reset-btn');
    if (coverResetBtn) {
      coverResetBtn.onclick = () => {
        if (_inspectedDraft) {
          _inspectedDraft.coverFile = null;
          _inspectedDraft.coverDataUrl = _inspectedDraft.autoCoverDataUrl || '';
          const prevImg = document.getElementById('lib-cover-preview-img');
          if (prevImg) prevImg.src = _inspectedDraft.coverDataUrl || '';
        }
        if (coverInp) coverInp.value = '';
        if (coverMsg) {
          coverMsg.style.color = '#065f46';
          coverMsg.textContent = '✅ تم الرجوع إلى الغلاف التلقائي من أول صفحة.';
        }
      };
    }
    if (coverInp) {
      coverInp.onchange = async () => {
        const cf = coverInp.files && coverInp.files[0];
        if (!cf) return;
        if (coverMsg) {
          coverMsg.style.color = '#be185d';
          coverMsg.textContent = '⏳ جاري تجهيز ومعاينة الغلاف...';
        }
        try {
          const preview = await global.AyatDigitalLibrary.compressCoverImageFile(cf);
          _inspectedDraft.coverFile = cf;
          _inspectedDraft.coverDataUrl = preview;
          const prevImg = document.getElementById('lib-cover-preview-img');
          if (prevImg) prevImg.src = preview;
          if (coverMsg) {
            coverMsg.style.color = '#065f46';
            coverMsg.textContent = '✅ تم اعتماد صورة الغلاف المختارة بنجاح.';
          }
        } catch (err) {
          // Clear broken cover file so it NEVER blocks saving the book!
          _inspectedDraft.coverFile = null;
          _inspectedDraft.coverDataUrl = _inspectedDraft.autoCoverDataUrl || '';
          coverInp.value = '';
          const prevImg = document.getElementById('lib-cover-preview-img');
          if (prevImg && _inspectedDraft.coverDataUrl) prevImg.src = _inspectedDraft.coverDataUrl;
          if (coverMsg) {
            coverMsg.style.color = '#b45309';
            coverMsg.textContent = `⚠️ ${err && err.message ? err.message : 'تعذر قراءة الصورة'} — سيتم استخدام الغلاف التلقائي حتى يتم الحفظ.`;
          }
        }
      };
    }

    document.getElementById('lib-book-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const submitBtn = document.getElementById('lib-modal-submit-btn');
      const prog = document.getElementById('lib-modal-progress');
      const title = document.getElementById('lib-book-title-inp').value.trim();
      const category = String(document.getElementById('lib-book-cat-inp').value || chosenCategory || '').trim();
      if (!category) {
        if (prog) prog.textContent = '⚠️ من فضلكِ اختاري القسم الذي ينزل فيه الكتاب (المصحف أو نور البيان أو القصص).';
        return;
      }
      const pubChk = document.getElementById('lib-book-pub-chk');
      const published = admin && pubChk ? pubChk.checked : false;
      const outline = parseOutlineText(
        document.getElementById('lib-book-outline-inp').value,
        _inspectedDraft ? _inspectedDraft.numPages : 5000
      );

      if (submitBtn) submitBtn.disabled = true;
      try {
        if (_editingBookId) {
          if (prog) prog.textContent = '⏳ جاري حفظ التعديلات...';
          await global.AyatDigitalLibrary.updateBookMetadata(_editingBookId, {
            title,
            category,
            published,
            outline,
            coverFile: _inspectedDraft ? _inspectedDraft.coverFile : null,
            coverDataUrl: _inspectedDraft ? _inspectedDraft.coverDataUrl : undefined
          });
        } else {
          const file = (_inspectedDraft && _inspectedDraft.file) || (pdfInp && pdfInp.files && pdfInp.files[0]);
          await global.AyatDigitalLibrary.saveNewBook(
            {
              title,
              category,
              file,
              coverFile: _inspectedDraft ? _inspectedDraft.coverFile : null,
              outline,
              published,
              preInspected: _inspectedDraft ? _inspectedDraft.preInspected : null
            },
            (p) => {
              if (!prog) return;
              if (p.message) prog.textContent = p.message;
              else if (p.step === 'upload') {
                prog.textContent = p.silent
                  ? `📖 جاري تجهيز وحفظ الكتاب (${p.current}/${p.total})...`
                  : `☁️ جاري حفظ الكتاب سحابياً (${p.current}/${p.total})...`;
              }
            }
          );
        }
        close();
        await refreshLibrary();
      } catch (err) {
        if (prog) prog.textContent = `⚠️ ${err && err.message ? err.message : 'حدث خطأ أثناء الحفظ.'}`;
        if (submitBtn) submitBtn.disabled = false;
      }
    };
  }

  /* =========================================================
     PDF Book Reader + Collapsible Index Sidebar
  ========================================================= */

  async function openBookReader(book) {
    mountShell();
    _currentBook = book;
    _tocFilter = '';
    const filterInp = document.getElementById('lib-toc-filter-inp');
    if (filterInp) filterInp.value = '';

    document.getElementById('lib-shelf-view').classList.add('hidden');
    document.getElementById('lib-reader-view').classList.remove('hidden');
    document.getElementById('lib-reader-book-title').textContent = book.title || 'كتاب PDF';

    // Quick edit TOC button for whoever owns/manages this book
    const adminTocSlot = document.getElementById('lib-sidebar-admin-slot');
    if (adminTocSlot) {
      if (canManageBook(_currentBook)) {
        adminTocSlot.innerHTML = `<button type="button" id="lib-edit-toc-btn" class="lib-mini-btn" style="padding:3px 8px;font-size:0.74rem;">✏️ تعديل</button>`;
        document.getElementById('lib-edit-toc-btn').onclick = () => openAdminBookModal(_currentBook);
      } else {
        adminTocSlot.innerHTML = '';
      }
    }

    // Restore persisted collapse state (auto-collapse TOC on phones so Mushaf spans full screen width)
    _mobileSidebarCollapsed = true;
    applySidebarCollapsedState(readSidebarCollapsed());

    const statusEl = document.getElementById('lib-reader-status');
    const stackEl = document.getElementById('lib-pages-stack');
    if (stackEl) {
      stackEl.innerHTML = '';
      stackEl.classList.add('hidden');
    }
    _renderedPages.clear();
    _rendering = false;
    _pendingRender = false;
    const prevBtn = document.getElementById('lib-prev-page-btn');
    const nextBtn = document.getElementById('lib-next-page-btn');
    if (prevBtn) prevBtn.disabled = true;
    if (nextBtn) nextBtn.disabled = true;
    statusEl.classList.remove('hidden');
    statusEl.textContent = '📖 جاري فتح صفحات الكتاب بأعلى دقة...';

    renderSidebarOutline();

    try {
      if (_pdfDoc) {
        await global.AyatDigitalLibrary.closePdfDocument(_pdfDoc);
        _pdfDoc = null;
      }
      const bytes = await global.AyatDigitalLibrary.getBookBytes(book, (p) => {
        if (p && p.step === 'download') {
          statusEl.textContent = `☁️ جاري تحميل صفحات الكتاب (${p.current}/${p.total})...`;
        }
      });
      _pdfDoc = await global.AyatDigitalLibrary.openPdfDocument(bytes);
      _pageTextCache.clear();
      _surahPageCache.clear();
      _currentPage = Math.max(1, Math.min(_pdfDoc.numPages, Number(book.currentPage || 1)));
      document.getElementById('lib-total-pages-lbl').textContent = String(_pdfDoc.numPages);
      const jumpInp = document.getElementById('lib-page-jump-input');
      if (jumpInp) {
        jumpInp.max = String(_pdfDoc.numPages);
        jumpInp.value = String(_currentPage);
      }
      const p1 = await _pdfDoc.getPage(1);
      const vp1 = p1.getViewport({ scale: 1 });
      _pagePdfWidth = Math.max(240, Number(vp1.width) || 612);
      _pageAspectRatio = vp1.height / Math.max(1, vp1.width);

      _fitWidth = true;
      _qState.studioOpen = looksLikeMushafBook(book);
      _qState.pageOffset = autoDetectMushafOffset(book);
      _qState.currentRepeat = 1;
      lockReaderShellViewport();
      buildPageStackSlots(_pdfDoc.numPages);
      renderQuranStudioUi();
      await renderCurrentPage(false);
    } catch (err) {
      statusEl.classList.remove('hidden');
      statusEl.textContent = `⚠️ ${err && err.message ? err.message : 'تعذر فتح ملف الكتاب.'}`;
    }
  }

  function closeBookReader() {
    stopQuranAudio(true);
    _pageTextCache.clear();
    _surahPageCache.clear();
    _renderedPages.clear();
    if (_pdfDoc) {
      if (global.AyatDigitalLibrary && typeof global.AyatDigitalLibrary.closePdfDocument === 'function') {
        global.AyatDigitalLibrary.closePdfDocument(_pdfDoc);
      } else {
        try { _pdfDoc.destroy(); } catch (_e) {}
      }
      _pdfDoc = null;
    }
    _rendering = false;
    _pendingRender = false;
    const stackEl = document.getElementById('lib-pages-stack');
    if (stackEl) stackEl.innerHTML = '';
    _currentBook = null;
    document.getElementById('lib-reader-view')?.classList.add('hidden');
    document.getElementById('lib-shelf-view')?.classList.remove('hidden');
  }

  function getTargetCssWidth(stage) {
    const pdfW = Math.max(240, Number(_pagePdfWidth) || 612);
    return Math.max(300, Math.round(pdfW * Math.max(0.5, Number(_zoom) || 1.25)));
  }

  function buildPageStackSlots(totalPages) {
    const stackEl = document.getElementById('lib-pages-stack');
    const stage = document.getElementById('lib-reader-stage');
    if (!stackEl) return;
    if (_fitWidth && stage) {
      const pdfW = Math.max(240, Number(_pagePdfWidth) || 612);
      const availW = Math.max(320, stage.clientWidth - 48);
      _zoom = Math.max(0.55, Math.min(2.2, Math.round((availW / pdfW) * 100) / 100));
      updateZoomLabel();
    }
    const cssW = getTargetCssWidth(stage);
    const cssH = Math.round(cssW * _pageAspectRatio);

    const frag = document.createDocumentFragment();
    for (let p = 1; p <= totalPages; p++) {
      const slot = document.createElement('div');
      slot.className = `lib-page-slot ${p === _currentPage ? 'is-current-page' : ''}`;
      if (p === _currentPage) slot.id = 'lib-canvas-card';
      slot.setAttribute('data-page', String(p));
      slot.style.width = `${cssW + 8}px`;
      slot.style.minHeight = `${cssH + 8}px`;
      slot.innerHTML = `<span class="lib-page-slot-num">${p}</span><div class="lib-page-slot-placeholder">صفحة ${p}</div>`;
      frag.appendChild(slot);
    }
    stackEl.innerHTML = '';
    stackEl.appendChild(frag);
    stackEl.classList.remove('hidden');
  }

  function updateAllSlotSizes() {
    const stage = document.getElementById('lib-reader-stage');
    const cssW = getTargetCssWidth(stage);
    const cssH = Math.round(cssW * _pageAspectRatio);
    document.querySelectorAll('.lib-page-slot').forEach((slot) => {
      slot.style.width = `${cssW + 8}px`;
      slot.style.minHeight = `${cssH + 8}px`;
    });
  }

  function assignActiveSlotDomIds(pageNum) {
    document.querySelectorAll('.lib-page-slot').forEach((slot) => {
      const p = Number(slot.getAttribute('data-page'));
      const isCur = p === pageNum;
      slot.classList.toggle('is-current-page', isCur);
      if (isCur) {
        slot.id = 'lib-canvas-card';
      } else if (slot.id === 'lib-canvas-card') {
        slot.removeAttribute('id');
      }
      const cv = slot.querySelector('.lib-slot-canvas');
      if (cv) {
        if (isCur) cv.id = 'lib-pdf-canvas';
        else if (cv.id === 'lib-pdf-canvas') cv.removeAttribute('id');
      }
    });
  }

  async function renderSlotPage(pageNum, cssW) {
    if (!_pdfDoc) return;
    const slot = document.querySelector(`.lib-page-slot[data-page="${pageNum}"]`);
    if (!slot) return;
    let cv = slot.querySelector('.lib-slot-canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'lib-slot-canvas';
      slot.appendChild(cv);
    }
    if (pageNum === _currentPage) cv.id = 'lib-pdf-canvas';
    const res = await global.AyatDigitalLibrary.renderPdfPageHd(_pdfDoc, pageNum, cv, _zoom);
    if (res && (res.width || res.cssWidth || cv.width > 0)) {
      const wCss = Math.round(res.cssWidth || res.width || parseInt(cv.style.width, 10) || 612);
      const hCss = Math.round(res.cssHeight || res.height || parseInt(cv.style.height, 10) || 840);
      slot.style.width = `${wCss + 8}px`;
      slot.style.minHeight = `${hCss + 8}px`;
      const ph = slot.querySelector('.lib-page-slot-placeholder');
      if (ph) ph.style.display = 'none';
      _renderedPages.add(pageNum);
    }
  }

  let _neighborWarmTimer = 0;

  function scheduleNeighborPrewarm(centerPage) {
    clearTimeout(_neighborWarmTimer);
    _neighborWarmTimer = setTimeout(async () => {
      if (!_pdfDoc || _renderQueueRunning) return;
      const stage = document.getElementById('lib-reader-stage');
      if (!stage) return;
      const cssW = getTargetCssWidth(stage);
      const total = _pdfDoc.numPages;
      const neighbors = [];
      if (centerPage + 1 <= total) neighbors.push(centerPage + 1);
      if (centerPage - 1 >= 1) neighbors.push(centerPage - 1);
      for (const p of neighbors) {
        if (!_pdfDoc || _renderQueueRunning) break;
        const slot = document.querySelector(`.lib-page-slot[data-page="${p}"]`);
        const hasCanvas = Boolean(slot && slot.querySelector('.lib-slot-canvas'));
        if (!_renderedPages.has(p) || !hasCanvas) {
          await renderSlotPage(p, cssW).catch(() => {});
        }
      }
    }, 24);
  }

  async function ensureVisiblePagesRendered(centerPage, zoomChanged = false) {
    if (!_pdfDoc) return;
    if (_renderQueueRunning) {
      _queuedRenderPage = centerPage;
      _queuedZoomChanged = _queuedZoomChanged || zoomChanged;
      return;
    }
    _renderQueueRunning = true;
    clearTimeout(_neighborWarmTimer);
    try {
      let curCenter = centerPage;
      let curZoom = zoomChanged;
      while (_pdfDoc) {
        _queuedRenderPage = null;
        _queuedZoomChanged = false;
        const stage = document.getElementById('lib-reader-stage');
        const cssW = getTargetCssWidth(stage);
        const total = _pdfDoc.numPages;
        const mobileView = isMobileViewport();
        const keepRadius = mobileView ? 2 : 4;

        // Evict far-off canvases on massive books to keep memory steady (especially tight on phones)
        if (total > (mobileView ? 5 : 12)) {
          for (const p of Array.from(_renderedPages)) {
            if (Math.abs(p - curCenter) > keepRadius) {
              const oldSlot = document.querySelector(`.lib-page-slot[data-page="${p}"]`);
              if (oldSlot) {
                const oldCv = oldSlot.querySelector('.lib-slot-canvas');
                if (oldCv && oldCv.id !== 'lib-pdf-canvas') {
                  oldCv.width = 0;
                  oldCv.height = 0;
                  oldCv.remove();
                }
                const ph = oldSlot.querySelector('.lib-page-slot-placeholder');
                if (ph) ph.style.display = 'flex';
              }
              _renderedPages.delete(p);
            }
          }
        }

        // Priority 1: render ONLY the currently viewed page immediately so books appear at lightning speed!
        const curSlot = document.querySelector(`.lib-page-slot[data-page="${curCenter}"]`);
        const curHasCanvas = Boolean(curSlot && curSlot.querySelector('.lib-slot-canvas'));
        if (curZoom || !_renderedPages.has(curCenter) || !curHasCanvas) {
          await renderSlotPage(curCenter, cssW);
        }
        assignActiveSlotDomIds(_currentPage);
        await drawBabyBluePdfHighlight();
        if (_queuedRenderPage === null) break;
        curCenter = _queuedRenderPage;
        curZoom = _queuedZoomChanged;
      }
      scheduleNeighborPrewarm(centerPage);
    } finally {
      _renderQueueRunning = false;
    }
  }

  function syncCurrentPageFromScroll() {
    if (!_pdfDoc) return;
    const stage = document.getElementById('lib-reader-stage');
    if (!stage) return;
    const stRect = stage.getBoundingClientRect();
    const midY = stRect.top + stRect.height * 0.45;
    let bestPage = _currentPage;
    let bestDist = Infinity;
    document.querySelectorAll('.lib-page-slot').forEach((slot) => {
      const r = slot.getBoundingClientRect();
      const cY = (r.top + r.bottom) * 0.5;
      const dist = Math.abs(cY - midY);
      if (dist < bestDist) {
        bestDist = dist;
        bestPage = Number(slot.getAttribute('data-page')) || bestPage;
      }
    });
    if (stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 16) {
      bestPage = _pdfDoc.numPages;
    }
    if (bestPage !== _currentPage) {
      _currentPage = bestPage;
      assignActiveSlotDomIds(_currentPage);
      if (_currentBook) {
        _currentBook.currentPage = _currentPage;
        global.AyatDigitalLibrary.updateCurrentPageLocal(_currentBook.id, _currentPage);
      }
      const jumpInp = document.getElementById('lib-page-jump-input');
      if (jumpInp) jumpInp.value = String(_currentPage);
      const prevBtn = document.getElementById('lib-prev-page-btn');
      const nextBtn = document.getElementById('lib-next-page-btn');
      if (prevBtn) prevBtn.disabled = _currentPage <= 1;
      if (nextBtn) nextBtn.disabled = _currentPage >= _pdfDoc.numPages;
      renderSidebarOutline();
    }
    ensureVisiblePagesRendered(_currentPage, false);
  }

  function updateZoomLabel() {
    const lbl = document.getElementById('lib-zoom-lbl');
    if (lbl) lbl.textContent = `${Math.round(_zoom * 100)}%`;
  }

  function renderSidebarOutline() {
    const listEl = document.getElementById('lib-toc-list');
    if (!listEl || !_currentBook) return;
    const outline = Array.isArray(_currentBook.outline) ? _currentBook.outline : [];
    const filtered = outline.filter((item) => {
      if (!_tocFilter) return true;
      return String(item.title || '').toLowerCase().includes(_tocFilter);
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div style="padding:14px;text-align:center;color:#6b7280;font-size:0.84rem;font-weight:700;">لا توجد عناوين مطابقة في الفهرس.</div>`;
      return;
    }

    let activeIdx = -1;
    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i].page <= _currentPage) activeIdx = i;
    }

    listEl.innerHTML = filtered.map((item, idx) => `
      <button type="button"
        class="lib-toc-item ${idx === activeIdx ? 'is-active' : ''}"
        data-level="${Number(item.level) || 0}"
        data-lib-toc-page="${item.page}">
        <span>${escHtml(item.title)}</span>
        <span class="lib-toc-page-pill">${item.page}</span>
      </button>
    `).join('');

    listEl.querySelectorAll('[data-lib-toc-page]').forEach((btn) => {
      btn.onclick = () => {
        const p = Number(btn.getAttribute('data-lib-toc-page')) || 1;
        if (isMobileViewport()) {
          saveSidebarCollapsed(true);
          applySidebarCollapsedState(true);
        }
        goToPage(p);
      };
    });

    if (!readSidebarCollapsed()) {
      const actEl = listEl.querySelector('.lib-toc-item.is-active');
      if (actEl && actEl.scrollIntoView) {
        actEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }

  async function goToPage(pageNum) {
    if (!_pdfDoc) return;
    _pageNavEpoch += 1;
    const clamped = Math.max(1, Math.min(_pdfDoc.numPages, Math.round(Number(pageNum) || 1)));
    _currentPage = clamped;
    if (_currentBook) {
      _currentBook.currentPage = clamped;
      global.AyatDigitalLibrary.updateCurrentPageLocal(_currentBook.id, clamped);
    }
    const jumpInp = document.getElementById('lib-page-jump-input');
    if (jumpInp) jumpInp.value = String(clamped);
    const prevBtn = document.getElementById('lib-prev-page-btn');
    const nextBtn = document.getElementById('lib-next-page-btn');
    if (prevBtn) prevBtn.disabled = clamped <= 1;
    if (nextBtn) nextBtn.disabled = clamped >= _pdfDoc.numPages;

    applySidebarCollapsedState(readSidebarCollapsed());
    assignActiveSlotDomIds(_currentPage);
    renderSidebarOutline();

    const targetSlot = document.querySelector(`.lib-page-slot[data-page="${clamped}"]`);
    if (targetSlot) {
      _programmaticScrollUntil = Date.now() + 75;
      targetSlot.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    await ensureVisiblePagesRendered(_currentPage, false);
  }

  async function scheduleRenderPage(preserveScroll = false) {
    if (_rendering) {
      _pendingRender = true;
      return;
    }
    await renderCurrentPage(preserveScroll);
    if (_pendingRender) {
      _pendingRender = false;
      await scheduleRenderPage(preserveScroll);
    }
  }

  async function renderCurrentPage(preserveScroll = false) {
    if (!_pdfDoc) return;
    _rendering = true;
    const startUserScrollAt = _lastUserScrollAt;
    const startEpoch = _pageNavEpoch;
    const startPage = _currentPage;
    const statusEl = document.getElementById('lib-reader-status');
    const stage = document.getElementById('lib-reader-stage');

    const prevScrollTopFrac = (preserveScroll && stage && stage.scrollHeight > 0) ? stage.scrollTop / stage.scrollHeight : 0;
    const prevScrollLeftFrac = (preserveScroll && stage && stage.scrollWidth > 0) ? stage.scrollLeft / stage.scrollWidth : 0;

    const prevBtn = document.getElementById('lib-prev-page-btn');
    const nextBtn = document.getElementById('lib-next-page-btn');
    if (prevBtn) prevBtn.disabled = _currentPage <= 1;
    if (nextBtn) nextBtn.disabled = _currentPage >= _pdfDoc.numPages;

    try {
      if (_fitWidth && stage) {
        const page = await _pdfDoc.getPage(_currentPage);
        const vp1 = page.getViewport({ scale: 1 });
        const availW = Math.max(280, stage.clientWidth - 48);
        _zoom = Math.max(0.55, Math.min(2.2, Math.round((availW / Math.max(1, vp1.width)) * 100) / 100));
        updateZoomLabel();
      }
      _renderedPages.clear();
      updateAllSlotSizes();
      assignActiveSlotDomIds(_currentPage);
      await ensureVisiblePagesRendered(_currentPage, true);
      if (statusEl) statusEl.classList.add('hidden');
      renderSidebarOutline();
      await drawBabyBluePdfHighlight();
      if (stage && preserveScroll && startEpoch === _pageNavEpoch && startPage === _currentPage) {
        _programmaticScrollUntil = Date.now() + 50;
        stage.scrollTop = Math.round(prevScrollTopFrac * stage.scrollHeight);
        stage.scrollLeft = Math.round(prevScrollLeftFrac * stage.scrollWidth);
      } else if (stage && _currentPage > 1 && _lastUserScrollAt === startUserScrollAt && startEpoch === _pageNavEpoch && startPage === _currentPage) {
        const slot = document.querySelector(`.lib-page-slot[data-page="${_currentPage}"]`);
        if (slot) {
          _programmaticScrollUntil = Date.now() + 50;
          slot.scrollIntoView({ block: 'start', behavior: 'auto' });
        }
      }
    } catch (err) {
      if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = `⚠️ تعذر رسم الصفحة: ${err && err.message ? err.message : ''}`;
      }
    } finally {
      _rendering = false;
    }
  }

  function booksSignature(list) {
    return (Array.isArray(list) ? list : [])
      .map((b) => `${b.id}:${b.title}:${b.published ? 1 : 0}:${b.updatedAt || ''}`)
      .join('|');
  }

  async function refreshLibrary() {
    mountShell();
    if (!global.AyatDigitalLibrary) return;

    // 1. Instant local shelf display (~5-15ms with zero cloud blocking!)
    let shownSig = '';
    if (typeof global.AyatDigitalLibrary.listLocalCachedBooks === 'function') {
      const fastList = await global.AyatDigitalLibrary.listLocalCachedBooks().catch(() => null);
      if (fastList && fastList.length) {
        _books = fastList;
        shownSig = booksSignature(_books);
        renderAdminHeaderControls();
        renderCategoryPills();
        renderShelfGrid();
      }
    }

    // 2. Sync authoritative list; re-render only if catalog actually changed!
    const freshBooks = await global.AyatDigitalLibrary.listBooks();
    const freshSig = booksSignature(freshBooks);
    if (!shownSig || freshSig !== shownSig) {
      _books = freshBooks;
      renderAdminHeaderControls();
      renderCategoryPills();
      renderShelfGrid();
    }

    // Quietly cache published books in background for instant future reads
    if (typeof global.AyatDigitalLibrary.prefetchPublishedBooksIdle === 'function') {
      global.AyatDigitalLibrary.prefetchPublishedBooksIdle().catch(() => {});
    }

    // If a non-admin user had a hidden book open when permissions changed, close immediately
    if (_currentBook && !isOwner() && !_currentBook.published) {
      closeBookReader();
    }
  }

  async function openMushafWithReciterConfig(opts = {}) {
    await refreshLibrary();
    let targetBook = opts.bookId ? _books.find((b) => b.id === opts.bookId) : null;
    if (!targetBook) {
      targetBook = _books.find((b) => looksLikeMushafBook(b)) || _books[0] || null;
    }
    if (!targetBook) {
      if (global.RNApp && typeof global.RNApp.showToast === 'function') {
        global.RNApp.showToast('📖 ارفعي المصحف أولاً من زر «➕ إضافة كتاب جديد» لتشغيل التلاوة والتظليل عليه.', 'info');
      }
      return false;
    }
    if (opts.riwayaId != null) _qState.riwayaId = String(opts.riwayaId);
    if (opts.reciterId) _qState.reciterId = Number(opts.reciterId);
    if (opts.moshafIdx != null) _qState.moshafIdx = Number(opts.moshafIdx) || 0;
    if (opts.surahNum) _qState.surahNum = Math.max(1, Math.min(114, Number(opts.surahNum) || 1));
    if (opts.fromAyah) _qState.fromAyah = Math.max(1, Number(opts.fromAyah) || 1);
    if (opts.toAyah) _qState.toAyah = Math.max(_qState.fromAyah, Number(opts.toAyah) || _qState.fromAyah);
    if (opts.repeatCount) _qState.repeatCount = Math.max(1, Math.min(100, Math.round(Number(opts.repeatCount) || 1)));
    if (opts.readerMode === 'teacher' || opts.readerMode === 'reciter') _qState.readerMode = opts.readerMode;
    _qState.currentAyah = _qState.fromAyah;
    _qState.currentRepeat = 1;
    _qState.studioOpen = true;

    await openBookReader(targetBook);
    _qState.studioOpen = true;
    renderQuranStudioUi();
    await setActiveAyah(_qState.currentAyah, true);
    if (_qState.readerMode === 'reciter') {
      playActiveQuranAudio();
    }
    return true;
  }

  global.AyatLibraryScreen = {
    refreshLibrary,
    openBookReader,
    openMushafWithReciterConfig,
    closeBookReader,
    getQuranStudioSnapshot: () => ({ ..._qState, zoom: _zoom, currentPage: _currentPage }),
    debugFindAyahRows: (items, vp, ayahText, hint) => findAyahRowsInTextItems(items, vp, ayahText, hint)
  };
})(window);
