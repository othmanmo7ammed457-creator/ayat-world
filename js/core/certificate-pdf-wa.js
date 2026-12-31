/* ==========================================================================
   أكاديمية آيات — رحاب القرآن | نظام شهادات التقدير A4 + PDF + بطاقة بطل القرآن + واتساب
   يدعم: تصميم البنات (Baby Pink) + تصميم الأولاد (Baby Blue) + الشعار المستقل
         توليد ملف PDF حقيقي A4 أفقي + إرسال عبر واتساب وسجل الشهادات للإدارة
   ========================================================================== */
(function (global) {
  'use strict';

  const LS_ACADEMY_CFG = 'ayat_ceremony_academy_cfg_v1';
  const LS_CERT_LOGS = 'ayat_cert_send_logs_v1';
  const DEFAULT_LOGO_PATH = 'assets/images/brand-ayat-academy.jpg';

  const DEFAULT_WA_TEMPLATE =
    '🌸 ألف مبارك لبطلنا المتميز {اسم_الطالب} 🌸\n\n' +
    'بكل فخر وسعادة، نرسل إليكم شهادة تقدير تكريمًا لإنجاز الطالب الرائع في {الإنجاز}.\n\n' +
    'نسأل الله أن يبارك في علمه، وأن يجعله من أهل القرآن وخاصته، وأن يرزقه مزيدًا من النجاح والتوفيق.\n\n' +
    'شكرًا لكل من ساهم في هذه الرحلة الجميلة من ولي الأمر والمعلم والمعلمة.\n\n' +
    'مع خالص الحب والتقدير،\n{اسم_الأكاديمية} ❤️';

  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeDataUrlOrAsset(raw, fallback) {
    const s = String(raw || '').trim();
    if (!s) return fallback || '';
    if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    if (/^assets\/[a-z0-9_./-]+$/i.test(s)) return s;
    return fallback || '';
  }

  function getAcademyConfig() {
    try {
      const raw = global.localStorage.getItem(LS_ACADEMY_CFG);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        academyName: String(parsed.academyName || 'أكاديمية آيات').trim().slice(0, 80) || 'أكاديمية آيات',
        stageBannerTitle: String(parsed.stageBannerTitle || 'حفل تكريم أبطال رحاب القرآن').trim().slice(0, 120) || 'حفل تكريم أبطال رحاب القرآن',
        academySubtitle: String(parsed.academySubtitle || 'رحاب القرآن').trim().slice(0, 80) || 'رحاب القرآن',
        logoDataUrl: safeDataUrlOrAsset(parsed.logoDataUrl, DEFAULT_LOGO_PATH),
        directorName: String(parsed.directorName || '').trim().slice(0, 80),
        waTemplate: String(parsed.waTemplate || DEFAULT_WA_TEMPLATE).slice(0, 1400),
        waCloudProxyUrl: String(parsed.waCloudProxyUrl || '').trim().slice(0, 300),
        waCloudPhoneId: String(parsed.waCloudPhoneId || '').trim().slice(0, 64),
        waCloudEnabled: Boolean(parsed.waCloudEnabled)
      };
    } catch (_e) {
      return {
        academyName: 'أكاديمية آيات',
        stageBannerTitle: 'حفل تكريم أبطال رحاب القرآن',
        academySubtitle: 'رحاب القرآن',
        logoDataUrl: DEFAULT_LOGO_PATH,
        directorName: '',
        waTemplate: DEFAULT_WA_TEMPLATE,
        waCloudProxyUrl: '',
        waCloudPhoneId: '',
        waCloudEnabled: false
      };
    }
  }

  function saveAcademyConfig(patch) {
    const cur = getAcademyConfig();
    const next = {
      ...cur,
      academyName: patch.academyName !== undefined ? String(patch.academyName || 'أكاديمية آيات').trim().slice(0, 80) : cur.academyName,
      stageBannerTitle: patch.stageBannerTitle !== undefined ? String(patch.stageBannerTitle || 'حفل تكريم أبطال رحاب القرآن').trim().slice(0, 120) : cur.stageBannerTitle,
      academySubtitle: patch.academySubtitle !== undefined ? String(patch.academySubtitle || 'رحاب القرآن').trim().slice(0, 80) : cur.academySubtitle,
      logoDataUrl: patch.logoDataUrl !== undefined ? safeDataUrlOrAsset(patch.logoDataUrl, DEFAULT_LOGO_PATH) : cur.logoDataUrl,
      directorName: patch.directorName !== undefined ? String(patch.directorName || '').trim().slice(0, 80) : cur.directorName,
      waTemplate: patch.waTemplate !== undefined ? (String(patch.waTemplate || '').trim().slice(0, 1400) || DEFAULT_WA_TEMPLATE) : cur.waTemplate,
      waCloudProxyUrl: patch.waCloudProxyUrl !== undefined ? String(patch.waCloudProxyUrl || '').trim().slice(0, 300) : cur.waCloudProxyUrl,
      waCloudPhoneId: patch.waCloudPhoneId !== undefined ? String(patch.waCloudPhoneId || '').trim().slice(0, 64) : cur.waCloudPhoneId,
      waCloudEnabled: patch.waCloudEnabled !== undefined ? Boolean(patch.waCloudEnabled) : cur.waCloudEnabled
    };
    try {
      global.localStorage.setItem(LS_ACADEMY_CFG, JSON.stringify(next));
    } catch (_e) {}
    return next;
  }

  function loadCertLogs() {
    try {
      const raw = global.localStorage.getItem(LS_CERT_LOGS);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_e) {
      return [];
    }
  }

  function appendCertLog(entry) {
    const list = loadCertLogs();
    const rec = {
      id: 'clg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      ceremonyId: String(entry.ceremonyId || ''),
      studentName: String(entry.studentName || ''),
      teacherName: String(entry.teacherName || '—'),
      dateLabel: String(entry.dateLabel || new Date().toLocaleDateString('ar-EG')),
      achievement: String(entry.achievement || ''),
      recipientName: String(entry.recipientName || 'ولي الأمر'),
      recipientWa: String(entry.recipientWa || ''),
      method: String(entry.method || 'wa_web'),
      status: String(entry.status || 'opened_whatsapp'),
      statusLabel: String(entry.statusLabel || 'تم التجهيز وفتح واتساب'),
      at: Date.now()
    };
    list.unshift(rec);
    try {
      global.localStorage.setItem(LS_CERT_LOGS, JSON.stringify(list.slice(0, 250)));
    } catch (_e) {}
    return rec;
  }

  function loadImageSafe(src) {
    const clean = safeDataUrlOrAsset(src, '');
    if (!clean) return Promise.resolve(null);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = clean;
    });
  }

  /** Compress any user-uploaded photo cleanly for local/cloud storage & sharp rendering. */
  function compressAvatarFile(file, maxDim = 360) {
    return new Promise((resolve, reject) => {
      if (!file) { reject(new Error('لم يتم اختيار صورة.')); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(64, Math.round((img.width || 300) * scale));
          const h = Math.max(64, Math.round((img.height || 300) * scale));
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = cv.toDataURL('image/jpeg', 0.86);
          if (dataUrl.length > 160000) dataUrl = cv.toDataURL('image/jpeg', 0.68);
          URL.revokeObjectURL(url);
          resolve(dataUrl);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('تعذر قراءة الصورة المختارة — يرجى اختيار JPG أو PNG أو WebP.'));
      };
      img.src = url;
    });
  }

  function wrapRtlLines(ctx, text, maxWidth) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const cand = cur + ' ' + words[i];
      if (ctx.measureText(cand).width <= maxWidth) {
        cur = cand;
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    lines.push(cur);
    return lines;
  }

  function drawFivePointStar(ctx, cx, cy, outerR, innerR, color) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawSoftRosette(ctx, cx, cy, r, petalColor, centerColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = petalColor;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, r * 0.28, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = centerColor;
    ctx.fill();
    ctx.restore();
  }

  function formatAchievementSentence(rec) {
    if (!rec) return 'التميز في حفظ وتلاوة القرآن الكريم';
    const base = String(rec.achievement || '').trim();
    const parts = [];
    if (rec.achievementTypeLabel && !base.includes(rec.achievementTypeLabel)) {
      parts.push(rec.achievementTypeLabel);
    }
    if (Number(rec.juzCount) > 0) parts.push(`حفظ ${Number(rec.juzCount)} أجزاء من القرآن الكريم`);
    if (Number(rec.surahCount) > 0) parts.push(`حفظ ${Number(rec.surahCount)} سورة مباركة`);
    if (Number(rec.lessonsCount) > 0) parts.push(`إتمام ${Number(rec.lessonsCount)} درسًا في المنهج`);
    if (base) parts.push(base);
    if (rec.extraAchievement) parts.push(String(rec.extraAchievement).trim());
    return Array.from(new Set(parts.filter(Boolean))).join(' • ');
  }

  /**
   * Render A4-Landscape Certificate (1754 x 1240 high DPI):
   * - girl: Baby Pink palette, soft rose glow, gold ornate border, gentle floral rosettes & stars
   * - boy: Baby Blue palette, sky sheen, gold ornate border, stars & golden achievement shield
   * Always keeps Academy original emblem logo (un-recolored green & gold) centered at top.
   */
  async function renderA4CertificateCanvas(canvas, rec, options = {}) {
    if (!canvas || !rec) return;
    const cfg = getAcademyConfig();
    const ctx = canvas.getContext('2d');
    const W = canvas.width || 1754;
    const H = canvas.height || 1240;
    const isGirl = rec.certTheme === 'girl' || rec.gender === 'girl';

    const palette = isGirl ? {
      bgTop: '#fff5f9',
      bgMid: '#ffeaf3',
      bgBot: '#fff9fb',
      borderMain: '#d4af37',
      borderSecondary: '#f472b6',
      borderInner: '#f9a8d4',
      titleColor: '#9d174d',
      subColor: '#b45309',
      nameBannerFill: 'rgba(244, 114, 182, 0.12)',
      nameBannerStroke: '#f472b6',
      nameColor: '#be185d',
      badgeBg: '#fdf2f8',
      badgeBorder: '#f472b6',
      badgeText: '#831843',
      accentText: '#6b21a8',
      cornerColor: 'rgba(244, 114, 182, 0.36)'
    } : {
      bgTop: '#f2faff',
      bgMid: '#e3f3fe',
      bgBot: '#f8fcff',
      borderMain: '#d4af37',
      borderSecondary: '#38bdf8',
      borderInner: '#7dd3fc',
      titleColor: '#0c4a6e',
      subColor: '#b45309',
      nameBannerFill: 'rgba(56, 189, 248, 0.12)',
      nameBannerStroke: '#38bdf8',
      nameColor: '#0369a1',
      badgeBg: '#f0f9ff',
      badgeBorder: '#38bdf8',
      badgeText: '#0c4a6e',
      accentText: '#1e3a8a',
      cornerColor: 'rgba(56, 189, 248, 0.32)'
    };

    // Soft background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, palette.bgTop);
    bgGrad.addColorStop(0.5, palette.bgMid);
    bgGrad.addColorStop(1, palette.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial highlight in center
    const rad = ctx.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.45, W * 0.55);
    rad.addColorStop(0, 'rgba(255,255,255,0.78)');
    rad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // Triple Ornate Gold & Theme Borders (exact print safe margins)
    ctx.strokeStyle = palette.borderMain;
    ctx.lineWidth = 18;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.strokeStyle = palette.borderSecondary;
    ctx.lineWidth = 5;
    ctx.strokeRect(64, 64, W - 128, H - 128);

    ctx.strokeStyle = palette.borderMain;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(80, 80, W - 160, H - 160);

    // Delicate corner motifs (rosettes + golden stars)
    const corners = [
      [126, 126],
      [W - 126, 126],
      [126, H - 126],
      [W - 126, H - 126]
    ];
    corners.forEach(([cx, cy]) => {
      if (isGirl) {
        drawSoftRosette(ctx, cx, cy, 34, palette.cornerColor, 'rgba(251,191,36,0.75)');
      } else {
        drawFivePointStar(ctx, cx, cy, 30, 14, 'rgba(212,175,55,0.72)');
        drawFivePointStar(ctx, cx, cy, 17, 8, palette.borderSecondary);
      }
    });

    // Subtle stars across top corners
    drawFivePointStar(ctx, W / 2 - 220, 162, 16, 7, '#fbbf24');
    drawFivePointStar(ctx, W / 2 + 220, 162, 16, 7, '#fbbf24');
    drawFivePointStar(ctx, W / 2 - 275, 195, 10, 4.5, palette.borderSecondary);
    drawFivePointStar(ctx, W / 2 + 275, 195, 10, 4.5, palette.borderSecondary);

    // 1. Original Academy Logo in Top Center (preserve green & gold colors natively!)
    const logo = await loadImageSafe(cfg.logoDataUrl || DEFAULT_LOGO_PATH);
    if (logo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 170, 76, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logo, W / 2 - 76, 94, 152, 152);
      ctx.restore();

      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(W / 2, 170, 79, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Optional Student Photo Medallion on upper right edge inside safe frame (only if provided and public allowed)
    const showPhoto = options.hideRealPhoto ? '' : safeDataUrlOrAsset(rec.photoDataUrl, '');
    if (showPhoto) {
      const stuImg = await loadImageSafe(showPhoto);
      if (stuImg) {
        const px = W - 220;
        const py = 235;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, 68, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(stuImg, px - 68, py - 68, 136, 136);
        ctx.restore();
        ctx.strokeStyle = palette.borderMain;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(px, py, 70, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Medal Shield on left edge for balance
    drawFivePointStar(ctx, 220, 235, 58, 28, '#f59e0b');
    drawFivePointStar(ctx, 220, 235, 40, 19, '#fde68a');

    ctx.textAlign = 'center';
    ctx.direction = 'rtl';

    // Academy Name under Logo
    ctx.fillStyle = palette.subColor;
    ctx.font = 'bold 34px Tahoma, Arial, sans-serif';
    ctx.fillText(cfg.academyName || 'أكاديمية آيات', W / 2, 294);

    // Certificate Title
    ctx.fillStyle = palette.titleColor;
    ctx.font = 'bold 68px Tahoma, Arial, sans-serif';
    ctx.fillText('شهادة شكر وتقدير وتميز', W / 2, 382);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 30px Tahoma, Arial, sans-serif';
    const introPhrase = isGirl
      ? `تتشرف ${cfg.academyName || 'أكاديمية آيات'} بتكريم الطالبة المتألقة:`
      : `تتشرف ${cfg.academyName || 'أكاديمية آيات'} بتكريم الطالب المتألق:`;
    ctx.fillText(introPhrase, W / 2, 444);

    // Highlighted Full Tri-Name Box
    ctx.fillStyle = palette.nameBannerFill;
    ctx.fillRect(280, 476, W - 560, 122);
    ctx.strokeStyle = palette.nameBannerStroke;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(280, 476, W - 560, 122);

    ctx.fillStyle = palette.nameColor;
    ctx.font = 'bold 70px Tahoma, Arial, sans-serif';
    ctx.fillText(String(rec.studentName || '').trim(), W / 2, 558);

    // Honor Badge Pill
    const honorBadge = String(rec.honorTitle || '🏆 بطل القرآن').trim();
    ctx.fillStyle = palette.badgeBg;
    ctx.fillRect(W / 2 - 260, 622, 520, 56);
    ctx.strokeStyle = palette.badgeBorder;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(W / 2 - 260, 622, 520, 56);
    ctx.fillStyle = palette.badgeText;
    ctx.font = 'bold 34px Tahoma, Arial, sans-serif';
    ctx.fillText(honorBadge, W / 2, 661);

    // Auto-composed Arabic Achievement Paragraph
    const fullAch = formatAchievementSentence(rec);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 31px Tahoma, Arial, sans-serif';
    const achLines = wrapRtlLines(ctx, `وذلك تقديرًا لإنجازه المتميز: ${fullAch}`, W - 360).slice(0, 2);
    achLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 742 + idx * 46);
    });

    // Attendance Highlight if present
    let nextY = 742 + achLines.length * 46 + 18;
    if (rec.showAttendance && (Number(rec.sessionsCount) > 0 || rec.attendanceLevel)) {
      const attLine = `✨ تميز بالانتظام في الحلقات: ${rec.attendanceLevel || 'ممتاز'}${Number(rec.sessionsCount) > 0 ? ` (${Number(rec.sessionsCount)} حصة مباركة)` : ''}`;
      ctx.fillStyle = palette.subColor;
      ctx.font = 'bold 26px Tahoma, Arial, sans-serif';
      ctx.fillText(attLine, W / 2, nextY);
      nextY += 46;
    }

    // Closing Certificate Message
    const closingMsg = String(rec.closingMessage || rec.note || '').trim();
    if (closingMsg) {
      ctx.fillStyle = palette.accentText;
      ctx.font = '27px Tahoma, Arial, sans-serif';
      const msgLines = wrapRtlLines(ctx, closingMsg, W - 380).slice(0, 2);
      msgLines.forEach((ln, idx) => {
        ctx.fillText(ln, W / 2, nextY + idx * 40);
      });
    }

    // Signatures Footer (Teacher + Academy + Optional Director + Date)
    const footY = H - 150;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, footY - 46);
    ctx.lineTo(W - 150, footY - 46);
    ctx.stroke();

    // Right column: Date
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 26px Tahoma, Arial, sans-serif';
    ctx.fillText('تاريخ التكريم', W - 290, footY - 6);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 24px Tahoma, Arial, sans-serif';
    ctx.fillText(String(rec.dateLabel || ''), W - 290, footY + 34);

    // Center column: Academy & optional Director signature
    ctx.fillStyle = palette.titleColor;
    ctx.font = 'bold 28px Tahoma, Arial, sans-serif';
    ctx.fillText(cfg.academyName || 'أكاديمية آيات', W / 2, footY - 6);
    const dirName = String(rec.directorName || cfg.directorName || '').trim();
    if (dirName) {
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 22px Tahoma, Arial, sans-serif';
      ctx.fillText(`إدارة الأكاديمية: ${dirName}`, W / 2, footY + 34);
    }

    // Left column: Teacher Signature (no fake name!)
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 26px Tahoma, Arial, sans-serif';
    ctx.fillText('توقيع المعلم / المعلمة', 310, footY - 6);
    const tName = String(rec.teacherName || '').trim();
    ctx.fillStyle = palette.nameColor;
    ctx.font = 'italic bold 26px Tahoma, Arial, sans-serif';
    ctx.fillText(tName || '_______________', 310, footY + 34);
  }

  /**
   * Render "بطاقة بطل القرآن" ("Quran Hero Card") commemorative snapshot (1080 x 1350).
   */
  async function renderHeroCardCanvas(canvas, rec, options = {}) {
    if (!canvas || !rec) return;
    const cfg = getAcademyConfig();
    const ctx = canvas.getContext('2d');
    const W = canvas.width || 1080;
    const H = canvas.height || 1350;
    const isGirl = rec.certTheme === 'girl' || rec.gender === 'girl';

    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (isGirl) {
      g.addColorStop(0, '#fff0f7');
      g.addColorStop(0.55, '#ffd8ea');
      g.addColorStop(1, '#fff8eb');
    } else {
      g.addColorStop(0, '#eff9ff');
      g.addColorStop(0.55, '#dbeafe');
      g.addColorStop(1, '#fff8eb');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Borders
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 16;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = isGirl ? '#ec4899' : '#0284c7';
    ctx.lineWidth = 5;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // Top Emblem
    const logo = await loadImageSafe(cfg.logoDataUrl || DEFAULT_LOGO_PATH);
    if (logo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 138, 62, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logo, W / 2 - 62, 76, 124, 124);
      ctx.restore();
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W / 2, 138, 64, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 34px Tahoma, Arial, sans-serif';
    ctx.fillText(cfg.academySubtitle || 'رحاب القرآن الكريم', W / 2, 242);

    ctx.fillStyle = isGirl ? '#9d174d' : '#0c4a6e';
    ctx.font = 'bold 54px Tahoma, Arial, sans-serif';
    ctx.fillText('🌟 بطاقة بطل القرآن 🌟', W / 2, 314);

    // Student Photo OR Cartoon Hero Avatar
    const useCartoon = options.hideRealPhoto || !rec.photoDataUrl;
    const avatarSrc = useCartoon
      ? safeDataUrlOrAsset(rec.cartoonAvatarSrc || 'assets/images/avatar-noor.jpg', 'assets/images/avatar-noor.jpg')
      : safeDataUrlOrAsset(rec.photoDataUrl, 'assets/images/avatar-noor.jpg');
    const avImg = await loadImageSafe(avatarSrc);
    if (avImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 500, 148, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(avImg, W / 2 - 148, 352, 296, 296);
      ctx.restore();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(W / 2, 500, 152, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFivePointStar(ctx, W / 2 - 150, 390, 28, 12, '#fbbf24');
    drawFivePointStar(ctx, W / 2 + 150, 390, 28, 12, '#fbbf24');

    // Tri-name
    ctx.fillStyle = isGirl ? '#be185d' : '#0369a1';
    ctx.font = 'bold 54px Tahoma, Arial, sans-serif';
    ctx.fillText(String(rec.studentName || ''), W / 2, 725);

    // Achievement Box
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(96, 766, W - 192, 200);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(96, 766, W - 192, 200);

    const achText = formatAchievementSentence(rec);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px Tahoma, Arial, sans-serif';
    const lines = wrapRtlLines(ctx, achText, W - 250).slice(0, 3);
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, W / 2, 836 + idx * 52);
    });

    // Meta line: Teacher & Date
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 30px Tahoma, Arial, sans-serif';
    const teacherPart = rec.teacherName ? `المعلم/ة: ${rec.teacherName}` : cfg.academyName;
    ctx.fillText(`${teacherPart}  •  تاريخ التكريم: ${rec.dateLabel || ''}`, W / 2, 1034);

    // Prayer / Dua Box
    const dua = String(rec.heroDua || 'نسأل الله أن يبارك فيك ويجعلك من أهل القرآن وخاصته 🤲').trim();
    ctx.fillStyle = '#831843';
    ctx.font = 'bold 32px Tahoma, Arial, sans-serif';
    const duaLines = wrapRtlLines(ctx, dua, W - 180).slice(0, 2);
    duaLines.forEach((ln, idx) => {
      ctx.fillText(ln, W / 2, 1118 + idx * 46);
    });

    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 28px Tahoma, Arial, sans-serif';
    ctx.fillText(`${cfg.academyName} — هنا تُزرع بذور الإنجاز وتُحتفى بأهل القرآن`, W / 2, H - 86);
  }

  /**
   * Pure zero-dependency binary PDF generator for a high-DPI A4 Landscape page (841.89 x 595.28 pt).
   * Embeds the canvas raster as clean JPEG (/DCTDecode) directly into PDF stream bytes.
   */
  function buildA4LandscapePdfBlobFromCanvas(canvas) {
    if (!canvas) throw new Error('لوحة الشهادة غير متاحة.');
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const b64 = dataUrl.split(',')[1] || '';
    const bin = global.atob(b64);
    const imgBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);

    const imgW = canvas.width || 1754;
    const imgH = canvas.height || 1240;
    const pageW = 841.89;
    const pageH = 595.28;

    const enc = new TextEncoder();
    const parts = [];
    let byteLen = 0;
    const offsets = [0];

    function pushStr(str) {
      const u = enc.encode(str);
      parts.push(u);
      byteLen += u.length;
    }
    function pushBytes(u8) {
      parts.push(u8);
      byteLen += u8.length;
    }

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    offsets.push(byteLen);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets.push(byteLen);
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    offsets.push(byteLen);
    pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

    offsets.push(byteLen);
    pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');

    const drawCmd = `q ${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm /Im0 Do Q\n`;
    offsets.push(byteLen);
    pushStr(`5 0 obj\n<< /Length ${drawCmd.length} >>\nstream\n${drawCmd}endstream\nendobj\n`);

    const xrefStart = byteLen;
    pushStr(`xref\n0 6\n0000000000 65535 f \n`);
    for (let i = 1; i <= 5; i++) {
      pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

    return new Blob(parts, { type: 'application/pdf' });
  }

  function formatWaMessage(rec, templateOverride) {
    const cfg = getAcademyConfig();
    const tpl = String(templateOverride || cfg.waTemplate || DEFAULT_WA_TEMPLATE);
    const ach = formatAchievementSentence(rec);
    return tpl
      .replace(/\{اسم_الطالب\}/g, rec.studentName || '')
      .replace(/\{الإنجاز\}/g, ach)
      .replace(/\{اسم_الأكاديمية\}/g, cfg.academyName || 'أكاديمية آيات')
      .replace(/\{المعلم\}/g, rec.teacherName || '');
  }

  function buildCleanFileName(studentName, ext) {
    const clean = String(studentName || 'student').trim().replace(/[^\w\u0600-\u06FF-]+/g, '_');
    return `شهادة_تكريم_${clean}.${ext}`;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => {
        const s = String(fr.result || '');
        resolve(s.includes(',') ? s.split(',')[1] : s);
      };
      fr.onerror = () => reject(fr.error || new Error('فشل قراءة الملف.'));
      fr.readAsDataURL(blob);
    });
  }

  /**
   * Method 2: Real WhatsApp Business Cloud API dispatch via owner-configured HTTPS proxy/relay.
   * NEVER fakes success — only reports sent: true when server returns HTTP 2xx + confirmation.
   */
  async function sendViaWhatsAppCloudApi({ rec, waDigits, message, pdfBlob }) {
    const cfg = getAcademyConfig();
    if (!cfg.waCloudEnabled || !cfg.waCloudProxyUrl || !/^https:\/\/.+/i.test(cfg.waCloudProxyUrl)) {
      throw new Error('لم يتم تفعيل وضبط خادم WhatsApp Business Cloud API بعد في إعدادات الإدارة.');
    }
    const pdfB64 = await blobToBase64(pdfBlob);
    const res = await fetch(cfg.waCloudProxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'send_certificate_pdf',
        phoneNumberId: cfg.waCloudPhoneId || undefined,
        to: waDigits,
        studentName: rec.studentName,
        recipientName: rec.parentName || 'ولي الأمر',
        caption: message,
        filename: buildCleanFileName(rec.studentName, 'pdf'),
        mimeType: 'application/pdf',
        pdfBase64: pdfB64
      })
    });
    if (!res.ok) {
      let detail = '';
      try { detail = (await res.text()).slice(0, 140); } catch (_e) {}
      throw new Error(`فشل الإرسال عبر WhatsApp Cloud API (${res.status}): ${detail || 'تحققي من الإعدادات والتصريح'}`);
    }
    const data = await res.json().catch(() => ({}));
    if (data && data.error) {
      throw new Error(`خطأ من Cloud API: ${data.error.message || JSON.stringify(data.error)}`);
    }
    return {
      sent: true,
      messageId: (data.messages && data.messages[0] && data.messages[0].id) || data.id || 'confirmed'
    };
  }

  /**
   * Method 1: Share certificate PDF file natively if OS/browser supports file sharing (e.g. mobile WhatsApp),
   * otherwise download the A4 PDF file cleanly AND open WhatsApp chat pre-filled with recipient & message.
   */
  async function sendViaWhatsAppWebAndPdf({ rec, waDigits, message, pdfBlob }) {
    const fileName = buildCleanFileName(rec.studentName, 'pdf');
    let usedNativeShare = false;
    try {
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [pdfFile] }) && navigator.share) {
        await navigator.share({
          title: `شهادة تكريم ${rec.studentName}`,
          text: message,
          files: [pdfFile]
        });
        usedNativeShare = true;
      }
    } catch (shareErr) {
      if (shareErr && shareErr.name === 'AbortError') {
        throw new Error('تم إلغاء مشاركة الشهادة قبل الإرسال.');
      }
    }

    if (!usedNativeShare) {
      downloadBlob(pdfBlob, fileName);
      const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
      global.open(url, '_blank', 'noopener,noreferrer');
    }
    return {
      openedWhatsapp: true,
      usedNativeShare,
      downloadedFilename: fileName
    };
  }

  global.AyatCertificateEngine = {
    escHtml,
    safeDataUrlOrAsset,
    getAcademyConfig,
    saveAcademyConfig,
    loadCertLogs,
    appendCertLog,
    compressAvatarFile,
    formatAchievementSentence,
    renderA4CertificateCanvas,
    renderHeroCardCanvas,
    buildA4LandscapePdfBlobFromCanvas,
    formatWaMessage,
    buildCleanFileName,
    downloadBlob,
    sendViaWhatsAppCloudApi,
    sendViaWhatsAppWebAndPdf,
    DEFAULT_WA_TEMPLATE,
    DEFAULT_LOGO_PATH
  };
})(window);
