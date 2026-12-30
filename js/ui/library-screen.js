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
              <button type="button" id="lib-zoom-out-btn" class="lib-ctrl-btn">➖</button>
              <span id="lib-zoom-lbl" style="font-weight:900;font-size:0.84rem;color:#9d174d;min-width:44px;text-align:center;">125%</span>
              <button type="button" id="lib-zoom-in-btn" class="lib-ctrl-btn">➕</button>
              <button type="button" id="lib-fit-width-btn" class="lib-ctrl-btn">⛶ ملائمة العرض</button>
            </div>
          </div>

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

            <!-- HD PDF Render Area -->
            <div id="lib-reader-stage" class="lib-reader-stage">
              <div id="lib-reader-status" class="lib-reader-loading hidden"></div>
              <div id="lib-canvas-card" class="lib-canvas-card hidden">
                <canvas id="lib-pdf-canvas"></canvas>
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
      _zoom = Math.min(2.6, Math.round((_zoom + 0.15) * 100) / 100);
      updateZoomLabel();
      scheduleRenderPage();
    });

    document.getElementById('lib-zoom-out-btn')?.addEventListener('click', () => {
      _fitWidth = false;
      _zoom = Math.max(0.6, Math.round((_zoom - 0.15) * 100) / 100);
      updateZoomLabel();
      scheduleRenderPage();
    });

    document.getElementById('lib-fit-width-btn')?.addEventListener('click', () => {
      _fitWidth = true;
      scheduleRenderPage();
    });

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
      if (rv && !rv.classList.contains('hidden') && _pdfDoc && _fitWidth) {
        scheduleRenderPage();
      }
    });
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
      // Logged-in visitors can add PERSONAL books visible ONLY to themselves
      const curEmail = global.AyatDigitalLibrary && global.AyatDigitalLibrary.getCurrentUserEmail
        ? global.AyatDigitalLibrary.getCurrentUserEmail()
        : '';
      if (curEmail) {
        actionsEl.innerHTML = `
          <button type="button" id="lib-add-personal-book-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;">
            ➕ إضافة كتابي الخاص
          </button>
        `;
        document.getElementById('lib-add-personal-book-btn').onclick = () => openAdminBookModal(null);
        bannerSlot.innerHTML = `
          <div class="lib-private-notice-bar" style="margin-top:12px;">
            <span>🔒 <strong>خصوصية كتبكِ:</strong> أي كتاب أو مصحف تضيفينه هنا يُحفظ <strong>لكِ وحدكِ</strong> على جهازكِ وحسابكِ ولا يظهر لأي زائر أو طالب أو معلم آخر.</span>
          </div>
        `;
      } else {
        actionsEl.innerHTML = '';
        bannerSlot.innerHTML = '';
      }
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

    const unsyncedCount = _books.filter((b) => b && b.scope !== 'personal' && !b.cloudSynced).length;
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
      const isPersonal = b.scope === 'personal';
      if (isPersonal) {
        if (!canManageBook(b)) return false;
      } else if (!admin && !b.published) {
        return false;
      }
      const normalizedCat = normalizeCategoryId(b.category);
      if (_activeCategory !== 'الكل' && normalizedCat !== _activeCategory) return false;
      if (_searchQuery) {
        const hay = `${b.title || ''} ${normalizedCat} ${b.fileName || ''}`.toLowerCase();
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
              : 'اضغط على زر «➕ إضافة كتابي الخاص» لإضافة كتاب يظهر لك وحدك، أو انتظر نشر الكتب من إدارة المنصة.'}
          </p>
        </div>
      `;
      return;
    }

    grid.innerHTML = visible.map((b) => {
      const safeTitle = escHtml(b.title);
      const safeCat = escHtml(normalizeCategoryId(b.category));
      const pagesTxt = `${b.numPages || 1} صفحة`;
      const isPersonal = b.scope === 'personal';
      const canManageThis = canManageBook(b);
      const coverHtml = b.coverDataUrl
        ? `<img src="${b.coverDataUrl}" alt="${safeTitle}" class="lib-book-cover-img" loading="lazy" />`
        : `<div class="lib-book-cover-fallback"><div style="font-size:2.4rem;">📖</div><div>${safeTitle}</div></div>`;

      const statusBadge = isPersonal
        ? `<span class="lib-book-badge-status is-personal">🔒 خاص بك وحدك</span>`
        : admin
          ? `<span class="lib-book-badge-status ${b.published ? 'is-pub' : 'is-hidden'}">${b.published ? '👁️ منشور' : '🔒 مخفي'}</span>`
          : '';

      const manageControls = canManageThis ? `
        <div class="lib-book-admin-row">
          ${admin && !isPersonal ? `
            <button type="button" class="lib-mini-btn lib-mini-btn--publish" data-lib-toggle-pub="${escHtml(b.id)}">
              ${b.published ? '🔒 إخفاء' : '👁️ نشر للطلاب'}
            </button>
          ` : ''}
          <button type="button" class="lib-mini-btn" data-lib-edit="${escHtml(b.id)}">✏️ تعديل</button>
          <button type="button" class="lib-mini-btn lib-mini-btn--danger" data-lib-delete="${escHtml(b.id)}">🗑️</button>
        </div>
      ` : '';

      return `
        <article class="lib-book-card" data-lib-card="${escHtml(b.id)}" data-lib-scope="${isPersonal ? 'personal' : 'academy'}">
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
            ${!admin ? `
              <div class="lib-modal-private-alert" id="lib-personal-privacy-alert">
                <strong>🔒 تنبيه الخصوصية — كتاب خاص بك وحدك:</strong>
                هذا الكتاب يُضاف في حسابك على جهازك فقط، ولا يظهر لأي زائر أو طالب أو معلم آخر، ولا يمكن نشره للآخرين.
              </div>
            ` : ''}
            ${existingBook ? '' : `
              <div>
                <label class="lib-field-label" for="lib-pdf-file-inp">📄 ملف الكتاب أو المصحف (PDF من الكمبيوتر) *</label>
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
            ` : `
              <div style="font-weight:800;font-size:0.86rem;color:#6d28d9;background:#f5f3ff;border:1.5px solid #c4b5fd;padding:9px 12px;border-radius:12px;">
                🔒 هذا الكتاب محفوظ لك وحدك فقط ولن يظهر لأي شخص آخر.
              </div>
            `}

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
              else if (p.step === 'upload') prog.textContent = `☁️ جاري حفظ الكتاب سحابياً (${p.current}/${p.total})...`;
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
      _currentPage = Math.max(1, Math.min(_pdfDoc.numPages, Number(book.currentPage || 1)));
      document.getElementById('lib-total-pages-lbl').textContent = String(_pdfDoc.numPages);
      const jumpInp = document.getElementById('lib-page-jump-input');
      if (jumpInp) {
        jumpInp.max = String(_pdfDoc.numPages);
        jumpInp.value = String(_currentPage);
      }
      _fitWidth = true;
      await renderCurrentPage();
    } catch (err) {
      statusEl.classList.remove('hidden');
      statusEl.textContent = `⚠️ ${err && err.message ? err.message : 'تعذر فتح ملف الكتاب.'}`;
    }
  }

  function closeBookReader() {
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

  async function scheduleRenderPage() {
    if (_rendering) {
      _pendingRender = true;
      return;
    }
    await renderCurrentPage();
    if (_pendingRender) {
      _pendingRender = false;
      await scheduleRenderPage();
    }
  }

  async function renderCurrentPage() {
    if (!_pdfDoc) return;
    _rendering = true;
    const statusEl = document.getElementById('lib-reader-status');
    const cardEl = document.getElementById('lib-canvas-card');
    const canvas = document.getElementById('lib-pdf-canvas');
    const stage = document.getElementById('lib-reader-stage');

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
      if (stage) stage.scrollTop = 0;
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
    closeBookReader
  };
})(window);
