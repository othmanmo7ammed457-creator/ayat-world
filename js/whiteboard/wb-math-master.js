/* ==========================================================================
   MATH MASTER – ULTIMATE CALCULATOR
   Real CAS & Scientific Math Lab inside Smart Whiteboard
   Powered by Math.js + Nerdamer CAS + Three.js 3D Visualization
   ========================================================================== */
(function (global) {
  'use strict';

  const LS_HISTORY_KEY = 'ayat_math_master_history_v1';
  let _libsPromise = null;
  let _mounted = false;
  let _lang = 'ar'; // 'ar' | 'en'
  let _theme = 'light'; // 'light' | 'dark'
  let _angleUnit = 'deg'; // 'deg' | 'rad'
  let _floatMode = false; // false = full studio, true = docked floating over whiteboard
  let _floatPos = { x: 204, y: 74 };
  let _activeTab = 'basic';
  let _lastResultText = '0';
  let _lastStepsHtml = '';
  let _basicExpr = '';
  let _basicDisplay = '0';
  let _basicLivePreview = '';
  let _basicFracMode = false;
  let _shiftMode = false;
  let _unitCat = 'length';
  let _unitVal = 100;
  let _unitFrom = 'cm';
  let _unitTo = 'm';
  let _history = loadHistory();

  // Three.js viewers cleanup refs
  let _geo3dCleanup = null;
  let _surf3dCleanup = null;

  // 2D Interactive Graph State
  const _g2 = {
    xMin: -10,
    xMax: 10,
    yMin: -6,
    yMax: 6,
    hoverScreenX: null,
    dragging: false,
    lastPx: 0,
    lastPy: 0,
    fnsText: 'sin(x); 0.2*x^2 - 2; 0.5*x'
  };

  function loadHistory() {
    try {
      const raw = global.localStorage.getItem(LS_HISTORY_KEY);
      const arr = JSON.parse(raw || '[]');
      return Array.isArray(arr) ? arr.slice(0, 40) : [];
    } catch (_e) { return []; }
  }

  function saveHistoryItem(tab, input, result) {
    if (!input && !result) return;
    _history.unshift({
      at: new Date().toLocaleTimeString(),
      tab,
      input: String(input || '').slice(0, 120),
      result: String(result || '').slice(0, 160)
    });
    if (_history.length > 40) _history.length = 40;
    try { global.localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(_history)); } catch (_e) {}
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  async function ensureMathLibraries() {
    if (global.math && global.nerdamer) return true;
    if (_libsPromise) return _libsPromise;
    _libsPromise = (async () => {
      if (!global.math) {
        const okLocal = await loadScript('vendor/math/math.min.js');
        if (!okLocal && !global.math) {
          await loadScript('https://cdn.jsdelivr.net/npm/mathjs@13.2.0/lib/browser/math.min.js');
        }
      }
      if (!global.nerdamer) {
        const okAll = await loadScript('vendor/math/nerdamer.all.min.js');
        if (!okAll && !global.nerdamer) {
          const files = [
            'vendor/math/nerdamer.core.js',
            'vendor/math/nerdamer.algebra.js',
            'vendor/math/nerdamer.calculus.js',
            'vendor/math/nerdamer.solve.js',
            'vendor/math/nerdamer.extra.js'
          ];
          for (const f of files) {
            await loadScript(f);
          }
        }
        if (!global.nerdamer) {
          await loadScript('https://cdn.jsdelivr.net/npm/nerdamer@1.1.13/all.min.js');
        }
      }
      return Boolean(global.math);
    })();
    return _libsPromise;
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function normalizeExpr(raw) {
    return String(raw || '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi')
      .replace(/∛\(/g, 'cbrt(')
      .replace(/∛([0-9a-zA-Z.-]+)/g, 'cbrt($1)')
      .replace(/√\(/g, 'sqrt(')
      .replace(/√([0-9a-zA-Z.]+)/g, 'sqrt($1)')
      .replace(/\b(ln|log|log2)\(/gi, (_, fn) => {
        const low = fn.toLowerCase();
        if (low === 'ln') return 'log(';
        if (low === 'log2') return 'log2(';
        return 'log10(';
      })
      .replace(/(\d)(?![eE][+-]?\d)\s*([a-zA-Z])/g, '$1*$2')
      .trim();
  }

  function solveEquationString(eqStr, variable) {
    const nd = global.nerdamer;
    const eq = normalizeExpr(String(eqStr || '').replace(/^(?:حل|solve)\s+/i, ''));
    if (nd && typeof nd.solve === 'function') return nd.solve(eq, variable).toString();
    const exprObj = nd(eq);
    if (exprObj && typeof exprObj.solveFor === 'function') return exprObj.solveFor(variable).toString();
    return String(nd.solveEquations(eq, variable));
  }

  function buildScope(extra = {}, customAngleUnit) {
    const isDeg = (customAngleUnit || _angleUnit) === 'deg';
    const base = {
      sin: (x) => Math.sin(isDeg ? (x * Math.PI) / 180 : x),
      cos: (x) => Math.cos(isDeg ? (x * Math.PI) / 180 : x),
      tan: (x) => Math.tan(isDeg ? (x * Math.PI) / 180 : x),
      asin: (x) => (isDeg ? (Math.asin(x) * 180) / Math.PI : Math.asin(x)),
      acos: (x) => (isDeg ? (Math.acos(x) * 180) / Math.PI : Math.acos(x)),
      atan: (x) => (isDeg ? (Math.atan(x) * 180) / Math.PI : Math.atan(x)),
      sinh: Math.sinh,
      cosh: Math.cosh,
      tanh: Math.tanh,
      cbrt: Math.cbrt,
      nthRoot: (x, n) => {
        const exp = n || 3;
        if (x < 0 && Math.abs(exp % 2) === 1) return -Math.pow(-x, 1 / exp);
        return global.math ? global.math.nthRoot(x, exp) : Math.pow(x, 1 / exp);
      },
      gcd: (a, b) => (global.math ? global.math.gcd(Math.round(a), Math.round(b)) : 1),
      lcm: (a, b) => (global.math ? global.math.lcm(Math.round(a), Math.round(b)) : 1),
      log2: Math.log2,
      ln: Math.log,
      log10: Math.log10,
      abs: Math.abs,
      mod: (a, b) => a % b,
      nCr: (n, r) => (global.math ? global.math.combinations(n, r) : NaN),
      nPr: (n, r) => (global.math ? global.math.permutations(n, r) : NaN)
    };
    return Object.assign(base, extra);
  }

  function primeFactorizeInt(num) {
    const n = Math.round(num);
    if (!Number.isInteger(num) || n < 2 || n > 10000000) return '';
    let rem = n;
    const parts = [];
    for (let p = 2; p * p <= rem; p++) {
      if (rem % p === 0) {
        let cnt = 0;
        while (rem % p === 0) { rem /= p; cnt += 1; }
        parts.push(cnt > 1 ? `${p}^${cnt}` : String(p));
      }
    }
    if (rem > 1) parts.push(String(rem));
    return parts.join(' × ');
  }

  const UNIT_SYSTEMS = {
    length: { labelAr: 'الطول', labelEn: 'Length', units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048 } },
    area:   { labelAr: 'المساحة', labelEn: 'Area', units: { cm2: 0.0001, m2: 1, ha: 10000, km2: 1000000 } },
    volume: { labelAr: 'الحجم', labelEn: 'Volume', units: { ml: 0.001, cm3: 0.001, L: 1, m3: 1000 } },
    mass:   { labelAr: 'الكتلة', labelEn: 'Mass', units: { mg: 0.001, g: 1, kg: 1000, ton: 1000000, lb: 453.592 } },
    speed:  { labelAr: 'السرعة', labelEn: 'Speed', units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 } },
    time:   { labelAr: 'الزمن', labelEn: 'Time', units: { sec: 1, min: 60, hr: 3600, day: 86400 } },
    data:   { labelAr: 'البيانات', labelEn: 'Data', units: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824 } },
    temp:   { labelAr: 'الحرارة', labelEn: 'Temp', custom: true },
    angle:  { labelAr: 'الزوايا', labelEn: 'Angle', units: { deg: 1, rad: 180 / Math.PI, grad: 0.9 } }
  };

  function convertUnitValue(cat, val, fromU, toU) {
    const num = Number(val);
    if (!Number.isFinite(num)) return '—';
    if (cat === 'temp') {
      const toC = fromU === 'F' ? ((num - 32) * 5) / 9 : fromU === 'K' ? num - 273.15 : num;
      const out = toU === 'F' ? (toC * 9) / 5 + 32 : toU === 'K' ? toC + 273.15 : toC;
      return fmtNum(out);
    }
    const map = (UNIT_SYSTEMS[cat] && UNIT_SYSTEMS[cat].units) || UNIT_SYSTEMS.length.units;
    const f = map[fromU] || 1;
    const t = map[toU] || 1;
    return fmtNum((num * f) / t);
  }

  function formatBasesLine(val) {
    if (typeof val !== 'number' || !Number.isFinite(val) || !Number.isInteger(val)) return '';
    if (Math.abs(val) > 0xffffffff) return '';
    const absHex = (val >>> 0).toString(16).toUpperCase();
    const binStr = val >= 0 && val <= 65535 ? val.toString(2) : null;
    const octStr = val >= 0 ? val.toString(8) : '-' + Math.abs(val).toString(8);
    return `DEC ${val} · HEX 0x${absHex} · OCT ${octStr}${binStr !== null ? ` · BIN ${binStr}` : ''}`;
  }

  function evaluateQuick(rawExpr, angleUnitOverride, wantFrac) {
    const cleaned = normalizeExpr(rawExpr);
    if (!cleaned || !global.math) return { ok: false };
    try {
      const val = global.math.evaluate(cleaned, buildScope({}, angleUnitOverride));
      if (typeof val === 'number') {
        if (!Number.isFinite(val)) return { ok: false };
        let exactText = '';
        try {
          const fr = global.math.fraction(val);
          if (fr && fr.d && fr.d <= 10000 && fr.d > 1) exactText = `${fr.s * fr.n}/${fr.d}`;
        } catch (_e) {}
        return {
          ok: true,
          numVal: val,
          exactText,
          display: (wantFrac && exactText) ? exactText : fmtNum(val)
        };
      }
      const txt = val && typeof val.toString === 'function' ? val.toString() : String(val);
      return { ok: true, numVal: null, exactText: txt, display: txt };
    } catch (_e) {
      return { ok: false };
    }
  }

  function stampResultCard(title, exprText, resText) {
    if (!global.WBObjects || typeof global.WBObjects.addImageDataUrl !== 'function') return false;
    const cv = document.createElement('canvas');
    cv.width = 680;
    cv.height = 240;
    const ctx = cv.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 680, 240);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(4, 4, 672, 232, 28);
    else ctx.rect(4, 4, 672, 232);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ec4899';
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px "Cairo", Tahoma, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(title || '🧮 نتيجة الحاسبة الحديثة', 644, 44);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 26px ui-monospace, Consolas, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(exprText || '').slice(0, 42), 34, 108);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 46px ui-monospace, Consolas, sans-serif';
    ctx.fillText('= ' + String(resText || '0').slice(0, 26), 34, 184);

    global.WBObjects.addImageDataUrl(cv.toDataURL('image/png'), title || 'بطاقة حاسبة', 340, 120);
    return true;
  }

  function sendActiveToWhiteboard() {
    if (!global.WBObjects || typeof global.WBObjects.addImageDataUrl !== 'function') return false;
    if (_activeTab === 'graph') {
      const gCanvas = document.getElementById('mm-graph-canvas');
      if (gCanvas) {
        const out = document.createElement('canvas');
        out.width = gCanvas.width;
        out.height = gCanvas.height + 54;
        const octx = out.getContext('2d');
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, out.width, out.height);
        octx.fillStyle = '#0f172a';
        octx.font = 'bold 18px ui-monospace, Consolas, sans-serif';
        octx.fillText('f(x): ' + (_g2.fnsText || '').slice(0, 65), 14, 34);
        octx.drawImage(gCanvas, 0, 50);
        global.WBObjects.addImageDataUrl(out.toDataURL('image/png'), 'رسم بياني 2D', 380, Math.round((out.height / out.width) * 380));
        close();
        if (global.RNApp) global.RNApp.showToast(T('تم إدراج الرسم البياني على السبورة ✓', '2D Graph inserted onto board ✓'), 'success');
        return true;
      }
    }
    const exprLabel = _activeTab === 'basic'
      ? (_basicExpr || _lastResultText)
      : _activeTab === 'ai'
        ? (document.getElementById('mm-ai-inp')?.value || 'AI Solver')
        : (document.getElementById('mm-cas-a')?.value || _activeTab.toUpperCase());
    const ok = stampResultCard('🧮 Math Master', exprLabel, _lastResultText || _basicDisplay);
    if (ok) {
      close();
      if (global.RNApp) global.RNApp.showToast(T('تم إدراج الحل على السبورة ✓', 'Result inserted onto board ✓'), 'success');
    }
    return ok;
  }

  function buildGraphScope(extra = {}) {
    return Object.assign({
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      asin: Math.asin,
      acos: Math.acos,
      atan: Math.atan,
      ln: Math.log,
      log10: Math.log10,
      abs: Math.abs
    }, extra);
  }

  function fmtNum(v) {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return String(v);
      if (Math.abs(v) < 1e-11) return '0';
      const rounded = Math.round(v * 1e9) / 1e9;
      return String(rounded);
    }
    return String(v);
  }

  function T(ar, en) {
    return _lang === 'en' ? en : ar;
  }

  /* =========================================================
     1. Exact Evaluation + Order of Operations Steps
  ========================================================= */
  function evaluateBasicExpression(rawExpr) {
    const cleaned = normalizeExpr(rawExpr);
    if (!cleaned) return { ok: false, error: T('أدخل عبارة رياضية أولاً', 'Enter a math expression first') };
    try {
      const m = global.math;
      if (!m) throw new Error('Math engine loading');
      const scope = buildScope();
      const val = m.evaluate(cleaned, scope);
      let isExact = false;
      let exactText = '';
      let numVal = null;

      if (typeof val === 'number') {
        numVal = val;
        isExact = Math.abs(val - Math.round(val * 1e8) / 1e8) < 1e-10;
        if (Number.isFinite(val)) {
          try {
            const fr = m.fraction(val);
            if (fr && fr.d && fr.d <= 10000 && fr.d > 1) {
              exactText = `${fr.s * fr.n}/${fr.d}`;
            }
          } catch (_e) {}
        }
      } else if (val && val.isComplex) {
        exactText = val.toString();
      } else if (val && typeof val.toString === 'function') {
        exactText = val.toString();
      }

      const steps = [
        `${T('1) الصيغة الأصلية:', '1) Original expression:')} <code>${esc(rawExpr)}</code>`,
        `${T('2) ترتيب الأولوية (الأقواس ← الجذور والأسس ← الضرب والقسمة ← الجمع والطرح):', '2) Order of operations (Parentheses -> Roots/Powers -> Mult/Div -> Add/Sub):')} <code>${esc(cleaned)}</code>`
      ];
      if (numVal !== null) {
        const pf = primeFactorizeInt(numVal);
        const rootHint = numVal >= 0 ? ` | √=${fmtNum(Math.sqrt(numVal))} · ∛=${fmtNum(Math.cbrt(numVal))}` : ` | ∛=${fmtNum(Math.cbrt(numVal))}`;
        if (isExact) {
          steps.push(`3) <span class="mm-badge-exact">${T('نتيجة دقيقة Exact', 'Exact Result')}</span> = <strong>${fmtNum(numVal)}</strong>${exactText ? ` (${T('كسر مكافئ:', 'Fraction:')} ${exactText})` : ''}${pf ? ` | ${T('تحليل:', 'Factors:')} <code>${pf}</code>` : ''}${rootHint}`);
        } else {
          steps.push(`3) <span class="mm-badge-approx">${T('نتيجة تقريبية Approx', 'Approximate Result')}</span> ≈ <strong>${fmtNum(numVal)}</strong>${exactText ? ` | ${T('كسر تقريبي:', 'Fraction:')} ${exactText}` : ''}`);
        }
      } else {
        steps.push(`3) <span class="mm-badge-exact">${T('الناتج:', 'Result:')}</span> <strong>${esc(exactText)}</strong>`);
      }

      const display = (_basicFracMode && exactText) ? exactText : (numVal !== null ? fmtNum(numVal) : exactText);
      return { ok: true, display, exactText, isExact, steps };
    } catch (err) {
      return { ok: false, error: `${T('تعذر الحساب:', 'Evaluation error:')} ${err && err.message ? err.message : ''}` };
    }
  }

  /* =========================================================
     2. CAS Algebra, Systems, Calculus, Matrices, Vectors, Complex
  ========================================================= */
  function numericIntegrateSimpson(fnExpr, a, b, n = 128) {
    const m = global.math;
    const compiled = m.compile(normalizeExpr(fnExpr));
    const h = (b - a) / n;
    const f = (x) => {
      const y = Number(compiled.evaluate(buildScope({ x })));
      return Number.isFinite(y) ? y : NaN;
    };
    let sum = f(a) + f(b);
    for (let i = 1; i < n; i++) {
      const y = f(a + i * h);
      sum += (i % 2 === 0 ? 2 : 4) * y;
    }
    return (sum * h) / 3;
  }

  function runCasOperation(mode, inpA, inpB, inpC) {
    const nd = global.nerdamer;
    const m = global.math;
    if (!nd || !m) {
      return { ok: false, html: `<p>⚠️ ${T('جاري تحميل المكتبات الرمزية...', 'Symbolic math libraries still loading...')}</p>` };
    }
    try {
      if (mode === 'solve') {
        const eq = normalizeExpr(String(inpA || '').replace(/^(?:حل|solve)\s+/i, ''));
        const variable = (inpB || 'x').trim() || 'x';
        const sols = solveEquationString(eq, variable);
        const rawList = sols.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim()).filter(Boolean);
        // Verification: plug each root into LHS - RHS
        const parts = eq.split('=');
        const lhsMinusRhs = parts.length === 2 ? `(${parts[0]})-(${parts[1]})` : eq;
        const verifiedLines = rawList.map((r) => {
          let errVal = null;
          let numR = r;
          try {
            const evaluatedR = Number(m.evaluate(normalizeExpr(r), buildScope()));
            if (Number.isFinite(evaluatedR)) {
              numR = fmtNum(evaluatedR);
              errVal = Number(m.evaluate(lhsMinusRhs, buildScope({ [variable]: evaluatedR })));
            }
          } catch (_e) {}
          const okBadge = errVal !== null && Math.abs(errVal) < 1e-6
            ? `<span class="mm-badge-exact">✓ ${T('تحقق ناجح', 'Verified')} (f=${fmtNum(errVal)})</span>`
            : `<span class="mm-badge-approx">${T('صيغة رمزية', 'Symbolic')}</span>`;
          return `<li><strong>${esc(variable)} = ${esc(r)}</strong> ${numR !== r ? `(≈ ${esc(numR)})` : ''} ${okBadge}</li>`;
        });
        const resultSummary = rawList.join(' , ') || sols;
        return {
          ok: true,
          summary: resultSummary,
          html: `
            <div><strong>${T('المعادلة:', 'Equation:')}</strong> <code>${esc(inpA)}</code></div>
            <div><strong>${T('الحلول الرمزية والتحقق:', 'Symbolic Roots & Verification:')}</strong></div>
            <ul style="margin:4px 0;padding-inline-start:20px;">${verifiedLines.join('') || `<li>${esc(sols)}</li>`}</ul>
          `
        };
      }

      if (mode === 'system') {
        const lines = String(inpA || '').split(/[\n;]+/).map((l) => normalizeExpr(l)).filter(Boolean);
        if (lines.length < 2) throw new Error(T('أدخل معادلتين على الأقل مفصولتين بسطر جديد', 'Enter at least 2 equations separated by newlines'));
        const sols = nd.solveEquations(lines);
        const pairs = Array.isArray(sols) ? sols.map(([k, v]) => `${k} = ${fmtNum(Number(v))}`) : [String(sols)];
        return {
          ok: true,
          summary: pairs.join(' , '),
          html: `
            <div><strong>${T('نظام المعادلات:', 'Linear/Algebraic System:')}</strong></div>
            <div>${lines.map((l) => `<code>${esc(l)}</code>`).join('<br/>')}</div>
            <div style="margin-top:6px;"><span class="mm-badge-exact">✓ ${T('الحل:', 'Solution:')}</span> <strong>${esc(pairs.join(' , '))}</strong></div>
          `
        };
      }

      if (mode === 'diff') {
        const expr = normalizeExpr(inpA);
        const v = (inpB || 'x').trim() || 'x';
        const d = nd.diff(expr, v).toString();
        let atVal = '';
        if (String(inpC || '').trim() !== '') {
          const x0 = Number(m.evaluate(normalizeExpr(inpC), buildScope()));
          const dv = Number(m.evaluate(normalizeExpr(d), buildScope({ [v]: x0 })));
          atVal = `<br/><strong>${T(`قيمة المشتقة عند ${v}=${inpC}:`, `Derivative at ${v}=${inpC}:`)}</strong> ${fmtNum(dv)}`;
        }
        return {
          ok: true,
          summary: d,
          html: `
            <div><strong>${T('الدالة:', 'Function:')}</strong> <code>${esc(inpA)}</code></div>
            <div><span class="mm-badge-exact">${T('المشتقة الرمزية d/d' + v + ':', 'Symbolic Derivative:')}</span> <strong dir="ltr">${esc(d)}</strong>${atVal}</div>
          `
        };
      }

      if (mode === 'integrate') {
        const expr = normalizeExpr(inpA);
        const v = (inpB || 'x').trim() || 'x';
        const indef = nd.integrate(expr, v).toString();
        let defHtml = '';
        let summary = `${indef} + C`;
        const bounds = String(inpC || '').split(',').map((s) => s.trim()).filter(Boolean);
        if (bounds.length === 2) {
          const a = Number(m.evaluate(normalizeExpr(bounds[0]), buildScope()));
          const b = Number(m.evaluate(normalizeExpr(bounds[1]), buildScope()));
          const simpson = numericIntegrateSimpson(expr, a, b);
          defHtml = `<br/><span class="mm-badge-exact">${T(`التكامل المحدد من ${a} إلى ${b}:`, `Definite Integral [${a}, ${b}]:`)}</span> <strong>${fmtNum(simpson)}</strong> <span class="mm-badge-approx">${T('تحقق عددي Simpson', 'Simpson Check')}</span>`;
          summary = `${fmtNum(simpson)} (F: ${indef})`;
        }
        return {
          ok: true,
          summary,
          html: `
            <div><strong>${T('الدالة:', 'Integrand:')}</strong> <code>${esc(inpA)}</code></div>
            <div><span class="mm-badge-exact">${T('التكامل غير المحدد:', 'Indefinite Integral:')}</span> <strong dir="ltr">${esc(indef)} + C</strong>${defHtml}</div>
          `
        };
      }

      if (mode === 'limit') {
        const expr = normalizeExpr(inpA);
        const v = (inpB || 'x').trim() || 'x';
        const c = Number(m.evaluate(normalizeExpr(inpC || '0'), buildScope()));
        const f = m.compile(expr);
        const yLeft = Number(f.evaluate(buildScope({ [v]: c - 1e-6 })));
        const yRight = Number(f.evaluate(buildScope({ [v]: c + 1e-6 })));
        const avg = (yLeft + yRight) / 2;
        const exists = Number.isFinite(yLeft) && Number.isFinite(yRight) && Math.abs(yLeft - yRight) < 1e-2;
        return {
          ok: true,
          summary: exists ? fmtNum(avg) : T('النهاية غير موجودة (DNE)', 'Limit Does Not Exist'),
          html: `
            <div><strong>lim<sub>${esc(v)}→${esc(c)}</sub> (${esc(inpA)})</strong></div>
            <div>${T('من اليسار:', 'Left-hand:')} ${fmtNum(yLeft)} | ${T('من اليمين:', 'Right-hand:')} ${fmtNum(yRight)}</div>
            <div>${exists
              ? `<span class="mm-badge-approx">${T('القيمة المتقاربة:', 'Converges to:')}</span> <strong>${fmtNum(avg)}</strong>`
              : `<span class="mm-badge-approx">⚠️ ${T('النهاية من اليمين واليسار مختلفتان / غير متصلة', 'Left & right limits diverge')}</span>`}</div>
          `
        };
      }

      if (mode === 'sequence') {
        // inpA: "arith: a1, d, n" OR "geom: a1, r, n" OR "sigma: expr, kStart, kEnd"
        const parts = String(inpA || '').split(',').map((s) => s.trim());
        const a1 = Number(m.evaluate(normalizeExpr(parts[0] || '2'), buildScope()));
        const dr = Number(m.evaluate(normalizeExpr(parts[1] || '3'), buildScope()));
        const n = Math.max(1, Math.min(500, Math.round(Number(parts[2] || 10))));
        const anAr = a1 + (n - 1) * dr;
        const snAr = (n / 2) * (a1 + anAr);
        const anGeo = a1 * Math.pow(dr, n - 1);
        const snGeo = Math.abs(dr - 1) < 1e-10 ? a1 * n : a1 * (1 - Math.pow(dr, n)) / (1 - dr);
        const sInf = Math.abs(dr) < 1 ? fmtNum(a1 / (1 - dr)) : T('متباعدة |r|≥1', 'Divergent');
        let sigmaOut = '';
        if (String(inpB || '').trim()) {
          const compiled = m.compile(normalizeExpr(inpB));
          let sSum = 0;
          const kEnd = Math.max(1, Math.min(200, Math.round(Number(inpC || 10))));
          for (let k = 1; k <= kEnd; k++) sSum += Number(compiled.evaluate(buildScope({ k, x: k })));
          sigmaOut = `<div><span class="mm-badge-exact">∑ (${esc(inpB)}) [k=1..${kEnd}]</span> = <strong>${fmtNum(sSum)}</strong></div>`;
        }
        return {
          ok: true,
          summary: `Arith S${n}=${fmtNum(snAr)} | Geom S${n}=${fmtNum(snGeo)}`,
          html: `
            <div><strong>${T(`المتتالية الحسابية (a₁=${a1}, d=${dr}, n=${n}):`, `Arithmetic (a₁=${a1}, d=${dr}, n=${n}):`)}</strong> a<sub>n</sub>=${fmtNum(anAr)} · S<sub>n</sub>=<strong>${fmtNum(snAr)}</strong></div>
            <div><strong>${T(`المتتالية الهندسية (a₁=${a1}, r=${dr}, n=${n}):`, `Geometric (a₁=${a1}, r=${dr}, n=${n}):`)}</strong> a<sub>n</sub>=${fmtNum(anGeo)} · S<sub>n</sub>=<strong>${fmtNum(snGeo)}</strong> · S<sub>∞</sub>=${sInf}</div>
            ${sigmaOut}
          `
        };
      }

      if (mode === 'matrix') {
        const A = m.evaluate(inpA || '[[2,1],[1,3]]');
        const B = inpB && inpB.trim() ? m.evaluate(inpB) : null;
        const detA = m.det(A);
        const invA = Math.abs(detA) > 1e-10 ? m.inv(A) : null;
        const transA = m.transpose(A);
        let mulHtml = '';
        if (B) {
          try { mulHtml = `<div><strong>A × B =</strong> <code>${esc(m.format(m.multiply(A, B), { precision: 6 }))}</code></div>`; } catch (_e) {}
          try { mulHtml += `<div><strong>A + B =</strong> <code>${esc(m.format(m.add(A, B), { precision: 6 }))}</code></div>`; } catch (_e) {}
        }
        let verifyInv = '';
        if (invA) {
          const idProd = m.multiply(A, invA);
          verifyInv = `<br/><span class="mm-badge-exact">✓ ${T('تحقق A · A⁻¹:', 'Check A·A⁻¹:')}</span> <code>${esc(m.format(idProd, { precision: 4 }))}</code>`;
        }
        return {
          ok: true,
          summary: `det=${fmtNum(detA)}${invA ? ` | inv=${m.format(invA, { precision: 4 })}` : ''}`,
          html: `
            <div><strong>det(A) =</strong> ${fmtNum(detA)}</div>
            <div><strong>A<sup>T</sup> =</strong> <code>${esc(m.format(transA, { precision: 6 }))}</code></div>
            <div><strong>A<sup>-1</sup> =</strong> ${invA ? `<code>${esc(m.format(invA, { precision: 6 }))}</code>` : T('مصفوفة منفردة (المحدد=0)', 'Singular matrix (det=0)')}${verifyInv}</div>
            ${mulHtml}
          `
        };
      }

      if (mode === 'vector_complex') {
        const u = m.evaluate(inpA || '[3, 4, 0]');
        const v = m.evaluate(inpB || '[1, 2, 0]');
        const dot = m.dot(u, v);
        const normU = m.norm(u);
        const normV = m.norm(v);
        const angle = Math.acos(Math.max(-1, Math.min(1, dot / Math.max(1e-12, normU * normV)))) * (180 / Math.PI);
        let crossTxt = '';
        try { crossTxt = `<div><strong>u × v =</strong> <code>${esc(m.format(m.cross(u, v), { precision: 6 }))}</code></div>`; } catch (_e) {}
        let compTxt = '';
        if (inpC && inpC.trim()) {
          const cRes = m.evaluate(normalizeExpr(inpC));
          const polar = cRes && cRes.toPolar ? cRes.toPolar() : null;
          compTxt = `<div><strong>${T('الأعداد المركبة:', 'Complex Result:')}</strong> ${esc(cRes.toString())}${polar ? ` (r=${fmtNum(polar.r)}, θ=${fmtNum((polar.phi * 180) / Math.PI)}°)` : ''}</div>`;
        }
        return {
          ok: true,
          summary: `u·v=${fmtNum(dot)}, θ=${fmtNum(angle)}°`,
          html: `
            <div><strong>u · v =</strong> ${fmtNum(dot)} | <strong>|u| =</strong> ${fmtNum(normU)} | <strong>|v| =</strong> ${fmtNum(normV)}</div>
            <div><strong>${T('الزاوية بين المتجهين:', 'Angle between vectors:')}</strong> ${fmtNum(angle)}°</div>
            ${crossTxt}${compTxt}
          `
        };
      }
    } catch (err) {
      return { ok: false, html: `<p style="color:#dc2626;font-weight:800;">⚠️ ${esc(err && err.message ? err.message : 'Invalid input')}</p>` };
    }
    return { ok: false, html: '' };
  }

  /* =========================================================
     3. Interactive 2D / 3D Graphing Plotter
  ========================================================= */
  function render2DGraphAndTable() {
    const canvas = document.getElementById('mm-graph-canvas');
    const tblBody = document.getElementById('mm-graph-table-body');
    const insEl = document.getElementById('mm-graph-insights');
    if (!canvas || !global.math) return;

    const ctx = canvas.getContext('2d');
    const W = canvas.width = Math.max(300, canvas.clientWidth || 620);
    const H = canvas.height = Math.max(220, canvas.clientHeight || 320);

    const exprList = String(_g2.fnsText || 'x^2').split(/[;\n]+/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
    const compiledList = exprList.map((raw) => {
      try { return { raw, fn: global.math.compile(normalizeExpr(raw)) }; } catch (_e) { return { raw, fn: null }; }
    });
    const colors = ['#ec4899', '#0284c7', '#16a34a', '#f59e0b', '#7c3aed'];

    const toPxX = (x) => ((x - _g2.xMin) / (_g2.xMax - _g2.xMin)) * W;
    const toPxY = (y) => H - ((y - _g2.yMin) / (_g2.yMax - _g2.yMin)) * H;
    const toMathX = (px) => _g2.xMin + (px / W) * (_g2.xMax - _g2.xMin);

    ctx.fillStyle = _theme === 'dark' ? '#0f172a' : '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Grid & Axes
    ctx.strokeStyle = _theme === 'dark' ? '#1e293b' : '#e2e8f0';
    ctx.lineWidth = 1;
    const xStep = Math.pow(10, Math.floor(Math.log10((_g2.xMax - _g2.xMin) / 6)));
    for (let x = Math.ceil(_g2.xMin / xStep) * xStep; x <= _g2.xMax; x += xStep) {
      const px = toPxX(x);
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    const yStep = Math.pow(10, Math.floor(Math.log10((_g2.yMax - _g2.yMin) / 5)));
    for (let y = Math.ceil(_g2.yMin / yStep) * yStep; y <= _g2.yMax; y += yStep) {
      const py = toPxY(y);
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }

    ctx.strokeStyle = _theme === 'dark' ? '#94a3b8' : '#334155';
    ctx.lineWidth = 1.8;
    const y0 = toPxY(0);
    if (y0 >= 0 && y0 <= H) { ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(W, y0); ctx.stroke(); }
    const x0 = toPxX(0);
    if (x0 >= 0 && x0 <= W) { ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, H); ctx.stroke(); }

    const intersections = [];
    const seriesY = compiledList.map(() => new Array(W).fill(NaN));

    compiledList.forEach((item, idx) => {
      if (!item.fn) return;
      ctx.strokeStyle = colors[idx % colors.length];
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px < W; px++) {
        const x = toMathX(px);
        let y = NaN;
        try { y = Number(item.fn.evaluate(buildGraphScope({ x }))); } catch (_e) {}
        seriesY[idx][px] = y;
        const py = toPxY(y);
        if (!Number.isFinite(y) || Math.abs(py) > H * 4) {
          started = false;
          continue;
        }
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });

    // Detect roots & pairwise intersections
    for (let px = 1; px < W; px++) {
      const xA = toMathX(px - 1), xB = toMathX(px);
      if (compiledList.length >= 2) {
        const dA = seriesY[0][px - 1] - seriesY[1][px - 1];
        const dB = seriesY[0][px] - seriesY[1][px];
        if (Number.isFinite(dA) && Number.isFinite(dB) && dA * dB <= 0 && Math.abs(dA - dB) < 2) {
          const mx = (xA + xB) / 2;
          const my = (seriesY[0][px - 1] + seriesY[0][px]) / 2;
          intersections.push({ x: mx, y: my });
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(toPxX(mx), toPxY(my), 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // Hover crosshair readout
    let hoverReadout = '';
    if (_g2.hoverScreenX !== null) {
      const hx = toMathX(_g2.hoverScreenX);
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(_g2.hoverScreenX, 0); ctx.lineTo(_g2.hoverScreenX, H); ctx.stroke();
      ctx.setLineDash([]);
      hoverReadout = compiledList.map((it, idx) => {
        if (!it.fn) return '';
        let y = NaN;
        try { y = Number(it.fn.evaluate(buildGraphScope({ x: hx }))); } catch (_e) {}
        return `<span style="color:${colors[idx % colors.length]};font-weight:900;">f${idx + 1}(${fmtNum(hx)})=${fmtNum(y)}</span>`;
      }).join(' · ');
    }

    if (insEl) {
      const intTxt = intersections.length
        ? `${T('نقاط التقاطع (RAD):', 'Intersections (RAD):')} <span dir="ltr">${intersections.slice(0, 4).map((p) => `(${fmtNum(p.x)}, ${fmtNum(p.y)})`).join(' , ')}</span>`
        : T('حرك المؤشر للمعاينة أو اسحب للتمرير (المقياس بالراديان RAD)', 'Hover to trace or drag to pan (RAD scale)');
      insEl.innerHTML = `${hoverReadout || intTxt}`;
    }

    if (tblBody) {
      const xs = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
      tblBody.innerHTML = xs.map((xv) => `
        <tr>
          <td><strong>${xv}</strong></td>
          ${compiledList.map((it) => {
            if (!it.fn) return '<td>—</td>';
            try { return `<td>${fmtNum(Number(it.fn.evaluate(buildGraphScope({ x: xv }))))}</td>`; } catch (_e) { return '<td>—</td>'; }
          }).join('')}
        </tr>
      `).join('');
    }
  }

  function render3DSurfaceMesh(zExpr) {
    if (_surf3dCleanup) { _surf3dCleanup(); _surf3dCleanup = null; }
    const canvas = document.getElementById('mm-3d-surface-canvas');
    if (!canvas || !global.THREE || !global.math) return;

    const T3 = global.THREE;
    const W = Math.max(280, canvas.clientWidth || 500);
    const H = Math.max(220, canvas.clientHeight || 280);
    const renderer = new T3.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(W, H, false);
    const scene = new T3.Scene();
    scene.background = new T3.Color(_theme === 'dark' ? 0x0f172a : 0xf1f5f9);
    const camera = new T3.PerspectiveCamera(45, W / H, 0.1, 100);
    camera.position.set(7.5, 6.2, 8.2);
    camera.lookAt(0, 0, 0);

    scene.add(new T3.HemisphereLight(0xffffff, 0x334155, 1.0));
    const dl = new T3.DirectionalLight(0xffffff, 0.8);
    dl.position.set(5, 10, 6);
    scene.add(dl);

    const seg = 32;
    const geo = new T3.PlaneGeometry(8, 8, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    const compiled = global.math.compile(normalizeExpr(zExpr || 'sin(x)*cos(y)'));

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getZ(i);
      let z = 0;
      try {
        z = Number(compiled.evaluate(buildGraphScope({ x, y })));
        if (!Number.isFinite(z)) z = 0;
      } catch (_e) {}
      z = Math.max(-4, Math.min(4, z));
      pos.setY(i, z);
      const t = (z + 2) / 4;
      const col = new T3.Color().setHSL(0.62 - Math.max(0, Math.min(1, t)) * 0.55, 0.85, 0.55);
      colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute('color', new T3.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, side: T3.DoubleSide, roughness: 0.35 }));
    scene.add(mesh);
    scene.add(new T3.AxesHelper(4.5));

    let raf = 0;
    const tick = () => {
      mesh.rotation.y += 0.008;
      renderer.render(scene, camera);
      raf = global.requestAnimationFrame(tick);
    };
    raf = global.requestAnimationFrame(tick);
    _surf3dCleanup = () => {
      global.cancelAnimationFrame(raf);
      try { renderer.dispose(); } catch (_e) {}
    };
  }

  /* =========================================================
     4. Geometry & 3D Solid Mesh Renderer
  ========================================================= */
  function renderGeometrySolid3D(kind) {
    if (_geo3dCleanup) { _geo3dCleanup(); _geo3dCleanup = null; }
    const canvas = document.getElementById('mm-geo-3d-canvas');
    if (!canvas || !global.THREE) return;
    const T3 = global.THREE;
    const W = Math.max(220, canvas.clientWidth || 320);
    const H = Math.max(180, canvas.clientHeight || 220);
    const renderer = new T3.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(W, H, false);
    const scene = new T3.Scene();
    scene.background = new T3.Color(_theme === 'dark' ? 0x0f172a : 0xe0f2fe);
    const camera = new T3.PerspectiveCamera(45, W / H, 0.1, 60);
    camera.position.set(3.4, 2.8, 4.4);
    camera.lookAt(0, 0, 0);
    scene.add(new T3.HemisphereLight(0xffffff, 0x1e293b, 1.0));
    const dl = new T3.DirectionalLight(0xffffff, 0.9);
    dl.position.set(4, 7, 5);
    scene.add(dl);

    let geom;
    if (kind === 'sphere') geom = new T3.SphereGeometry(1.35, 24, 18);
    else if (kind === 'cylinder') geom = new T3.CylinderGeometry(1.0, 1.0, 2.1, 24);
    else if (kind === 'cone') geom = new T3.ConeGeometry(1.15, 2.2, 24);
    else if (kind === 'pyramid') geom = new T3.ConeGeometry(1.25, 2.1, 4);
    else geom = new T3.BoxGeometry(1.8, 1.8, 1.8);

    const solid = new T3.Mesh(geom, new T3.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3, transparent: true, opacity: 0.88 }));
    const wire = new T3.LineSegments(new T3.EdgesGeometry(geom), new T3.LineBasicMaterial({ color: 0x0f172a }));
    const grp = new T3.Group();
    grp.add(solid, wire);
    scene.add(grp);

    let raf = 0;
    const tick = () => {
      grp.rotation.y += 0.014;
      grp.rotation.x = Math.sin(Date.now() * 0.001) * 0.18;
      renderer.render(scene, camera);
      raf = global.requestAnimationFrame(tick);
    };
    raf = global.requestAnimationFrame(tick);
    _geo3dCleanup = () => {
      global.cancelAnimationFrame(raf);
      try { renderer.dispose(); } catch (_e) {}
    };
  }

  /* =========================================================
     5. Smart Arabic/English Math Assistant (Solver + Mistake Detector)
  ========================================================= */
  function runSmartAssistant(promptRaw) {
    const txt = String(promptRaw || '').trim();
    if (!txt) return { html: T('اكتب مسألة أو معادلة أو محاولة للحل ليتم تحليلها.', 'Type a math question, equation, or attempt to check.') };

    // 1. Mistake detector: e.g. "2x + 5 = 15 => x = 4" OR "3*(4+2) = 14"
    const arrowCheck = txt.match(/(.+?)\s*(?:->|=>|؟|\|)\s*([a-zA-Z])\s*=\s*(-?[\d.]+)/);
    if (arrowCheck && global.math && global.nerdamer) {
      const [, eqStr, varName, guessStr] = arrowCheck;
      const guessVal = Number(guessStr);
      const parts = normalizeExpr(eqStr).split('=');
      if (parts.length === 2) {
        const lhs = Number(global.math.evaluate(parts[0], buildScope({ [varName]: guessVal })));
        const rhs = Number(global.math.evaluate(parts[1], buildScope({ [varName]: guessVal })));
        const sols = solveEquationString(eqStr, varName);
        const isCorrect = Math.abs(lhs - rhs) < 1e-6;
        return {
          html: isCorrect
            ? `<span class="mm-badge-exact">✓ إجابتك صحيحة!</span> تعويض <strong>${varName}=${guessVal}</strong> يعطي ${fmtNum(lhs)} = ${fmtNum(rhs)}.`
            : `<span class="mm-badge-approx">⚠️ تم اكتشاف خطأ حسابي!</span><br/>عند التعويض بـ <strong>${varName}=${guessVal}</strong> يصبح الطرف الأيمن/الأيسر <strong>${fmtNum(lhs)} ≠ ${fmtNum(rhs)}</strong>.<br/><strong>✓ الحل الصحيح:</strong> ${varName} = <strong>${esc(sols)}</strong>`
        };
      }
    }

    // Arithmetic check "3*(4+2) = 14"
    const eqAssign = txt.match(/^([^=]+)=([^=]+)$/);
    if (eqAssign && !/[xyz]/i.test(txt) && global.math) {
      const lhsVal = Number(global.math.evaluate(normalizeExpr(eqAssign[1]), buildScope()));
      const rhsVal = Number(global.math.evaluate(normalizeExpr(eqAssign[2]), buildScope()));
      if (Math.abs(lhsVal - rhsVal) < 1e-7) {
        return { html: `<span class="mm-badge-exact">✓ حساب صحيح تماماً!</span> الناتج = <strong>${fmtNum(lhsVal)}</strong>` };
      }
      return {
        html: `<span class="mm-badge-approx">⚠️ يوجد خطأ في الناتج:</span> القيمة المحسوبة لديك <strong>${fmtNum(rhsVal)}</strong> بينما الناتج الصحيح بترتيب العمليات هو <strong>${fmtNum(lhsVal)}</strong>.`
      };
    }

    // Arabic / English word-problem routing
    if (/مشتق|derivative|d\/dx/i.test(txt)) {
      const expr = txt.replace(/.*?(?:مشتقة|مشتق|derivative|d\/dx)\s*/i, '').trim() || 'x^3 + 2*x';
      const out = runCasOperation('diff', expr, 'x', '');
      return {
        html: `<strong>📘 القانون المستخدم:</strong> قواعد التفاضل (قوة المتغير d/dx[xⁿ] = n·xⁿ⁻¹ والدوال الأولية)<br/>${out.html}`
      };
    }
    if (/تكامل|integral|integrate/i.test(txt)) {
      const expr = txt.replace(/.*?(?:تكامل|integral|integrate)\s*/i, '').trim() || '3*x^2 + 2*x';
      const out = runCasOperation('integrate', expr, 'x', '');
      return {
        html: `<strong>📘 القانون المستخدم:</strong> القاعدة العكسية للتفاضل ∫xⁿ dx = xⁿ⁺¹/(n+1) + C<br/>${out.html}`
      };
    }
    if (/متوسط|معدل|mean|average/i.test(txt)) {
      const nums = (txt.match(/-?\d+\.?\d*/g) || []).map(Number);
      if (nums.length) {
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        return {
          html: `<strong>📘 القانون:</strong> المتوسط الحسابي = مجموع القيم ÷ عددها (${nums.length})<br/><strong>الخطوات:</strong> (${nums.join(' + ')}) ÷ ${nums.length} = <strong>${fmtNum(mean)}</strong>`
        };
      }
    }
    if (/دائر|circle/i.test(txt)) {
      const r = Number((txt.match(/\d+\.?\d*/) || [5])[0]);
      return {
        html: `<strong>📘 قوانين الدائرة:</strong> المساحة = πr² ، المحيط = 2πr<br/>عند r = ${r}: المساحة = ${r * r}π ≈ <strong>${fmtNum(Math.PI * r * r)}</strong> | المحيط = ${2 * r}π ≈ <strong>${fmtNum(2 * Math.PI * r)}</strong>`
      };
    }
    if (txt.includes('=') && /[a-z]/i.test(txt)) {
      const out = runCasOperation('solve', txt, 'x', '');
      return {
        html: `<strong>📘 القانون:</strong> عزل المتغير / التحليل أو القانون العام x = (-b ± √(b²-4ac)) / 2a<br/>${out.html}`
      };
    }

    const ev = evaluateBasicExpression(txt);
    if (ev.ok) {
      return { html: ev.steps.join('<br/>') };
    }
    return { html: T('جرب مثالاً مثل: «حل 2x^2 - 8x + 6 = 0» أو «مشتقة x^3 + sin(x)» أو «مساحة دائرة 7»', 'Try: "solve 2x^2 - 8x + 6 = 0", "derivative x^3 + sin(x)", or "circle 7"') };
  }

  /* =========================================================
     6. Main Modal Shell & Tab Bindings
  ========================================================= */
  function mountModal() {
    if (_mounted && document.getElementById('wb-math-master-backdrop')) return;
    _mounted = true;

    const bd = document.createElement('div');
    bd.id = 'wb-math-master-backdrop';
    bd.className = 'mm-backdrop hidden';
    bd.innerHTML = `<div id="mm-shell" class="mm-shell" data-mm-theme="${_theme}" dir="${_lang === 'ar' ? 'rtl' : 'ltr'}"></div>`;
    document.body.appendChild(bd);
  }

  function renderWorkspace() {
    const bd = document.getElementById('wb-math-master-backdrop');
    const shell = document.getElementById('mm-shell');
    if (!shell) return;
    if (bd) bd.classList.toggle('is-floating', _floatMode);
    shell.classList.toggle('is-floating', _floatMode);
    if (_floatMode) {
      shell.style.left = `${Math.max(8, Math.min((global.innerWidth || 1200) - 430, _floatPos.x))}px`;
      shell.style.top = `${Math.max(8, Math.min((global.innerHeight || 800) - 220, _floatPos.y))}px`;
    } else {
      shell.style.left = '';
      shell.style.top = '';
    }
    shell.setAttribute('data-mm-theme', _theme);
    shell.setAttribute('dir', _lang === 'ar' ? 'rtl' : 'ltr');

    const tabs = [
      { id: 'basic',    ar: '🧮 العلمية والجذور', en: '🧮 Scientific & Roots' },
      { id: 'cas',      ar: '📐 الجبر والتفاضل CAS', en: '📐 Algebra & Calculus' },
      { id: 'geometry', ar: '📏 الهندسة والـ 3D', en: '📏 Geometry & 3D' },
      { id: 'stats',    ar: '📊 الإحصاء والاحتمالات', en: '📊 Stats & Prob' },
      { id: 'graph',    ar: '📈 الرسم البياني 2D/3D', en: '📈 2D/3D Graph' },
      { id: 'ai',       ar: '🤖 المساعد الرياضي', en: '🤖 Smart Assistant' }
    ];

    shell.innerHTML = `
      <div class="mm-header" id="mm-drag-handle" style="${_floatMode ? 'cursor:grab;' : ''}">
        <div class="mm-brand">
          <span class="mm-brand-badge">CAS LAB</span>
          <div>
            <h2 class="mm-brand-title">${T('الآلة الحاسبة الحديثة المتكاملة', 'MATH MASTER – UNIFIED CALCULATOR')}</h2>
            <div class="mm-brand-sub">${T('الجذور (√ / ∛ / ⁿ√) · الكسور · CAS · الهندسة والرسوم 2D/3D', 'Roots (√ / ∛ / ⁿ√), Fractions, Symbolic CAS & 2D/3D Graphing')}</div>
          </div>
        </div>
        <div class="mm-head-actions">
          <button type="button" class="mm-btn" id="mm-angle-btn">${_angleUnit.toUpperCase()}</button>
          <button type="button" class="mm-btn" id="mm-theme-btn">${_theme === 'dark' ? T('☀️ فاتح', '☀️ Light') : T('🌙 داكن', '🌙 Dark')}</button>
          <button type="button" class="mm-btn" id="mm-lang-btn">${_lang === 'ar' ? '🌐 English' : '🌐 العربية'}</button>
          <button type="button" class="mm-btn mm-btn--sky" id="mm-send-wb-btn">📌 ${T('إدراج بالسبورة', 'Send to Board')}</button>
          <button type="button" class="mm-btn" id="mm-float-btn">${_floatMode ? T('⛶ توسيع كامل', '⛶ Expand') : T('🪟 وضع عائم', '🪟 Floating')}</button>
          <button type="button" class="mm-btn mm-btn--sky" id="mm-copy-btn">📋 ${T('نسخ النتيجة', 'Copy')}</button>
          <button type="button" class="mm-btn mm-btn--primary" id="mm-pdf-btn">📄 ${T('تصدير PDF', 'Export PDF')}</button>
          <button type="button" class="mm-btn" id="mm-close-btn">✕</button>
        </div>
      </div>

      <div class="mm-tabs">
        ${tabs.map((tb) => `
          <button type="button" class="mm-tab ${_activeTab === tb.id ? 'is-active' : ''}" data-mm-tab="${tb.id}">${_lang === 'en' ? tb.en : tb.ar}</button>
        `).join('')}
      </div>

      <div class="mm-body" id="mm-tab-body"></div>
    `;

    shell.querySelector('#mm-close-btn').onclick = close;
    shell.querySelector('#mm-angle-btn').onclick = () => {
      _angleUnit = _angleUnit === 'deg' ? 'rad' : 'deg';
      renderWorkspace();
    };
    shell.querySelector('#mm-theme-btn').onclick = () => {
      _theme = _theme === 'dark' ? 'light' : 'dark';
      renderWorkspace();
    };
    shell.querySelector('#mm-lang-btn').onclick = () => {
      _lang = _lang === 'ar' ? 'en' : 'ar';
      renderWorkspace();
    };
    shell.querySelector('#mm-copy-btn').onclick = () => {
      if (global.navigator && global.navigator.clipboard) {
        global.navigator.clipboard.writeText(_lastResultText || '').catch(() => {});
      }
      const btn = shell.querySelector('#mm-copy-btn');
      if (btn) { btn.textContent = '✓ ' + T('تم النسخ', 'Copied'); setTimeout(() => { btn.textContent = '📋 ' + T('نسخ النتيجة', 'Copy'); }, 1400); }
    };
    shell.querySelector('#mm-send-wb-btn').onclick = sendActiveToWhiteboard;
    shell.querySelector('#mm-float-btn').onclick = () => {
      _floatMode = !_floatMode;
      renderWorkspace();
    };
    const dragHead = shell.querySelector('#mm-drag-handle');
    if (dragHead) {
      dragHead.onpointerdown = (e) => {
        if (!_floatMode || e.target.closest('button')) return;
        const sx = e.clientX, sy = e.clientY;
        const ox = _floatPos.x, oy = _floatPos.y;
        dragHead.setPointerCapture(e.pointerId);
        const onMove = (ev) => {
          _floatPos.x = Math.max(8, ox + (ev.clientX - sx));
          _floatPos.y = Math.max(8, oy + (ev.clientY - sy));
          shell.style.left = `${_floatPos.x}px`;
          shell.style.top = `${_floatPos.y}px`;
        };
        const onUp = () => {
          dragHead.removeEventListener('pointermove', onMove);
          dragHead.removeEventListener('pointerup', onUp);
        };
        dragHead.addEventListener('pointermove', onMove);
        dragHead.addEventListener('pointerup', onUp);
      };
    }
    shell.querySelector('#mm-pdf-btn').onclick = exportPdfReport;

    shell.querySelectorAll('[data-mm-tab]').forEach((btn) => {
      btn.onclick = () => {
        _activeTab = btn.getAttribute('data-mm-tab');
        renderWorkspace();
      };
    });

    renderActiveTabBody(shell.querySelector('#mm-tab-body'));
  }

  function exportPdfReport() {
    const win = global.open('', '_blank', 'width=820,height=680');
    if (!win) {
      global.print();
      return;
    }
    const histRows = _history.slice(0, 15).map((h) => `<tr><td>${esc(h.at)}</td><td>${esc(h.tab)}</td><td dir="ltr">${esc(h.input)}</td><td dir="ltr"><strong>${esc(h.result)}</strong></td></tr>`).join('');
    win.document.write(`<!doctype html><html dir="${_lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>Math Master Report</title><style>body{font-family:system-ui,sans-serif;padding:24px;}h1{color:#be185d;}table{width:100%;border-collapse:collapse;margin-top:14px;}th,td{border:1px solid #cbd5e1;padding:8px;text-align:center;}th{background:#fdf2f8;}</style></head><body><h1>MATH MASTER – ULTIMATE CALCULATOR</h1><p><strong>${T('آخر نتيجة:', 'Latest Result:')}</strong> ${esc(_lastResultText)}</p><div>${_lastStepsHtml || ''}</div><h3>${T('سجل العمليات المحفوظة', 'Calculation History')}</h3><table><thead><tr><th>Time</th><th>Module</th><th>Input</th><th>Result</th></tr></thead><tbody>${histRows}</tbody></table><script>setTimeout(()=>window.print(),300);<\/script></body></html>`);
    win.document.close();
  }

  function renderActiveTabBody(body) {
    if (!body) return;
    if (_geo3dCleanup) { _geo3dCleanup(); _geo3dCleanup = null; }
    if (_surf3dCleanup) { _surf3dCleanup(); _surf3dCleanup = null; }

    if (_activeTab === 'basic') {
      const s = _shiftMode;
      const keys = [
        { k: 'SHIFT', label: s ? '2nd✓' : '2nd', cls: s ? 'eq' : 'op' }, { k: 'C', cls: 'op' }, { k: '⌫', cls: 'op' }, { k: '(', cls: 'fn' }, { k: ')', cls: 'fn' }, { k: '^', label: 'xʸ', cls: 'fn' },
        { k: '√(', label: '√', cls: 'fn' }, { k: '∛(', label: '∛', cls: 'fn' }, { k: 'nthRoot(', label: 'ⁿ√', cls: 'fn' }, { k: '^2', label: 'x²', cls: 'fn' }, { k: '^3', label: 'x³', cls: 'fn' }, { k: '÷', cls: 'op' },
        { k: s ? 'asin(' : 'sin(', cls: 'fn' }, { k: s ? 'acos(' : 'cos(', cls: 'fn' }, { k: s ? 'atan(' : 'tan(', cls: 'fn' }, { k: s ? '10^' : 'log(', label: s ? '10ˣ' : 'log', cls: 'fn' }, { k: s ? 'e^' : 'ln(', label: s ? 'eˣ' : 'ln', cls: 'fn' }, { k: '×', cls: 'op' },
        { k: '7' }, { k: '8' }, { k: '9' }, { k: s ? 'sinh(' : 'π', label: s ? 'sinh' : 'π', cls: 'fn' }, { k: s ? 'cosh(' : 'e', label: s ? 'cosh' : 'e', cls: 'fn' }, { k: '−', cls: 'op' },
        { k: '4' }, { k: '5' }, { k: '6' }, { k: s ? 'tanh(' : 'abs(', label: s ? 'tanh' : '|x|', cls: 'fn' }, { k: s ? 'log2(' : '!', label: s ? 'log₂' : 'n!', cls: 'fn' }, { k: '+', cls: 'op' },
        { k: '1' }, { k: '2' }, { k: '3' }, { k: s ? 'mod(' : '%', label: s ? 'mod' : '%', cls: 'op' }, { k: 'frac', label: 'S⇔D', cls: 'fn' }, { k: 'ANS', cls: 'fn' },
        { k: '0' }, { k: '.' }, { k: ',', cls: 'fn' }, { k: s ? 'nCr(' : 'gcd(', cls: 'fn' }, { k: s ? 'nPr(' : 'lcm(', cls: 'fn' }, { k: '=', cls: 'eq' }
      ];
      const baseNum = Number(_basicDisplay);
      const baseLine = formatBasesLine(baseNum);
      const uOpts = _unitCat === 'temp' ? ['C', 'F', 'K'] : Object.keys(UNIT_SYSTEMS[_unitCat].units);
      if (!uOpts.includes(_unitFrom)) _unitFrom = uOpts[0];
      if (!uOpts.includes(_unitTo)) _unitTo = uOpts[Math.min(1, uOpts.length - 1)];

      body.innerHTML = `
        <div class="mm-grid-2">
          <div class="mm-panel-box">
            <div class="mm-screen">
              <div class="mm-screen-meta"><span>CAS · ${_angleUnit.toUpperCase()} · ${s ? '2ND' : 'NORM'}</span><span>${_basicFracMode ? 'FRAC a/b' : 'DEC'}</span></div>
              <div class="mm-screen-expr" id="mm-b-expr">${esc(_basicExpr || ' ')}</div>
              <div class="mm-screen-res" id="mm-b-res">${esc(_basicDisplay)}</div>
              <div class="mm-screen-live" id="mm-b-live">${esc(_basicLivePreview)}</div>
            </div>
            <input id="mm-b-inp" type="text" class="mm-inp" dir="ltr" value="${esc(_basicExpr)}" placeholder="e.g. (3 + 4)^2 / sqrt(49) + sin(30)" />
            <div class="mm-keypad">
              ${keys.map((item) => `<button type="button" class="mm-k ${item.cls ? 'mm-k--' + item.cls : ''}" data-mm-k="${item.k}">${item.label || item.k}</button>`).join('')}
            </div>
            <div class="mm-bases-bar" id="mm-b-bases">${esc(baseLine || T('أدخل عدداً صحيحاً لعرض التحويل الفوري (HEX / OCT / BIN)', 'Enter an integer to preview HEX / OCT / BIN bases'))}</div>
          </div>

          <div class="mm-panel-box">
            <strong style="color:var(--mm-accent);">${T('📝 خطوات الحل والتحقق من الدقة', '📝 Evaluation Steps & Precision')}</strong>
            <div id="mm-b-steps" class="mm-steps-box">${_lastStepsHtml || T('أدخل أي عملية واضغط = لعرض الخطوات والكسور المكافئة.', 'Enter any expression and press = to inspect steps.')}</div>

            <div class="mm-unit-box">
              <strong style="font-size:0.8rem;color:var(--mm-accent2);">🔄 ${T('محول الوحدات السريع', 'Quick Unit Converter')}</strong>
              <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                <select id="mm-u-cat" class="mm-sel" style="flex:1;min-width:90px;">
                  ${Object.entries(UNIT_SYSTEMS).map(([id, m]) => `<option value="${id}" ${_unitCat === id ? 'selected' : ''}>${_lang === 'en' ? m.labelEn : m.labelAr}</option>`).join('')}
                </select>
                <input id="mm-u-val" type="number" step="any" class="mm-inp" style="width:82px;" value="${esc(_unitVal)}" />
                <select id="mm-u-from" class="mm-sel" style="width:72px;">${uOpts.map((u) => `<option value="${u}" ${_unitFrom === u ? 'selected' : ''}>${u}</option>`).join('')}</select>
                <span>→</span>
                <select id="mm-u-to" class="mm-sel" style="width:72px;">${uOpts.map((u) => `<option value="${u}" ${_unitTo === u ? 'selected' : ''}>${u}</option>`).join('')}</select>
                <strong id="mm-u-res" style="color:var(--mm-accent);font-size:0.95rem;">${esc(convertUnitValue(_unitCat, _unitVal, _unitFrom, _unitTo))} ${esc(_unitTo)}</strong>
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px;">
              <strong>🕒 ${T('سجل العمليات السابق', 'History')} (${_history.length})</strong>
              <button type="button" class="mm-btn" id="mm-clear-hist">${T('مسح السجل', 'Clear')}</button>
            </div>
            <div class="mm-table-wrap" id="mm-b-hist-list" style="max-height:140px;padding:6px;display:grid;gap:4px;">
              ${_history.slice(0, 12).map((h, i) => `
                <button type="button" class="mm-btn" data-mm-hist="${i}" style="text-align:right;display:flex;justify-content:space-between;">
                  <span dir="ltr">${esc(h.input)}</span><strong>${esc(h.result)}</strong>
                </button>
              `).join('') || `<span style="color:var(--mm-muted);font-size:0.82rem;">${T('لا يوجد سجل بعد', 'No history yet')}</span>`}
            </div>
          </div>
        </div>
      `;

      const inp = body.querySelector('#mm-b-inp');
      const refreshLive = (rawStr) => {
        body.querySelector('#mm-b-expr').textContent = rawStr;
        const q = evaluateQuick(rawStr, _angleUnit, _basicFracMode);
        const liveEl = body.querySelector('#mm-b-live');
        if (liveEl) {
          liveEl.textContent = q.ok ? `≈ ${q.display}` : '';
        }
        _basicLivePreview = q.ok ? `≈ ${q.display}` : '';
      };

      const runBasic = () => {
        const res = evaluateBasicExpression(inp.value);
        if (!res.ok) {
          body.querySelector('#mm-b-steps').innerHTML = `<span style="color:#dc2626;font-weight:800;">${esc(res.error)}</span>`;
          return;
        }
        _basicExpr = inp.value;
        _basicDisplay = res.display;
        _lastResultText = res.display;
        _lastStepsHtml = res.steps.join('<br/>');
        _basicLivePreview = res.exactText && !_basicFracMode ? `${T('كسر:', 'Frac:')} ${res.exactText}` : '';
        body.querySelector('#mm-b-expr').textContent = _basicExpr;
        body.querySelector('#mm-b-res').textContent = _basicDisplay;
        body.querySelector('#mm-b-live').textContent = _basicLivePreview;
        body.querySelector('#mm-b-steps').innerHTML = _lastStepsHtml;
        const bLine = formatBasesLine(Number(_basicDisplay));
        const bEl = body.querySelector('#mm-b-bases');
        if (bEl) bEl.textContent = bLine || T('أدخل عدداً صحيحاً لعرض التحويل الفوري (HEX / OCT / BIN)', 'Enter an integer to preview HEX / OCT / BIN bases');
        saveHistoryItem('Basic', _basicExpr, _basicDisplay);
      };

      inp.oninput = () => { _basicExpr = inp.value; refreshLive(inp.value); };
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); runBasic(); } };
      body.querySelectorAll('[data-mm-k]').forEach((b) => {
        b.onclick = () => {
          const k = b.getAttribute('data-mm-k');
          if (k === 'SHIFT') { _shiftMode = !_shiftMode; renderWorkspace(); return; }
          if (k === 'C') { inp.value = ''; _basicExpr = ''; _basicDisplay = '0'; _basicLivePreview = ''; body.querySelector('#mm-b-res').textContent = '0'; refreshLive(''); return; }
          else if (k === '⌫') { inp.value = inp.value.slice(0, -1); _basicExpr = inp.value; }
          else if (k === 'frac') { _basicFracMode = !_basicFracMode; runBasic(); return; }
          else if (k === 'ANS') { inp.value += String(_lastResultText || ''); }
          else if (k === '=') { runBasic(); return; }
          else { inp.value += k; _basicExpr = inp.value; }
          refreshLive(inp.value);
        };
      });
      const updateUnit = () => {
        _unitVal = Number(body.querySelector('#mm-u-val').value) || 0;
        _unitFrom = body.querySelector('#mm-u-from').value;
        _unitTo = body.querySelector('#mm-u-to').value;
        body.querySelector('#mm-u-res').textContent = `${convertUnitValue(_unitCat, _unitVal, _unitFrom, _unitTo)} ${_unitTo}`;
      };
      body.querySelector('#mm-u-cat').onchange = (e) => { _unitCat = e.target.value; renderWorkspace(); };
      body.querySelector('#mm-u-val').oninput = updateUnit;
      body.querySelector('#mm-u-from').onchange = updateUnit;
      body.querySelector('#mm-u-to').onchange = updateUnit;
      body.querySelector('#mm-clear-hist').onclick = () => { _history = []; saveHistoryItem(); renderWorkspace(); };
      body.querySelectorAll('[data-mm-hist]').forEach((hb) => {
        hb.onclick = () => {
          const h = _history[Number(hb.getAttribute('data-mm-hist'))];
          if (h) { inp.value = h.input; runBasic(); }
        };
      });
      return;
    }

    if (_activeTab === 'cas') {
      body.innerHTML = `
        <div class="mm-panel-box">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">
            <div>
              <label style="font-weight:800;font-size:0.82rem;">${T('نوع العملية الرمزية:', 'CAS Operation:')}</label>
              <select id="mm-cas-mode" class="mm-sel">
                <option value="solve">${T('حل معادلة (خطية/تربيعية/كثيرة حدود)', 'Solve Equation')}</option>
                <option value="system">${T('حل نظام معادلات (2x2 / 3x3)', 'Solve System of Equations')}</option>
                <option value="diff">${T('الاشتقاق التفاضلي d/dx', 'Symbolic Derivative')}</option>
                <option value="integrate">${T('التكامل المحدد وغير المحدد ∫', 'Indefinite & Definite Integral')}</option>
                <option value="limit">${T('النهايات lim(x→c)', 'Limits')}</option>
                <option value="sequence">${T('المتتاليات والمتسلسلات ∑', 'Sequences & Series')}</option>
                <option value="matrix">${T('المصفوفات (محدد / معكوس / ضرب)', 'Matrices (det / inv / mul)')}</option>
                <option value="vector_complex">${T('المتجهات والأعداد المركبة', 'Vectors & Complex Numbers')}</option>
              </select>
            </div>
            <div>
              <label id="mm-cas-lbl-a" style="font-weight:800;font-size:0.82rem;">${T('التعبير / المعادلة:', 'Expression / Equation:')}</label>
              <input id="mm-cas-a" type="text" dir="ltr" class="mm-inp" value="x^2 - 5*x + 6 = 0" />
            </div>
            <div>
              <label id="mm-cas-lbl-b" style="font-weight:800;font-size:0.82rem;">${T('المتغير / المصفوفة B:', 'Variable / Matrix B:')}</label>
              <input id="mm-cas-b" type="text" dir="ltr" class="mm-inp" value="x" />
            </div>
            <div>
              <label id="mm-cas-lbl-c" style="font-weight:800;font-size:0.82rem;">${T('حدود التكامل [a,b] / نقطة:', 'Bounds [a,b] / Point:')}</label>
              <input id="mm-cas-c" type="text" dir="ltr" class="mm-inp" placeholder="0, 2" />
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <button type="button" id="mm-cas-run" class="mm-btn mm-btn--primary">⚡ ${T('تنفيذ والتحقق', 'Solve & Verify')}</button>
            <button type="button" class="mm-btn" data-cas-ex="solve|x^2 - 5*x + 6 = 0|x|">${T('تربيعية', 'Quadratic')}</button>
            <button type="button" class="mm-btn" data-cas-ex="system|2*x + y = 7; x - y = 2||">${T('نظام 2×2', '2×2 System')}</button>
            <button type="button" class="mm-btn" data-cas-ex="integrate|3*x^2 + 2*x|x|0, 2">${T('تكامل [0,2]', 'Integral [0,2]')}</button>
            <button type="button" class="mm-btn" data-cas-ex="matrix|[[2,1],[1,3]]|[[1,0],[2,1]]|">${T('مصفوفة', 'Matrix')}</button>
          </div>
          <div id="mm-cas-out" class="mm-steps-box">${T('اضغط تنفيذ لحساب النتيجة الرمزية والتحقق منها تلقائياً.', 'Click Solve & Verify for exact CAS output and residual check.')}</div>
        </div>
      `;
      const runCas = () => {
        const res = runCasOperation(
          body.querySelector('#mm-cas-mode').value,
          body.querySelector('#mm-cas-a').value,
          body.querySelector('#mm-cas-b').value,
          body.querySelector('#mm-cas-c').value
        );
        body.querySelector('#mm-cas-out').innerHTML = res.html;
        if (res.ok && res.summary) {
          _lastResultText = res.summary;
          _lastStepsHtml = res.html;
          saveHistoryItem('CAS', body.querySelector('#mm-cas-a').value, res.summary);
        }
      };
      body.querySelector('#mm-cas-run').onclick = runCas;
      body.querySelectorAll('[data-cas-ex]').forEach((btn) => {
        btn.onclick = () => {
          const [md, a, b, c] = btn.getAttribute('data-cas-ex').split('|');
          body.querySelector('#mm-cas-mode').value = md;
          body.querySelector('#mm-cas-a').value = a;
          body.querySelector('#mm-cas-b').value = b;
          body.querySelector('#mm-cas-c').value = c;
          runCas();
        };
      });
      runCas();
      return;
    }

    if (_activeTab === 'geometry') {
      body.innerHTML = `
        <div class="mm-grid-2">
          <div class="mm-panel-box">
            <label style="font-weight:800;font-size:0.84rem;">${T('اختر الشكل أو المسألة الهندسية:', 'Select Shape / Geometric Model:')}</label>
            <select id="mm-geo-kind" class="mm-sel">
              <option value="sphere">${T('مجسم 3D: الكرة (Sphere)', '3D Solid: Sphere')}</option>
              <option value="cylinder">${T('مجسم 3D: الأسطوانة (Cylinder)', '3D Solid: Cylinder')}</option>
              <option value="cone">${T('مجسم 3D: المخروط (Cone)', '3D Solid: Cone')}</option>
              <option value="cube">${T('مجسم 3D: المكعب (Cube)', '3D Solid: Cube')}</option>
              <option value="pyramid">${T('مجسم 3D: الهرم (Pyramid)', '3D Solid: Pyramid')}</option>
              <option value="triangle_sss">${T('مثلث: قانون جيب التمام والجيب (أضلاع a, b, c)', 'Triangle: Law of Cosines & Sines (a, b, c)')}</option>
              <option value="circle">${T('هندسة مستوية: الدائرة (نصف القطر r)', '2D Circle (radius r)')}</option>
              <option value="analytic">${T('هندسة تحليلية: نقطتان (x1,y1) و (x2,y2)', 'Analytic Geometry: Two Points')}</option>
            </select>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              <div><label style="font-size:0.76rem;font-weight:800;">a / r / x1</label><input id="mm-g-p1" type="number" step="any" class="mm-inp" value="5" /></div>
              <div><label style="font-size:0.76rem;font-weight:800;">b / h / y1</label><input id="mm-g-p2" type="number" step="any" class="mm-inp" value="8" /></div>
              <div><label style="font-size:0.76rem;font-weight:800;">c / x2,y2</label><input id="mm-g-p3" type="text" class="mm-inp" value="7" /></div>
            </div>
            <button type="button" id="mm-geo-calc" class="mm-btn mm-btn--primary">📐 ${T('احسب وارسم', 'Calculate & Visualize')}</button>
            <div id="mm-geo-out" class="mm-steps-box"></div>
          </div>
          <div class="mm-panel-box">
            <strong>🧊 ${T('معاينة هندسية ثلاثية الأبعاد تفاعلية', 'Interactive 3D / 2D Geometry Viewer')}</strong>
            <canvas id="mm-geo-3d-canvas" class="mm-graph-canvas" style="height:240px;"></canvas>
            <svg id="mm-geo-2d-svg" viewBox="0 0 320 120" style="width:100%;height:110px;border:1.5px solid var(--mm-border);border-radius:12px;background:#fff;"></svg>
          </div>
        </div>
      `;
      const computeGeo = () => {
        const k = body.querySelector('#mm-geo-kind').value;
        const p1 = Number(body.querySelector('#mm-g-p1').value) || 5;
        const p2 = Number(body.querySelector('#mm-g-p2').value) || 8;
        const p3Raw = String(body.querySelector('#mm-g-p3').value || '7');
        const p3 = Number(p3Raw) || 7;
        const svg = body.querySelector('#mm-geo-2d-svg');
        let html = '';
        if (k === 'sphere') {
          const vol = (4 / 3) * Math.PI * Math.pow(p1, 3);
          const area = 4 * Math.PI * p1 * p1;
          html = `<div><strong>V = (4/3)πr³ =</strong> ${fmtNum(vol)} | <strong>SA = 4πr² =</strong> ${fmtNum(area)}</div>`;
          _lastResultText = `V=${fmtNum(vol)}, SA=${fmtNum(area)}`;
          svg.innerHTML = `<circle cx="160" cy="60" r="45" fill="#fce7f3" stroke="#ec4899" stroke-width="3"/><line x1="160" y1="60" x2="205" y2="60" stroke="#0284c7" stroke-width="2.5"/><text x="182" y="53" font-size="13" font-weight="bold">r=${p1}</text>`;
          renderGeometrySolid3D('sphere');
        } else if (k === 'cylinder') {
          const vol = Math.PI * p1 * p1 * p2;
          const area = 2 * Math.PI * p1 * (p1 + p2);
          html = `<div><strong>V = πr²h =</strong> ${fmtNum(vol)} | <strong>SA = 2πr(r+h) =</strong> ${fmtNum(area)}</div>`;
          _lastResultText = `V=${fmtNum(vol)}, SA=${fmtNum(area)}`;
          renderGeometrySolid3D('cylinder');
        } else if (k === 'cone') {
          const slant = Math.hypot(p1, p2);
          const vol = (1 / 3) * Math.PI * p1 * p1 * p2;
          const area = Math.PI * p1 * (p1 + slant);
          html = `<div><strong>V = ⅓πr²h =</strong> ${fmtNum(vol)} | <strong>SA = πr(r+l) =</strong> ${fmtNum(area)} (l=${fmtNum(slant)})</div>`;
          _lastResultText = `V=${fmtNum(vol)}, SA=${fmtNum(area)}`;
          renderGeometrySolid3D('cone');
        } else if (k === 'cube') {
          const vol = Math.pow(p1, 3);
          const area = 6 * p1 * p1;
          html = `<div><strong>V = a³ =</strong> ${fmtNum(vol)} | <strong>SA = 6a² =</strong> ${fmtNum(area)}</div>`;
          _lastResultText = `V=${fmtNum(vol)}, SA=${fmtNum(area)}`;
          renderGeometrySolid3D('cube');
        } else if (k === 'pyramid') {
          const vol = (1 / 3) * p1 * p1 * p2;
          const slant = Math.hypot(p1 / 2, p2);
          const area = p1 * p1 + 2 * p1 * slant;
          html = `<div><strong>V = ⅓a²h =</strong> ${fmtNum(vol)} | <strong>SA =</strong> ${fmtNum(area)}</div>`;
          _lastResultText = `V=${fmtNum(vol)}, SA=${fmtNum(area)}`;
          renderGeometrySolid3D('pyramid');
        } else if (k === 'triangle_sss') {
          if (p1 + p2 <= p3 || p1 + p3 <= p2 || p2 + p3 <= p1) {
            html = `<span style="color:#dc2626;font-weight:800;">⚠️ ${T('الأضلاع لا تشكل مثلثاً صحيحاً', 'Sides violate triangle inequality')}</span>`;
          } else {
            const s = (p1 + p2 + p3) / 2;
            const area = Math.sqrt(s * (s - p1) * (s - p2) * (s - p3));
            const A = Math.acos((p2 * p2 + p3 * p3 - p1 * p1) / (2 * p2 * p3)) * (180 / Math.PI);
            const B = Math.acos((p1 * p1 + p3 * p3 - p2 * p2) / (2 * p1 * p3)) * (180 / Math.PI);
            const C = 180 - A - B;
            html = `<div><strong>${T('المساحة (هيرون):', 'Area (Heron):')}</strong> ${fmtNum(area)} | <strong>${T('المحيط:', 'Perimeter:')}</strong> ${fmtNum(p1 + p2 + p3)}</div><div><strong>${T('الزوايا:', 'Angles:')}</strong> A=${fmtNum(A)}° · B=${fmtNum(B)}° · C=${fmtNum(C)}° <span class="mm-badge-exact">✓ ∑=${fmtNum(A + B + C)}°</span></div>`;
            svg.innerHTML = `<polygon points="50,100 270,100 135,20" fill="#fce7f3" stroke="#ec4899" stroke-width="3"/><text x="155" y="114" font-size="12">c=${p3}</text><text x="72" y="55" font-size="12">b=${p2}</text><text x="210" y="55" font-size="12">a=${p1}</text>`;
            _lastResultText = `Area=${fmtNum(area)}, A=${fmtNum(A)}°, B=${fmtNum(B)}°, C=${fmtNum(C)}°`;
          }
        } else if (k === 'circle') {
          const area = Math.PI * p1 * p1;
          const circ = 2 * Math.PI * p1;
          html = `<div><strong>Area = πr² =</strong> ${fmtNum(area)} | <strong>C = 2πr =</strong> ${fmtNum(circ)}</div>`;
          svg.innerHTML = `<circle cx="160" cy="60" r="46" fill="#e0f2fe" stroke="#0284c7" stroke-width="3"/><line x1="160" y1="60" x2="206" y2="60" stroke="#ec4899" stroke-width="2.5"/><text x="175" y="53" font-size="13">r=${p1}</text>`;
          _lastResultText = `Area=${fmtNum(area)}, C=${fmtNum(circ)}`;
        } else {
          const [x2, y2] = p3Raw.split(',').map((n) => Number(n) || 0);
          const d = Math.hypot(x2 - p1, y2 - p2);
          const mx = (p1 + x2) / 2, my = (p2 + y2) / 2;
          const slope = Math.abs(x2 - p1) < 1e-10 ? Infinity : (y2 - p2) / (x2 - p1);
          html = `<div><strong>${T('المسافة d:', 'Distance d:')}</strong> ${fmtNum(d)} | <strong>${T('المنتصف:', 'Midpoint:')}</strong> (${fmtNum(mx)}, ${fmtNum(my)})</div><div><strong>${T('الميل m:', 'Slope m:')}</strong> ${Number.isFinite(slope) ? fmtNum(slope) : '∞'}</div>`;
          _lastResultText = `d=${fmtNum(d)}, M=(${fmtNum(mx)},${fmtNum(my)})`;
        }
        body.querySelector('#mm-geo-out').innerHTML = html;
      };
      body.querySelector('#mm-geo-calc').onclick = computeGeo;
      body.querySelector('#mm-geo-kind').onchange = computeGeo;
      computeGeo();
      return;
    }

    if (_activeTab === 'stats') {
      body.innerHTML = `
        <div class="mm-grid-2">
          <div class="mm-panel-box">
            <label style="font-weight:800;font-size:0.84rem;">${T('بيانات X (مفصولة بفواصل):', 'Data X (comma-separated):')}</label>
            <input id="mm-st-x" type="text" dir="ltr" class="mm-inp" value="10, 12, 15, 18, 18, 22, 26" />
            <label style="font-weight:800;font-size:0.84rem;">${T('بيانات Y للانحدار (اختياري):', 'Data Y for Regression (optional):')}</label>
            <input id="mm-st-y" type="text" dir="ltr" class="mm-inp" value="20, 24, 29, 34, 36, 42, 50" />
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
              <div><label style="font-size:0.75rem;font-weight:800;">n</label><input id="mm-st-n" type="number" class="mm-inp" value="10" /></div>
              <div><label style="font-size:0.75rem;font-weight:800;">k (r)</label><input id="mm-st-k" type="number" class="mm-inp" value="3" /></div>
              <div><label style="font-size:0.75rem;font-weight:800;">p (0..1)</label><input id="mm-st-p" type="number" step="0.05" class="mm-inp" value="0.5" /></div>
            </div>
            <button type="button" id="mm-st-run" class="mm-btn mm-btn--primary">📊 ${T('تحليل البيانات والاحتمالات', 'Analyze Data & Probability')}</button>
            <div id="mm-st-out" class="mm-steps-box"></div>
          </div>
          <div class="mm-panel-box">
            <strong>📉 ${T('الرسم الإحصائي والانحدار', 'Histogram / Regression Chart')}</strong>
            <canvas id="mm-st-canvas" class="mm-graph-canvas" style="height:290px;"></canvas>
          </div>
        </div>
      `;
      const runStats = () => {
        const m = global.math;
        const xs = String(body.querySelector('#mm-st-x').value || '').split(/[,\s]+/).map(Number).filter(Number.isFinite);
        const ys = String(body.querySelector('#mm-st-y').value || '').split(/[,\s]+/).map(Number).filter(Number.isFinite);
        if (!xs.length) return;
        const mean = m.mean(xs);
        const median = m.median(xs);
        const modeArr = m.mode(xs);
        const stdSample = xs.length > 1 ? m.std(xs) : 0;
        const varSample = xs.length > 1 ? m.variance(xs) : 0;

        // Combinatorics + Binomial
        const nn = Math.max(0, Math.min(100, Math.round(Number(body.querySelector('#mm-st-n').value) || 0)));
        const kk = Math.max(0, Math.min(nn, Math.round(Number(body.querySelector('#mm-st-k').value) || 0)));
        const pp = Math.max(0, Math.min(1, Number(body.querySelector('#mm-st-p').value) || 0.5));
        const nCr = m.combinations(nn, kk);
        const nPr = m.permutations(nn, kk);
        const binomP = Number(nCr) * Math.pow(pp, kk) * Math.pow(1 - pp, nn - kk);

        let regHtml = '';
        let regSlope = 0, regInt = 0, hasReg = false;
        if (ys.length === xs.length && xs.length >= 2) {
          hasReg = true;
          const my = m.mean(ys);
          let num = 0, den = 0;
          for (let i = 0; i < xs.length; i++) { num += (xs[i] - mean) * (ys[i] - my); den += (xs[i] - mean) ** 2; }
          regSlope = den ? num / den : 0;
          regInt = my - regSlope * mean;
          regHtml = `<div><strong>${T('معادلة الانحدار الخطي:', 'Linear Regression:')}</strong> y = ${fmtNum(regSlope)}x + ${fmtNum(regInt)}</div>`;
        }

        const outHtml = `
          <div><strong>N=${xs.length}</strong> | <strong>Mean x̄ =</strong> ${fmtNum(mean)} | <strong>Median =</strong> ${fmtNum(median)}</div>
          <div><strong>Mode =</strong> ${esc(Array.isArray(modeArr) ? modeArr.join(', ') : modeArr)} | <strong>σ² =</strong> ${fmtNum(varSample)} | <strong>σ =</strong> ${fmtNum(stdSample)}</div>
          ${regHtml}
          <div><strong>C(${nn},${kk}) =</strong> ${nCr} | <strong>P(${nn},${kk}) =</strong> ${nPr} | <strong>Binom P(X=${kk}) =</strong> ${fmtNum(binomP)}</div>
        `;
        body.querySelector('#mm-st-out').innerHTML = outHtml;
        _lastResultText = `Mean=${fmtNum(mean)}, Median=${fmtNum(median)}, SD=${fmtNum(stdSample)}`;

        const cv = body.querySelector('#mm-st-canvas');
        const ctx = cv.getContext('2d');
        const W = cv.width = Math.max(280, cv.clientWidth || 440);
        const H = cv.height = 290;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
        if (hasReg) {
          const minX = Math.min(...xs), maxX = Math.max(...xs);
          const minY = Math.min(...ys), maxY = Math.max(...ys);
          const px = (x) => 36 + ((x - minX) / Math.max(1e-6, maxX - minX)) * (W - 60);
          const py = (y) => H - 30 - ((y - minY) / Math.max(1e-6, maxY - minY)) * (H - 55);
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(px(minX), py(regSlope * minX + regInt));
          ctx.lineTo(px(maxX), py(regSlope * maxX + regInt));
          ctx.stroke();
          ctx.fillStyle = '#ec4899';
          xs.forEach((xv, i) => { ctx.beginPath(); ctx.arc(px(xv), py(ys[i]), 5, 0, Math.PI * 2); ctx.fill(); });
        } else {
          const maxV = Math.max(...xs, 1);
          const bw = Math.max(12, (W - 40) / xs.length - 6);
          xs.forEach((xv, i) => {
            const bh = (xv / maxV) * (H - 45);
            ctx.fillStyle = i % 2 ? '#0ea5e9' : '#ec4899';
            ctx.fillRect(24 + i * (bw + 6), H - 24 - bh, bw, bh);
          });
        }
      };
      body.querySelector('#mm-st-run').onclick = runStats;
      runStats();
      return;
    }

    if (_activeTab === 'graph') {
      body.innerHTML = `
        <div class="mm-grid-2">
          <div class="mm-panel-box">
            <label style="font-weight:800;font-size:0.84rem;">${T('الدوال 2D (افصل بينها بـ ; لرسم أكثر من دالة):', '2D Functions (separate by ;):')}</label>
            <input id="mm-g-fns" type="text" dir="ltr" class="mm-inp" value="${esc(_g2.fnsText)}" />
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <button type="button" id="mm-g-plot" class="mm-btn mm-btn--primary">📈 ${T('ارسم 2D', 'Plot 2D')}</button>
              <button type="button" id="mm-g-zin" class="mm-btn">➕</button>
              <button type="button" id="mm-g-zout" class="mm-btn">➖</button>
              <button type="button" id="mm-g-reset" class="mm-btn">⟲</button>
            </div>
            <canvas id="mm-graph-canvas" class="mm-graph-canvas"></canvas>
            <div id="mm-graph-insights" style="font-size:0.82rem;font-weight:800;color:var(--mm-accent2);"></div>
          </div>

          <div class="mm-panel-box">
            <strong>📋 ${T('جدول القيم', 'Table of Values')}</strong>
            <div class="mm-table-wrap">
              <table class="mm-table"><thead><tr><th>x</th><th>f₁</th><th>f₂</th><th>f₃</th></tr></thead><tbody id="mm-graph-table-body"></tbody></table>
            </div>
            <strong style="margin-top:6px;">🌐 ${T('رسم ثلاثي الأبعاد z = f(x, y)', '3D Surface Plot z = f(x, y)')}</strong>
            <div style="display:flex;gap:6px;">
              <input id="mm-g-3d-expr" type="text" dir="ltr" class="mm-inp" value="sin(x) * cos(y)" />
              <button type="button" id="mm-g-3d-btn" class="mm-btn mm-btn--sky">3D</button>
            </div>
            <canvas id="mm-3d-surface-canvas" class="mm-graph-canvas" style="height:200px;"></canvas>
          </div>
        </div>
      `;
      const cv = body.querySelector('#mm-graph-canvas');
      const applyFns = () => {
        _g2.fnsText = body.querySelector('#mm-g-fns').value;
        render2DGraphAndTable();
      };
      body.querySelector('#mm-g-plot').onclick = applyFns;
      body.querySelector('#mm-g-zin').onclick = () => {
        const cx = (_g2.xMin + _g2.xMax) / 2, cy = (_g2.yMin + _g2.yMax) / 2;
        const dx = (_g2.xMax - _g2.xMin) * 0.36, dy = (_g2.yMax - _g2.yMin) * 0.36;
        _g2.xMin = cx - dx; _g2.xMax = cx + dx; _g2.yMin = cy - dy; _g2.yMax = cy + dy;
        render2DGraphAndTable();
      };
      body.querySelector('#mm-g-zout').onclick = () => {
        const cx = (_g2.xMin + _g2.xMax) / 2, cy = (_g2.yMin + _g2.yMax) / 2;
        const dx = (_g2.xMax - _g2.xMin) * 0.72, dy = (_g2.yMax - _g2.yMin) * 0.72;
        _g2.xMin = cx - dx; _g2.xMax = cx + dx; _g2.yMin = cy - dy; _g2.yMax = cy + dy;
        render2DGraphAndTable();
      };
      body.querySelector('#mm-g-reset').onclick = () => {
        _g2.xMin = -10; _g2.xMax = 10; _g2.yMin = -6; _g2.yMax = 6;
        render2DGraphAndTable();
      };
      cv.onpointerdown = (e) => { _g2.dragging = true; _g2.lastPx = e.clientX; _g2.lastPy = e.clientY; };
      cv.onpointerup = () => { _g2.dragging = false; };
      cv.onpointerleave = () => { _g2.dragging = false; _g2.hoverScreenX = null; render2DGraphAndTable(); };
      cv.onpointermove = (e) => {
        const rect = cv.getBoundingClientRect();
        _g2.hoverScreenX = e.clientX - rect.left;
        if (_g2.dragging) {
          const dxMath = -((e.clientX - _g2.lastPx) / Math.max(1, rect.width)) * (_g2.xMax - _g2.xMin);
          const dyMath = ((e.clientY - _g2.lastPy) / Math.max(1, rect.height)) * (_g2.yMax - _g2.yMin);
          _g2.xMin += dxMath; _g2.xMax += dxMath; _g2.yMin += dyMath; _g2.yMax += dyMath;
          _g2.lastPx = e.clientX; _g2.lastPy = e.clientY;
        }
        render2DGraphAndTable();
      };
      body.querySelector('#mm-g-3d-btn').onclick = () => render3DSurfaceMesh(body.querySelector('#mm-g-3d-expr').value);
      render2DGraphAndTable();
      render3DSurfaceMesh('sin(x) * cos(y)');
      return;
    }

    if (_activeTab === 'ai') {
      body.innerHTML = `
        <div class="mm-panel-box">
          <strong style="font-size:1rem;color:var(--mm-accent);">🤖 ${T('المساعد الرياضي الذكي ومكتشف الأخطاء', 'Smart Step-by-Step Math Assistant & Error Checker')}</strong>
          <textarea id="mm-ai-inp" rows="3" class="mm-textarea" placeholder="${T('اكتب مسألة أو معادلة أو محاولة للتحقق منها، مثل: حل 2x^2 - 8x + 6 = 0 أو 2x + 4 = 10 -> x = 4', 'Enter problem, equation, or student attempt (e.g. 2x + 4 = 10 -> x = 4)')}">x^2 - 7*x + 12 = 0</textarea>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" id="mm-ai-run" class="mm-btn mm-btn--primary">✨ ${T('حل واشرح الخطوات', 'Solve & Explain')}</button>
            <button type="button" class="mm-btn" data-ai-ex="مشتقة x^3 + 4*x^2">${T('مثال اشتقاق', 'Derivative Ex')}</button>
            <button type="button" class="mm-btn" data-ai-ex="تكامل 3*x^2 + cos(x)">${T('مثال تكامل', 'Integral Ex')}</button>
            <button type="button" class="mm-btn" data-ai-ex="2*x + 4 = 10 -> x = 4">${T('اكتشاف خطأ طالب', 'Catch Mistake')}</button>
            <button type="button" class="mm-btn" data-ai-ex="مساحة دائرة نصف قطرها 7">${T('مسألة هندسية', 'Geometry Ex')}</button>
          </div>
          <div id="mm-ai-out" class="mm-steps-box"></div>
        </div>
      `;
      const runAi = () => {
        const res = runSmartAssistant(body.querySelector('#mm-ai-inp').value);
        const outEl = body.querySelector('#mm-ai-out');
        outEl.innerHTML = res.html;
        _lastStepsHtml = res.html;
        _lastResultText = (outEl.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80) || _lastResultText;
      };
      body.querySelector('#mm-ai-run').onclick = runAi;
      body.querySelectorAll('[data-ai-ex]').forEach((btn) => {
        btn.onclick = () => {
          body.querySelector('#mm-ai-inp').value = btn.getAttribute('data-ai-ex');
          runAi();
        };
      });
      runAi();
    }
  }

  async function open(tabId) {
    mountModal();
    const bd = document.getElementById('wb-math-master-backdrop');
    if (bd) bd.classList.remove('hidden');
    if (tabId) _activeTab = tabId;
    renderWorkspace();
    const loaded = await ensureMathLibraries();
    if (loaded) renderWorkspace();
  }

  function close() {
    if (_geo3dCleanup) { _geo3dCleanup(); _geo3dCleanup = null; }
    if (_surf3dCleanup) { _surf3dCleanup(); _surf3dCleanup = null; }
    document.getElementById('wb-math-master-backdrop')?.classList.add('hidden');
  }

  function isOpen() {
    const bd = document.getElementById('wb-math-master-backdrop');
    return Boolean(bd && !bd.classList.contains('hidden'));
  }

  global.WBMathMaster = {
    open,
    close,
    isOpen,
    ensureReady: ensureMathLibraries,
    evaluateQuick,
    stampResultCard,
    toggle(tabId) {
      if (isOpen()) close();
      else open(tabId);
    }
  };
})(window);
