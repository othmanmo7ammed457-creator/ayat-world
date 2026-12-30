/* ==========================================================================
   الأدوات الرياضية والهندسية الحية:
   آلة حاسبة قطيفة تفاعلية · مسطرة حقيقية (ترسم وتحاذي) · منقلة قياس · برجل يرسم دوائر
   ========================================================================== */
(function (global) {
  'use strict';

  const _state = {
    calcOpen: false,
    rulerOpen: false,
    protractorOpen: false,
    compassOpen: false,
    ruler: { x: 180, y: 210, width: 420, angleDeg: 0 },
    protractor: { x: 340, y: 260, size: 280, rotDeg: 0, measureDeg: 45 },
    compass: { cx: 420, cy: 260, radius: 110, angleDeg: 0 }
  };

  let _drawStrokeFn = null;

  function getOverlay() {
    return document.getElementById('wb-math-widgets-layer');
  }

  // حاسبة رياضية آمنة بدون eval
  function safeCompute(expr) {
    try {
      const clean = String(expr || '')
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/−/g, '-')
        .replace(/[^0-9+\-*/().%]/g, '');
      if (!clean) return '0';
      const tokens = clean.match(/\d+\.?\d*|[+\-*/()%]/g);
      if (!tokens) return 'خطأ';
      let pos = 0;
      function peek() { return tokens[pos]; }
      function next() { return tokens[pos++]; }
      function parseExpr() {
        let v = parseTerm();
        while (peek() === '+' || peek() === '-') {
          const op = next();
          const r = parseTerm();
          v = op === '+' ? v + r : v - r;
        }
        return v;
      }
      function parseTerm() {
        let v = parseFactor();
        while (peek() === '*' || peek() === '/' || peek() === '%') {
          const op = next();
          const r = parseFactor();
          if (op === '*') v *= r;
          else if (op === '/') v = r === 0 ? NaN : v / r;
          else v = (v * r) / 100;
        }
        return v;
      }
      function parseFactor() {
        const t = peek();
        if (t === '+') { next(); return parseFactor(); }
        if (t === '-') { next(); return -parseFactor(); }
        if (t === '(') {
          next();
          const v = parseExpr();
          if (peek() === ')') next();
          return v;
        }
        next();
        return parseFloat(t);
      }
      const res = parseExpr();
      if (!Number.isFinite(res)) return 'خطأ';
      return String(Math.round(res * 1e6) / 1e6);
    } catch (_e) {
      return 'خطأ';
    }
  }

  function makeDraggable(el, model, onMoveCb) {
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || e.target.closest('[data-handle]')) return;
      e.stopPropagation();
      const sx = e.clientX, sy = e.clientY;
      const ox = model.x !== undefined ? model.x : model.cx;
      const oy = model.y !== undefined ? model.y : model.cy;
      el.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const nx = ox + (ev.clientX - sx);
        const ny = oy + (ev.clientY - sy);
        if (model.x !== undefined) { model.x = nx; model.y = ny; }
        else { model.cx = nx; model.cy = ny; }
        if (onMoveCb) onMoveCb();
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
    });
  }

  function renderCalculator(layer) {
    const existing = document.getElementById('wb-calc-widget');
    if (existing) existing.remove();
    if (!_state.calcOpen) return;

    const wrap = document.createElement('div');
    wrap.id = 'wb-calc-widget';
    wrap.className = 'wb-tool-widget wb-calc';
    wrap.style.left = '36px';
    wrap.style.top = '30px';

    let exprStr = '';
    let valStr = '0';

    wrap.innerHTML = `
      <span class="plush-bow-badge wb-calc-bow"><span class="plush-bow-knot"></span></span>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;cursor:grab;">
        <span style="font-weight:900;font-size:0.82rem;color:#B62467;">🧮 حاسبة آيات</span>
        <button type="button" class="wb-obj-ctrl-btn" id="wb-calc-close">✕</button>
      </div>
      <div class="wb-calc-screen">
        <div class="wb-calc-expr" id="wb-calc-expr"></div>
        <div class="wb-calc-val" id="wb-calc-val">0</div>
      </div>
      <div class="wb-calc-keys">
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="C">C</button>
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="B">⌫</button>
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="√">√</button>
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="÷">÷</button>
        <button type="button" class="wb-calc-key" data-k="7">7</button>
        <button type="button" class="wb-calc-key" data-k="8">8</button>
        <button type="button" class="wb-calc-key" data-k="9">9</button>
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="×">×</button>
        <button type="button" class="wb-calc-key" data-k="4">4</button>
        <button type="button" class="wb-calc-key" data-k="5">5</button>
        <button type="button" class="wb-calc-key" data-k="6">6</button>
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="-">−</button>
        <button type="button" class="wb-calc-key" data-k="1">1</button>
        <button type="button" class="wb-calc-key" data-k="2">2</button>
        <button type="button" class="wb-calc-key" data-k="3">3</button>
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="+">+</button>
        <button type="button" class="wb-calc-key" data-k="0">0</button>
        <button type="button" class="wb-calc-key" data-k=".">.</button>
        <button type="button" class="wb-calc-key wb-calc-key--op" data-k="%">%</button>
        <button type="button" class="wb-calc-key wb-calc-key--eq" data-k="=">=</button>
      </div>
    `;

    const calcModel = { x: 36, y: 30 };
    makeDraggable(wrap, calcModel, () => {
      wrap.style.left = `${calcModel.x}px`;
      wrap.style.top = `${calcModel.y}px`;
    });

    const exEl = wrap.querySelector('#wb-calc-expr');
    const vEl = wrap.querySelector('#wb-calc-val');
    wrap.querySelector('#wb-calc-close').addEventListener('click', () => {
      _state.calcOpen = false;
      wrap.remove();
    });

    wrap.querySelectorAll('[data-k]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.getAttribute('data-k');
        if (k === 'C') {
          exprStr = '';
          valStr = '0';
        } else if (k === 'B') {
          exprStr = exprStr.slice(0, -1);
          valStr = exprStr || '0';
        } else if (k === '√') {
          const cur = Number(safeCompute(exprStr || valStr));
          const res = cur >= 0 ? Math.round(Math.sqrt(cur) * 1e6) / 1e6 : 'خطأ';
          exEl.textContent = `√(${exprStr || valStr})`;
          exprStr = String(res);
          valStr = String(res);
          vEl.textContent = valStr;
          return;
        } else if (k === '=') {
          exEl.textContent = exprStr;
          valStr = safeCompute(exprStr || valStr);
          exprStr = valStr === 'خطأ' ? '' : valStr;
        } else {
          exprStr += k;
          valStr = exprStr;
        }
        exEl.textContent = exprStr;
        vEl.textContent = valStr;
      });
    });

    layer.appendChild(wrap);
  }

  function renderRuler(layer) {
    const existing = document.getElementById('wb-ruler-widget');
    if (existing) existing.remove();
    if (!_state.rulerOpen) return;

    const r = _state.ruler;
    const maxStageW = Math.max(220, (layer.clientWidth || 440) - 36);
    if (r.width > maxStageW) r.width = maxStageW;
    if (r.x + r.width > (layer.clientWidth || 500)) r.x = Math.max(12, (layer.clientWidth || 500) - r.width - 12);
    const wrap = document.createElement('div');
    wrap.id = 'wb-ruler-widget';
    wrap.className = 'wb-tool-widget';
    wrap.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.width}px;transform-origin:0 0;transform:rotate(${r.angleDeg}deg);`;

    const pxPerCm = 36;
    const totalCm = Math.floor((r.width - 28) / pxPerCm);
    let ticksSvg = '';
    for (let mm = 0; mm <= totalCm * 10; mm++) {
      const tx = 14 + mm * (pxPerCm / 10);
      const isCm = mm % 10 === 0;
      const isHalf = mm % 5 === 0;
      const th = isCm ? 20 : isHalf ? 13 : 8;
      ticksSvg += `<line x1="${tx}" y1="0" x2="${tx}" y2="${th}" stroke="#831843" stroke-width="${isCm ? 1.8 : 1}"/>`;
      if (isCm) {
        ticksSvg += `<text x="${tx}" y="34" font-size="11" font-weight="900" text-anchor="middle" fill="#6B113C">${mm / 10}</text>`;
      }
    }

    wrap.innerHTML = `
      <div class="plush-card" style="padding:0;border-radius:16px;background:linear-gradient(180deg, rgba(255,245,250,0.92), rgba(224,242,254,0.88));overflow:visible;">
        <svg width="${r.width}" height="64" viewBox="0 0 ${r.width} 64" style="display:block;">
          ${ticksSvg}
          <text x="${r.width / 2}" y="54" font-size="11" font-weight="900" text-anchor="middle" fill="#0284C7">📏 ${r.angleDeg}° — ${totalCm} cm</text>
        </svg>
        <div style="position:absolute;bottom:-32px;left:10px;display:flex;gap:6px;">
          <button type="button" class="wb-btn-plush wb-btn-plush--pink" style="padding:3px 9px;font-size:0.75rem;" id="wb-ruler-draw">✏️ خط مستقيم</button>
          <button type="button" class="wb-obj-ctrl-btn" data-handle="rot" title="تدوير">↻</button>
          <button type="button" class="wb-obj-ctrl-btn" data-handle="size" title="توسيع">↔</button>
          <button type="button" class="wb-obj-ctrl-btn" id="wb-ruler-close">✕</button>
        </div>
      </div>
    `;

    makeDraggable(wrap, r, () => {
      wrap.style.left = `${r.x}px`;
      wrap.style.top = `${r.y}px`;
    });

    wrap.querySelector('#wb-ruler-close').addEventListener('click', () => {
      _state.rulerOpen = false;
      wrap.remove();
    });

    wrap.querySelector('#wb-ruler-draw').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!_drawStrokeFn) return;
      const rad = (r.angleDeg * Math.PI) / 180;
      const stage = document.getElementById('wb-stage-wrap');
      const rect = stage.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      // تحويل إحداثيات الحافة العلوية للمسطرة إلى إحداثيات اللوح
      const screenStart = { x: r.x, y: r.y };
      const len = r.width;
      const screenEnd = { x: r.x + Math.cos(rad) * len, y: r.y + Math.sin(rad) * len };
      _drawStrokeFn(screenStart, screenEnd);
      void rect; void wrapRect;
    });

    const rotBtn = wrap.querySelector('[data-handle="rot"]');
    rotBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const stg = layer.getBoundingClientRect();
      rotBtn.setPointerCapture(e.pointerId);
      const onMove = (ev) => {
        const px = ev.clientX - stg.left;
        const py = ev.clientY - stg.top;
        r.angleDeg = Math.round(Math.atan2(py - r.y, px - r.x) * (180 / Math.PI));
        renderRuler(layer);
      };
      const onUp = () => {
        rotBtn.removeEventListener('pointermove', onMove);
        rotBtn.removeEventListener('pointerup', onUp);
      };
      rotBtn.addEventListener('pointermove', onMove);
      rotBtn.addEventListener('pointerup', onUp);
    });

    const sizeBtn = wrap.querySelector('[data-handle="size"]');
    sizeBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const sx = e.clientX, ow = r.width;
      sizeBtn.setPointerCapture(e.pointerId);
      const onMove = (ev) => {
        r.width = Math.max(220, Math.min(720, ow + (ev.clientX - sx)));
        renderRuler(layer);
      };
      const onUp = () => {
        sizeBtn.removeEventListener('pointermove', onMove);
        sizeBtn.removeEventListener('pointerup', onUp);
      };
      sizeBtn.addEventListener('pointermove', onMove);
      sizeBtn.addEventListener('pointerup', onUp);
    });

    layer.appendChild(wrap);
  }

  function renderProtractor(layer) {
    const existing = document.getElementById('wb-protractor-widget');
    if (existing) existing.remove();
    if (!_state.protractorOpen) return;

    const p = _state.protractor;
    const S = p.size;
    const cx = S / 2;
    const cy = S * 0.56;
    const R = S * 0.42;

    const wrap = document.createElement('div');
    wrap.id = 'wb-protractor-widget';
    wrap.className = 'wb-tool-widget';
    wrap.style.cssText = `left:${p.x}px;top:${p.y}px;width:${S}px;transform-origin:center center;transform:rotate(${p.rotDeg}deg);`;

    let marks = '';
    for (let deg = 0; deg <= 180; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const rIn = isMajor ? R - 18 : deg % 10 === 0 ? R - 12 : R - 7;
      const x1 = cx + Math.cos(-rad) * R;
      const y1 = cy + Math.sin(-rad) * R;
      const x2 = cx + Math.cos(-rad) * rIn;
      const y2 = cy + Math.sin(-rad) * rIn;
      marks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#831843" stroke-width="${isMajor ? 2 : 1}"/>`;
      if (isMajor) {
        const lx = cx + Math.cos(-rad) * (R - 30);
        const ly = cy + Math.sin(-rad) * (R - 30);
        marks += `<text x="${lx}" y="${ly}" font-size="10" font-weight="900" text-anchor="middle" dominant-baseline="middle" fill="#0369A1">${deg}°</text>`;
      }
    }

    const mRad = (-p.measureDeg * Math.PI) / 180;
    const rx = cx + Math.cos(mRad) * (R + 12);
    const ry = cy + Math.sin(mRad) * (R + 12);

    wrap.innerHTML = `
      <svg width="${S}" height="${Math.round(S * 0.66)}" viewBox="0 0 ${S} ${Math.round(S * 0.66)}" style="overflow:visible;">
        <path d="M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy} Z" fill="rgba(56,189,248,0.34)" stroke="#FF1F7A" stroke-width="4"/>
        <circle cx="${cx}" cy="${cy}" r="6" fill="#E11D74" stroke="#fff" stroke-width="2"/>
        ${marks}
        <line x1="${cx}" y1="${cy}" x2="${rx}" y2="${ry}" stroke="#FF1476" stroke-width="3.5" stroke-dasharray="5 3"/>
        <circle cx="${rx}" cy="${ry}" r="10" fill="#FF1F7A" stroke="#fff" stroke-width="2.5" data-handle="angle" style="cursor:pointer;"/>
        <rect x="${cx - 34}" y="${cy - 28}" width="68" height="22" rx="11" fill="#FF1F7A" stroke="#FFFFFF" stroke-width="2"/>
        <text x="${cx}" y="${cy - 13}" font-size="12" font-weight="900" text-anchor="middle" fill="#FFFFFF">${p.measureDeg}°</text>
      </svg>
      <div style="display:flex;justify-content:center;gap:6px;margin-top:2px;">
        <button type="button" class="wb-btn-plush wb-btn-plush--pink" style="padding:3px 10px;font-size:0.75rem;" id="wb-prot-draw">📐 تثبيت الزاوية</button>
        <button type="button" class="wb-obj-ctrl-btn" data-handle="prot-rot" title="تدوير">↻</button>
        <button type="button" class="wb-obj-ctrl-btn" id="wb-prot-close">✕</button>
      </div>
    `;

    makeDraggable(wrap, p, () => {
      wrap.style.left = `${p.x}px`;
      wrap.style.top = `${p.y}px`;
    });

    const angHandle = wrap.querySelector('[data-handle="angle"]');
    angHandle.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const rect = wrap.getBoundingClientRect();
      const pivX = rect.left + rect.width / 2;
      const pivY = rect.top + S * 0.56;
      angHandle.setPointerCapture(e.pointerId);
      const onMove = (ev) => {
        let deg = -Math.atan2(ev.clientY - pivY, ev.clientX - pivX) * (180 / Math.PI) + p.rotDeg;
        if (deg < 0 && deg > -90) deg = 0;
        if (deg <= -90) deg = 180;
        p.measureDeg = Math.max(0, Math.min(180, Math.round(deg)));
        renderProtractor(layer);
      };
      const onUp = () => {
        angHandle.removeEventListener('pointermove', onMove);
        angHandle.removeEventListener('pointerup', onUp);
      };
      angHandle.addEventListener('pointermove', onMove);
      angHandle.addEventListener('pointerup', onUp);
    });

    const rotBtn = wrap.querySelector('[data-handle="prot-rot"]');
    rotBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const sx = e.clientX, baseRot = p.rotDeg;
      rotBtn.setPointerCapture(e.pointerId);
      const move = (ev) => {
        p.rotDeg = Math.round(baseRot + (ev.clientX - sx));
        renderProtractor(layer);
      };
      const up = () => {
        rotBtn.removeEventListener('pointermove', move);
        rotBtn.removeEventListener('pointerup', up);
      };
      rotBtn.addEventListener('pointermove', move);
      rotBtn.addEventListener('pointerup', up);
    });

    wrap.querySelector('#wb-prot-close').addEventListener('click', () => {
      _state.protractorOpen = false;
      wrap.remove();
    });

    wrap.querySelector('#wb-prot-draw').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!_drawStrokeFn) return;
      const pivot = { x: p.x + cx, y: p.y + cy };
      const rad0 = (p.rotDeg * Math.PI) / 180;
      const rad1 = ((p.rotDeg - p.measureDeg) * Math.PI) / 180;
      _drawStrokeFn(pivot, { x: pivot.x + Math.cos(rad0) * R, y: pivot.y + Math.sin(rad0) * R });
      _drawStrokeFn(pivot, { x: pivot.x + Math.cos(rad1) * R, y: pivot.y + Math.sin(rad1) * R });
    });

    layer.appendChild(wrap);
  }

  function renderCompass(layer) {
    const existing = document.getElementById('wb-compass-widget');
    if (existing) existing.remove();
    if (!_state.compassOpen) return;

    const c = _state.compass;
    const wrap = document.createElement('div');
    wrap.id = 'wb-compass-widget';
    wrap.className = 'wb-tool-widget';
    const boxW = Math.max(180, c.radius * 2 + 80);
    const left = c.cx - boxW / 2;
    const top = c.cy - boxW / 2;
    wrap.style.cssText = `left:${left}px;top:${top}px;width:${boxW}px;height:${boxW}px;`;

    const mid = boxW / 2;
    const rad = (c.angleDeg * Math.PI) / 180;
    const tipX = mid + Math.cos(rad) * c.radius;
    const tipY = mid + Math.sin(rad) * c.radius;
    const hingeX = mid + (tipX - mid) * 0.5;
    const hingeY = Math.min(mid, tipY) - 68;

    wrap.innerHTML = `
      <svg width="${boxW}" height="${boxW}" viewBox="0 0 ${boxW} ${boxW}" style="overflow:visible;">
        <circle cx="${mid}" cy="${mid}" r="${c.radius}" fill="none" stroke="rgba(255,20,118,0.45)" stroke-dasharray="5 5" stroke-width="2.5"/>
        <line x1="${mid}" y1="${mid}" x2="${hingeX}" y2="${hingeY}" stroke="#0EA5E9" stroke-width="8" stroke-linecap="round"/>
        <line x1="${hingeX}" y1="${hingeY}" x2="${tipX}" y2="${tipY}" stroke="#FF2E88" stroke-width="8" stroke-linecap="round"/>
        <circle cx="${hingeX}" cy="${hingeY}" r="11" fill="#FFFFFF" stroke="#E11D74" stroke-width="3.5"/>
        <circle cx="${mid}" cy="${mid}" r="8" fill="#0284C7" stroke="#FFFFFF" stroke-width="2.5"/>
        <circle cx="${tipX}" cy="${tipY}" r="11" fill="#FF1476" stroke="#FFFFFF" stroke-width="2.5" data-handle="compass-sweep" style="cursor:crosshair;"/>
      </svg>
      <div style="position:absolute;bottom:-26px;left:50%;transform:translateX(-50%);display:flex;gap:5px;white-space:nowrap;">
        <span class="wb-pill-stat" style="padding:3px 9px;font-size:0.75rem;">r=${(c.radius / 36).toFixed(1)}cm</span>
        <button type="button" class="wb-btn-plush wb-btn-plush--pink" style="padding:3px 10px;font-size:0.75rem;" id="wb-comp-draw">⭕ رسم دائرة</button>
        <button type="button" class="wb-obj-ctrl-btn" id="wb-comp-close">✕</button>
      </div>
    `;

    // سحب إبرة البرجل
    wrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || e.target.closest('[data-handle]')) return;
      e.stopPropagation();
      const sx = e.clientX, sy = e.clientY, ocx = c.cx, ocy = c.cy;
      wrap.setPointerCapture(e.pointerId);
      const move = (ev) => {
        c.cx = ocx + (ev.clientX - sx);
        c.cy = ocy + (ev.clientY - sy);
        wrap.style.left = `${c.cx - boxW / 2}px`;
        wrap.style.top = `${c.cy - boxW / 2}px`;
      };
      const up = () => {
        wrap.removeEventListener('pointermove', move);
        wrap.removeEventListener('pointerup', up);
      };
      wrap.addEventListener('pointermove', move);
      wrap.addEventListener('pointerup', up);
    });

    // تدوير وضبط نصف القطر مع إمكانية الرسم الدائري المباشر
    const sweepH = wrap.querySelector('[data-handle="compass-sweep"]');
    sweepH.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const rect = layer.getBoundingClientRect();
      sweepH.setPointerCapture(e.pointerId);
      const arcPts = [];
      const move = (ev) => {
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;
        c.radius = Math.max(36, Math.min(260, Math.round(Math.hypot(px - c.cx, py - c.cy))));
        c.angleDeg = Math.round(Math.atan2(py - c.cy, px - c.cx) * (180 / Math.PI));
        arcPts.push({ x: c.cx + Math.cos((c.angleDeg * Math.PI) / 180) * c.radius, y: c.cy + Math.sin((c.angleDeg * Math.PI) / 180) * c.radius });
        renderCompass(layer);
      };
      const up = () => {
        sweepH.removeEventListener('pointermove', move);
        sweepH.removeEventListener('pointerup', up);
        if (arcPts.length > 6 && _drawStrokeFn) {
          _drawStrokeFn(null, null, arcPts);
        }
      };
      sweepH.addEventListener('pointermove', move);
      sweepH.addEventListener('pointerup', up);
    });

    wrap.querySelector('#wb-comp-draw').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!_drawStrokeFn) return;
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push({ x: c.cx + Math.cos(a) * c.radius, y: c.cy + Math.sin(a) * c.radius });
      }
      _drawStrokeFn(null, null, pts);
    });

    wrap.querySelector('#wb-comp-close').addEventListener('click', () => {
      _state.compassOpen = false;
      wrap.remove();
    });

    layer.appendChild(wrap);
  }

  function renderAll() {
    const layer = getOverlay();
    if (!layer) return;
    renderCalculator(layer);
    renderRuler(layer);
    renderProtractor(layer);
    renderCompass(layer);
  }

  function snapScreenPointToRuler(sx, sy) {
    if (!_state.rulerOpen) return null;
    const r = _state.ruler;
    const rad = (r.angleDeg * Math.PI) / 180;
    const ux = Math.cos(rad), uy = Math.sin(rad);
    const rx = sx - r.x, ry = sy - r.y;
    const along = rx * ux + ry * uy;
    const perp = -rx * uy + ry * ux;
    if (along >= -10 && along <= r.width + 10 && Math.abs(perp) <= 18) {
      return { x: r.x + ux * Math.max(0, Math.min(r.width, along)), y: r.y + uy * Math.max(0, Math.min(r.width, along)) };
    }
    return null;
  }

  global.WBMath = {
    configure(fn) { _drawStrokeFn = fn; },
    toggleCalculator() {
      if (global.WBMathMaster && typeof global.WBMathMaster.toggle === 'function') {
        global.WBMathMaster.toggle();
        return;
      }
      _state.calcOpen = !_state.calcOpen;
      renderAll();
    },
    toggleQuickCalculator() {
      _state.calcOpen = !_state.calcOpen;
      renderAll();
    },
    toggleRuler() { _state.rulerOpen = !_state.rulerOpen; renderAll(); },
    toggleProtractor() { _state.protractorOpen = !_state.protractorOpen; renderAll(); },
    toggleCompass() { _state.compassOpen = !_state.compassOpen; renderAll(); },
    snapScreenPointToRuler,
    renderAll
  };
})(window);
