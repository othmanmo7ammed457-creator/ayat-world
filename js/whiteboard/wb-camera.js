/* ==========================================================================
   أداة كاميرا المعلم الحية (Teacher Camera)
   تستخدم كاميرا المتصفح getUserMedia + خلفيات قابلة للتخصيص + خيار مشاركة نافذة Zoom/Meet
   ========================================================================== */
(function (global) {
  'use strict';

  const BACKDROPS = {
    white: '#FFFFFF',
    educational: 'linear-gradient(135deg, #FFF5FA 0%, #E0F2FE 55%, #FEF9C3 100%)',
    classroom: 'radial-gradient(circle at 20% 20%, #D1FAE5, #BAE6FD 65%, #FCE7F3 100%)',
    kids: 'linear-gradient(160deg, #FFE4F0 0%, #DDD6FE 50%, #BAE6FD 100%)'
  };

  let _stream = null;
  let _visible = false;
  let _masked = false;
  let _bgMode = 'educational';
  let _customBgUrl = '';
  let _pos = { x: 24, y: 24, w: 246 };

  function getPip() {
    return document.getElementById('wb-cam-pip');
  }

  function applyBackdrop() {
    const bgEl = document.getElementById('wb-cam-bg-layer');
    const vid = document.getElementById('wb-cam-video');
    if (bgEl) {
      if (_bgMode === 'custom' && _customBgUrl) {
        bgEl.style.backgroundImage = `url(${_customBgUrl})`;
        bgEl.style.backgroundColor = '#FFFFFF';
      } else {
        bgEl.style.backgroundImage = BACKDROPS[_bgMode] || BACKDROPS.white;
        if (!bgEl.style.backgroundImage.includes('gradient')) {
          bgEl.style.background = BACKDROPS[_bgMode] || '#FFFFFF';
        }
      }
    }
    if (vid) {
      vid.classList.toggle('is-masked', _masked);
    }
  }

  function ensureWidget() {
    let pip = getPip();
    if (pip) return pip;
    const layer = document.getElementById('wb-math-widgets-layer');
    if (!layer) return null;

    pip = document.createElement('div');
    pip.id = 'wb-cam-pip';
    pip.className = 'wb-tool-widget wb-cam-pip hidden';
    pip.style.cssText = `left:${_pos.x}px;top:${_pos.y}px;width:${_pos.w}px;`;

    pip.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:2px 4px 6px;cursor:grab;">
        <span style="font-weight:900;font-size:0.8rem;color:#B62467;">📷 المعلم المباشر</span>
        <div style="display:flex;gap:4px;">
          <button type="button" class="wb-obj-ctrl-btn" id="wb-cam-mask-btn" title="تغيير الشكل">⚪</button>
          <button type="button" class="wb-obj-ctrl-btn" id="wb-cam-hide-btn" title="إخفاء">✕</button>
        </div>
      </div>
      <div class="wb-cam-frame">
        <div class="wb-cam-bg-layer" id="wb-cam-bg-layer"></div>
        <video id="wb-cam-video" class="wb-cam-video" autoplay playsinline muted></video>
      </div>
      <div class="wb-obj-resize-handle" style="display:block;" id="wb-cam-resize"></div>
    `;

    pip.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || e.target.id === 'wb-cam-resize') return;
      e.stopPropagation();
      const sx = e.clientX, sy = e.clientY, ox = _pos.x, oy = _pos.y;
      pip.setPointerCapture(e.pointerId);
      const move = (ev) => {
        _pos.x = Math.max(8, ox + (ev.clientX - sx));
        _pos.y = Math.max(8, oy + (ev.clientY - sy));
        pip.style.left = `${_pos.x}px`;
        pip.style.top = `${_pos.y}px`;
      };
      const up = () => {
        pip.removeEventListener('pointermove', move);
        pip.removeEventListener('pointerup', up);
      };
      pip.addEventListener('pointermove', move);
      pip.addEventListener('pointerup', up);
    });

    const resH = pip.querySelector('#wb-cam-resize');
    resH.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const sx = e.clientX, ow = _pos.w;
      resH.setPointerCapture(e.pointerId);
      const move = (ev) => {
        _pos.w = Math.max(170, Math.min(440, ow + (ev.clientX - sx)));
        pip.style.width = `${_pos.w}px`;
      };
      const up = () => {
        resH.removeEventListener('pointermove', move);
        resH.removeEventListener('pointerup', up);
      };
      resH.addEventListener('pointermove', move);
      resH.addEventListener('pointerup', up);
    });

    pip.querySelector('#wb-cam-mask-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      _masked = !_masked;
      applyBackdrop();
    });

    pip.querySelector('#wb-cam-hide-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      _visible = false;
      pip.classList.add('hidden');
    });

    layer.appendChild(pip);
    applyBackdrop();
    return pip;
  }

  function stopStream() {
    if (_stream) {
      _stream.getTracks().forEach((tr) => tr.stop());
      _stream = null;
    }
    const pip = getPip();
    if (pip) pip.classList.add('hidden');
    _visible = false;
  }

  async function startCamera(statusCb) {
    try {
      stopStream();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (statusCb) statusCb('المتصفح الحالي لا يدعم تشغيل الكاميرا مباشرة هنا.');
        return false;
      }
      _stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      const pip = ensureWidget();
      const vid = document.getElementById('wb-cam-video');
      if (vid) vid.srcObject = _stream;
      _visible = true;
      pip.classList.remove('hidden');
      if (statusCb) statusCb('تم تشغيل كاميرا المعلم بنجاح ✓');
      return true;
    } catch (err) {
      if (statusCb) statusCb('يلزم منح إذن الكاميرا في المتصفح (أو التأكد من توصيل كاميرا).');
      return false;
    }
  }

  async function startWindowCapture(statusCb) {
    try {
      stopStream();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        if (statusCb) statusCb('خاصية مشاركة النافذة غير متاحة في هذا المتصفح.');
        return false;
      }
      _stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const pip = ensureWidget();
      const vid = document.getElementById('wb-cam-video');
      if (vid) vid.srcObject = _stream;
      _visible = true;
      pip.classList.remove('hidden');
      if (statusCb) statusCb('يتم الآن عرض مصدر الفيديو المحدد من النافذة بنجاح ✓');
      return true;
    } catch (_err) {
      if (statusCb) statusCb('لم يتم اختيار نافذة أو تم إلغاء الإذن.');
      return false;
    }
  }

  function setBackdrop(mode, customUrl) {
    _bgMode = mode || 'white';
    if (customUrl) {
      _customBgUrl = customUrl;
      _masked = true;
    }
    ensureWidget();
    applyBackdrop();
  }

  function toggleVisible() {
    const pip = ensureWidget();
    if (!pip) return;
    _visible = !_visible;
    pip.classList.toggle('hidden', !_visible);
  }

  global.WBCamera = {
    startCamera,
    startWindowCapture,
    stopStream,
    setBackdrop,
    toggleVisible,
    isRunning: () => Boolean(_stream)
  };
})(window);
