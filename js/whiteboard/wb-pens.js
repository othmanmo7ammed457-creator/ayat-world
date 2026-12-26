/* ==========================================================================
   محرك الـ 14 قلماً والممحاة الحقيقية وأدوات الرسم على الكانفاس
   ========================================================================== */
(function (global) {
  'use strict';

  const PEN_CATALOG = [
    { id: 'normal', labelKey: 'penNormal', icon: '🖊️' },
    { id: 'thin', labelKey: 'penThin', icon: '✒️' },
    { id: 'thick', labelKey: 'penThick', icon: '🖍️' },
    { id: 'highlighter', labelKey: 'penHighlighter', icon: '🟡' },
    { id: 'transparent', labelKey: 'penTransparent', icon: '💧' },
    { id: 'crayon', labelKey: 'penCrayon', icon: '🎨' },
    { id: 'glitter', labelKey: 'penGlitter', icon: '✨' },
    { id: 'neon', labelKey: 'penNeon', icon: '💡' },
    { id: 'brush', labelKey: 'penBrush', icon: '🖌️' },
    { id: 'pencil', labelKey: 'penPencil', icon: '✏️' },
    { id: 'chalk', labelKey: 'penChalk', icon: '⬜' },
    { id: 'dashed', labelKey: 'penDashed', icon: '➖' },
    { id: 'freehand', labelKey: 'penFreehand', icon: '〰️' },
    { id: 'shape', labelKey: 'penShape', icon: '📐' }
  ];

  // مولد أرقام شبه عشوائي حتمي للمحافظة على ثبات الجليتر والطباشير أثناء إعادة الرسم
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#EC4899').replace('#', '');
    const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
    const n = parseInt(full, 16) || 0;
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function drawStar(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
    ctx.stroke();
  }

  function traceSmoothPath(ctx, pts) {
    if (!pts || !pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x + 0.2, pts[0].y + 0.2);
      return;
    }
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
      return;
    }
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  function renderFlatNibStroke(ctx, pts, baseWidth, color, alpha) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    const ang = -0.68;
    const dx = Math.cos(ang) * baseWidth * 0.55;
    const dy = Math.sin(ang) * baseWidth * 0.55;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(1, Math.ceil(dist / 2));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        ctx.beginPath();
        ctx.moveTo(x - dx, y - dy);
        ctx.lineTo(x + dx, y + dy);
        ctx.lineTo(x + dx + 1.8, y + dy + 1.8);
        ctx.lineTo(x - dx + 1.8, y - dy + 1.8);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function renderStroke(ctx, stroke) {
    if (!stroke) return;
    const segmentList = Array.isArray(stroke.segments) && stroke.segments.length
      ? stroke.segments
      : [stroke.points || []];

    if (!segmentList.length || !segmentList[0].length) return;

    const penType = stroke.penType || 'normal';
    const baseWidth = Math.max(1, Number(stroke.width) || 5);
    const alpha = Math.max(0.05, Math.min(1, Number(stroke.opacity) || 1));
    const color = stroke.color || '#EC4899';
    const tip = stroke.tipShape || 'round';
    const rng = mulberry32(stroke.seed || 1337);

    ctx.save();
    ctx.lineCap = tip === 'square' ? 'butt' : 'round';
    ctx.lineJoin = tip === 'square' ? 'miter' : 'round';

    if (penType === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = baseWidth * 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      segmentList.forEach((pts) => {
        traceSmoothPath(ctx, pts);
        ctx.stroke();
      });
      ctx.restore();
      return;
    }

    if (tip === 'flat' && (penType === 'brush' || penType === 'normal' || penType === 'freehand')) {
      segmentList.forEach((pts) => renderFlatNibStroke(ctx, pts, baseWidth, color, alpha));
      ctx.restore();
      return;
    }

    if (penType === 'highlighter') {
      ctx.globalAlpha = Math.min(alpha, 0.36);
      ctx.lineCap = 'square';
      ctx.lineWidth = Math.max(14, baseWidth * 2.5);
      ctx.strokeStyle = color;
      segmentList.forEach((pts) => { traceSmoothPath(ctx, pts); ctx.stroke(); });
      ctx.restore();
      return;
    }

    if (penType === 'transparent') {
      ctx.globalAlpha = Math.min(alpha, 0.30);
      ctx.lineWidth = baseWidth * 1.4;
      ctx.strokeStyle = color;
      segmentList.forEach((pts) => { traceSmoothPath(ctx, pts); ctx.stroke(); });
      ctx.restore();
      return;
    }

    if (penType === 'neon') {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = Math.max(12, baseWidth * 2.6);
      ctx.lineWidth = baseWidth * 1.45;
      segmentList.forEach((pts) => { traceSmoothPath(ctx, pts); ctx.stroke(); });
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = Math.max(1.5, baseWidth * 0.45);
      segmentList.forEach((pts) => { traceSmoothPath(ctx, pts); ctx.stroke(); });
      ctx.restore();
      return;
    }

    if (penType === 'glitter') {
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = color;
      ctx.lineWidth = baseWidth;
      segmentList.forEach((pts) => {
        traceSmoothPath(ctx, pts);
        ctx.stroke();
        for (let i = 0; i < pts.length; i += 2) {
          const pt = pts[i];
          const count = 2 + Math.floor(rng() * 2);
          for (let k = 0; k < count; k++) {
            const ox = (rng() - 0.5) * baseWidth * 2.4;
            const oy = (rng() - 0.5) * baseWidth * 2.4;
            const r = Math.max(1.3, rng() * (baseWidth * 0.35 + 1.5));
            ctx.fillStyle = k % 2 === 0 ? '#FFFFFF' : '#FDE68A';
            ctx.beginPath();
            ctx.arc(pt.x + ox, pt.y + oy, r * 0.55, 0, Math.PI * 2);
            ctx.fill();
            if (rng() > 0.65) {
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 1.2;
              drawStar(ctx, pt.x + ox, pt.y + oy, r * 1.5);
            }
          }
        }
      });
      ctx.restore();
      return;
    }

    if (penType === 'crayon' || penType === 'chalk') {
      const grain = penType === 'chalk' ? 10 : 7;
      const spread = penType === 'chalk' ? baseWidth * 1.4 : baseWidth * 0.9;
      ctx.fillStyle = penType === 'chalk' && color.toLowerCase() === '#ffffff' ? '#FFFDF9' : color;
      segmentList.forEach((pts) => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          const steps = Math.max(1, Math.ceil(d / 3));
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const cx = a.x + (b.x - a.x) * t;
            const cy = a.y + (b.y - a.y) * t;
            for (let g = 0; g < grain; g++) {
              ctx.globalAlpha = alpha * (0.22 + rng() * 0.55);
              const rx = cx + (rng() - 0.5) * spread;
              const ry = cy + (rng() - 0.5) * spread;
              ctx.fillRect(rx, ry, Math.max(1.4, baseWidth * 0.24), Math.max(1.4, baseWidth * 0.24));
            }
          }
        }
      });
      ctx.restore();
      return;
    }

    if (penType === 'pencil') {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * 0.72;
      ctx.lineWidth = Math.max(1.2, baseWidth * 0.45);
      segmentList.forEach((pts) => {
        traceSmoothPath(ctx, pts);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.28;
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const gx = pt.x + (rng() - 0.5) * 1.6;
          const gy = pt.y + (rng() - 0.5) * 1.6;
          if (idx === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
        });
        ctx.stroke();
      });
      ctx.restore();
      return;
    }

    if (penType === 'brush') {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * 0.92;
      segmentList.forEach((pts) => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          const factor = Math.max(0.45, Math.min(1.55, 1.35 - d / 42));
          ctx.lineWidth = baseWidth * factor;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      });
      ctx.restore();
      return;
    }

    if (penType === 'dashed') {
      ctx.setLineDash([Math.max(8, baseWidth * 2.2), Math.max(6, baseWidth * 1.5)]);
    }

    let finalW = baseWidth;
    if (penType === 'thin') finalW = Math.max(1.2, baseWidth * 0.36);
    if (penType === 'thick') finalW = Math.max(11, baseWidth * 2.1);

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = hexToRgba(color, 1);
    ctx.lineWidth = finalW;
    segmentList.forEach((pts) => {
      traceSmoothPath(ctx, pts);
      ctx.stroke();
    });
    ctx.restore();
  }

  global.WBPens = {
    PEN_CATALOG,
    renderStroke
  };
})(window);
