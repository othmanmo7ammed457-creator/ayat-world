/**
 * Student Honoring Ceremony Controller (حفل تكريم الطلاب 🏆🎓🎉)
 * - Live celebratory 3D stage with confetti/fireworks canvas
 * - Web Audio cheering applause, fanfare & Arabic congratulation speech
 * - Solo Crown Mode & 3-Place Podium Mode integrated with student profiles
 * - Interactive 3D Prize Chest unlock
 * - High-DPI downloadable PNG & printable Certificate of Appreciation
 * - Persistent Honor Roll gallery & WhatsApp parent congratulation share
 */
(function (global) {
  'use strict';

  const LS_CEREMONIES = 'ayat_honoring_ceremonies_v1';
  const HONOR_BADGES = [
    '👑 تاج الحافظ المتميز',
    '🏆 بطل التسميع والإتقان',
    '🌟 نجم التجويد والأداء',
    '💎 فارس المراجعة الذهبي',
    '🌺 وسام الأخلاق والقرآن'
  ];

  let _domReady = false;
  let _confettiParticles = [];
  let _confettiRaf = 0;
  let _giftOpened = false;
  let _activeRecord = null;
  let _logoImg = null;

  function loadLog() {
    try {
      const raw = global.localStorage.getItem(LS_CEREMONIES);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function saveLog(list) {
    try {
      global.localStorage.setItem(LS_CEREMONIES, JSON.stringify((Array.isArray(list) ? list : []).slice(0, 120)));
    } catch (_e) {}
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getLogoImage() {
    if (_logoImg && _logoImg.complete) return Promise.resolve(_logoImg);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { _logoImg = img; resolve(img); };
      img.onerror = () => resolve(null);
      img.src = 'assets/images/brand-ayat-academy.jpg';
    });
  }

  function playCeremonyAudio(studentName) {
    const st = global.RNStorage ? global.RNStorage.getState().settings : { soundEnabled: true };
    if (st && st.soundEnabled === false) return;

    if (global.RNWbRewards && typeof global.RNWbRewards.playApplauseAudio === 'function') {
      global.RNWbRewards.playApplauseAudio();
    } else if (global.RNAudio && typeof global.RNAudio.playChime === 'function') {
      global.RNAudio.playChime('win');
    }

    try {
      if (global.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
        global.speechSynthesis.cancel();
        const phrase = studentName
          ? `ألف مبارك التكريم يا ${studentName}! أحسنت وبارك الله فيك`
          : 'ألف مبارك التكريم! أحسنتم وبارك الله فيكم';
        const u = new SpeechSynthesisUtterance(phrase);
        const voices = global.speechSynthesis.getVoices ? global.speechSynthesis.getVoices() : [];
        const ar = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar'));
        if (ar) u.voice = ar;
        u.lang = ar ? ar.lang : 'ar-SA';
        u.rate = 0.96;
        u.pitch = 1.12;
        u.volume = 0.95;
        global.speechSynthesis.speak(u);
      }
    } catch (_e) {}
  }

  function launchConfetti(burstCount = 130) {
    const canvas = document.getElementById('cer-confetti-canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(320, Math.round(rect.width || 720));
    canvas.height = Math.max(320, Math.round(rect.height || 480));

    const colors = ['#ff3d94', '#fbbf24', '#38bdf8', '#34d399', '#a855f7', '#f472b6', '#facc15'];
    for (let i = 0; i < burstCount; i++) {
      _confettiParticles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 4.2,
        vy: 2.4 + Math.random() * 3.8,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? 'circle' : 'rect',
        alpha: 1
      });
    }

    if (_confettiRaf) return;
    const tick = () => {
      const cv = document.getElementById('cer-confetti-canvas');
      if (!cv) { _confettiRaf = 0; return; }
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      const next = [];
      for (const p of _confettiParticles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.vx *= 0.992;
        if (p.y > cv.height * 0.82) p.alpha -= 0.03;
        if (p.alpha > 0.02 && p.y <= cv.height + 30) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          }
          ctx.restore();
          next.push(p);
        }
      }
      _confettiParticles = next;
      if (_confettiParticles.length > 0) {
        _confettiRaf = global.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, cv.width, cv.height);
        _confettiRaf = 0;
      }
    };
    _confettiRaf = global.requestAnimationFrame(tick);
  }

  function mountShell() {
    const sec = document.getElementById('screen-ceremony');
    if (!sec) return null;
    if (_domReady && sec.querySelector('#cer-builder-form')) return sec;
    _domReady = true;

    sec.innerHTML = `
      <div class="cer-container">
        <div class="cer-hero">
          <div>
            <h1 class="cer-hero-title">🏆 حفل تكريم الطلاب ووسام التميز</h1>
            <p class="cer-hero-sub">منصة تتويج تفاعلية بالصوت والتصفيق والألعاب النارية وشهادات التقدير الفورية للطلاب وأولياء الأمور</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="cer-quick-celebrate-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#fbbf24,#d97706);box-shadow:0 5px 0 #92400e;color:#fff;">🎉 إطلاق احتفال فوري!</button>
          </div>
        </div>

        <div class="cer-layout">
          <!-- Left Form: Configure Student Honoring -->
          <form id="cer-builder-form" class="cer-builder-card">
            <h2 style="margin:0;font-size:1.1rem;font-weight:900;color:#831843;">🎖️ تجهيز حفل التكريم</h2>

            <div>
              <label class="cer-field-label" for="cer-mode-sel">نوع منصة التتويج</label>
              <select id="cer-mode-sel" class="cer-input">
                <option value="solo">👑 تكريم فردي ملكي (طالب مميز + صندوق الهدية)</option>
                <option value="podium">🥇 منصة الفائزين الثلاثة (الأول • الثاني • الثالث)</option>
              </select>
            </div>

            <div>
              <label class="cer-field-label" for="cer-child-preset">اختيار طالب مسجل من المنصة</label>
              <select id="cer-child-preset" class="cer-input"></select>
            </div>

            <div>
              <label class="cer-field-label" for="cer-student-name">اسم الطالب المكرم (أو المركز الأول) *</label>
              <input type="text" id="cer-student-name" class="cer-input" required maxlength="80" placeholder="مثال: البطل عمر محمد" />
            </div>

            <div id="cer-podium-extra" class="hidden" style="display:grid;gap:8px;">
              <div>
                <label class="cer-field-label" for="cer-podium-2-inp">🥈 المركز الثاني</label>
                <input type="text" id="cer-podium-2-inp" class="cer-input" maxlength="60" placeholder="مثال: نور الهدى" />
              </div>
              <div>
                <label class="cer-field-label" for="cer-podium-3-inp">🥉 المركز الثالث</label>
                <input type="text" id="cer-podium-3-inp" class="cer-input" maxlength="60" placeholder="مثال: يوسف أحمد" />
              </div>
            </div>

            <div>
              <label class="cer-field-label" for="cer-badge-sel">الوسام / اللقب الفخري</label>
              <select id="cer-badge-sel" class="cer-input">
                ${HONOR_BADGES.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join('')}
              </select>
            </div>

            <div>
              <label class="cer-field-label" for="cer-achievement-inp">الإنجاز أو السورة المكرّم عليها *</label>
              <input type="text" id="cer-achievement-inp" class="cer-input" required maxlength="140" value="إتقان التلاوة وحفظ الآيات ببراعة وتفوق" />
            </div>

            <div>
              <label class="cer-field-label" for="cer-note-inp">كلمة تهنئة المعلمة / المديرة</label>
              <textarea id="cer-note-inp" rows="2" class="cer-input" maxlength="220">بارك الله فيك ونفع بك وجعل القرآن العظيم ربيع قلبك ونور صدرك 🌟</textarea>
            </div>

            <div>
              <label class="cer-field-label" for="cer-parent-wa">رقم واتساب ولي الأمر (اختياري للإرسال السريع)</label>
              <input type="tel" id="cer-parent-wa" class="cer-input" dir="ltr" placeholder="مثال: 010xxxxxxxx" />
            </div>

            <button type="submit" id="cer-launch-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;width:100%;">
              🎊 تتويج الطالب وحفظ التكريم
            </button>
          </form>

          <!-- Right Interactive Celebration Stage -->
          <div style="display:grid;gap:18px;">
            <div class="cer-stage-card" id="cer-stage-card">
              <div class="cer-curtain-top"></div>
              <canvas id="cer-confetti-canvas" class="cer-confetti-canvas"></canvas>

              <div class="cer-stage-content">
                <div class="cer-badge-ribbon" id="cer-stage-badge">👑 تاج الحافظ المتميز</div>
                <h2 class="cer-honoree-name" id="cer-stage-name">نور الصغيرة</h2>
                <div class="cer-achievement-pill" id="cer-stage-ach">إتقان التلاوة وحفظ الآيات ببراعة وتفوق</div>

                <div id="cer-solo-center" class="cer-centerpiece">
                  <button type="button" id="cer-gift-box-btn" class="cer-gift-btn" title="اضغط لفتح هديتك">
                    <span id="cer-gift-emoji" style="font-size:2.8rem;">🎁</span>
                    <span id="cer-gift-label" style="font-size:0.86rem;">افتح هديتك!</span>
                  </button>
                </div>

                <div id="cer-podium-view" class="cer-podium-row hidden">
                  <div class="cer-podium-col cer-podium-2">
                    <div class="cer-podium-name" id="cer-p2-name">نور الهدى</div>
                    <div class="cer-podium-block">🥈 2</div>
                  </div>
                  <div class="cer-podium-col cer-podium-1">
                    <div style="font-size:1.8rem;">👑</div>
                    <div class="cer-podium-name" id="cer-p1-name">نور الصغيرة</div>
                    <div class="cer-podium-block">🥇 1</div>
                  </div>
                  <div class="cer-podium-col cer-podium-3">
                    <div class="cer-podium-name" id="cer-p3-name">يوسف أحمد</div>
                    <div class="cer-podium-block">🥉 3</div>
                  </div>
                </div>

                <p id="cer-stage-note" style="margin:6px 0 0;max-width:560px;font-weight:800;color:#831843;font-size:0.95rem;"></p>
              </div>

              <div class="cer-fx-bar">
                <button type="button" id="cer-fx-fireworks-btn" class="btn-3d btn-sm btn-3d--gold">🎆 ألعاب نارية</button>
                <button type="button" id="cer-fx-applause-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 5px 0 #9d174d;color:#fff;">👏 تصفيق وهتاف التشجيع</button>
              </div>
            </div>

            <!-- Official High-DPI Certificate + Actions -->
            <div class="cer-cert-card">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
                <h3 style="margin:0;color:#831843;font-size:1.08rem;font-weight:900;">📜 شهادة شكر وتقدير فورية جاهزة للطباعة والواتساب</h3>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  <button type="button" id="cer-dl-cert-btn" class="btn-3d btn-sm btn-3d--sky">🖼️ تحميل الشهادة PNG</button>
                  <button type="button" id="cer-print-cert-btn" class="btn-3d btn-sm btn-3d--soft">🖨️ طباعة</button>
                  <button type="button" id="cer-wa-cert-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#22c55e,#15803d);box-shadow:0 5px 0 #14532d;color:#fff;">💬 إرسال التهنئة واتساب</button>
                </div>
              </div>
              <div class="cer-cert-preview-wrap">
                <canvas id="cer-cert-canvas" width="1200" height="840"></canvas>
              </div>
            </div>

            <!-- Honor Roll Archive -->
            <div class="cer-cert-card">
              <h3 style="margin:0;color:#831843;font-size:1.08rem;font-weight:900;">🌟 لوحة الشرف — سجل الطلاب المكرمين</h3>
              <div id="cer-archive-grid" class="cer-archive-grid"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    return sec;
  }

  function collectFormRecord() {
    const mode = document.getElementById('cer-mode-sel')?.value || 'solo';
    const studentName = String(document.getElementById('cer-student-name')?.value || 'نور الصغيرة').trim();
    const secondName = String(document.getElementById('cer-podium-2-inp')?.value || 'بطل المركز الثاني').trim();
    const thirdName = String(document.getElementById('cer-podium-3-inp')?.value || 'بطل المركز الثالث').trim();
    const honorTitle = document.getElementById('cer-badge-sel')?.value || HONOR_BADGES[0];
    const achievement = String(document.getElementById('cer-achievement-inp')?.value || '').trim() || 'التميز في حفظ وتلاوة القرآن الكريم';
    const note = String(document.getElementById('cer-note-inp')?.value || '').trim();
    const parentWa = String(document.getElementById('cer-parent-wa')?.value || '').trim();
    return {
      id: 'cer-' + Date.now(),
      mode,
      studentName,
      secondName,
      thirdName,
      honorTitle,
      achievement,
      note,
      parentWa,
      dateLabel: new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }),
      createdAt: Date.now()
    };
  }

  function applyRecordToStage(rec) {
    if (!rec) return;
    _activeRecord = rec;
    _giftOpened = false;

    const badgeEl = document.getElementById('cer-stage-badge');
    const nameEl = document.getElementById('cer-stage-name');
    const achEl = document.getElementById('cer-stage-ach');
    const noteEl = document.getElementById('cer-stage-note');
    const soloEl = document.getElementById('cer-solo-center');
    const podEl = document.getElementById('cer-podium-view');
    const giftBtn = document.getElementById('cer-gift-box-btn');
    const giftEmoji = document.getElementById('cer-gift-emoji');
    const giftLbl = document.getElementById('cer-gift-label');

    if (badgeEl) badgeEl.textContent = rec.honorTitle;
    if (nameEl) nameEl.textContent = rec.studentName;
    if (achEl) achEl.textContent = rec.achievement;
    if (noteEl) noteEl.textContent = rec.note;

    const isPodium = rec.mode === 'podium';
    if (soloEl) soloEl.classList.toggle('hidden', isPodium);
    if (podEl) podEl.classList.toggle('hidden', !isPodium);

    if (isPodium) {
      document.getElementById('cer-p1-name').textContent = rec.studentName;
      document.getElementById('cer-p2-name').textContent = rec.secondName || 'المركز الثاني';
      document.getElementById('cer-p3-name').textContent = rec.thirdName || 'المركز الثالث';
    }

    if (giftBtn) giftBtn.classList.remove('is-opened');
    if (giftEmoji) giftEmoji.textContent = '🎁';
    if (giftLbl) giftLbl.textContent = 'افتح هديتك!';

    renderCertificateCanvas(rec);
  }

  async function renderCertificateCanvas(rec) {
    const cv = document.getElementById('cer-cert-canvas');
    if (!cv || !rec) return;
    const ctx = cv.getContext('2d');
    const W = cv.width;
    const H = cv.height;

    // Cream & Rosy Gold background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#fffdf7');
    grad.addColorStop(0.5, '#fff5fa');
    grad.addColorStop(1, '#fff9eb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Ornate Outer & Inner Golden Borders
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, W - 92, H - 92);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 58, W - 116, H - 116);

    // Academy Emblem Seal at top
    const logo = await getLogoImage();
    if (logo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 138, 56, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logo, W / 2 - 56, 82, 112, 112);
      ctx.restore();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W / 2, 138, 58, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.direction = 'rtl';

    ctx.fillStyle = '#831843';
    ctx.font = 'bold 52px Tahoma, Arial, sans-serif';
    ctx.fillText('شهادة شكر وتقدير وتفوق', W / 2, 260);

    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 28px Tahoma, Arial, sans-serif';
    ctx.fillText('تتشرف منصة و أكاديمية ayat-world بتكريم البطل المتميز', W / 2, 318);

    // Highlighted Honoree Name Banner
    ctx.fillStyle = 'rgba(255, 61, 148, 0.1)';
    ctx.fillRect(210, 354, W - 420, 92);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(210, 354, W - 420, 92);

    ctx.fillStyle = '#be185d';
    ctx.font = 'bold 56px Tahoma, Arial, sans-serif';
    ctx.fillText(rec.studentName, W / 2, 418);

    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 34px Tahoma, Arial, sans-serif';
    ctx.fillText(rec.honorTitle, W / 2, 504);

    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 28px Tahoma, Arial, sans-serif';
    ctx.fillText(`وذلك تقديراً لـ: ${rec.achievement}`, W / 2, 566);

    if (rec.note) {
      ctx.fillStyle = '#6b21a8';
      ctx.font = '24px Tahoma, Arial, sans-serif';
      ctx.fillText(rec.note.slice(0, 95), W / 2, 624);
    }

    // Footer Date & Academy Signature
    ctx.fillStyle = '#4b5563';
    ctx.font = 'bold 22px Tahoma, Arial, sans-serif';
    ctx.fillText(`تاريخ التكريم: ${rec.dateLabel || ''}`, W - 260, 728);
    ctx.fillText('إدارة أكاديمية آيات — ayat-world 👑', 280, 728);
  }

  function renderArchive() {
    const grid = document.getElementById('cer-archive-grid');
    if (!grid) return;
    const items = loadLog();
    if (!items.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:#6b7280;font-weight:700;padding:18px;">لم يتم حفظ أي حفل تكريم بعد — اضغطي «🎊 تتويج الطالب وحفظ التكريم» لتسجيل أول بطل في لوحة الشرف!</div>`;
      return;
    }
    grid.innerHTML = items.map((item) => `
      <div class="cer-archive-item">
        <div style="font-size:0.8rem;color:#b45309;font-weight:900;">${esc(item.honorTitle)}</div>
        <div style="font-size:1.05rem;color:#831843;font-weight:900;">${esc(item.studentName)}</div>
        <div style="font-size:0.82rem;color:#4b5563;font-weight:700;">${esc(item.achievement)}</div>
        <div style="font-size:0.76rem;color:#9ca3af;">${esc(item.dateLabel)}</div>
        <div style="display:flex;gap:6px;margin-top:6px;">
          <button type="button" class="lib-mini-btn lib-mini-btn--publish" data-cer-replay="${esc(item.id)}">🎉 عرض الاحتفال</button>
          <button type="button" class="lib-mini-btn lib-mini-btn--danger" data-cer-del="${esc(item.id)}">🗑️</button>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('[data-cer-replay]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-cer-replay');
        const found = loadLog().find((x) => x.id === id);
        if (found) {
          applyRecordToStage(found);
          launchConfetti(140);
          playCeremonyAudio(found.studentName);
        }
      };
    });

    grid.querySelectorAll('[data-cer-del]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-cer-del');
        saveLog(loadLog().filter((x) => x.id !== id));
        renderArchive();
      };
    });
  }

  function bindEvents() {
    const modeSel = document.getElementById('cer-mode-sel');
    const podiumExtra = document.getElementById('cer-podium-extra');
    modeSel?.addEventListener('change', () => {
      if (podiumExtra) podiumExtra.classList.toggle('hidden', modeSel.value !== 'podium');
      applyRecordToStage(collectFormRecord());
    });

    const presetSel = document.getElementById('cer-child-preset');
    presetSel?.addEventListener('change', () => {
      const opt = presetSel.options[presetSel.selectedIndex];
      if (opt && opt.value) {
        const nameInp = document.getElementById('cer-student-name');
        if (nameInp) nameInp.value = opt.getAttribute('data-name') || opt.value;
      }
    });

    document.getElementById('cer-builder-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const rec = collectFormRecord();
      const list = loadLog();
      list.unshift(rec);
      saveLog(list);
      applyRecordToStage(rec);
      renderArchive();
      launchConfetti(170);
      playCeremonyAudio(rec.studentName);
    });

    document.getElementById('cer-quick-celebrate-btn')?.addEventListener('click', () => {
      const rec = collectFormRecord();
      applyRecordToStage(rec);
      launchConfetti(160);
      playCeremonyAudio(rec.studentName);
    });

    document.getElementById('cer-fx-fireworks-btn')?.addEventListener('click', () => launchConfetti(150));
    document.getElementById('cer-fx-applause-btn')?.addEventListener('click', () => {
      launchConfetti(90);
      playCeremonyAudio(_activeRecord ? _activeRecord.studentName : '');
    });

    document.getElementById('cer-gift-box-btn')?.addEventListener('click', () => {
      const btn = document.getElementById('cer-gift-box-btn');
      const em = document.getElementById('cer-gift-emoji');
      const lbl = document.getElementById('cer-gift-label');
      _giftOpened = !_giftOpened;
      if (btn) btn.classList.toggle('is-opened', _giftOpened);
      if (em) em.textContent = _giftOpened ? '🏆' : '🎁';
      if (lbl) lbl.textContent = _giftOpened ? 'وسام التفوق لك!' : 'افتح هديتك!';
      if (_giftOpened) {
        launchConfetti(180);
        playCeremonyAudio(_activeRecord ? _activeRecord.studentName : '');
      }
    });

    document.getElementById('cer-dl-cert-btn')?.addEventListener('click', () => {
      const cv = document.getElementById('cer-cert-canvas');
      if (!cv) return;
      const a = document.createElement('a');
      const cleanName = (_activeRecord && _activeRecord.studentName ? _activeRecord.studentName : 'certificate').replace(/[^\w\u0600-\u06FF-]+/g, '_');
      a.download = `شهادة_تكريم_${cleanName}.png`;
      a.href = cv.toDataURL('image/png');
      a.click();
    });

    document.getElementById('cer-print-cert-btn')?.addEventListener('click', () => {
      global.print();
    });

    document.getElementById('cer-wa-cert-btn')?.addEventListener('click', () => {
      const rec = _activeRecord || collectFormRecord();
      const format = global.AyatAuthGate && global.AyatAuthGate.formatWaDigits;
      const waDigits = format ? format(rec.parentWa || '') : String(rec.parentWa || '').replace(/\D+/g, '');
      const text = `🎉 ألف مبارك تكريم الطالب/ة المتميز/ة: *${rec.studentName}*\n🏆 الوسام: ${rec.honorTitle}\n📖 الإنجاز: ${rec.achievement}\n💌 ${rec.note}\n\n— مع تحيات أكاديمية آيات (ayat-world) 🌟`;
      const url = waDigits && waDigits.length >= 8
        ? `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
      global.open(url, '_blank', 'noopener,noreferrer');
    });
  }

  function refreshCeremony() {
    mountShell();
    const st = global.RNStorage ? global.RNStorage.getState() : { children: [] };
    const children = Array.isArray(st.children) ? st.children : [];
    const presetSel = document.getElementById('cer-child-preset');
    if (presetSel) {
      presetSel.innerHTML = `<option value="">-- اختيار طالب من القائمة (اختياري) --</option>` +
        children.map((c) => `<option value="${esc(c.id)}" data-name="${esc(c.nickname)}">${esc(c.nickname)} (⭐ ${c.stars || 0})</option>`).join('');
    }
    const nameInp = document.getElementById('cer-student-name');
    if (nameInp && !nameInp.value.trim() && children[0]) {
      nameInp.value = children[0].nickname || 'نور الصغيرة';
    }
    if (!_activeRecord) {
      applyRecordToStage(collectFormRecord());
    } else {
      renderCertificateCanvas(_activeRecord);
    }
    renderArchive();
  }

  global.AyatCeremonyScreen = {
    refreshCeremony,
    launchConfetti
  };
})(window);
