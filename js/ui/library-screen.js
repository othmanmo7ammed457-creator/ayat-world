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
  const _qState = {
    studioOpen: false,
    readerMode: 'reciter', // 'reciter' | 'teacher'
    riwayaId: 'all',
    reciterSearch: '',
    reciterId: 123,
    moshafIdx: 0,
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
  let _pageTextCache = new Map();

  function isOwner() {
    return Boolean(global.AyatDigitalLibrary && global.AyatDigitalLibrary.isAdminUser());
  }

  function canManageBook(book) {
    return Boolean(global.AyatDigitalLibrary && typeof global.AyatDigitalLibrary.canManageBook === 'function' && global.AyatDigitalLibrary.canManageBook(book));
  }

  function isCloudAdminReady() {
    return Boolean(global.AyatDigitalLibrary && global.AyatDigitalLibrary.isCloudAdminReady());
  }

  function readSidebarCollapsed() {
    try {
      return global.localStorage.getItem(LS_SIDEBAR_COLLAPSED) === '1';
    } catch (_e) {
      return false;
    }
  }

  function saveSidebarCollapsed(collapsed) {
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

            <!-- Fixed Main Reading Column (Ribbon pinned above, Stage scrolls independently on zoom) -->
            <div class="lib-reader-main-col">
              <div id="lib-quran-ayah-ribbon" class="lib-quran-ayah-ribbon hidden"></div>
              <div id="lib-reader-stage" class="lib-reader-stage">
                <div id="lib-reader-status" class="lib-reader-loading hidden"></div>
                <div id="lib-canvas-card" class="lib-canvas-card hidden">
                  <canvas id="lib-pdf-canvas"></canvas>
                  <canvas id="lib-pdf-hl-canvas" class="lib-pdf-hl-overlay"></canvas>
                </div>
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
    }

    document.getElementById('lib-sidebar-toggle-btn')?.addEventListener('click', () => {
      const next = !readSidebarCollapsed();
      saveSidebarCollapsed(next);
      applySidebarCollapsedState(next);
      if (_fitWidth && _pdfDoc) {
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
      const targetH = Math.max(430, Math.floor(global.innerHeight - rect.top - 14));
      shell.style.height = `${targetH}px`;
    }
  }

  /* =========================================================
     Integrated Mushaf Reciters Studio (247+ Reciters, 20 Qiraat,
     Open 1..100 Repeat, Reciter/Teacher Mode, Baby Blue Highlight)
  ========================================================= */

  function normArText(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function looksLikeMushafBook(book) {
    if (!book) return false;
    if (normalizeCategoryId(book.category) === 'المصحف') return true;
    const t = String(book.title || '');
    if (/مصحف|قرآن|تلاوة|حفص|ورش|قالون/i.test(t)) return true;
    return Number(book.numPages || 0) >= 540;
  }

  function autoDetectMushafOffset(book) {
    const outline = Array.isArray(book && book.outline) ? book.outline : [];
    const surahMeta = global.RNQuran && typeof global.RNQuran.getSurah === 'function' ? null : null;
    void surahMeta;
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
      const hit = outline.find((o) => String(o.title || '').includes(kp.key) && Number(o.page) > 0);
      if (hit) {
        return Math.round(Number(hit.page) - kp.std);
      }
    }
    if (Number(book && book.numPages) >= 604 && Number(book.numPages) <= 620) {
      return Number(book.numPages) - 604;
    }
    return 0;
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
    const stdP = getStdPageForAyah(surahNum, ayahNum);
    const mapped = stdP + Number(_qState.pageOffset || 0);
    return Math.max(1, Math.min(maxP, mapped));
  }

  function getSelectedRangeAyahs() {
    if (!global.RNQuran || typeof global.RNQuran.getAyahRange !== 'function') return [];
    return global.RNQuran.getAyahRange(_qState.surahNum, _qState.fromAyah, _qState.toAyah);
  }

  function ensureQuranAudio() {
    if (_qAudio) return _qAudio;
    _qAudio = new Audio();
    _qAudio.preload = 'none';

    _qAudio.addEventListener('play', () => {
      _qState.isPlaying = true;
      updateQuranStatusLine();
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

  function getEffectivePlaybackMeta() {
    if (!global.AyatReciters) return { mode: 'ayah', editionId: 'ar.alafasy', label: 'مشاري العفاسي' };
    const list = global.AyatReciters.getFilteredReciters(_qState.riwayaId, _qState.reciterSearch);
    const rec = list.find((r) => r.id === Number(_qState.reciterId)) || list[0];
    if (!rec) return { mode: 'ayah', editionId: _qState.ayahEditionId || 'ar.alafasy', label: 'مشاري العفاسي' };
    const moshaf = rec.moshafs[Math.min(_qState.moshafIdx, rec.moshafs.length - 1)] || rec.moshafs[0];
    const mappedAyahEd = global.AyatReciters.mapReciterToAyahEdition
      ? global.AyatReciters.mapReciterToAyahEdition(rec.name, moshaf ? moshaf.rw : 1)
      : '';
    if (mappedAyahEd) {
      return {
        mode: 'ayah',
        editionId: mappedAyahEd,
        reciterName: rec.name,
        moshafName: moshaf ? moshaf.name : ''
      };
    }
    return {
      mode: 'surah',
      reciterName: rec.name,
      moshaf,
      moshafName: moshaf ? moshaf.name : ''
    };
  }

  function playActiveQuranAudio() {
    if (_qState.readerMode !== 'reciter') {
      stopQuranAudio(true);
      _qState.statusMsg = `👩‍🏫 وضع قراءة المعلم — الآية ${_qState.currentAyah} (التكرار ${_qState.currentRepeat} من ${_qState.repeatCount})`;
      updateQuranStatusLine();
      return;
    }
    if (!global.AyatReciters) return;
    const meta = getEffectivePlaybackMeta();
    const audio = ensureQuranAudio();
    _qState.isPlaying = true;
    if (meta.mode === 'ayah') {
      audio.src = global.AyatReciters.buildAyahAudioUrl(meta.editionId, _qState.surahNum, _qState.currentAyah);
      _qState.statusMsg = `🔊 يتلو ${meta.reciterName} (${meta.moshafName}) — آية ${_qState.currentAyah} • تكرار ${_qState.currentRepeat}/${_qState.repeatCount}`;
    } else {
      if (meta.moshaf && meta.moshaf.list !== 'ALL') {
        const avail = String(meta.moshaf.list || '').split(',').map(Number);
        if (!avail.includes(_qState.surahNum)) {
          _qState.isPlaying = false;
          _qState.statusMsg = `⚠️ مصحف ${meta.reciterName} (${meta.moshafName}) لا يشمل هذه السورة؛ اختاري مصحفاً آخر أو وضع الآية بالآية.`;
          updateQuranStatusLine();
          return;
        }
      }
      audio.src = global.AyatReciters.buildSurahAudioUrl(meta.moshaf.srv, _qState.surahNum);
      _qState.statusMsg = `🔊 يتلو ${meta.reciterName} (${meta.moshafName}) — تلاوة السورة • تكرار ${_qState.currentRepeat}/${_qState.repeatCount}`;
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
    if (meta.mode === 'surah') {
      if (_qState.currentRepeat < _qState.repeatCount) {
        _qState.currentRepeat += 1;
        playActiveQuranAudio();
      } else {
        _qState.isPlaying = false;
        _qState.statusMsg = `✅ اكتمل التكرار (${_qState.repeatCount}/${_qState.repeatCount}).`;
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

  function setActiveAyah(ayahNum, syncPdfPage = true) {
    const fromA = Math.max(1, Number(_qState.fromAyah) || 1);
    const toA = Math.max(fromA, Number(_qState.toAyah) || fromA);
    _qState.currentAyah = Math.max(fromA, Math.min(toA, Math.round(Number(ayahNum) || fromA)));
    renderAyahRibbon();
    if (syncPdfPage && _qState.autoFollowPage && _pdfDoc) {
      const targetPage = resolvePdfPageForAyah(_qState.surahNum, _qState.currentAyah);
      if (targetPage !== _currentPage) {
        goToPage(targetPage);
        return;
      }
    }
    drawBabyBluePdfHighlight();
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
    const ribbon = document.getElementById('lib-quran-ayah-ribbon');
    if (!ribbon) return;
    if (!_qState.studioOpen || !_currentBook) {
      ribbon.classList.add('hidden');
      return;
    }
    const ayahs = getSelectedRangeAyahs();
    if (!ayahs.length) {
      ribbon.classList.add('hidden');
      return;
    }
    const sMeta = global.RNQuran && global.RNQuran.getSurahMeta ? global.RNQuran.getSurahMeta(_qState.surahNum) : null;
    const sName = sMeta ? sMeta.name : `سورة ${_qState.surahNum}`;
    ribbon.classList.remove('hidden');
    ribbon.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;font-family:inherit;font-size:0.8rem;">
        <strong style="color:#0369a1;">📖 ${escHtml(sName)} — من آية ${_qState.fromAyah} إلى ${_qState.toAyah}</strong>
        <span style="color:#0284c7;font-weight:800;">الآية النشطة مضللة بالبيبي بلو الشفاف (${_qState.currentAyah}) • التكرار ${_qState.currentRepeat}/${_qState.repeatCount}</span>
      </div>
      <div id="lib-q-ayah-spans">
        ${ayahs.map((a) => `
          <span class="lib-ayah-span ${a.n === _qState.currentAyah ? 'is-baby-blue-active' : ''}" data-q-ayah="${a.n}">
            ${escHtml(a.t)} <span style="color:#0284c7;font-weight:900;">﴿${a.n}﴾</span>
          </span>
        `).join(' ')}
      </div>
    `;
    ribbon.querySelectorAll('[data-q-ayah]').forEach((sp) => {
      sp.onclick = () => {
        const num = Number(sp.getAttribute('data-q-ayah')) || _qState.fromAyah;
        _qState.currentRepeat = 1;
        setActiveAyah(num, true);
        if (_qState.readerMode === 'reciter' && _qState.isPlaying) {
          playActiveQuranAudio();
        }
      };
    });
    const activeEl = ribbon.querySelector('.is-baby-blue-active');
    if (activeEl && activeEl.scrollIntoView) {
      activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  async function drawBabyBluePdfHighlight() {
    const hlCanvas = document.getElementById('lib-pdf-hl-canvas');
    const pdfCanvas = document.getElementById('lib-pdf-canvas');
    if (!hlCanvas || !pdfCanvas) return;

    const cssW = parseInt(pdfCanvas.style.width, 10) || pdfCanvas.clientWidth || 0;
    const cssH = parseInt(pdfCanvas.style.height, 10) || pdfCanvas.clientHeight || 0;
    if (!cssW || !cssH) return;

    hlCanvas.width = cssW;
    hlCanvas.height = cssH;
    hlCanvas.style.width = `${cssW}px`;
    hlCanvas.style.height = `${cssH}px`;
    const ctx = hlCanvas.getContext('2d');
    ctx.clearRect(0, 0, cssW, cssH);

    if (!_qState.studioOpen || !_pdfDoc) return;
    const expectedPage = resolvePdfPageForAyah(_qState.surahNum, _qState.currentAyah);
    if (expectedPage !== _currentPage && !_qState.forcePageBand) return;

    const sObj = global.RNQuran && global.RNQuran.getSurah ? global.RNQuran.getSurah(_qState.surahNum) : null;
    const ayahObj = sObj && sObj.ayahs ? sObj.ayahs[_qState.currentAyah - 1] : null;
    if (!ayahObj) return;

    // 1. Try exact PDF text-layer word bounding boxes if this Mushaf PDF has selectable Unicode Arabic
    try {
      let txtContent = _pageTextCache.get(_currentPage);
      const page = await _pdfDoc.getPage(_currentPage);
      if (!txtContent) {
        txtContent = await page.getTextContent().catch(() => null);
        if (txtContent) _pageTextCache.set(_currentPage, txtContent);
      }
      if (txtContent && Array.isArray(txtContent.items) && txtContent.items.length > 5) {
        const vp = page.getViewport({ scale: cssW / Math.max(1, page.getViewport({ scale: 1 }).width) });
        const words = normArText(ayahObj.t).split(' ').filter((w) => w.length >= 2);
        const matchRects = [];
        for (const item of txtContent.items) {
          const itNorm = normArText(item.str || '');
          if (!itNorm || itNorm.length < 2) continue;
          if (words.some((w) => itNorm.includes(w) || w.includes(itNorm))) {
            const tx = global.pdfjsLib.Util.transform(vp.transform, item.transform);
            const x = tx[4];
            const h = Math.max(14, Math.hypot(tx[2], tx[3]) || (item.height * vp.scale));
            const w = Math.max(20, (item.width || 30) * vp.scale);
            const y = tx[5] - h * 0.85;
            matchRects.push({ x, y, w, h });
          }
        }
        if (matchRects.length >= 2) {
          ctx.fillStyle = 'rgba(137, 207, 240, 0.42)'; // Translucent Baby Blue
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 1.5;
          for (const r of matchRects) {
            ctx.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
            ctx.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
          }
          return;
        }
      }
    } catch (_e) {}

    // 2. Clean proportional translucent Baby Blue highlight band for image/vector-path Mushaf PDFs
    let totalOnStdPage = 15;
    let idxOnStdPage = 0;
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
        }
      }
    } catch (_e) {}

    const marginTop = cssH * 0.1;
    const usableH = cssH * 0.8;
    const bandH = Math.max(26, Math.min(54, usableH / Math.max(4, totalOnStdPage)));
    const bandY = marginTop + (idxOnStdPage / Math.max(1, totalOnStdPage)) * (usableH - bandH);
    const bandX = cssW * 0.08;
    const bandW = cssW * 0.84;

    ctx.fillStyle = 'rgba(137, 207, 240, 0.36)'; // Transparent Baby Blue
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bandX, bandY, bandW, bandH, 10);
    else ctx.rect(bandX, bandY, bandW, bandH);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0369a1';
    ctx.font = `bold ${Math.max(11, Math.round(cssW * 0.016))}px Tahoma, Arial, sans-serif`;
    ctx.fillText(`الآية ${_qState.currentAyah}`, bandX + 8, bandY + bandH * 0.62);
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
      _qState.moshafIdx = 0;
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
        <div class="lib-q-field" style="flex:1 1 155px;">
          <label for="lib-q-riwaya">📜 القراءة / الرواية (${cat.riwayat.length})</label>
          <select id="lib-q-riwaya" class="lib-q-sel">
            <option value="all" ${_qState.riwayaId === 'all' ? 'selected' : ''}>جميع القراءات والروايات</option>
            ${cat.riwayat.map((rw) => `<option value="${rw.id}" ${String(_qState.riwayaId) === String(rw.id) ? 'selected' : ''}>${escHtml(rw.name)}</option>`).join('')}
          </select>
        </div>

        <div class="lib-q-field" style="flex:1 1 130px;">
          <label for="lib-q-search">🔍 بحث باسم الشيخ</label>
          <input id="lib-q-search" type="search" class="lib-q-inp" value="${escHtml(_qState.reciterSearch)}" placeholder="الحصري، المنشاوي..." />
        </div>

        <div class="lib-q-field" style="flex:1.4 1 200px;">
          <label for="lib-q-reciter">🎧 القارئ (${filtered.length} من ${cat.reciters.length})</label>
          <select id="lib-q-reciter" class="lib-q-sel">
            ${filtered.map((r) => r.moshafs.map((m, mi) => `<option value="${r.id}:${mi}" ${r.id === _qState.reciterId && mi === _qState.moshafIdx ? 'selected' : ''}>${escHtml(r.name)} — ${escHtml(m.name)}</option>`).join('')).join('') || '<option value="">لا نتائج مطابقة</option>'}
          </select>
        </div>

        <div class="lib-q-field" style="flex:1 1 140px;">
          <label for="lib-q-surah">📖 السورة</label>
          <select id="lib-q-surah" class="lib-q-sel">
            ${surahNames.map((nm, i) => `<option value="${i + 1}" ${_qState.surahNum === i + 1 ? 'selected' : ''}>${i + 1}. ${escHtml(nm)}</option>`).join('')}
          </select>
        </div>

        <div class="lib-q-field" style="min-width:74px;">
          <label for="lib-q-from">من الآية</label>
          <input id="lib-q-from" type="number" min="1" max="${maxA}" value="${_qState.fromAyah}" class="lib-q-inp" style="width:74px;text-align:center;" />
        </div>

        <div class="lib-q-field" style="min-width:74px;">
          <label for="lib-q-to">إلى الآية</label>
          <input id="lib-q-to" type="number" min="1" max="${maxA}" value="${_qState.toAyah}" class="lib-q-inp" style="width:74px;text-align:center;" />
        </div>

        <div class="lib-q-field" style="min-width:96px;">
          <label for="lib-q-repeat">🔁 التكرار (1–100)</label>
          <input id="lib-q-repeat" type="number" min="1" max="100" value="${_qState.repeatCount}" class="lib-q-inp" style="width:90px;text-align:center;" title="أدخل أي عدد للتكرار من 1 إلى 100" />
        </div>

        <div class="lib-q-field" style="min-width:110px;">
          <label for="lib-q-offset">إزاحة صفحات PDF</label>
          <div style="display:flex;gap:4px;align-items:center;">
            <button type="button" id="lib-q-off-dec" class="lib-ctrl-btn" style="padding:3px 8px;">-</button>
            <input id="lib-q-offset" type="number" min="-50" max="100" value="${_qState.pageOffset}" class="lib-q-inp" style="width:52px;text-align:center;" />
            <button type="button" id="lib-q-off-inc" class="lib-ctrl-btn" style="padding:3px 8px;">+</button>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:0.78rem;font-weight:800;color:#0369a1;">
        <span id="lib-q-status">${escHtml(_qState.statusMsg)}</span>
        <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
          <input type="checkbox" id="lib-q-autofollow" ${_qState.autoFollowPage ? 'checked' : ''} />
          <span>مزامنة قلب صفحة المصحف مع الآية تلقائياً (يمكنك تصفح بقية الصفحات في أي وقت)</span>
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
      _qState.reciterId = Number(rid) || 1;
      _qState.moshafIdx = Number(mi) || 0;
      renderQuranStudioUi();
    };
    document.getElementById('lib-q-surah').onchange = (e) => {
      _qState.surahNum = Math.max(1, Math.min(114, Number(e.target.value) || 1));
      const mx = surahCounts[_qState.surahNum - 1] || 7;
      _qState.fromAyah = 1;
      _qState.toAyah = mx;
      _qState.currentAyah = 1;
      _qState.currentRepeat = 1;
      renderQuranStudioUi();
      setActiveAyah(1, true);
    };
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
      const val = Math.max(1, Math.min(100, Math.round(Number(e.target.value) || 1)));
      _qState.repeatCount = val;
      if (_qState.currentRepeat > val) _qState.currentRepeat = val;
      renderAyahRibbon();
    };
    document.getElementById('lib-q-repeat').onchange = (e) => {
      const val = Math.max(1, Math.min(100, Math.round(Number(e.target.value) || 1)));
      e.target.value = String(val);
      _qState.repeatCount = val;
      renderQuranStudioUi();
    };
    document.getElementById('lib-q-offset').onchange = (e) => {
      _qState.pageOffset = Math.max(-50, Math.min(100, Math.round(Number(e.target.value) || 0)));
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-off-dec').onclick = () => {
      _qState.pageOffset = Math.max(-50, Number(_qState.pageOffset || 0) - 1);
      renderQuranStudioUi();
      setActiveAyah(_qState.currentAyah, true);
    };
    document.getElementById('lib-q-off-inc').onclick = () => {
      _qState.pageOffset = Math.min(100, Number(_qState.pageOffset || 0) + 1);
      renderQuranStudioUi();
      setActiveAyah(_qState.currentAyah, true);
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
      const coverHtml = b.coverDataUrl
        ? `<img src="${b.coverDataUrl}" alt="${safeTitle}" class="lib-book-cover-img" loading="lazy" />`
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

    // Restore persisted collapse state
    applySidebarCollapsedState(readSidebarCollapsed());

    const statusEl = document.getElementById('lib-reader-status');
    const cardEl = document.getElementById('lib-canvas-card');
    const canvas = document.getElementById('lib-pdf-canvas');
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    _rendering = false;
    _pendingRender = false;
    const prevBtn = document.getElementById('lib-prev-page-btn');
    const nextBtn = document.getElementById('lib-next-page-btn');
    if (prevBtn) prevBtn.disabled = true;
    if (nextBtn) nextBtn.disabled = true;
    statusEl.classList.remove('hidden');
    statusEl.textContent = '📖 جاري فتح صفحات الكتاب بأعلى دقة...';
    cardEl.classList.add('hidden');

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
      _currentPage = Math.max(1, Math.min(_pdfDoc.numPages, Number(book.currentPage || 1)));
      document.getElementById('lib-total-pages-lbl').textContent = String(_pdfDoc.numPages);
      const jumpInp = document.getElementById('lib-page-jump-input');
      if (jumpInp) {
        jumpInp.max = String(_pdfDoc.numPages);
        jumpInp.value = String(_currentPage);
      }
      _fitWidth = true;
      _qState.studioOpen = looksLikeMushafBook(book);
      _qState.pageOffset = autoDetectMushafOffset(book);
      _qState.currentRepeat = 1;
      lockReaderShellViewport();
      renderQuranStudioUi();
      await renderCurrentPage();
    } catch (err) {
      statusEl.classList.remove('hidden');
      statusEl.textContent = `⚠️ ${err && err.message ? err.message : 'تعذر فتح ملف الكتاب.'}`;
    }
  }

  function closeBookReader() {
    stopQuranAudio(true);
    _pageTextCache.clear();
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
    const canvas = document.getElementById('lib-pdf-canvas');
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    _currentBook = null;
    document.getElementById('lib-reader-view')?.classList.add('hidden');
    document.getElementById('lib-shelf-view')?.classList.remove('hidden');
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

    // Identify the active outline entry matching current page (latest entry whose page <= _currentPage)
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
        goToPage(p);
      };
    });

    // Preserve collapsed state while smoothly scrolling active item if sidebar is visible
    if (!readSidebarCollapsed()) {
      const actEl = listEl.querySelector('.lib-toc-item.is-active');
      if (actEl && actEl.scrollIntoView) {
        actEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }

  async function goToPage(pageNum) {
    if (!_pdfDoc) return;
    const clamped = Math.max(1, Math.min(_pdfDoc.numPages, Math.round(Number(pageNum) || 1)));
    _currentPage = clamped;
    if (_currentBook) {
      _currentBook.currentPage = clamped;
      global.AyatDigitalLibrary.updateCurrentPageLocal(_currentBook.id, clamped);
    }
    const jumpInp = document.getElementById('lib-page-jump-input');
    if (jumpInp) jumpInp.value = String(clamped);

    // Ensure sidebar collapsed state remains untouched while changing pages
    applySidebarCollapsedState(readSidebarCollapsed());
    renderSidebarOutline();
    await scheduleRenderPage();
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
    const statusEl = document.getElementById('lib-reader-status');
    const cardEl = document.getElementById('lib-canvas-card');
    const canvas = document.getElementById('lib-pdf-canvas');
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
      await global.AyatDigitalLibrary.renderPdfPageHd(_pdfDoc, _currentPage, canvas, _zoom);
      if (statusEl) statusEl.classList.add('hidden');
      if (cardEl) cardEl.classList.remove('hidden');
      renderSidebarOutline();
      await drawBabyBluePdfHighlight();
      if (stage) {
        if (preserveScroll) {
          stage.scrollTop = Math.round(prevScrollTopFrac * stage.scrollHeight);
          stage.scrollLeft = Math.round(prevScrollLeftFrac * stage.scrollWidth);
        } else {
          stage.scrollTop = 0;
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

  async function refreshLibrary() {
    mountShell();
    if (!global.AyatDigitalLibrary) return;
    _books = await global.AyatDigitalLibrary.listBooks();
    renderAdminHeaderControls();
    renderCategoryPills();
    renderShelfGrid();

    // If a non-admin user had a hidden book open when permissions changed, close immediately
    if (_currentBook && !isOwner() && !_currentBook.published) {
      closeBookReader();
    }
  }

  global.AyatLibraryScreen = {
    refreshLibrary,
    openBookReader,
    closeBookReader,
    getQuranStudioSnapshot: () => ({ ..._qState, zoom: _zoom, currentPage: _currentPage })
  };
})(window);
