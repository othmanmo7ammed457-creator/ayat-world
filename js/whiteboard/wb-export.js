/* ==========================================================================
   تصدير محتوى السبورة اللانهائية كصورة PNG عالية الدقة أو ملف PDF متعدد الصفحات
   يحسب حدود المحتوى الفعلية تلقائياً لتصدير كافة العناصر في أي موضع دون قص
   ========================================================================== */
(function (global) {
  'use strict';

  function drawPageBackground(ctx, bgType, w, h) {
    if (bgType === 'pink') {
      ctx.fillStyle = '#FFF5FA';
      ctx.fillRect(0, 0, w, h);
    } else if (bgType === 'sky') {
      ctx.fillStyle = '#F0F9FF';
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }

    if (bgType === 'grid') {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.16)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    } else if (bgType === 'lined') {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 1.2;
      for (let y = 38; y < h; y += 38) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    } else if (bgType === 'dots') {
      ctx.fillStyle = 'rgba(236, 72, 153, 0.28)';
      for (let x = 13; x < w; x += 26) {
        for (let y = 13; y < h; y += 26) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
  }

  function loadImg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function computeWorldContentBox(page) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    (page.strokes || []).forEach((s) => {
      if (s.penType === 'eraser') return;
      const lists = Array.isArray(s.segments) && s.segments.length ? s.segments : [s.points || []];
      const pad = Math.max(12, (Number(s.width) || 6) * 2);
      lists.forEach((pts) => pts.forEach((pt) => {
        if (pt.x - pad < minX) minX = pt.x - pad;
        if (pt.y - pad < minY) minY = pt.y - pad;
        if (pt.x + pad > maxX) maxX = pt.x + pad;
        if (pt.y + pad > maxY) maxY = pt.y + pad;
      }));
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
      return { minX: 0, minY: 0, w: 1200, h: 800 };
    }
    const pad = 70;
    return {
      minX: minX - pad,
      minY: minY - pad,
      w: Math.max(600, maxX - minX + pad * 2),
      h: Math.max(400, maxY - minY + pad * 2)
    };
  }

  async function renderPageToCanvas(page, outW, outH) {
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d');

    drawPageBackground(ctx, page.bg || 'white', outW, outH);

    const box = computeWorldContentBox(page);
    const fitScale = Math.min(outW / box.w, outH / box.h);
    const dx = (outW - box.w * fitScale) / 2 - box.minX * fitScale;
    const dy = (outH - box.h * fitScale) / 2 - box.minY * fitScale;

    // 1. رسم طبقة الحبر اللانهائية على طبقة مؤقتة للحفاظ على عزل الممحاة عن الخلفية
    const inkCanvas = document.createElement('canvas');
    inkCanvas.width = outW;
    inkCanvas.height = outH;
    const inkCtx = inkCanvas.getContext('2d');
    inkCtx.setTransform(fitScale, 0, 0, fitScale, dx, dy);
    (page.strokes || []).forEach((st) => global.WBPens.renderStroke(inkCtx, st));
    ctx.drawImage(inkCanvas, 0, 0);

    // 2. رسم العناصر التفاعلية بنفس التحويل العالمي
    ctx.save();
    ctx.setTransform(fitScale, 0, 0, fitScale, dx, dy);
    for (const obj of (page.objects || [])) {
      ctx.save();
      const ox = obj.x || 0;
      const oy = obj.y || 0;
      const ow = obj.w || 180;
      const oh = obj.h || 180;
      ctx.translate(ox + ow / 2, oy + oh / 2);
      ctx.rotate(((obj.rot || 0) * Math.PI) / 180);
      ctx.translate(-ow / 2, -oh / 2);

      if (obj.kind === 'image' && obj.src) {
        const im = await loadImg(obj.src);
        if (im) ctx.drawImage(im, 0, 0, ow, oh);
      } else if (obj.kind === 'emoji') {
        ctx.font = `${Math.floor(Math.min(ow, oh) * 0.82)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(obj.emoji || '⭐', ow / 2, oh / 2);
      } else if (obj.kind === 'note') {
        ctx.fillStyle = obj.color || '#FF7FB4';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(0, 0, ow, oh, 24);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3B0726';
        ctx.font = 'bold 20px Cairo, sans-serif';
        ctx.textAlign = 'right';
        const lines = String(obj.text || '').split('\n');
        lines.slice(0, 5).forEach((ln, idx) => {
          ctx.fillText(ln, ow - 16, 48 + idx * 26);
        });
      } else if (obj.kind === 'shape' && global.WBObjects) {
        const svgStr = global.WBObjects.buildShapeSvg(obj.shapeType, ow, oh, obj.color || '#EC4899');
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const im = await loadImg(url);
        if (im) ctx.drawImage(im, 0, 0, ow, oh);
        URL.revokeObjectURL(url);
      }
      ctx.restore();
    }
    ctx.restore();

    return c;
  }

  function triggerDownload(blobOrUrl, fileName) {
    const a = document.createElement('a');
    const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (typeof blobOrUrl !== 'string') {
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
  }

  async function exportCurrentPagePng() {
    const page = global.WBStorage.getActivePage();
    const canvas = await renderPageToCanvas(page, 1600, 1067);
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(blob, `ayat-world-whiteboard-${page.title || 'page'}.png`);
    }, 'image/png');
  }

  function dataUrlToBytes(dataUrl) {
    const b64 = dataUrl.split(',')[1] || '';
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function strBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xFF;
    return out;
  }

  function concatByteArrays(chunks) {
    let total = 0;
    chunks.forEach((c) => { total += c.length; });
    const out = new Uint8Array(total);
    let offset = 0;
    chunks.forEach((c) => { out.set(c, offset); offset += c.length; });
    return out;
  }

  async function exportBoardPdf() {
    const st = global.WBStorage.getState();
    const pages = st.pages || [global.WBStorage.getActivePage()];
    const W = 1200, H = 800;
    const Wpt = 842, Hpt = 561;

    const pageImages = [];
    for (const pg of pages) {
      const cv = await renderPageToCanvas(pg, W, H);
      pageImages.push(dataUrlToBytes(cv.toDataURL('image/jpeg', 0.9)));
    }

    const parts = [];
    const offsets = [0];
    let byteCursor = 0;

    function pushBytes(arr) {
      parts.push(arr);
      byteCursor += arr.length;
    }
    function pushStr(s) {
      pushBytes(strBytes(s));
    }

    pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    const kidsRefs = pageImages.map((_im, i) => `${5 + i * 3} 0 R`).join(' ');

    offsets[1] = byteCursor;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets[2] = byteCursor;
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${kidsRefs}] /Count ${pageImages.length} >>\nendobj\n`);

    pageImages.forEach((jpgBytes, i) => {
      const imId = 3 + i * 3;
      const cntId = 4 + i * 3;
      const pgId = 5 + i * 3;
      const imName = `Im${i}`;

      offsets[imId] = byteCursor;
      pushStr(`${imId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.length} >>\nstream\n`);
      pushBytes(jpgBytes);
      pushStr('\nendstream\nendobj\n');

      const streamStr = `q\n${Wpt} 0 0 ${Hpt} 0 0 cm\n/${imName} Do\nQ\n`;
      offsets[cntId] = byteCursor;
      pushStr(`${cntId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`);

      offsets[pgId] = byteCursor;
      pushStr(`${pgId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${Wpt} ${Hpt}] /Resources << /XObject << /${imName} ${imId} 0 R >> >> /Contents ${cntId} 0 R >>\nendobj\n`);
    });

    const xrefStart = byteCursor;
    const totalObjs = 2 + pageImages.length * 3 + 1;
    let xref = `xref\n0 ${totalObjs}\n0000000000 65535 f \n`;
    for (let id = 1; id < totalObjs; id++) {
      xref += String(offsets[id]).padStart(10, '0') + ' 00000 n \n';
    }
    pushStr(xref);
    pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

    const pdfBytes = concatByteArrays(parts);
    const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
    triggerDownload(pdfBlob, 'ayat-world-smart-whiteboard.pdf');
  }

  global.WBExport = {
    exportCurrentPagePng,
    exportBoardPdf
  };
})(window);
