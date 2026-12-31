/* ==========================================================================
   المنسق الرئيسي للسبورة التعليمية التفاعلية القطيفة 3D (Whiteboard App)
   ينسق الـ 12 مجموعة المنظمة، القوائم المنبثقة، الصفحات، اللغة، وتكامل المنصة
   ========================================================================== */
(function (global) {
  'use strict';

  const QUICK_PALETTE = [
    '#FF1476', '#E11D48', '#0284C7', '#06B6D4', '#16A34A', '#F59E0B',
    '#F97316', '#7C3AED', '#4F46E5', '#0F172A', '#EC4899', '#FFFFFF'
  ];

  const DOCK_GROUPS = [
    { id: 'writing', img: 'assets/images/plush/icon-write.png', fallback: '✏️', labelKey: 'groupWriting' },
    { id: 'pens', img: 'assets/images/plush/icon-pens.png', fallback: '🎨', labelKey: 'groupPens' },
    { id: 'eraser', img: 'assets/images/plush/icon-eraser.png', fallback: '🧼', labelKey: 'groupEraser' },
    { id: 'smart', img: 'assets/images/plush/icon-smart.png', fallback: '✨', labelKey: 'groupSmart' },
    { id: 'images', img: 'assets/images/plush/icon-images.png', fallback: '🖼️', labelKey: 'groupImages' },
    { id: 'notes', img: 'assets/images/plush/icon-notes.png', fallback: '🍓', labelKey: 'groupNotes' },
    { id: 'wheel', img: 'assets/images/plush/icon-wheel.png', fallback: '🎡', labelKey: 'groupWheel' },
    { id: 'rewards', img: 'assets/images/plush/icon-rewards.png', fallback: '👏', labelKey: 'groupRewards' },
    { id: 'math', img: 'assets/images/plush/icon-math.png', fallback: '🧮', labelKey: 'groupMath' },
    { id: 'emoji', img: 'assets/images/plush/icon-emoji.png', fallback: '😊', labelKey: 'groupEmoji' },
    { id: 'camera', img: 'assets/images/plush/icon-camera.png', fallback: '📷', labelKey: 'groupCamera' },
    { id: 'pages', img: 'assets/images/plush/icon-pages.png', fallback: '📖', labelKey: 'groupPages' }
  ];

  let _openGroup = null;
  let _initialized = false;
  let _activeEmojiCat = 'faces';
  let _emojiSearch = '';
  let _camStatusMsg = '';

  function t(k) {
    return global.WBI18n.t(k);
  }

  function isOwner() {
    return Boolean(global.AyatAuthGate && global.AyatAuthGate.isOwner());
  }

  function renderDock() {
    const dock = document.getElementById('wb-dock');
    if (!dock) return;
    if (dock.children.length === DOCK_GROUPS.length) {
      Array.from(dock.children).forEach((btn, idx) => {
        const g = DOCK_GROUPS[idx];
        btn.classList.toggle('is-active', _openGroup === g.id);
        const lbl = btn.querySelector('.wb-dock-label');
        if (lbl) lbl.textContent = t(g.labelKey);
        const img = btn.querySelector('img.wb-dock-icon');
        if (img) img.alt = t(g.labelKey);
      });
      return;
    }
    dock.innerHTML = '';
    DOCK_GROUPS.forEach((g) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wb-dock-item' + (_openGroup === g.id ? ' is-active' : '');
      btn.dataset.group = g.id;
      btn.innerHTML = `
        <img class="wb-dock-icon" src="${g.img}" alt="${t(g.labelKey)}" />
        <span style="display:none;font-size:1.7rem;">${g.fallback}</span>
        <span class="wb-dock-label">${t(g.labelKey)}</span>
      `;
      const dockIconImg = btn.querySelector('img.wb-dock-icon');
      if (dockIconImg) {
        dockIconImg.addEventListener('error', () => {
          dockIconImg.style.display = 'none';
          if (dockIconImg.nextElementSibling) dockIconImg.nextElementSibling.style.display = 'inline-block';
        });
      }
      btn.addEventListener('click', () => {
        if (g.id === 'wheel') {
          closePopover();
          global.WBWheel.openModal();
          return;
        }
        if (_openGroup === g.id) closePopover();
        else openPopover(g.id);
      });
      dock.appendChild(btn);
    });
  }

  function syncQuickModeButtons() {
    const mode = global.WBCanvas ? global.WBCanvas.TOOL.mode : 'draw';
    const dBtn = document.getElementById('wb-quick-draw-btn');
    const hBtn = document.getElementById('wb-quick-hand-btn');
    if (dBtn) dBtn.className = 'wb-btn-plush ' + (mode === 'draw' ? 'wb-btn-plush--pink' : '');
    if (hBtn) hBtn.className = 'wb-btn-plush ' + (mode === 'hand' ? 'wb-btn-plush--sky' : '');
  }

  function updateBottomPageStatus() {
    const st = global.WBStorage.getState();
    const el = document.getElementById('wb-page-counter');
    if (el) el.textContent = `${t('pageLabel')} ${st.activePageIdx + 1} / ${st.pages.length}`;
  }

  function refreshTopLabels() {
    const st = global.WBStorage.getState();
    const shell = document.getElementById('screen-whiteboard');
    if (shell) shell.setAttribute('data-wb-lang', st.lang);

    const setText = (id, text) => { const n = document.getElementById(id); if (n) n.textContent = text; };
    setText('wb-title-heading', t('title'));
    setText('wb-subtitle-text', t('subtitle'));
    setText('wb-lang-btn', t('langBtn'));
    setText('wb-top-calc-btn', t('topCalcBtn'));
    setText('wb-undo-btn', t('undo'));
    setText('wb-redo-btn', t('redo'));
    setText('wb-new-page-btn', t('newPage'));
    setText('wb-del-page-btn', t('delPage'));
    setText('wb-zoom-reset-btn', t('zoomReset'));
    setText('wb-fit-btn', t('fitContent'));
    setText('wb-quick-draw-btn', t('quickDraw'));
    setText('wb-quick-hand-btn', t('quickHand'));
    setText('wb-save-indicator', isOwner() ? t('savedAuto') : (st.lang === 'en' ? '🔒 Protected Use Only' : '🔒 وضع الاستخدام المحمي'));
    setText('wb-smart-accept-btn', t('smartAccept'));
    setText('wb-smart-revert-btn', t('smartRevert'));
    syncQuickModeButtons();
    updateBottomPageStatus();
    renderDock();
  }

  function closePopover() {
    _openGroup = null;
    const pop = document.getElementById('wb-popover');
    if (pop) pop.classList.add('hidden');
    document.querySelectorAll('.wb-dock-item').forEach((n) => n.classList.remove('is-active'));
  }

  function openPopover(groupId) {
    _openGroup = groupId;
    document.querySelectorAll('.wb-dock-item').forEach((n) => n.classList.toggle('is-active', n.dataset.group === groupId));
    const pop = document.getElementById('wb-popover');
    if (!pop) return;
    pop.classList.remove('hidden');

    const groupMeta = DOCK_GROUPS.find((x) => x.id === groupId);
    const bodyHtml = buildPopoverBody(groupId);
    pop.innerHTML = `
      <div class="wb-popover-head">
        <h3>
          <span class="plush-bow-badge"><span class="plush-bow-knot"></span></span>
          <span>${t(groupMeta.labelKey)}</span>
        </h3>
        <button type="button" class="wb-close-x" id="wb-popover-close">✕</button>
      </div>
      <div id="wb-popover-body">${bodyHtml}</div>
    `;
    document.getElementById('wb-popover-close')?.addEventListener('click', closePopover);
    wirePopoverEvents(groupId);
  }

  function buildPopoverBody(groupId) {
    const tool = global.WBCanvas.TOOL;
    const st = global.WBStorage.getState();
    const page = global.WBStorage.getActivePage();
    const lang = st.lang;

    if (groupId === 'writing') {
      const bgs = [
        ['white', t('bgWhite')], ['pink', t('bgPink')], ['sky', t('bgSky')],
        ['grid', t('bgGrid')], ['lined', t('bgLined')], ['dots', t('bgDots')]
      ];
      return `
        <div style="display:grid;gap:8px;margin-bottom:12px;">
          <button type="button" class="wb-btn-plush ${tool.mode === 'draw' ? 'wb-btn-plush--pink' : ''}" data-wmode="draw">${t('drawMode')}</button>
          <button type="button" class="wb-btn-plush ${tool.mode === 'hand' ? 'wb-btn-plush--pink' : ''}" data-wmode="hand">${t('handPan')}</button>
          <button type="button" class="wb-btn-plush ${tool.mode === 'select' ? 'wb-btn-plush--pink' : ''}" data-wmode="select">${t('selectMode')}</button>
        </div>
        <div style="font-weight:800;font-size:0.84rem;margin-bottom:8px;">${t('bgTitle')}</div>
        <div class="wb-pen-grid">
          ${bgs.map(([id, lbl]) => `<button type="button" class="wb-pen-chip ${(page.bg || 'white') === id ? 'is-selected' : ''}" data-bg="${id}">${lbl}</button>`).join('')}
        </div>
      `;
    }

    if (groupId === 'pens') {
      return `
        <div style="font-weight:800;font-size:0.84rem;margin-bottom:7px;">${t('penTypesTitle')}</div>
        <div class="wb-pen-grid">
          ${global.WBPens.PEN_CATALOG.map((p) => `
            <button type="button" class="wb-pen-chip ${tool.penType === p.id && tool.mode === 'draw' ? 'is-selected' : ''}" data-pen="${p.id}">
              <span>${p.icon}</span><span>${t(p.labelKey)}</span>
            </button>
          `).join('')}
        </div>
        <div style="font-weight:800;font-size:0.82rem;">${t('colorFull')}</div>
        <div class="wb-swatches">
          ${QUICK_PALETTE.map((c) => `<button type="button" class="wb-swatch ${tool.color.toUpperCase() === c ? 'is-active' : ''}" style="background:${c};" data-color="${c}"></button>`).join('')}
          <input type="color" id="wb-custom-color" value="${tool.color}" style="width:34px;height:30px;border:2px solid #fff;border-radius:12px;cursor:pointer;" />
          <button type="button" class="wb-btn-plush" id="wb-save-fav-color" style="padding:4px 9px;font-size:0.75rem;">${t('saveFavColor')}</button>
        </div>
        <div style="font-weight:800;font-size:0.82rem;">${t('favColors')}</div>
        <div class="wb-swatches" id="wb-fav-swatches">
          ${st.favoriteColors.map((c) => `<button type="button" class="wb-swatch ${tool.color.toUpperCase() === c.toUpperCase() ? 'is-active' : ''}" style="background:${c};" data-color="${c}"></button>`).join('')}
        </div>
        <div class="wb-slider-row">
          <label><span>${t('penWidth')}</span><span id="wb-width-val">${tool.width}px</span></label>
          <input type="range" id="wb-pen-width" min="1" max="46" value="${tool.width}" />
        </div>
        <div class="wb-slider-row">
          <label><span>${t('penOpacity')}</span><span id="wb-op-val">${Math.round(tool.opacity * 100)}%</span></label>
          <input type="range" id="wb-pen-opacity" min="0.1" max="1" step="0.05" value="${tool.opacity}" />
        </div>
        <div style="font-weight:800;font-size:0.82rem;margin-bottom:6px;">${t('tipShape')}</div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="wb-pen-chip ${tool.tipShape === 'round' ? 'is-selected' : ''}" style="flex:1;justify-content:center;" data-tip="round">${t('tipRound')}</button>
          <button type="button" class="wb-pen-chip ${tool.tipShape === 'square' ? 'is-selected' : ''}" style="flex:1;justify-content:center;" data-tip="square">${t('tipSquare')}</button>
          <button type="button" class="wb-pen-chip ${tool.tipShape === 'flat' ? 'is-selected' : ''}" style="flex:1;justify-content:center;" data-tip="flat">${t('tipFlat')}</button>
        </div>
      `;
    }

    if (groupId === 'eraser') {
      return `
        <div class="wb-slider-row">
          <label><span>${t('eraserSize')}</span><span id="wb-er-val">${tool.eraserWidth}px</span></label>
          <input type="range" id="wb-eraser-size" min="6" max="70" value="${tool.eraserWidth}" />
        </div>
        <div style="display:grid;gap:8px;">
          <button type="button" class="wb-btn-plush ${tool.mode === 'draw' && tool.penType === 'eraser' ? 'wb-btn-plush--pink' : ''}" id="wb-er-ink-mode">${t('eraserModeInk')}</button>
          <button type="button" class="wb-btn-plush ${tool.mode === 'eraserObj' ? 'wb-btn-plush--pink' : ''}" id="wb-er-obj-mode">${t('eraserModeObj')}</button>
          <button type="button" class="wb-btn-plush wb-btn-plush--sky" id="wb-clear-ink-btn">${t('clearInkOnly')}</button>
          <button type="button" class="wb-btn-plush" id="wb-clear-page-btn">${t('clearWholePage')}</button>
        </div>
      `;
    }

    if (groupId === 'smart') {
      return `
        <div style="display:grid;gap:10px;margin-bottom:12px;">
          <label class="wb-slider-row" style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
            <span style="font-weight:800;font-size:0.84rem;">${t('smartDrawToggle')}</span>
            <input type="checkbox" id="wb-smart-chk" ${st.smartDrawEnabled ? 'checked' : ''} style="width:20px;height:20px;accent-color:#EC4899;" />
          </label>
          <label class="wb-slider-row" style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
            <span style="font-weight:800;font-size:0.84rem;">${t('smoothTextToggle')}</span>
            <input type="checkbox" id="wb-smooth-chk" ${st.smoothHandwriting ? 'checked' : ''} style="width:20px;height:20px;accent-color:#EC4899;" />
          </label>
          <button type="button" class="wb-btn-plush wb-btn-plush--pink" id="wb-smart-pen-btn">📐 ${t('penShape')}</button>
        </div>
        <div style="font-weight:800;font-size:0.82rem;margin-bottom:6px;">${t('insertShapesTitle')}</div>
        <div class="wb-pen-grid">
          ${global.WBObjects.GEOM_SHAPES.slice(0, 8).map((s) => `<button type="button" class="wb-pen-chip" data-addshape="${s.id}">${lang === 'en' ? s.en : s.ar}</button>`).join('')}
        </div>
      `;
    }

    if (groupId === 'images') {
      const imgs = (page.objects || []).filter((o) => o.kind === 'image');
      return `
        <label class="wb-btn-plush wb-btn-plush--pink" style="width:100%;margin-bottom:8px;">
          ${t('uploadImgBtn')}
          <input type="file" id="wb-img-upload-input" accept="image/*" multiple class="hidden" />
        </label>
        ${isOwner() ? `
        <div style="background:#FFF5FA;border:2px solid #F9A8D4;border-radius:16px;padding:8px 10px;margin-bottom:10px;display:grid;gap:6px;">
          <div style="font-weight:900;font-size:0.78rem;color:#9D174D;">👑 رفع صفحة مصحف/كتاب PDF بجودة 100% (للمالكة فقط)</div>
          <div style="display:flex;gap:6px;align-items:center;">
            <span style="font-size:0.75rem;font-weight:800;">صفحة:</span>
            <input type="number" id="wb-pdf-page-num" min="1" value="1" style="width:62px;padding:4px 6px;border-radius:10px;border:1.5px solid #FBCFE8;text-align:center;font-weight:800;" />
            <label class="wb-btn-plush wb-btn-plush--sky" style="flex:1;padding:6px 8px;font-size:0.76rem;cursor:pointer;">
              📚 اختيار ملف PDF
              <input type="file" id="wb-pdf-page-input" accept="application/pdf,.pdf" class="hidden" />
            </label>
          </div>
        </div>
        ` : ''}
        <p style="margin:0 0 10px;font-size:0.82rem;color:var(--wb-muted);font-weight:700;">${t('imgHint')}</p>
        <div style="display:grid;gap:6px;">
          ${imgs.map((im, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-radius:14px;background:#FFF5FA;border:2px solid #fff;">
              <span style="font-weight:800;font-size:0.8rem;">🖼️ ${im.name || 'صورة ' + (idx + 1)}</span>
              ${(im.ownerLocked && !isOwner()) ? '<span style="font-size:0.75rem;color:#64748b;">🔒</span>' : `<div style="display:flex;gap:4px;">
                <button type="button" class="wb-obj-ctrl-btn" data-togglepin="${im.id}">${im.pinned ? '🔒' : '📌'}</button>
                <button type="button" class="wb-obj-ctrl-btn" data-delobj="${im.id}">✕</button>
              </div>`}
            </div>
          `).join('')}
        </div>
      `;
    }

    if (groupId === 'notes') {
      return `
        <p style="margin:0 0 10px;font-size:0.82rem;color:var(--wb-muted);font-weight:700;">${t('noteHint')}</p>
        <div class="wb-sticky-picker-grid">
          ${global.WBObjects.STICKY_SHAPES.map((s) => `
            <button type="button" class="wb-sticky-choice" data-addnote="${s.id}">
              <img src="${s.img}" alt="${s.ar}" />
              <span style="display:none;font-size:1.7rem;">${s.emoji}</span>
              <span>${lang === 'en' ? s.en : s.ar}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    if (groupId === 'rewards') {
      return `
        <div style="display:grid;gap:9px;margin-bottom:12px;">
          <label class="wb-slider-row" style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
            <span style="font-weight:800;font-size:0.84rem;">${t('autoRewardChk')}</span>
            <input type="checkbox" id="wb-rewards-chk" ${st.rewardsEnabled ? 'checked' : ''} style="width:20px;height:20px;accent-color:#EC4899;" />
          </label>
          <button type="button" class="wb-btn-plush wb-btn-plush--pink" id="wb-clap-btn">${t('clapBtn')}</button>
          <div style="display:flex;gap:6px;">
            <button type="button" class="wb-btn-plush wb-btn-plush--sky" style="flex:1;" id="wb-butterfly-once">${t('butterflyStart')}</button>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="wb-btn-plush" style="flex:1;" id="wb-butterfly-loop">🔁 ${lang === 'en' ? 'Loop' : 'تكرار الفراشات'}</button>
            <button type="button" class="wb-btn-plush" style="flex:1;" id="wb-butterfly-stop">${t('butterflyStop')}</button>
          </div>
        </div>
        <div class="wb-pen-grid">
          <button type="button" class="wb-pen-chip" data-burst="stars">${t('starsBtn')}</button>
          <button type="button" class="wb-pen-chip" data-burst="hearts">${t('heartsBtn')}</button>
          <button type="button" class="wb-pen-chip" data-burst="sparkles">${t('sparklesBtn')}</button>
          <button type="button" class="wb-pen-chip" data-burst="balloons">${t('balloonsBtn')}</button>
        </div>
      `;
    }

    if (groupId === 'math') {
      return `
        <div style="display:grid;gap:7px;margin-bottom:12px;">
          <button type="button" class="wb-btn-plush wb-btn-plush--pink" id="wb-math-calc">${t('mathCalcBtn')}</button>
          <button type="button" class="wb-btn-plush" id="wb-math-quick-calc">${t('mathQuickCalcBtn')}</button>
          <button type="button" class="wb-btn-plush wb-btn-plush--sky" id="wb-math-ruler">${t('mathRulerBtn')}</button>
          <button type="button" class="wb-btn-plush" id="wb-math-protractor">${t('mathProtractorBtn')}</button>
          <button type="button" class="wb-btn-plush" id="wb-math-compass">${t('mathCompassBtn')}</button>
        </div>
        <div style="font-weight:800;font-size:0.82rem;margin-bottom:6px;">${t('insertShapesTitle')}</div>
        <div class="wb-pen-grid">
          ${global.WBObjects.GEOM_SHAPES.map((s) => `<button type="button" class="wb-pen-chip" data-addshape="${s.id}">${lang === 'en' ? s.en : s.ar}</button>`).join('')}
        </div>
      `;
    }

    if (groupId === 'emoji') {
      const cats = global.WBObjects.EMOJI_CATEGORIES;
      const list = _emojiSearch.trim()
        ? cats.flatMap((c) => c.items).filter(([, kw]) => kw.toLowerCase().includes(_emojiSearch.trim().toLowerCase()))
        : (cats.find((c) => c.id === _activeEmojiCat) || cats[0]).items;

      return `
        <input type="text" id="wb-emoji-search" value="${_emojiSearch}" placeholder="${t('emojiSearchPlaceholder')}" style="width:100%;padding:8px 12px;border-radius:16px;border:2px solid #FBCFE8;margin-bottom:8px;font-weight:700;" />
        <div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px;">
          ${cats.map((c) => `<button type="button" class="wb-pen-chip ${_activeEmojiCat === c.id ? 'is-selected' : ''}" style="white-space:nowrap;padding:5px 9px;" data-ecat="${c.id}">${lang === 'en' ? c.en : c.ar}</button>`).join('')}
        </div>
        <div style="display:grid;grid-template-columns:repeat(6, 1fr);gap:6px;max-height:240px;overflow-y:auto;">
          ${list.map(([em]) => `<button type="button" class="wb-pen-chip" style="justify-content:center;font-size:1.45rem;padding:6px 0;" data-addemoji="${em}">${em}</button>`).join('')}
        </div>
      `;
    }

    if (groupId === 'camera') {
      return `
        <div style="display:grid;gap:8px;margin-bottom:10px;">
          <button type="button" class="wb-btn-plush wb-btn-plush--pink" id="wb-cam-start">${t('camStartBtn')}</button>
          <button type="button" class="wb-btn-plush wb-btn-plush--sky" id="wb-cam-screen">${t('camScreenBtn')}</button>
          <button type="button" class="wb-btn-plush" id="wb-cam-stop">${t('camStopBtn')}</button>
        </div>
        ${_camStatusMsg ? `<div style="padding:7px 10px;border-radius:14px;background:#FFF5FA;border:2px solid #FBCFE8;font-size:0.8rem;font-weight:800;margin-bottom:8px;">${_camStatusMsg}</div>` : ''}
        <div style="font-weight:800;font-size:0.82rem;margin-bottom:6px;">${t('camBgTitle')}</div>
        <div class="wb-pen-grid">
          <button type="button" class="wb-pen-chip" data-cambg="white">${lang === 'en' ? 'White' : 'خلفية بيضاء'}</button>
          <button type="button" class="wb-pen-chip" data-cambg="educational">${lang === 'en' ? 'Educational' : 'تعليمية'}</button>
          <button type="button" class="wb-pen-chip" data-cambg="classroom">${lang === 'en' ? 'Classroom' : 'فصل دراسي'}</button>
          <button type="button" class="wb-pen-chip" data-cambg="kids">${lang === 'en' ? 'Kids Cute' : 'مبهجة للأطفال'}</button>
        </div>
        <label class="wb-btn-plush" style="width:100%;margin-bottom:10px;">
          ${t('camUploadBg')}
          <input type="file" id="wb-cam-bg-file" accept="image/*" class="hidden" />
        </label>
        <p style="margin:0;font-size:0.75rem;color:var(--wb-muted);line-height:1.45;font-weight:700;">${t('camHonestNote')}</p>
      `;
    }

    if (groupId === 'pages') {
      return `
        <div style="display:grid;gap:8px;margin-bottom:12px;">
          ${st.pages.map((p, idx) => `
            <button type="button" class="wb-pen-chip ${idx === st.activePageIdx ? 'is-selected' : ''}" data-gotopage="${idx}">
              <span>📄</span><span>${p.title || ('صفحة ' + (idx + 1))}</span>
            </button>
          `).join('')}
        </div>
        <div style="display:grid;gap:8px;">
          <button type="button" class="wb-btn-plush wb-btn-plush--pink" id="wb-pop-save-now">${t('saveNowBtn')}</button>
          <button type="button" class="wb-btn-plush wb-btn-plush--sky" id="wb-export-png">${t('exportPngBtn')}</button>
          <button type="button" class="wb-btn-plush wb-btn-plush--pink" id="wb-export-pdf">${t('exportPdfBtn')}</button>
        </div>
      `;
    }
    return '';
  }

  function wirePopoverEvents(groupId) {
    const tool = global.WBCanvas.TOOL;
    const st = global.WBStorage.getState();
    const page = global.WBStorage.getActivePage();

    if (groupId === 'writing') {
      document.querySelectorAll('[data-wmode]').forEach((b) => b.addEventListener('click', () => {
        tool.mode = b.getAttribute('data-wmode');
        if (tool.mode === 'draw' && tool.penType === 'eraser') tool.penType = 'normal';
        syncQuickModeButtons();
        global.WBCanvas.renderAll();
        openPopover('writing');
      }));
      document.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => {
        if (!isOwner()) return;
        global.WBCanvas.pushUndoSnapshot();
        page.bg = b.getAttribute('data-bg');
        global.WBCanvas.renderAll();
        global.WBStorage.scheduleSave();
        openPopover('writing');
      }));
    }

    if (groupId === 'pens') {
      document.querySelectorAll('[data-pen]').forEach((b) => b.addEventListener('click', () => {
        tool.mode = 'draw';
        tool.penType = b.getAttribute('data-pen');
        syncQuickModeButtons();
        global.WBCanvas.renderAll();
        openPopover('pens');
      }));
      document.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => {
        tool.color = b.getAttribute('data-color');
        openPopover('pens');
      }));
      document.getElementById('wb-custom-color')?.addEventListener('input', (e) => {
        tool.color = e.target.value;
      });
      document.getElementById('wb-save-fav-color')?.addEventListener('click', () => {
        const cur = tool.color.toUpperCase();
        if (!st.favoriteColors.some((x) => x.toUpperCase() === cur)) {
          st.favoriteColors.push(cur);
          global.WBStorage.scheduleSave();
          openPopover('pens');
        }
      });
      document.getElementById('wb-pen-width')?.addEventListener('input', (e) => {
        tool.width = Number(e.target.value);
        const v = document.getElementById('wb-width-val');
        if (v) v.textContent = `${tool.width}px`;
      });
      document.getElementById('wb-pen-opacity')?.addEventListener('input', (e) => {
        tool.opacity = Number(e.target.value);
        const v = document.getElementById('wb-op-val');
        if (v) v.textContent = `${Math.round(tool.opacity * 100)}%`;
      });
      document.querySelectorAll('[data-tip]').forEach((b) => b.addEventListener('click', () => {
        tool.tipShape = b.getAttribute('data-tip');
        openPopover('pens');
      }));
    }

    if (groupId === 'eraser') {
      document.getElementById('wb-eraser-size')?.addEventListener('input', (e) => {
        tool.eraserWidth = Number(e.target.value);
        const v = document.getElementById('wb-er-val');
        if (v) v.textContent = `${tool.eraserWidth}px`;
      });
      document.getElementById('wb-er-ink-mode')?.addEventListener('click', () => {
        tool.mode = 'draw';
        tool.penType = 'eraser';
        openPopover('eraser');
      });
      document.getElementById('wb-er-obj-mode')?.addEventListener('click', () => {
        tool.mode = 'eraserObj';
        openPopover('eraser');
      });
      document.getElementById('wb-clear-ink-btn')?.addEventListener('click', () => {
        global.WBCanvas.clearInkOnly();
      });
      document.getElementById('wb-clear-page-btn')?.addEventListener('click', () => {
        if (confirm(t('confirmClearAll'))) global.WBCanvas.clearWholePage();
      });
    }

    if (groupId === 'smart') {
      document.getElementById('wb-smart-chk')?.addEventListener('change', (e) => {
        st.smartDrawEnabled = e.target.checked;
        global.WBStorage.scheduleSave();
      });
      document.getElementById('wb-smooth-chk')?.addEventListener('change', (e) => {
        st.smoothHandwriting = e.target.checked;
        global.WBStorage.scheduleSave();
      });
      document.getElementById('wb-smart-pen-btn')?.addEventListener('click', () => {
        tool.mode = 'draw';
        tool.penType = 'shape';
        closePopover();
      });
      document.querySelectorAll('[data-addshape]').forEach((b) => b.addEventListener('click', () => {
        global.WBObjects.addGeomShape(b.getAttribute('data-addshape'), tool.color);
      }));
    }

    if (groupId === 'images') {
      document.getElementById('wb-pdf-page-input')?.addEventListener('change', async (e) => {
        if (!isOwner()) return;
        const file = e.target.files && e.target.files[0];
        if (!file || !global.AyatPdfHd) return;
        const pNum = Math.max(1, Number(document.getElementById('wb-pdf-page-num')?.value) || 1);
        try {
          if (global.RNApp) global.RNApp.showToast('⏳ جاري تجهيز الصفحة بدقة الطباعة الفائقة 100%...', 'info');
          const res = await global.AyatPdfHd.renderFilePageToDataUrl(file, pNum, 2400);
          global.WBObjects.addImageDataUrl(res.dataUrl, `${file.name} (ص ${pNum}/${res.numPages})`, res.width, res.height);
          if (global.RNApp) global.RNApp.showToast('✅ تم إدراج الصفحة بجودة 100% ✓', 'success');
          if (_openGroup === 'images') openPopover('images');
        } catch (err) {
          if (global.RNApp) global.RNApp.showToast(err.message || 'تعذر قراءة ملف PDF.', 'warn');
        }
      });
      document.getElementById('wb-img-upload-input')?.addEventListener('change', (e) => {
        Array.from(e.target.files || []).forEach((file) => {
          const r = new FileReader();
          r.onload = () => {
            const im = new Image();
            im.onload = () => {
              // ضغط مناسب للأداء السريع وحفظ الحجم
              const maxD = 900;
              const sc = Math.min(1, maxD / Math.max(im.width, im.height));
              const cv = document.createElement('canvas');
              cv.width = Math.max(1, Math.round(im.width * sc));
              cv.height = Math.max(1, Math.round(im.height * sc));
              cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
              global.WBObjects.addImageDataUrl(cv.toDataURL('image/png'), file.name, cv.width, cv.height);
              if (_openGroup === 'images') openPopover('images');
            };
            im.src = String(r.result);
          };
          r.readAsDataURL(file);
        });
      });
      document.querySelectorAll('[data-togglepin]').forEach((b) => b.addEventListener('click', () => {
        const obj = (page.objects || []).find((o) => o.id === b.getAttribute('data-togglepin'));
        if (obj && (isOwner() || !obj.ownerLocked)) {
          global.WBCanvas.pushUndoSnapshot();
          obj.pinned = !obj.pinned;
          global.WBCanvas.renderAll();
          global.WBStorage.scheduleSave();
          openPopover('images');
        }
      }));
      document.querySelectorAll('[data-delobj]').forEach((b) => b.addEventListener('click', () => {
        const targetId = b.getAttribute('data-delobj');
        const obj = (page.objects || []).find((o) => o.id === targetId);
        if (obj && obj.ownerLocked && !isOwner()) return;
        global.WBCanvas.pushUndoSnapshot();
        page.objects = (page.objects || []).filter((o) => o.id !== targetId);
        global.WBCanvas.renderAll();
        global.WBStorage.scheduleSave();
        openPopover('images');
      }));
    }

    if (groupId === 'notes') {
      document.querySelectorAll('.wb-sticky-choice img').forEach((im) => {
        im.addEventListener('error', () => {
          im.style.display = 'none';
          if (im.nextElementSibling) im.nextElementSibling.style.display = 'block';
        });
      });
      document.querySelectorAll('[data-addnote]').forEach((b) => b.addEventListener('click', () => {
        global.WBObjects.addStickyNote(b.getAttribute('data-addnote'));
        closePopover();
      }));
    }

    if (groupId === 'rewards') {
      document.getElementById('wb-rewards-chk')?.addEventListener('change', (e) => {
        st.rewardsEnabled = e.target.checked;
        global.WBStorage.scheduleSave();
      });
      document.getElementById('wb-clap-btn')?.addEventListener('click', () => {
        closePopover();
        global.WBRewards.triggerClap();
      });
      document.getElementById('wb-butterfly-once')?.addEventListener('click', () => global.WBRewards.startButterflies(false));
      document.getElementById('wb-butterfly-loop')?.addEventListener('click', () => global.WBRewards.startButterflies(true));
      document.getElementById('wb-butterfly-stop')?.addEventListener('click', () => global.WBRewards.stopButterflies());
      document.querySelectorAll('[data-burst]').forEach((b) => b.addEventListener('click', () => {
        global.WBRewards.burstParticles(b.getAttribute('data-burst'));
      }));
    }

    if (groupId === 'math') {
      document.getElementById('wb-math-calc')?.addEventListener('click', () => { global.WBMath.toggleCalculator(); closePopover(); });
      document.getElementById('wb-math-quick-calc')?.addEventListener('click', () => { global.WBMath.toggleQuickCalculator(); closePopover(); });
      document.getElementById('wb-math-ruler')?.addEventListener('click', () => { global.WBMath.toggleRuler(); closePopover(); });
      document.getElementById('wb-math-protractor')?.addEventListener('click', () => { global.WBMath.toggleProtractor(); closePopover(); });
      document.getElementById('wb-math-compass')?.addEventListener('click', () => { global.WBMath.toggleCompass(); closePopover(); });
      document.querySelectorAll('[data-addshape]').forEach((b) => b.addEventListener('click', () => {
        global.WBObjects.addGeomShape(b.getAttribute('data-addshape'), tool.color);
      }));
    }

    if (groupId === 'emoji') {
      const inp = document.getElementById('wb-emoji-search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
        inp.addEventListener('input', () => {
          _emojiSearch = inp.value;
          openPopover('emoji');
        });
      }
      document.querySelectorAll('[data-ecat]').forEach((b) => b.addEventListener('click', () => {
        _activeEmojiCat = b.getAttribute('data-ecat');
        _emojiSearch = '';
        openPopover('emoji');
      }));
      document.querySelectorAll('[data-addemoji]').forEach((b) => b.addEventListener('click', () => {
        global.WBObjects.addEmoji(b.getAttribute('data-addemoji'));
      }));
    }

    if (groupId === 'camera') {
      document.getElementById('wb-cam-start')?.addEventListener('click', async () => {
        await global.WBCamera.startCamera((msg) => { _camStatusMsg = msg; openPopover('camera'); });
      });
      document.getElementById('wb-cam-screen')?.addEventListener('click', async () => {
        await global.WBCamera.startWindowCapture((msg) => { _camStatusMsg = msg; openPopover('camera'); });
      });
      document.getElementById('wb-cam-stop')?.addEventListener('click', () => {
        global.WBCamera.stopStream();
        _camStatusMsg = 'تم إيقاف الكاميرا.';
        openPopover('camera');
      });
      document.querySelectorAll('[data-cambg]').forEach((b) => b.addEventListener('click', () => {
        global.WBCamera.setBackdrop(b.getAttribute('data-cambg'));
      }));
      document.getElementById('wb-cam-bg-file')?.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => global.WBCamera.setBackdrop('custom', String(r.result));
        r.readAsDataURL(f);
      });
    }

    if (groupId === 'pages') {
      document.querySelectorAll('[data-gotopage]').forEach((b) => b.addEventListener('click', () => {
        st.activePageIdx = Number(b.getAttribute('data-gotopage'));
        global.WBCanvas.renderAll();
        updateBottomPageStatus();
        global.WBStorage.scheduleSave();
        openPopover('pages');
      }));
      document.getElementById('wb-pop-save-now')?.addEventListener('click', () => {
        if (!isOwner()) return;
        global.WBStorage.saveMasterNow().then((res) => {
          if (global.RNApp) global.RNApp.showToast(res && res.cloud ? 'تم حفظ السبورة على السحابة والمنصة ✓' : 'تم حفظ محتوى السبورة للمالكة ✓', 'success');
        });
      });
      document.getElementById('wb-export-png')?.addEventListener('click', () => { if (isOwner()) global.WBExport.exportCurrentPagePng(); });
      document.getElementById('wb-export-pdf')?.addEventListener('click', () => { if (isOwner()) global.WBExport.exportBoardPdf(); });
    }
  }

  function bindGlobalBoardButtons() {
    const st = global.WBStorage.getState();

    document.getElementById('wb-lang-btn')?.addEventListener('click', () => {
      st.lang = st.lang === 'ar' ? 'en' : 'ar';
      global.WBStorage.scheduleSave();
      refreshTopLabels();
      global.WBCanvas.renderAll();
      if (_openGroup) openPopover(_openGroup);
    });

    document.getElementById('wb-fullscreen-btn')?.addEventListener('click', () => {
      const el = document.getElementById('screen-whiteboard');
      if (!document.fullscreenElement) {
        if (el && el.requestFullscreen) el.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    document.getElementById('wb-top-calc-btn')?.addEventListener('click', () => {
      closePopover();
      global.WBMath.toggleQuickCalculator();
    });
    document.getElementById('wb-undo-btn')?.addEventListener('click', () => global.WBCanvas.undo());
    document.getElementById('wb-redo-btn')?.addEventListener('click', () => global.WBCanvas.redo());

    document.getElementById('wb-quick-draw-btn')?.addEventListener('click', () => {
      global.WBCanvas.TOOL.mode = 'draw';
      if (global.WBCanvas.TOOL.penType === 'eraser') global.WBCanvas.TOOL.penType = 'normal';
      syncQuickModeButtons();
      global.WBCanvas.renderAll();
    });
    document.getElementById('wb-quick-hand-btn')?.addEventListener('click', () => {
      global.WBCanvas.TOOL.mode = 'hand';
      syncQuickModeButtons();
      global.WBCanvas.renderAll();
    });

    document.getElementById('wb-zoom-in-btn')?.addEventListener('click', () => global.WBCanvas.setZoom(global.WBCanvas.getZoom() * 1.25));
    document.getElementById('wb-zoom-out-btn')?.addEventListener('click', () => global.WBCanvas.setZoom(global.WBCanvas.getZoom() * 0.8));
    document.getElementById('wb-zoom-reset-btn')?.addEventListener('click', () => global.WBCanvas.resetView());
    document.getElementById('wb-fit-btn')?.addEventListener('click', () => global.WBCanvas.fitToContent());

    document.getElementById('wb-prev-page-btn')?.addEventListener('click', () => {
      if (st.activePageIdx > 0) {
        st.activePageIdx -= 1;
        global.WBCanvas.renderAll();
        updateBottomPageStatus();
        global.WBStorage.scheduleSave();
      }
    });
    document.getElementById('wb-next-page-btn')?.addEventListener('click', () => {
      if (st.activePageIdx < st.pages.length - 1) {
        st.activePageIdx += 1;
        global.WBCanvas.renderAll();
        updateBottomPageStatus();
        global.WBStorage.scheduleSave();
      }
    });
    document.getElementById('wb-new-page-btn')?.addEventListener('click', () => {
      if (!isOwner()) return;
      st.pages.push(global.WBStorage.createEmptyPage(st.pages.length + 1));
      st.activePageIdx = st.pages.length - 1;
      global.WBCanvas.renderAll();
      updateBottomPageStatus();
      global.WBStorage.scheduleSave();
    });
    document.getElementById('wb-del-page-btn')?.addEventListener('click', () => {
      if (!isOwner()) return;
      if (st.pages.length <= 1) return;
      if (!confirm(t('confirmDelPage'))) return;
      st.pages.splice(st.activePageIdx, 1);
      st.activePageIdx = Math.max(0, Math.min(st.pages.length - 1, st.activePageIdx));
      global.WBCanvas.renderAll();
      updateBottomPageStatus();
      global.WBStorage.scheduleSave();
    });

    document.getElementById('wb-owner-save-master-btn')?.addEventListener('click', () => {
      if (!isOwner()) return;
      global.WBStorage.saveMasterNow().then((res) => {
        if (global.RNApp) global.RNApp.showToast(res && res.cloud ? '☁️ تم حفظ أصل السبورة على السحابة بنجاح!' : '💾 تم حفظ أصل السبورة محلياً (للمشاركة بين الأجهزة: صدّري master-board.json أو اربطي Firebase)', 'success');
      });
    });
    document.getElementById('wb-owner-export-master-btn')?.addEventListener('click', () => {
      if (!isOwner()) return;
      global.WBStorage.exportMasterBoardJson();
      if (global.RNApp) global.RNApp.showToast('تم تنزيل master-board.json بنجاح ✓', 'success');
    });

    document.getElementById('wb-smart-accept-btn')?.addEventListener('click', () => global.WBCanvas.hideSmartConfirm());
    document.getElementById('wb-smart-revert-btn')?.addEventListener('click', () => global.WBCanvas.revertSmartCorrection());

    // عجلة الحظ
    document.getElementById('wb-wheel-close')?.addEventListener('click', () => global.WBWheel.closeModal());
    document.getElementById('wb-wheel-add-btn')?.addEventListener('click', () => {
      const inp = document.getElementById('wb-wheel-name-input');
      if (inp && inp.value.trim()) {
        global.WBWheel.addStudent(inp.value);
        inp.value = '';
      }
    });
    document.getElementById('wb-wheel-name-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('wb-wheel-add-btn')?.click();
      }
    });
    document.getElementById('wb-wheel-spin-btn')?.addEventListener('click', () => global.WBWheel.spinWheel());
    document.getElementById('wb-wheel-spin-again-btn')?.addEventListener('click', () => global.WBWheel.spinWheel());
    document.getElementById('wb-wheel-clear-btn')?.addEventListener('click', () => {
      st.wheelStudents = [];
      global.WBStorage.scheduleSave();
      global.WBWheel.renderStudentList();
      global.WBWheel.renderWheelCanvas();
    });

    window.addEventListener('keydown', (e) => {
      const scr = document.getElementById('screen-whiteboard');
      if (!scr || scr.classList.contains('hidden')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        global.WBCanvas.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        global.WBCanvas.redo();
      }
    });
  }

  async function ensureInit() {
    if (_initialized) return;
    _initialized = true;
    await global.WBStorage.init();
    global.WBObjects.configure({
      onCommit: () => {
        global.WBCanvas.pushUndoSnapshot();
        global.WBStorage.scheduleSave();
      },
      requestRender: () => global.WBCanvas.renderAll(),
      getZoom: () => global.WBCanvas.getZoom(),
      getViewportCenter: () => global.WBCanvas.getViewportCenter(),
      isObjectEraser: () => global.WBCanvas.TOOL.mode === 'eraserObj'
    });
    global.WBMath.configure((p0, p1, pts) => global.WBCanvas.addProgrammaticStroke(p0, p1, pts));
    global.WBCanvas.onChange((info) => {
      if (info && info.canvasClicked && _openGroup) closePopover();
    });
    global.WBCanvas.bindCanvasEvents();
    bindGlobalBoardButtons();
    refreshTopLabels();
    global.WBCanvas.renderAll();
  }

  async function openWhiteboard() {
    if (global.RNGameShell) global.RNGameShell.destroyActiveGame();
    if (global.RNChildHub) global.RNChildHub.disposeHubScene();
    if (global.RNApp) global.RNApp.showView('whiteboard');
    const wasInit = _initialized;
    await ensureInit();
    global.WBCanvas.resizeCanvasesIfNeeded();
    if (wasInit) {
      refreshTopLabels();
    }
    global.WBCanvas.renderAll();
  }

  function syncPermissions() {
    if (!_initialized) return;
    refreshTopLabels();
    if (global.WBCanvas) global.WBCanvas.renderAll();
  }

  global.RNWhiteboard = {
    openWhiteboard,
    ensureInit,
    syncPermissions
  };
})(window);
