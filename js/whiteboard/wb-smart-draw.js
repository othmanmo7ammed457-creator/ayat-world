/* ==========================================================================
   محرك التعرف الذكي على الأشكال وتنعيم الخطوط والمنحنيات (Smart Draw)
   يحافظ على اتزان المنحنيات واتجاهها الأصلي بدون تشويه الكتابة اليدوية
   ========================================================================== */
(function (global) {
  'use strict';

  function dist(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  function polylineLength(pts) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
    return total;
  }

  function resample(pts, count) {
    if (!pts || pts.length < 2) return pts ? pts.slice() : [];
    const total = polylineLength(pts);
    if (total < 1e-4) return pts.slice();
    const step = total / (count - 1);
    const src = pts.map((p) => ({ x: p.x, y: p.y, p: p.p || 0.5 }));
    const out = [src[0]];
    let accum = 0;
    for (let i = 1; i < src.length; i++) {
      let a = src[i - 1];
      const b = src[i];
      let d = dist(a, b);
      while (accum + d >= step && out.length < count) {
        const t = (step - accum) / d;
        const nx = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), p: a.p + t * ((b.p || 0.5) - a.p) };
        out.push(nx);
        a = nx;
        d = dist(a, b);
        accum = 0;
      }
      accum += d;
    }
    while (out.length < count) out.push(src[src.length - 1]);
    return out;
  }

  function pointToLineDist(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return dist(p, a);
    return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / Math.sqrt(lenSq);
  }

  function rdp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    let maxD = 0;
    let idx = 0;
    const first = pts[0];
    const last = pts[pts.length - 1];
    for (let i = 1; i < pts.length - 1; i++) {
      const d = pointToLineDist(pts[i], first, last);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps) {
      const left = rdp(pts.slice(0, idx + 1), eps);
      const right = rdp(pts.slice(idx), eps);
      return left.slice(0, -1).concat(right);
    }
    return [first, last];
  }

  // تنعيم ناعم للكتابة اليدوية يحفظ الرؤوس الحادة والانكسارات (لا يفسد الحروف العربية)
  function smoothFreehandStroke(rawPts) {
    if (!rawPts || rawPts.length < 4) return rawPts ? rawPts.slice() : [];
    const pts = rawPts.map((p) => ({ x: p.x, y: p.y, p: p.p || 0.5 }));
    for (let pass = 0; pass < 2; pass++) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const c = pts[i + 1];
        const v1x = b.x - a.x, v1y = b.y - a.y;
        const v2x = c.x - b.x, v2y = c.y - b.y;
        const m1 = Math.hypot(v1x, v1y);
        const m2 = Math.hypot(v2x, v2y);
        let preserveCorner = false;
        if (m1 > 0.5 && m2 > 0.5) {
          const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
          const angleDeg = Math.acos(cos) * (180 / Math.PI);
          if (angleDeg > 42) preserveCorner = true;
        }
        if (preserveCorner) {
          next.push(b);
        } else {
          next.push({
            x: a.x * 0.22 + b.x * 0.56 + c.x * 0.22,
            y: a.y * 0.22 + b.y * 0.56 + c.y * 0.22,
            p: b.p
          });
        }
      }
      next.push(pts[pts.length - 1]);
      for (let k = 0; k < next.length; k++) pts[k] = next[k];
    }
    return pts;
  }

  function bboxOf(pts) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY, diag: Math.hypot(maxX - minX, maxY - minY) };
  }

  // استخراج زوايا حقيقية لمضلع مغلق
  function mergeCloseCorners(corners, minGap) {
    if (corners.length < 3) return corners;
    const merged = [corners[0]];
    for (let i = 1; i < corners.length; i++) {
      if (dist(corners[i], merged[merged.length - 1]) >= minGap) {
        merged.push(corners[i]);
      }
    }
    if (merged.length > 2 && dist(merged[0], merged[merged.length - 1]) < minGap) {
      merged.pop();
    }
    // إزالة النقاط شبه المستقيمة
    const clean = [];
    for (let i = 0; i < merged.length; i++) {
      const prev = merged[(i - 1 + merged.length) % merged.length];
      const cur = merged[i];
      const nxt = merged[(i + 1) % merged.length];
      const ax = cur.x - prev.x, ay = cur.y - prev.y;
      const bx = nxt.x - cur.x, by = nxt.y - cur.y;
      const ma = Math.hypot(ax, ay), mb = Math.hypot(bx, by);
      if (ma > 1 && mb > 1) {
        const cos = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (ma * mb)));
        if (Math.acos(cos) * (180 / Math.PI) > 22) clean.push(cur);
      }
    }
    return clean.length >= 3 ? clean : merged;
  }

  function sampleQuadratic(p0, p1, p2, steps) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      out.push({
        x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
        y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
        p: 0.6
      });
    }
    return out;
  }

  function buildArrowPoints(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    const wingLen = Math.max(16, Math.min(34, len * 0.22));
    const ang = Math.PI / 6;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const w1 = { x: end.x - wingLen * (ux * cos - uy * sin), y: end.y - wingLen * (ux * sin + uy * cos), p: 0.65 };
    const w2 = { x: end.x - wingLen * (ux * cos + uy * sin), y: end.y - wingLen * (-ux * sin + uy * cos), p: 0.65 };
    return {
      points: [start, end, w1, end, w2],
      segments: [[start, end], [w1, end, w2]]
    };
  }

  function analyzeAndRecognize(rawPts) {
    if (!rawPts || rawPts.length < 6) return null;
    const totalLen = polylineLength(rawPts);
    const box = bboxOf(rawPts);
    if (totalLen < 34 || box.diag < 26) return null;

    const first = rawPts[0];
    const last = rawPts[rawPts.length - 1];
    const closeDist = dist(first, last);
    const isClosed = closeDist <= Math.max(30, box.diag * 0.34);

    if (!isClosed) {
      // 1. فحص السهم: رجوع حاد في آخر المسار (> 100 درجة) مع جسم شبه مستقيم
      const splitIdx = Math.max(2, Math.floor(rawPts.length * 0.62));
      const headPts = rawPts.slice(splitIdx);
      const simpHead = rdp(headPts, box.diag * 0.05);
      if (simpHead.length >= 3 && simpHead.length <= 5) {
        // أقصى نقطة على امتداد خط البداية
        let tip = rawPts[splitIdx];
        let bestProj = -Infinity;
        const baseDx = simpHead[0].x - first.x;
        const baseDy = simpHead[0].y - first.y;
        const baseLen = Math.hypot(baseDx, baseDy);
        if (baseLen > 30) {
          const ux = baseDx / baseLen, uy = baseDy / baseLen;
          for (let i = splitIdx; i < rawPts.length; i++) {
            const pr = (rawPts[i].x - first.x) * ux + (rawPts[i].y - first.y) * uy;
            if (pr > bestProj) { bestProj = pr; tip = rawPts[i]; }
          }
          const tipIdx = rawPts.indexOf(tip);
          if (tipIdx > Math.floor(rawPts.length * 0.55) && tipIdx < rawPts.length - 2) {
            const shaftPts = rawPts.slice(0, tipIdx + 1);
            const shaftChord = dist(first, tip);
            let maxShaftDev = 0;
            for (const sp of shaftPts) {
              maxShaftDev = Math.max(maxShaftDev, pointToLineDist(sp, first, tip));
            }
            const foldBack = dist(tip, last);
            if (shaftChord > 36 && maxShaftDev / shaftChord < 0.12 && foldBack > 10 && foldBack < shaftChord * 0.48) {
              const arr = buildArrowPoints({ x: first.x, y: first.y, p: 0.65 }, { x: tip.x, y: tip.y, p: 0.65 });
              return { shapeKey: 'shapeArrow', type: 'arrow', points: arr.points, segments: arr.segments };
            }
          }
        }
      }

      // 2. فحص الخط المستقيم
      const chord = dist(first, last);
      if (chord > 28) {
        let maxDev = 0;
        for (const pt of rawPts) maxDev = Math.max(maxDev, pointToLineDist(pt, first, last));
        if (maxDev / chord < 0.08 && chord / totalLen > 0.90) {
          return {
            shapeKey: 'shapeLine',
            type: 'line',
            points: [{ x: first.x, y: first.y, p: 0.6 }, { x: last.x, y: last.y, p: 0.6 }]
          };
        }

        // 3. فحص القوس/المنحنى المتزن: الحفاظ على الانحناء الأصلي وتنعيم الجزء المعوج بالرياضيات
        const sampled = resample(rawPts, 42);
        const ux = (last.x - first.x) / chord;
        const uy = (last.y - first.y) / chord;
        const nx = -uy, ny = ux;
        let num = 0, den = 0;
        const us = [], vs = [];
        for (const p of sampled) {
          const rx = p.x - first.x;
          const ry = p.y - first.y;
          const u = (rx * ux + ry * uy) / chord;
          const v = rx * nx + ry * ny;
          us.push(u);
          vs.push(v);
          const phi = 4 * u * (1 - u);
          if (u >= -0.05 && u <= 1.05) {
            num += v * phi;
            den += phi * phi;
          }
        }
        if (den > 1e-4) {
          const h = num / den; // ارتفاع القوس الأمثل المتماثل
          if (Math.abs(h) >= 0.085 * chord && Math.abs(h) <= 1.65 * chord) {
            let sqErr = 0, sameSign = 0, nonZero = 0;
            for (let i = 0; i < sampled.length; i++) {
              const u = us[i];
              const pred = 4 * h * u * (1 - u);
              const err = vs[i] - pred;
              sqErr += err * err;
              if (Math.abs(vs[i]) > 3) {
                nonZero++;
                if (vs[i] * h > 0) sameSign++;
              }
            }
            const rms = Math.sqrt(sqErr / sampled.length);
            if (rms / box.diag < 0.095 && (nonZero === 0 || sameSign / nonZero > 0.76)) {
              const mid = { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 };
              // لبيزير تربيعي y(0.5) = 0.5 * ctrlY => ctrlOffset = 2 * h
              const ctrl = { x: mid.x + 2 * h * nx, y: mid.y + 2 * h * ny };
              return {
                shapeKey: 'shapeCurve',
                type: 'curve',
                points: sampleQuadratic({ x: first.x, y: first.y }, ctrl, { x: last.x, y: last.y }, 38)
              };
            }
          }
        }
      }
      return null;
    }

    // الأشكال المغلقة (دائرة / بيضاوي / مربع / مستطيل / مثلث)
    const loop = resample(rawPts, 48);
    let cx = 0, cy = 0;
    for (const p of loop) { cx += p.x; cy += p.y; }
    cx /= loop.length;
    cy /= loop.length;

    const rs = loop.map((p) => dist(p, { x: cx, y: cy }));
    const meanR = rs.reduce((a, b) => a + b, 0) / rs.length;
    const varR = rs.reduce((a, r) => a + (r - meanR) * (r - meanR), 0) / rs.length;
    const relStd = meanR > 1 ? Math.sqrt(varR) / meanR : 1;
    const aspect = Math.min(box.w, box.h) / Math.max(box.w, box.h, 1);

    if (relStd < 0.145) {
      const circlePts = [];
      const rx = aspect >= 0.80 ? (box.w + box.h) / 4 : box.w / 2;
      const ry = aspect >= 0.80 ? (box.w + box.h) / 4 : box.h / 2;
      const centerX = (box.minX + box.maxX) / 2;
      const centerY = (box.minY + box.maxY) / 2;
      for (let i = 0; i <= 56; i++) {
        const a = (i / 56) * Math.PI * 2;
        circlePts.push({ x: centerX + Math.cos(a) * rx, y: centerY + Math.sin(a) * ry, p: 0.6 });
      }
      return {
        shapeKey: aspect >= 0.80 ? 'shapeCircle' : 'shapeEllipse',
        type: aspect >= 0.80 ? 'circle' : 'ellipse',
        points: circlePts
      };
    }

    // اختبار الزوايا الهندسية بالمضلعات
    const closedInput = rawPts.concat([rawPts[0]]);
    const poly = rdp(closedInput, box.diag * 0.08);
    if (poly.length > 1) poly.pop();
    const corners = mergeCloseCorners(poly, Math.max(20, box.diag * 0.16));

    if (corners.length === 3) {
      const tri = [corners[0], corners[1], corners[2], corners[0]].map((c) => ({ x: c.x, y: c.y, p: 0.65 }));
      return { shapeKey: 'shapeTriangle', type: 'triangle', points: tri };
    }

    if (corners.length === 4) {
      // فحص إن كان قريباً من مستطيل/مربع متعامد المحاور
      let rightAngles = 0;
      for (let i = 0; i < 4; i++) {
        const a = corners[(i - 1 + 4) % 4];
        const b = corners[i];
        const c = corners[(i + 1) % 4];
        const ax = b.x - a.x, ay = b.y - a.y;
        const bx = c.x - b.x, by = c.y - b.y;
        const ma = Math.hypot(ax, ay), mb = Math.hypot(bx, by);
        if (ma > 1 && mb > 1) {
          const deg = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (ma * mb)))) * (180 / Math.PI);
          if (Math.abs(deg - 90) < 28) rightAngles++;
        }
      }
      if (rightAngles >= 3) {
        const isSquare = aspect >= 0.83;
        const rw = isSquare ? (box.w + box.h) / 2 : box.w;
        const rh = isSquare ? rw : box.h;
        const rcx = (box.minX + box.maxX) / 2;
        const rcy = (box.minY + box.maxY) / 2;
        const x0 = rcx - rw / 2, x1 = rcx + rw / 2, y0 = rcy - rh / 2, y1 = rcy + rh / 2;
        return {
          shapeKey: isSquare ? 'shapeSquare' : 'shapeRect',
          type: isSquare ? 'square' : 'rect',
          points: [
            { x: x0, y: y0, p: 0.65 },
            { x: x1, y: y0, p: 0.65 },
            { x: x1, y: y1, p: 0.65 },
            { x: x0, y: y1, p: 0.65 },
            { x: x0, y: y0, p: 0.65 }
          ]
        };
      }
    }

    return null;
  }

  global.WBSmartDraw = {
    smoothFreehandStroke,
    analyzeAndRecognize,
    polylineLength
  };
})(window);
