/* ==========================================================================
   محرك اللوح المتعدد الصفحات، اللمس المتعدد، التكبير والتحريك، والتراجع/الإعادة الكامل
   ========================================================================== */
(function (global) {
  'use strict';

  const BOOK_W = 2400;
  const BOOK_H = 1600;

  const _tool = {
    mode: 'draw', // 'draw' | 'hand' | 'select' | 'eraserObj'
    penType: 'normal',
    color: '#EC4899',
    width: 6,
    opacity: 1,
    tipShape: 'round', // 'round' | 'square' | 'flat'
    eraserWidth: 20
  };

  let _zoom = 1;
  let _panX = 0;
  let _panY = 0;
  let _undoMap = new Map();
  let _redoMap = new Map();

  let _activeStroke = null;
  let _strokeSeed = 101;
  let _lastSmartCandidate = null; // { strokeId, pageId, originalPoints, shapeKey }

  const _pointers = new Map();
  let _pinchStart = null;
  let _onChangeCb = null;

  function els() {
    return {
      wrap: document.getElementById('wb-stage-wrap'),
      tx: document.getElementById('wb-viewport-transform'),
      bg: document.getElementById('wb-board-bg'),
      ink: document.getElementById('wb-ink-canvas'),
      prev: document.getElementById('wb-preview-canvas'),
      smartBar: document.getElementById('wb-smart-confirm')
    };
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
    page.bg = snap.bg || 'white';
    page.strokes = snap.strokes || [];
    page.objects = snap.objects || [];
    hideSmartConfirm();
    renderAll();
    global.WBStorage.scheduleSave();
    if (_onChangeCb) _onChangeCb();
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

  function applyTransform() {
    const { tx } = els();
    if (tx) {
      tx.style.transform = `translate3d(${_panX}px, ${_panY}px, 0) scale(${_zoom})`;
    }
    const zLbl = document.getElementById('wb-zoom-val');
    if (zLbl) zLbl.textContent = `${Math.round(_zoom * 100)}%`;
  }

  function clampPan() {
    const { wrap } = els();
    if (!wrap) return;
    const minX = wrap.clientWidth - BOOK_W * _zoom - 120;
    const minY = wrap.clientHeight - BOOK_H * _zoom - 120;
    _panX = Math.max(minX, Math.min(140, _panX));
    _panY = Math.max(minY, Math.min(140, _panY));
  }

  function setZoom(newZ, focusClientX, focusClientY) {
    const { wrap } = els();
    const nextZ = Math.max(0.45, Math.min(3.0, Number(newZ) || 1));
    if (wrap && focusClientX !== undefined && focusClientY !== undefined) {
      const rect = wrap.getBoundingClientRect();
      const fx = focusClientX - rect.left;
      const fy = focusClientY - rect.top;
      const wx = (fx - _panX) / _zoom;
      const wy = (fy - _panY) / _zoom;
      _zoom = nextZ;
      _panX = fx - wx * _zoom;
      _panY = fy - wy * _zoom;
    } else {
      _zoom = nextZ;
    }
    clampPan();
    applyTransform();
  }

  function resetView() {
    _zoom = 1;
    _panX = 0;
    _panY = 0;
    applyTransform();
  }

  function clientToWorld(clientX, clientY) {
    const { wrap } = els();
    const rect = wrap.getBoundingClientRect();
    return {
      x: (clientX - rect.left - _panX) / _zoom,
      y: (clientY - rect.top - _panY) / _zoom
    };
  }

  function getViewportCenter() {
    const { wrap } = els();
    if (!wrap) return { x: 420, y: 260 };
    return {
      x: (wrap.clientWidth * 0.5 - _panX) / _zoom,
      y: (wrap.clientHeight * 0.45 - _panY) / _zoom
    };
  }

  function redrawInk() {
    const { ink, bg } = els();
    if (!ink) return;
    const page = global.WBStorage.getActivePage();
    if (bg) bg.setAttribute('data-bg', page.bg || 'white');
    const ctx = ink.getContext('2d');
    ctx.clearRect(0, 0, BOOK_W, BOOK_H);
    (page.strokes || []).forEach((s) => global.WBPens.renderStroke(ctx, s));
  }

  function redrawPreview() {
    const { prev } = els();
    if (!prev) return;
    const ctx = prev.getContext('2d');
    ctx.clearRect(0, 0, BOOK_W, BOOK_H);
    if (_activeStroke && _activeStroke.penType !== 'eraser') {
      global.WBPens.renderStroke(ctx, _activeStroke);
    }
  }

  function renderAll() {
    const page = global.WBStorage.getActivePage();
    redrawInk();
    redrawPreview();
    applyTransform();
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
    if (_onChangeCb) _onChangeCb();
  }

  // إضافة خط أو دائرة من أدوات الهندسة مباشرة للحبر (المسطرة/المنقلة/البرجل)
  function addProgrammaticStroke(p0, p1, ptsOverride) {
    const page = global.WBStorage.getActivePage();
    pushUndoSnapshot();
    let points = ptsOverride;
    if (!points && p0 && p1) {
      const wp0 = { x: (p0.x - _panX) / _zoom, y: (p0.y - _panY) / _zoom, p: 0.6 };
      const wp1 = { x: (p1.x - _panX) / _zoom, y: (p1.y - _panY) / _zoom, p: 0.6 };
      points = [wp0, wp1];
    } else if (points) {
      points = points.map((pt) => ({ x: (pt.x - _panX) / _zoom, y: (pt.y - _panY) / _zoom, p: 0.6 }));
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

  function bindCanvasEvents() {
    const { wrap, ink } = els();
    if (!wrap || !ink) return;
    ink.width = BOOK_W;
    ink.height = BOOK_H;
    const prev = document.getElementById('wb-preview-canvas');
    if (prev) { prev.width = BOOK_W; prev.height = BOOK_H; }

    wrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.wb-popover') || e.target.closest('.wb-bottom-bar') || e.target.closest('.wb-smart-confirm') || e.target.closest('.wb-tool-widget')) {
        return;
      }

      global.WBObjects.clearSelection();
      if (_onChangeCb) _onChangeCb({ canvasClicked: true });

      _pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // دعم اللمس المتعدد بإصبعين: تكبير وتصغير وتحريك السبورة دون رسم خط خاطئ
      if (_pointers.size === 2) {
        _activeStroke = null;
        redrawPreview();
        const pts = Array.from(_pointers.values());
        const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const cx = (pts[0].x + pts[1].x) / 2;
        const cy = (pts[0].y + pts[1].y) / 2;
        _pinchStart = { dist: Math.max(20, d), zoom: _zoom, cx, cy, panX: _panX, panY: _panY };
        return;
      }

      if (_tool.mode === 'hand') {
        const sx = e.clientX, sy = e.clientY, opx = _panX, opy = _panY;
        const onMove = (ev) => {
          _panX = opx + (ev.clientX - sx);
          _panY = opy + (ev.clientY - sy);
          clampPan();
          applyTransform();
        };
        const onUp = (ev) => {
          _pointers.delete(ev.pointerId);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      if (_tool.mode !== 'draw') return;

      const wrapRect = wrap.getBoundingClientRect();
      let sx = e.clientX - wrapRect.left;
      let sy = e.clientY - wrapRect.top;
      const snapped = global.WBMath && global.WBMath.snapScreenPointToRuler(sx, sy);
      let wp = snapped
        ? { x: (snapped.x - _panX) / _zoom, y: (snapped.y - _panY) / _zoom }
        : clientToWorld(e.clientX, e.clientY);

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
      if (isEraser) {
        // مسح فوري أثناء السحب على طبقة الحبر فقط
        const ctx = ink.getContext('2d');
        global.WBPens.renderStroke(ctx, _activeStroke);
      } else {
        redrawPreview();
      }

      const onMove = (ev) => {
        if (_pointers.has(ev.pointerId)) {
          _pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        if (_pointers.size === 2 && _pinchStart) {
          const pts = Array.from(_pointers.values());
          const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const cx = (pts[0].x + pts[1].x) / 2;
          const cy = (pts[0].y + pts[1].y) / 2;
          const factor = d / _pinchStart.dist;
          setZoom(_pinchStart.zoom * factor, cx, cy);
          _panX += (cx - _pinchStart.cx);
          _panY += (cy - _pinchStart.cy);
          _pinchStart.cx = cx;
          _pinchStart.cy = cy;
          clampPan();
          applyTransform();
          return;
        }
        if (!_activeStroke) return;

        const r2 = wrap.getBoundingClientRect();
        const sn2 = global.WBMath && global.WBMath.snapScreenPointToRuler(ev.clientX - r2.left, ev.clientY - r2.top);
        const wpt = sn2
          ? { x: (sn2.x - _panX) / _zoom, y: (sn2.y - _panY) / _zoom }
          : clientToWorld(ev.clientX, ev.clientY);

        const last = _activeStroke.points[_activeStroke.points.length - 1];
        if (!last || Math.hypot(wpt.x - last.x, wpt.y - last.y) >= 2.2) {
          _activeStroke.points.push({ x: wpt.x, y: wpt.y, p: ev.pressure || 0.5 });
          if (_activeStroke.penType === 'eraser') {
            global.WBPens.renderStroke(ink.getContext('2d'), _activeStroke);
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
        if (_activeStroke) commitActiveStroke();
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    wrap.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        setZoom(_zoom + delta, e.clientX, e.clientY);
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
    if (!page.strokes.length && !page.objects.length) return;
    pushUndoSnapshot();
    page.strokes = [];
    page.objects = [];
    hideSmartConfirm();
    renderAll();
    global.WBStorage.scheduleSave();
  }

  global.WBCanvas = {
    TOOL: _tool,
    bindCanvasEvents,
    renderAll,
    redrawInk,
    undo,
    redo,
    pushUndoSnapshot,
    setZoom,
    getZoom: () => _zoom,
    resetView,
    getViewportCenter,
    clearInkOnly,
    clearWholePage,
    hideSmartConfirm,
    revertSmartCorrection,
    addProgrammaticStroke,
    onChange(fn) { _onChangeCb = fn; }
  };
})(window);
