/* ==========================================================================
   محرك السبورة اللانهائية الحقيقية (Infinite Canvas World-Space Engine)
   إحداثيات عالمية مفتوحة (-∞ .. +∞) · Multi-touch Pinch-to-Zoom حول نقطة اللمس
   فصل تام بين الرسم والتحريك · دقة متجهية حادة في جميع مستويات التكبير
   ========================================================================== */
(function (global) {
  'use strict';

  const MIN_ZOOM = 0.15;
  const MAX_ZOOM = 6.0;

  const _tool = {
    mode: 'draw', // 'draw' | 'hand' | 'select' | 'eraserObj'
    penType: 'normal',
    color: '#FF1476',
    width: 6,
    opacity: 1,
    tipShape: 'round', // 'round' | 'square' | 'flat'
    eraserWidth: 20
  };

  let _zoom = 1;
  let _panX = 0;
  let _panY = 0;
  let _dpr = 1;
  let _loadedPageId = null;

  let _undoMap = new Map();
  let _redoMap = new Map();

  let _activeStroke = null;
  let _strokeSeed = 101;
  let _lastSmartCandidate = null;

  const _pointers = new Map();
  let _pinchStart = null;
  let _spaceDown = false;
  let _rafRenderId = 0;
  let _resizeObs = null;
  let _onChangeCb = null;

  function els() {
    return {
      wrap: document.getElementById('wb-stage-wrap'),
      tx: document.getElementById('wb-viewport-transform'),
      bg: document.getElementById('wb-board-bg'),
      masterInk: document.getElementById('wb-master-ink-canvas'),
      ink: document.getElementById('wb-ink-canvas'),
      prev: document.getElementById('wb-preview-canvas'),
      smartBar: document.getElementById('wb-smart-confirm')
    };
  }

  function worldToScreen(wx, wy) {
    return { x: wx * _zoom + _panX, y: wy * _zoom + _panY };
  }

  function screenToWorld(sx, sy) {
    return { x: (sx - _panX) / _zoom, y: (sy - _panY) / _zoom };
  }

  function clientToWorld(clientX, clientY) {
    const { wrap } = els();
    const rect = wrap.getBoundingClientRect();
    return screenToWorld(clientX - rect.left, clientY - rect.top);
  }

  function getViewportCenter() {
    const { wrap } = els();
    if (!wrap) return { x: 420, y: 260 };
    return screenToWorld(wrap.clientWidth * 0.5, wrap.clientHeight * 0.45);
  }

  function pageStacks(pageId) {
    if (!_undoMap.has(pageId)) _undoMap.set(pageId, []);
    if (!_redoMap.has(pageId)) _redoMap.set(pageId, []);
    return { undo: _undoMap.get(pageId), redo: _redoMap.get(pageId) };
  }

  function clonePageContent(page) {
    return JSON.stringify({
      bg: page.bg || 'white',
      strokes: page.strokes || [],
      objects: page.objects || []
    });
  }

  function pushUndoSnapshot() {
    const page = global.WBStorage.getActivePage();
    const { undo, redo } = pageStacks(page.id);
    undo.push(clonePageContent(page));
    if (undo.length > 45) undo.shift();
    redo.length = 0;
  }

  function restoreSnapshot(snapJson) {
    const page = global.WBStorage.getActivePage();
    const snap = JSON.parse(snapJson);
    const isOwner = Boolean(global.AyatAuthGate && global.AyatAuthGate.isOwner());
    if (isOwner) page.bg = snap.bg || 'white';
    page.strokes = snap.strokes || [];
    const locked = isOwner ? [] : (page.objects || []).filter((o) => o.ownerLocked);
    const incoming = snap.objects || [];
    page.objects = isOwner ? incoming : locked.concat(incoming.filter((o) => !o.ownerLocked));
    hideSmartConfirm();
    renderAll();
    global.WBStorage.scheduleSave();
    if (_onChangeCb) _onChangeCb({ updated: true });
  }

  function undo() {
    const page = global.WBStorage.getActivePage();
    const { undo, redo } = pageStacks(page.id);
    if (!undo.length) return false;
    redo.push(clonePageContent(page));
    const snap = undo.pop();
    restoreSnapshot(snap);
    return true;
  }

  function redo() {
    const page = global.WBStorage.getActivePage();
    const { undo, redo } = pageStacks(page.id);
    if (!redo.length) return false;
    undo.push(clonePageContent(page));
    const snap = redo.pop();
    restoreSnapshot(snap);
    return true;
  }

  function resizeCanvasesIfNeeded() {
    const { wrap, masterInk, ink, prev } = els();
    if (!wrap || !ink || !prev) return false;
    const isMobile = (global.innerWidth || 1280) <= 768;
    _dpr = isMobile ? Math.min(1.5, Math.max(1, global.devicePixelRatio || 1)) : Math.max(1, Math.min(2, global.devicePixelRatio || 1));
    const targetW = Math.max(320, Math.round(wrap.clientWidth * _dpr));
    const targetH = Math.max(240, Math.round(wrap.clientHeight * _dpr));
    let changed = false;
    if (masterInk && (masterInk.width !== targetW || masterInk.height !== targetH)) {
      masterInk.width = targetW;
      masterInk.height = targetH;
      changed = true;
    }
    if (ink.width !== targetW || ink.height !== targetH || prev.width !== targetW || prev.height !== targetH) {
      ink.width = targetW;
      ink.height = targetH;
      prev.width = targetW;
      prev.height = targetH;
      changed = true;
    }
    return changed;
  }

  function syncBackgroundPattern(page) {
    const { bg } = els();
    if (!bg) return;
    const bgType = (page && page.bg) || 'white';
    bg.setAttribute('data-bg', bgType);
    if (bgType === 'grid') {
      const sz = Math.max(8, 32 * _zoom);
      bg.style.backgroundSize = `${sz}px ${sz}px`;
      bg.style.backgroundPosition = `${_panX}px ${_panY}px`;
    } else if (bgType === 'dots') {
      const sz = Math.max(6, 26 * _zoom);
      bg.style.backgroundSize = `${sz}px ${sz}px`;
      bg.style.backgroundPosition = `${_panX}px ${_panY}px`;
    } else if (bgType === 'lined') {
      const sz = Math.max(10, 38 * _zoom);
      bg.style.backgroundSize = `100% ${sz}px`;
      bg.style.backgroundPosition = `0px ${_panY}px`;
    } else {
      bg.style.backgroundSize = '';
      bg.style.backgroundPosition = '';
    }
  }

  function persistActivePageView() {
    const page = global.WBStorage.getActivePage();
    if (!page) return;
    page.view = {
      panX: Math.round(_panX * 100) / 100,
      panY: Math.round(_panY * 100) / 100,
      zoom: Math.round(_zoom * 1000) / 1000
    };
  }

  function applyTransform(skipSave) {
    const { wrap, tx } = els();
    const page = global.WBStorage.getActivePage();
    if (tx) {
      tx.style.transform = `translate3d(${_panX}px, ${_panY}px, 0) scale(${_zoom})`;
    }
    if (wrap) {
      wrap.setAttribute('data-mode', _spaceDown ? 'hand' : _tool.mode);
    }
    syncBackgroundPattern(page);
    const zLbl = document.getElementById('wb-zoom-val');
    if (zLbl) zLbl.textContent = `${Math.round(_zoom * 100)}%`;

    persistActivePageView();
    if (!skipSave) global.WBStorage.scheduleSave();
    scheduleRenderInk();
  }

  function setZoom(newZ, focusClientX, focusClientY) {
    const { wrap } = els();
    const nextZ = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(newZ) || 1));
    let fx = wrap ? wrap.clientWidth * 0.5 : 420;
    let fy = wrap ? wrap.clientHeight * 0.5 : 260;
    if (wrap && focusClientX !== undefined && focusClientY !== undefined) {
      const rect = wrap.getBoundingClientRect();
      fx = focusClientX - rect.left;
      fy = focusClientY - rect.top;
    }
    const wx = (fx - _panX) / _zoom;
    const wy = (fy - _panY) / _zoom;
    _zoom = nextZ;
    _panX = fx - wx * _zoom;
    _panY = fy - wy * _zoom;
    applyTransform();
  }

  function panBy(dx, dy) {
    _panX += dx;
    _panY += dy;
    applyTransform();
  }

  function resetView() {
    _zoom = 1;
    _panX = 0;
    _panY = 0;
    applyTransform();
  }

  function getStrokeWorldBox(s) {
    const pad = Math.max(20, (Number(s.width) || 6) * 3.2);
    if (s._wbBox && s._wbLen === (s.points ? s.points.length : 0)) {
      return s._wbBox;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const lists = Array.isArray(s.segments) && s.segments.length ? s.segments : [s.points || []];
    for (const pts of lists) {
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }
    const box = { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
    try {
      Object.defineProperty(s, '_wbBox', { value: box, configurable: true, enumerable: false });
      Object.defineProperty(s, '_wbLen', { value: s.points ? s.points.length : 0, configurable: true, enumerable: false });
    } catch (_e) {}
    return box;
  }

  function fitToContent() {
    const { wrap } = els();
    const page = global.WBStorage.getActivePage();
    if (!wrap || !page) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    (page._masterStrokes || []).concat(page.strokes || []).forEach((s) => {
      if (s.penType === 'eraser') return;
      const b = getStrokeWorldBox(s);
      if (!Number.isFinite(b.minX)) return;
      if (b.minX < minX) minX = b.minX;
      if (b.minY < minY) minY = b.minY;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.maxY > maxY) maxY = b.maxY;
    });
    (page.objects || []).forEach((o) => {
      const x = Number(o.x) || 0, y = Number(o.y) || 0;
      const w = Number(o.w) || 180, h = Number(o.h) || 180;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x + w > maxX) maxX = x + w;
      if (y + h > maxY) maxY = y + h;
    });

    if (!Number.isFinite(minX)) {
      resetView();
      return;
    }

    const cw = Math.max(120, maxX - minX);
    const ch = Math.max(120, maxY - minY);
    const padScreen = 64;
    const availW = Math.max(160, wrap.clientWidth - padScreen * 2);
    const availH = Math.max(140, wrap.clientHeight - padScreen * 2);
    _zoom = Math.max(0.2, Math.min(2.2, Math.min(availW / cw, availH / ch)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    _panX = wrap.clientWidth * 0.5 - cx * _zoom;
    _panY = wrap.clientHeight * 0.5 - cy * _zoom;
    applyTransform();
  }

  function redrawInk() {
    const { wrap, masterInk, ink } = els();
    if (!wrap || !ink) return;
    resizeCanvasesIfNeeded();
    const page = global.WBStorage.getActivePage();
    const tl = screenToWorld(0, 0);
    const br = screenToWorld(wrap.clientWidth, wrap.clientHeight);
    const vMinX = tl.x - 40, vMinY = tl.y - 40, vMaxX = br.x + 40, vMaxY = br.y + 40;

    if (masterInk) {
      const mctx = masterInk.getContext('2d');
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.clearRect(0, 0, masterInk.width, masterInk.height);
      mctx.setTransform(_dpr * _zoom, 0, 0, _dpr * _zoom, _dpr * _panX, _dpr * _panY);
      (page._masterStrokes || []).forEach((s) => {
        const b = getStrokeWorldBox(s);
        if (b.maxX < vMinX || b.minX > vMaxX || b.maxY < vMinY || b.minY > vMaxY) return;
        global.WBPens.renderStroke(mctx, s);
      });
    }

    const ctx = ink.getContext('2d');

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ink.width, ink.height);

    ctx.setTransform(_dpr * _zoom, 0, 0, _dpr * _zoom, _dpr * _panX, _dpr * _panY);

    (page.strokes || []).forEach((s) => {
      const b = getStrokeWorldBox(s);
      if (b.maxX < vMinX || b.minX > vMaxX || b.maxY < vMinY || b.minY > vMaxY) return;
      global.WBPens.renderStroke(ctx, s);
    });
  }

  function scheduleRenderInk() {
    if (_rafRenderId) return;
    _rafRenderId = requestAnimationFrame(() => {
      _rafRenderId = 0;
      redrawInk();
      redrawPreview();
    });
  }

  function redrawPreview() {
    const { prev } = els();
    if (!prev) return;
    const ctx = prev.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, prev.width, prev.height);
    if (_activeStroke && _activeStroke.penType !== 'eraser') {
      ctx.setTransform(_dpr * _zoom, 0, 0, _dpr * _zoom, _dpr * _panX, _dpr * _panY);
      global.WBPens.renderStroke(ctx, _activeStroke);
    }
  }

  function renderAll() {
    const page = global.WBStorage.getActivePage();
    if (page && _loadedPageId !== page.id) {
      _loadedPageId = page.id;
      const v = page.view || {};
      _panX = Number.isFinite(Number(v.panX)) ? Number(v.panX) : 0;
      _panY = Number.isFinite(Number(v.panY)) ? Number(v.panY) : 0;
      _zoom = Number.isFinite(Number(v.zoom)) ? Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(v.zoom))) : 1;
    }
    applyTransform(true);
    redrawInk();
    redrawPreview();
    global.WBObjects.renderAll(page, { interactionMode: _tool.mode });
  }

  function hideSmartConfirm() {
    _lastSmartCandidate = null;
    const { smartBar } = els();
    if (smartBar) smartBar.classList.add('hidden');
  }

  function showSmartConfirm(shapeKey) {
    const { smartBar } = els();
    if (!smartBar) return;
    const lbl = document.getElementById('wb-smart-shape-name');
    if (lbl) lbl.textContent = global.WBI18n.t(shapeKey);
    smartBar.classList.remove('hidden');
  }

  function revertSmartCorrection() {
    if (!_lastSmartCandidate) return;
    const page = global.WBStorage.getActivePage();
    if (page.id !== _lastSmartCandidate.pageId) return hideSmartConfirm();
    const st = (page.strokes || []).find((s) => s.id === _lastSmartCandidate.strokeId);
    if (st) {
      pushUndoSnapshot();
      st.points = _lastSmartCandidate.originalPoints;
      delete st.segments;
      redrawInk();
      global.WBStorage.scheduleSave();
    }
    hideSmartConfirm();
  }

  function commitActiveStroke() {
    if (!_activeStroke) return;
    const stroke = _activeStroke;
    _activeStroke = null;
    redrawPreview();

    const rawPts = stroke.points || [];
    if (!rawPts.length) return;

    const page = global.WBStorage.getActivePage();
    const st = global.WBStorage.getState();
    pushUndoSnapshot();

    const isEraser = stroke.penType === 'eraser';
    const smartAllowed = !isEraser && (stroke.penType === 'shape' || st.smartDrawEnabled);
    let corrected = false;

    if (smartAllowed && rawPts.length >= 6) {
      const recog = global.WBSmartDraw.analyzeAndRecognize(rawPts);
      if (recog) {
        const clonedOrig = rawPts.slice();
        stroke.points = recog.points;
        if (recog.segments) stroke.segments = recog.segments;
        _lastSmartCandidate = {
          strokeId: stroke.id,
          pageId: page.id,
          originalPoints: clonedOrig,
          shapeKey: recog.shapeKey
        };
        corrected = true;
        showSmartConfirm(recog.shapeKey);
      }
    }

    if (!corrected && !isEraser && st.smoothHandwriting && stroke.penType !== 'pencil' && stroke.penType !== 'thin') {
      stroke.points = global.WBSmartDraw.smoothFreehandStroke(rawPts);
      hideSmartConfirm();
    } else if (!corrected) {
      hideSmartConfirm();
    }

    page.strokes.push(stroke);
    redrawInk();
    global.WBStorage.scheduleSave();
    if (_onChangeCb) _onChangeCb({ updated: true });
  }

  function addProgrammaticStroke(p0, p1, ptsOverride) {
    const page = global.WBStorage.getActivePage();
    pushUndoSnapshot();
    let points = ptsOverride;
    if (!points && p0 && p1) {
      const wp0 = screenToWorld(p0.x, p0.y);
      const wp1 = screenToWorld(p1.x, p1.y);
      points = [{ x: wp0.x, y: wp0.y, p: 0.6 }, { x: wp1.x, y: wp1.y, p: 0.6 }];
    } else if (points) {
      points = points.map((pt) => {
        const wp = screenToWorld(pt.x, pt.y);
        return { x: wp.x, y: wp.y, p: 0.6 };
      });
    }
    page.strokes.push({
      id: 'st_' + Date.now().toString(36) + '_' + (++_strokeSeed),
      penType: _tool.penType === 'eraser' ? 'normal' : _tool.penType,
      color: _tool.color,
      width: _tool.width,
      opacity: _tool.opacity,
      tipShape: _tool.tipShape,
      seed: _strokeSeed,
      points
    });
    redrawInk();
    global.WBStorage.scheduleSave();
  }

  function startPanDrag(startPointerId, startX, startY) {
    let lastX = startX, lastY = startY;
    const onMove = (ev) => {
      if (ev.pointerId !== startPointerId && _pointers.size !== 1) return;
      if (_pointers.size >= 2) return; // يدعم الانتقال السلس للقرص بإصبعين
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      panBy(dx, dy);
    };
    const onUp = (ev) => {
      _pointers.delete(ev.pointerId);
      if (_pointers.size < 2) _pinchStart = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function bindCanvasEvents() {
    const { wrap, ink } = els();
    if (!wrap) return;
    resizeCanvasesIfNeeded();

    if (typeof ResizeObserver !== 'undefined' && !_resizeObs) {
      _resizeObs = new ResizeObserver(() => {
        if (resizeCanvasesIfNeeded()) scheduleRenderInk();
      });
      _resizeObs.observe(wrap);
    }
    window.addEventListener('resize', () => {
      if (resizeCanvasesIfNeeded()) scheduleRenderInk();
    });

    wrap.addEventListener('contextmenu', (e) => {
      if (!e.target.closest('textarea') && !e.target.closest('input')) e.preventDefault();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.target.closest('input, textarea, select')) {
        _spaceDown = true;
        if (wrap) wrap.setAttribute('data-mode', 'hand');
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        _spaceDown = false;
        if (wrap) wrap.setAttribute('data-mode', _tool.mode);
      }
    });

    wrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.wb-popover') || e.target.closest('.wb-bottom-bar') || e.target.closest('.wb-smart-confirm') || e.target.closest('.wb-tool-widget')) {
        return;
      }

      global.WBObjects.clearSelection();
      if (_onChangeCb) _onChangeCb({ canvasClicked: true });

      _pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // دعم اللمس المتعدد بإصبعين: إلغاء أي خط تمهيدي فوراً دون ترك نقطة وتفعيل Pinch & Pan حول نقطة المنتصف
      if (_pointers.size === 2) {
        _activeStroke = null;
        redrawPreview();
        if (_tool.penType === 'eraser') redrawInk();
        const pts = Array.from(_pointers.values());
        const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const cx = (pts[0].x + pts[1].x) / 2;
        const cy = (pts[0].y + pts[1].y) / 2;
        _pinchStart = { dist: Math.max(18, d), zoom: _zoom, cx, cy };
        return;
      }

      const forceHand = _tool.mode === 'hand' || _spaceDown || e.button === 1 || e.button === 2;
      if (forceHand) {
        startPanDrag(e.pointerId, e.clientX, e.clientY);
        return;
      }

      if (_tool.mode !== 'draw') {
        startPanDrag(e.pointerId, e.clientX, e.clientY);
        return;
      }

      const wrapRect = wrap.getBoundingClientRect();
      const sx = e.clientX - wrapRect.left;
      const sy = e.clientY - wrapRect.top;
      const snapped = global.WBMath && global.WBMath.snapScreenPointToRuler(sx, sy);
      const wp = snapped ? screenToWorld(snapped.x, snapped.y) : clientToWorld(e.clientX, e.clientY);

      const isEraser = _tool.penType === 'eraser';
      _activeStroke = {
        id: 'st_' + Date.now().toString(36) + '_' + (++_strokeSeed),
        penType: _tool.penType,
        color: _tool.color,
        width: isEraser ? _tool.eraserWidth : _tool.width,
        opacity: isEraser ? 1 : _tool.opacity,
        tipShape: _tool.tipShape,
        seed: _strokeSeed,
        points: [{ x: wp.x, y: wp.y, p: e.pressure || 0.5 }]
      };

      if (isEraser && ink) {
        const ctx = ink.getContext('2d');
        ctx.setTransform(_dpr * _zoom, 0, 0, _dpr * _zoom, _dpr * _panX, _dpr * _panY);
        global.WBPens.renderStroke(ctx, _activeStroke);
      } else {
        redrawPreview();
      }

      const onMove = (ev) => {
        if (_pointers.has(ev.pointerId)) {
          _pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        if (_pointers.size >= 2 && _pinchStart) {
          const pts = Array.from(_pointers.values());
          const d = Math.max(18, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
          const cx = (pts[0].x + pts[1].x) / 2;
          const cy = (pts[0].y + pts[1].y) / 2;

          // الحفاظ على نقطة اللمس المركزي ثابتة في العالم أثناء التكبير والتحريك
          const rect = wrap.getBoundingClientRect();
          const oldFx = _pinchStart.cx - rect.left;
          const oldFy = _pinchStart.cy - rect.top;
          const anchorWorldX = (oldFx - _panX) / _zoom;
          const anchorWorldY = (oldFy - _panY) / _zoom;

          const targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, _pinchStart.zoom * (d / _pinchStart.dist)));
          const newFx = cx - rect.left;
          const newFy = cy - rect.top;

          _zoom = targetZoom;
          _panX = newFx - anchorWorldX * _zoom;
          _panY = newFy - anchorWorldY * _zoom;
          _pinchStart.cx = cx;
          _pinchStart.cy = cy;
          _pinchStart.dist = d;
          _pinchStart.zoom = _zoom;
          applyTransform();
          return;
        }
        if (!_activeStroke) return;

        const r2 = wrap.getBoundingClientRect();
        const sn2 = global.WBMath && global.WBMath.snapScreenPointToRuler(ev.clientX - r2.left, ev.clientY - r2.top);
        const wpt = sn2 ? screenToWorld(sn2.x, sn2.y) : clientToWorld(ev.clientX, ev.clientY);

        const last = _activeStroke.points[_activeStroke.points.length - 1];
        if (!last || Math.hypot(wpt.x - last.x, wpt.y - last.y) >= 1.8 / Math.max(0.5, _zoom)) {
          _activeStroke.points.push({ x: wpt.x, y: wpt.y, p: ev.pressure || 0.5 });
          if (_activeStroke.penType === 'eraser' && ink) {
            const ctx = ink.getContext('2d');
            ctx.setTransform(_dpr * _zoom, 0, 0, _dpr * _zoom, _dpr * _panX, _dpr * _panY);
            global.WBPens.renderStroke(ctx, _activeStroke);
          } else {
            redrawPreview();
          }
        }
      };

      const onUp = (ev) => {
        _pointers.delete(ev.pointerId);
        if (_pointers.size < 2) _pinchStart = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (_activeStroke) commitActiveStroke();
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    // عجلة الماوس + Ctrl للتكبير والتصغير، وبدون Ctrl لتحريك السبورة مع منع تمرير الصفحة نهائياً
    wrap.addEventListener('wheel', (e) => {
      if (e.target.closest('.wb-popover')) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        setZoom(_zoom * factor, e.clientX, e.clientY);
      } else {
        panBy(-e.deltaX, -e.deltaY);
      }
    }, { passive: false });
  }

  function clearInkOnly() {
    const page = global.WBStorage.getActivePage();
    if (!page.strokes.length) return;
    pushUndoSnapshot();
    page.strokes = [];
    hideSmartConfirm();
    renderAll();
    global.WBStorage.scheduleSave();
  }

  function clearWholePage() {
    const page = global.WBStorage.getActivePage();
    const isOwner = Boolean(global.AyatAuthGate && global.AyatAuthGate.isOwner());
    const keptLocked = isOwner ? [] : (page.objects || []).filter((o) => o.ownerLocked);
    if (!page.strokes.length && (isOwner ? !page.objects.length : page.objects.length === keptLocked.length)) return;
    pushUndoSnapshot();
    page.strokes = [];
    page.objects = keptLocked;
    hideSmartConfirm();
    renderAll();
    global.WBStorage.scheduleSave();
  }

  global.WBCanvas = {
    TOOL: _tool,
    bindCanvasEvents,
    resizeCanvasesIfNeeded,
    renderAll,
    redrawInk,
    undo,
    redo,
    pushUndoSnapshot,
    setZoom,
    panBy,
    getZoom: () => _zoom,
    getPan: () => ({ panX: _panX, panY: _panY }),
    worldToScreen,
    screenToWorld,
    clientToWorld,
    resetView,
    fitToContent,
    getViewportCenter,
    clearInkOnly,
    clearWholePage,
    hideSmartConfirm,
    revertSmartCorrection,
    addProgrammaticStroke,
    onChange(fn) { _onChangeCb = fn; }
  };
})(window);
