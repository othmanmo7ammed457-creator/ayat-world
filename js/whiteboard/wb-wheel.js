/* ==========================================================================
   عجلة الحظ التفاعلية 3D للطلاب (أصلية بهوية وردي ولبني وأبيض + صوت تكتكة واقعي)
   ========================================================================== */
(function (global) {
  'use strict';

  const DEFAULT_SLICE_COLORS = ['#FF1F7A', '#0EA5E9', '#F59E0B', '#8B5CF6', '#10B981', '#F97316', '#E11D48', '#06B6D4'];

  let _angle = -Math.PI / 2;
  let _spinning = false;
  let _animId = 0;
  let _audioCtx = null;
  let _lastPegIdx = -1;

  function playPegTick() {
    const st = global.RNStorage ? global.RNStorage.getState().settings : { soundEnabled: true, volume: 0.8 };
    if (st && st.soundEnabled === false) return;
    try {
      if (!_audioCtx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) _audioCtx = new AC();
      }
      if (!_audioCtx) return;
      if (_audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {});
      const now = _audioCtx.currentTime;
      const osc = _audioCtx.createOscillator();
      const gain = _audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.035);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(_audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch (_e) {}
  }

  function getStudents() {
    return global.WBStorage.getState().wheelStudents || [];
  }

  function renderWheelCanvas() {
    const canvas = document.getElementById('wb-wheel-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.43;

    ctx.clearRect(0, 0, size, size);

    // ظل 3D بارز خلف العجلة
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 8, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(225, 29, 116, 0.28)';
    ctx.fill();
    ctx.restore();

    // الإطار الخارجي الزاهي بالوردي الغني والأبيض
    ctx.save();
    const rimGrad = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    rimGrad.addColorStop(0, '#FF5AA5');
    rimGrad.addColorStop(1, '#E11D74');
    ctx.beginPath();
    ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();

    const students = getStudents();
    const n = Math.max(1, students.length);
    const sliceAng = (Math.PI * 2) / n;

    for (let i = 0; i < n; i++) {
      const a0 = _angle + i * sliceAng;
      const a1 = a0 + sliceAng;
      const stu = students[i] || { name: 'أضف طالباً +', color: '#FF2E88' };
      const col = stu.color || DEFAULT_SLICE_COLORS[i % DEFAULT_SLICE_COLORS.length];

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();

      // تعبئة زاهية عالية التشبع مع إضاءة حافة واضحة دون بهتان
      const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, r);
      g.addColorStop(0, col);
      g.addColorStop(0.75, col);
      g.addColorStop(1, col);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // اسم الطالب بوضوح داخل الشريحة (نص أبيض بارز بظل ناعم لوضوح 100%)
      const midA = a0 + sliceAng / 2;
      const normMid = ((midA % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const isLeft = normMid > Math.PI * 0.5 && normMid < Math.PI * 1.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(isLeft ? midA + Math.PI : midA);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#FFFFFF';
      const fontSize = n > 12 ? 13 : n > 8 ? 16 : 19;
      ctx.font = `bold ${fontSize}px Tahoma, Arial, sans-serif`;
      const label = stu.name.length > 14 ? stu.name.slice(0, 13) + '…' : stu.name;
      ctx.fillText(label, isLeft ? -(r * 0.62) : (r * 0.62), 0);
      ctx.restore();

      // مسمار لؤلؤي على الحافة
      const px = cx + Math.cos(a0) * (r + 5);
      const py = cy + Math.sin(a0) * (r + 5);
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // المحور المركزي 3D بلمعة فيونكة
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    const hubG = ctx.createRadialGradient(cx - 6, cy - 8, 4, cx, cy, 28);
    hubG.addColorStop(0, '#FFFFFF');
    hubG.addColorStop(0.55, '#FF8DC2');
    hubG.addColorStop(1, '#EC4899');
    ctx.fillStyle = hubG;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy + 1);
    ctx.restore();

    // مؤشر الفوز في الأعلى (عند -PI/2)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 14);
    ctx.lineTo(cx - 14, cy - r - 16);
    ctx.lineTo(cx + 14, cy - r - 16);
    ctx.closePath();
    ctx.fillStyle = '#EC4899';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();
  }

  function pickWinnerAtTop() {
    const students = getStudents();
    if (!students.length) return null;
    const n = students.length;
    const sliceAng = (Math.PI * 2) / n;
    // المؤشر ثابت عند -PI/2
    const pointerRel = ((-Math.PI / 2 - _angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.floor(pointerRel / sliceAng) % n;
    return students[idx];
  }

  function spinWheel() {
    const students = getStudents();
    if (_spinning || !students.length) return;
    _spinning = true;
    const winBox = document.getElementById('wb-wheel-winner');
    if (winBox) winBox.classList.add('hidden');

    const startAng = _angle;
    const extraTurns = (5 + Math.random() * 4) * Math.PI * 2;
    const targetDelta = extraTurns + Math.random() * Math.PI * 2;
    const duration = 4200;
    const t0 = performance.now();
    const sliceAng = (Math.PI * 2) / students.length;

    function frame(now) {
      const p = Math.min(1, (now - t0) / duration);
      // تباطؤ سلس واقعي
      const ease = 1 - Math.pow(1 - p, 4);
      _angle = startAng + targetDelta * ease;

      const curPeg = Math.floor(((-Math.PI / 2 - _angle) / sliceAng) + 10000);
      if (curPeg !== _lastPegIdx) {
        _lastPegIdx = curPeg;
        playPegTick();
      }
      renderWheelCanvas();

      if (p < 1) {
        _animId = requestAnimationFrame(frame);
      } else {
        _spinning = false;
        const winner = pickWinnerAtTop();
        if (winner && winBox) {
          winBox.classList.remove('hidden');
          const txt = document.getElementById('wb-wheel-winner-name');
          if (txt) txt.textContent = winner.name;
          if (global.WBRewards && global.WBStorage.getState().rewardsEnabled) {
            global.WBRewards.burstParticles('stars');
            if (global.RNAudio) global.RNAudio.playChime('win');
          }
        }
      }
    }
    cancelAnimationFrame(_animId);
    _animId = requestAnimationFrame(frame);
  }

  function renderStudentList() {
    const listEl = document.getElementById('wb-wheel-list');
    if (!listEl) return;
    const students = getStudents();
    listEl.innerHTML = '';
    students.forEach((stu, idx) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:16px;background:#FFF7FB;border:2px solid #FFFFFF;box-shadow:0 3px 0 #FBCFE8;';

      const colIn = document.createElement('input');
      colIn.type = 'color';
      colIn.value = stu.color || DEFAULT_SLICE_COLORS[idx % DEFAULT_SLICE_COLORS.length];
      colIn.style.cssText = 'width:28px;height:28px;border:none;border-radius:50%;padding:0;background:none;cursor:pointer;';
      colIn.addEventListener('input', () => {
        stu.color = colIn.value;
        global.WBStorage.scheduleSave();
        renderWheelCanvas();
      });

      const nameIn = document.createElement('input');
      nameIn.type = 'text';
      nameIn.value = stu.name;
      nameIn.maxLength = 30;
      nameIn.style.cssText = 'flex:1;min-width:0;border:1.5px solid #FFE4F0;border-radius:10px;padding:4px 8px;font-weight:800;font-size:0.84rem;background:#fff;';
      nameIn.addEventListener('input', () => {
        stu.name = nameIn.value.trim() || 'طالب';
        global.WBStorage.scheduleSave();
        renderWheelCanvas();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'wb-obj-ctrl-btn';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        const st = global.WBStorage.getState();
        st.wheelStudents = st.wheelStudents.filter((s) => s.id !== stu.id);
        global.WBStorage.scheduleSave();
        renderStudentList();
        renderWheelCanvas();
      });

      row.append(colIn, nameIn, delBtn);
      listEl.appendChild(row);
    });
  }

  function addStudent(name) {
    const clean = String(name || '').trim();
    if (!clean) return;
    const st = global.WBStorage.getState();
    const color = DEFAULT_SLICE_COLORS[st.wheelStudents.length % DEFAULT_SLICE_COLORS.length];
    st.wheelStudents.push({ id: 'ws_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: clean, color });
    global.WBStorage.scheduleSave();
    renderStudentList();
    renderWheelCanvas();
  }

  function openModal() {
    const modal = document.getElementById('wb-wheel-modal');
    if (modal) modal.classList.remove('hidden');
    renderStudentList();
    renderWheelCanvas();
  }

  function closeModal() {
    const modal = document.getElementById('wb-wheel-modal');
    if (modal) modal.classList.add('hidden');
  }

  global.WBWheel = {
    openModal,
    closeModal,
    addStudent,
    spinWheel,
    renderWheelCanvas,
    renderStudentList
  };
})(window);
