/**
 * حفل تكريم أبطال رحاب القرآن • أكاديمية آيات
 * - مسرح احتفالي متكامل (ستائر متحركة، إضاءة ذهبية ووردية، سجادة حمراء، شاشة خلفية، زخارف إسلامية)
 * - دخول شخصية الطالب بصورته الحقيقية أو بشخصية كرتونية لطيفة + التلويح وحركة الانتصار
 * - لوحة تحكم متكاملة للمعلمة والإدارة (17+ عنصرًا، تخصيص المذيع و«كلمة من القلب»)
 * - فصل الصلاحيات والخصوصية (موافقة ولي الأمر قبل العرض العام)
 * - بطاقة بطل القرآن + شهادات بنات (Baby Pink) وأولاد (Baby Blue) بمقاس A4 أفقي + PDF
 * - نظام إرسال الشهادات عبر واتساب (واجهة تأكيد + إرسال فردي وجماعي آمن + سجل الإدارة)
 */
(function (global) {
  'use strict';

  const LS_CEREMONIES = 'ayat_honoring_ceremonies_v1';
  const LS_PREFS = 'ayat_ceremony_ui_prefs_v1';

  const HONOR_BADGES = [
    '🏆 بطل القرآن الكريم',
    '👑 تاج الحافظ المتميز',
    '🌟 نجم التجويد والأداء',
    '💎 فارس المراجعة الذهبي',
    '🌺 وسام الأخلاق والقرآن',
    '🎓 بطل التميز والتفوق',
    '📚 فارس اللغة العربية',
    '🧮 نجم الرياضيات والذكاء',
    '🌐 نجم اللغة الإنجليزية',
    '🔬 عالم المستقبل الصغير',
    '🕌 وسام الأخلاق والعلم',
    '💡 مبدع المهارات والتقنية',
    '🏅 وسام الطالب المثالي'
  ];

  const ACHIEVEMENT_TYPES = [
    { id: 'hifz_quran', label: 'حفظ القرآن الكريم' },
    { id: 'hifz_surahs', label: 'حفظ السور' },
    { id: 'juz_complete', label: 'إتمام عدد من الأجزاء' },
    { id: 'noor_albayan', label: 'دراسة نور البيان' },
    { id: 'qaida_noorania', label: 'دراسة القاعدة النورانية' },
    { id: 'tajweed', label: 'إتمام دروس التجويد' },
    { id: 'tilawah', label: 'تصحيح التلاوة' },
    { id: 'tafseer', label: 'التفسير' },
    { id: 'sharia', label: 'المواد الشرعية' },
    { id: 'arabic', label: 'اللغة العربية' },
    { id: 'math', label: 'الرياضيات والحساب الذهني' },
    { id: 'english', label: 'اللغة الإنجليزية' },
    { id: 'science', label: 'العلوم والاكتشاف' },
    { id: 'skills', label: 'البرمجة والحاسب والمهارات' },
    { id: 'general_top', label: 'التفوق الدراسي العام' },
    { id: 'multi', label: 'إنجازات متعددة' },
    { id: 'other', label: 'مادة تعليمية أخرى' }
  ];

  const THANKS_TARGETS = {
    mother: {
      label: 'الأم',
      speech: 'أمي الغالية، شكرًا على تشجيعك ودعائك ووقوفك بجانبي، أهديك هذا الإنجاز لأنك كنتِ سببًا في دعمي وتشجيعي.'
    },
    father: {
      label: 'الأب',
      speech: 'أبي الحبيب، شكرًا على دعمك وتشجيعك، أهديك فرحتي بهذا الإنجاز، وأسأل الله أن يسعد قلبك دائمًا.'
    },
    teacher_f: {
      label: 'المعلمة',
      speech: 'معلمتي الغالية، شكرًا لأنك علمتِني كتاب الله، وصبرتِ عليّ وشجعتِني حتى وصلت إلى هذا الإنجاز.'
    },
    teacher_m: {
      label: 'المعلم',
      speech: 'معلمي الفاضل، شكرًا على تعليمك وتوجيهك وتشجيعك لي في رحلتي مع القرآن.'
    },
    both_parents: {
      label: 'الوالدين معًا',
      speech: 'أمي وأبي الحبيبان، شكرًا لكما على دعائكما ورعايتكما وتشجيعكما المستمر، أهديكما فرحتي بهذا التكريم المبارك.'
    },
    parents_teachers: {
      label: 'المعلمين والوالدين معًا',
      speech: 'شكرًا لوالديّ الكريمين ولمعلميّ الأفاضل على كل جهد ودعاء وتشجيع ساندني حتى أصل إلى هذا التفوق.'
    },
    all: {
      label: 'الجميع',
      speech: 'شكرًا من القلب لكل من شجعني ودعا لي وساندني في رحلتي المباركة نحو التفوق والتميز.'
    },
    none: {
      label: 'بدون رسالة محددة',
      speech: 'الحمد لله الذي بنعمته تتم الصالحات، أهدي هذا الإنجاز ابتغاء مرضاة الله تعالى.'
    }
  };

  function getTrackForUi(subjectId, subjectName) {
    if (E().getSubjectTrackInfo) {
      return E().getSubjectTrackInfo({ subjectId: subjectId || 'quran', subjectName: subjectName || '' });
    }
    return {
      id: 'quran',
      label: 'القرآن الكريم',
      subjectLabel: 'القرآن الكريم',
      shortBadge: 'بطل القرآن',
      stageBanner: 'حفل تكريم أبطال رحاب القرآن',
      heroCardTitle: '🌟 بطاقة بطل القرآن 🌟',
      heroCardFilePrefix: 'بطاقة_بطل_القرآن',
      defaultAchType: 'hifz_quran',
      defaultBadge: HONOR_BADGES[0],
      defaultAchievement: 'حفظ القرآن الكريم وإتقان التلاوة بتفوق',
      footerTagline: 'هنا تُزرع بذور الإنجاز وتُحتفى بأهل القرآن',
      sessionUnit: 'حصة مباركة',
      attendancePlace: 'الحلقات',
      isQuran: true,
      u1Label: 'الأجزاء',
      u2Label: 'السور',
      u3Label: 'الدروس',
      announcerIntro: DEFAULT_ANNOUNCER.intro,
      announcerAch: DEFAULT_ANNOUNCER.ach,
      announcerOutro: DEFAULT_ANNOUNCER.outro
    };
  }

  function getThanksSpeechForTrack(targetKey, track) {
    if (targetKey === 'teacher_f' && track && track.thanksTeacherF) return track.thanksTeacherF;
    if (targetKey === 'teacher_m' && track && track.thanksTeacherM) return track.thanksTeacherM;
    if (targetKey === 'all' && track && track.thanksAll) return track.thanksAll;
    return (THANKS_TARGETS[targetKey] || THANKS_TARGETS.mother).speech;
  }

  function getClosingTextForTrack(closingKey, track) {
    if (closingKey === 'student_m' && track && track.closingM) return track.closingM;
    if (closingKey === 'student_f' && track && track.closingF) return track.closingF;
    if (closingKey === 'general' && track && track.closingGeneral) return track.closingGeneral;
    return CLOSING_TARGETS[closingKey] || CLOSING_TARGETS.general;
  }

  const CLOSING_TARGETS = {
    student_m: 'هنيئًا لك يا بطلنا الحبيب! واصل المسير على درب القرآن، بارك الله فيك ونفع بك 🌟',
    student_f: 'هنيئًا لكِ يا بطلتنا المتألقة! واصلي المسير على درب القرآن، بارك الله فيكِ ونفع بكِ 🌸',
    mother: 'شكرًا للأم الفاضلة على تعبها ودعائها وتشجيعها — جعل الله ابنها قرة عين لها في الدنيا والآخرة 🌸',
    father: 'تحية تقدير للأب الكريم على دعمه ورعايته المباركة — أنبت الله ذريتك نباتًا حسنًا 🌟',
    teacher_f: 'كل الشكر للمعلمة المخلصة على صبرها وعطائها وجهدها المبارك — جزاها الله خير الجزاء 🌺',
    teacher_m: 'كل التقدير للمعلم الفاضل على جهده وتوجيهه المثمر — بارك الله في علمه وعمله 🏆',
    both_parents: 'تحية فخر واعتزاز للوالدين الكريمين على دعمهم المتواصل لأبنائهم — بارك الله في أسرتكم المباركة 💖',
    general: 'بارك الله فيك وجعلك من أهل القرآن وخاصته، وكتب لك التوفيق والسداد في كل خطوة ✨'
  };

  const CARTOON_AVATARS = [
    { id: 'noor', label: 'شخصية نور (بنات)', src: 'assets/images/avatar-noor.jpg' },
    { id: 'layan', label: 'شخصية ليان (بنات)', src: 'assets/images/avatar-layan.jpg' },
    { id: 'kareem', label: 'شخصية كريم (أولاد)', src: 'assets/images/avatar-kareem.jpg' },
    { id: 'salem', label: 'شخصية سالم (أولاد)', src: 'assets/images/avatar-salem.jpg' }
  ];

  const DEFAULT_ANNOUNCER = {
    intro: 'والآن نرحب ببطلنا المتألق [اسم الطالب]! حيّوا بطل القرآن! ما شاء الله، بارك الله فيك!',
    ach: 'أحسنت يا بطل! يا له من إنجاز رائع! [تفاصيل الإنجاز]، ونحن اليوم نفتخر بك وباجتهادك. تحية خاصة لبطلنا على اجتهاده وانتظامه والتزامه بحلقاته. فخورون بك، ونسأل الله أن يجعلك من أهل القرآن وخاصته.',
    outro: 'ألف مبارك لبطلنا المتميز [اسم الطالب]، ننتظر منك إنجازات أكبر بإذن الله، ونسأل الله أن يبارك في علمك وعملك.'
  };

  let _domReady = false;
  let _confettiParticles = [];
  let _confettiRaf = 0;
  let _giftOpened = false;
  let _activeRecord = null;
  let _editingId = '';
  let _stagedPhotoDataUrl = '';
  let _soundMuted = false;
  let _textOnlyAnnouncer = false;
  let _curtainOpen = false;
  let _showTimers = [];
  let _currentPhase = 0;
  let _activeSubtab = 'stage'; // 'stage' | 'certs' | 'settings'
  let _lastFocusedRecordId = '';
  let _mountedRoleSig = '';

  function E() {
    return global.AyatCertificateEngine || {};
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isEducator() {
    if (!global.AyatAuthGate) return true;
    if (typeof global.AyatAuthGate.isOwner === 'function' && global.AyatAuthGate.isOwner()) return true;
    const u = typeof global.AyatAuthGate.getCurrentUserSync === 'function' ? global.AyatAuthGate.getCurrentUserSync() : null;
    if (!u) return false;
    return u.role === 'admin' || u.accountType !== 'parent';
  }

  function isOwnerAdmin() {
    return Boolean(!global.AyatAuthGate || (typeof global.AyatAuthGate.isOwner === 'function' && global.AyatAuthGate.isOwner()));
  }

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
    const trimmed = (Array.isArray(list) ? list : []).slice(0, 120);
    try {
      global.localStorage.setItem(LS_CEREMONIES, JSON.stringify(trimmed));
    } catch (_e) {
      // Fallback: strip optional large photos on oldest items if localStorage nears 5MB
      const compact = trimmed.map((x, idx) => (idx > 15 ? { ...x, photoDataUrl: '' } : x));
      try { global.localStorage.setItem(LS_CEREMONIES, JSON.stringify(compact)); } catch (_e2) {}
    }
  }

  function loadPrefs() {
    try {
      const raw = global.localStorage.getItem(LS_PREFS);
      const p = raw ? JSON.parse(raw) : {};
      _soundMuted = Boolean(p.muted);
      _textOnlyAnnouncer = Boolean(p.textOnly);
    } catch (_e) {}
  }

  function savePrefs() {
    try {
      global.localStorage.setItem(LS_PREFS, JSON.stringify({ muted: _soundMuted, textOnly: _textOnlyAnnouncer }));
    } catch (_e) {}
  }

  function safeAvatarUrl(raw, fallback) {
    if (E().safeDataUrlOrAsset) return E().safeDataUrlOrAsset(raw, fallback || 'assets/images/avatar-noor.jpg');
    return fallback || 'assets/images/avatar-noor.jpg';
  }

  function clearShowTimers() {
    while (_showTimers.length) {
      clearTimeout(_showTimers.pop());
    }
  }

  function speakTextIfAllowed(text) {
    const st = global.RNStorage ? global.RNStorage.getState().settings : { soundEnabled: true };
    if (_soundMuted || _textOnlyAnnouncer || (st && st.soundEnabled === false)) return;
    if (!text) return;
    if (global.RNAudio && typeof global.RNAudio.speakSafe === 'function') {
      global.RNAudio.speakSafe(text, { langPrefix: 'ar', rate: 0.94, pitch: 1.06 });
    }
  }

  function playEffectsIfAllowed(kind) {
    const st = global.RNStorage ? global.RNStorage.getState().settings : { soundEnabled: true };
    if (_soundMuted || (st && st.soundEnabled === false)) return;
    if (kind === 'win' || kind === 'all') {
      if (global.RNAudio && typeof global.RNAudio.playChime === 'function') {
        global.RNAudio.playChime('win');
      }
    }
    if (kind === 'clap' || kind === 'all') {
      if (global.WBRewards && typeof global.WBRewards.playApplauseAudio === 'function') {
        global.WBRewards.playApplauseAudio();
      }
    }
  }

  function playCeremonyAudio(studentName) {
    playEffectsIfAllowed('all');
    const phrase = studentName
      ? `ألف مبارك التكريم يا ${studentName}! أحسنت وبارك الله فيك`
      : 'ألف مبارك التكريم! أحسنتم وبارك الله فيكم';
    speakTextIfAllowed(phrase);
  }

  function launchConfetti(burstCount = 130) {
    const canvas = document.getElementById('cer-confetti-canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(320, Math.round(rect.width || 720));
    canvas.height = Math.max(320, Math.round(rect.height || 520));

    const colors = ['#ff3d94', '#fbbf24', '#38bdf8', '#34d399', '#a855f7', '#f472b6', '#facc15'];
    for (let i = 0; i < burstCount; i++) {
      _confettiParticles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 4.2,
        vy: 2.3 + Math.random() * 3.8,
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

  function interpolateScript(tpl, rec) {
    const ach = E().formatAchievementSentence ? E().formatAchievementSentence(rec) : (rec.achievement || '');
    return String(tpl || '')
      .replace(/\[اسم الطالب\]/g, rec.studentName || '')
      .replace(/\[تفاصيل الإنجاز\]/g, ach)
      .replace(/\[عدد الأجزاء أو السور\]/g, Number(rec.juzCount) > 0 ? `${rec.juzCount} أجزاء` : (Number(rec.surahCount) > 0 ? `${rec.surahCount} سورة` : ach))
      .replace(/\[عدد الدروس\]/g, Number(rec.lessonsCount) > 0 ? `${rec.lessonsCount} درسًا` : 'دروسك المتميزة');
  }

  function shouldHideRealPhotoForViewer(rec) {
    if (!rec) return false;
    const ed = isEducator();
    if (ed) return false;
    return Boolean(rec.hidePhotoInPublic);
  }

  function getDisplayAvatarForRecord(rec) {
    if (!rec) return 'assets/images/avatar-noor.jpg';
    const hidePhoto = shouldHideRealPhotoForViewer(rec);
    if (!hidePhoto && rec.photoDataUrl) {
      return safeAvatarUrl(rec.photoDataUrl, rec.cartoonAvatarSrc);
    }
    return safeAvatarUrl(rec.cartoonAvatarSrc, rec.certTheme === 'boy' ? 'assets/images/avatar-kareem.jpg' : 'assets/images/avatar-noor.jpg');
  }

  /** Automatically look up saved parent WhatsApp (or student WhatsApp if allowed) from student record or account directory. */
  function lookupSavedContactForChild(childId, studentName) {
    const st = global.RNStorage ? global.RNStorage.getState() : null;
    const kids = st && Array.isArray(st.children) ? st.children : [];
    const child = kids.find((c) => c.id === childId)
      || kids.find((c) => studentName && String(c.nickname || '').trim() === String(studentName || '').trim());
    if (child && (child.parentWa || (child.allowStudentWa && child.studentWa))) {
      return {
        parentName: child.parentName || 'ولي الأمر',
        wa: child.parentWa || child.studentWa || ''
      };
    }
    if (global.AyatAuthGate && typeof global.AyatAuthGate.getUsersMap === 'function') {
      const users = Object.values(global.AyatAuthGate.getUsersMap() || {});
      const parentMatch = users.find((u) => u && u.accountType === 'parent' && u.whatsapp);
      if (parentMatch) {
        return { parentName: parentMatch.name || 'ولي الأمر', wa: parentMatch.whatsapp };
      }
      const cur = global.AyatAuthGate.getCurrentUserSync ? global.AyatAuthGate.getCurrentUserSync() : null;
      if (cur && cur.whatsapp && cur.role !== 'admin') {
        return { parentName: cur.name || 'ولي الأمر', wa: cur.whatsapp };
      }
    }
    return { parentName: '', wa: '' };
  }

  /** Persist ceremony record safely to Firestore; strips parent phone & real photo if privacy toggle hides them in public view. */
  async function trySyncCeremonyCloud(rec) {
    try {
      if (!rec || !rec.id || !global.AyatAuthGate || typeof global.AyatAuthGate.getFirebaseHandles !== 'function') return false;
      const handles = global.AyatAuthGate.getFirebaseHandles();
      if (!handles || !handles.db || !handles.mods || !handles.auth || !handles.auth.currentUser) return false;
      if (!isOwnerAdmin()) return false;
      const { db, mods } = handles;
      const cloudSafeDoc = {
        id: String(rec.id),
        childId: String(rec.childId || ''),
        subjectId: String(rec.subjectId || 'quran').slice(0, 40),
        subjectName: String(rec.subjectName || '').slice(0, 80),
        mode: rec.mode === 'podium' ? 'podium' : 'solo',
        certTheme: rec.certTheme === 'boy' ? 'boy' : 'girl',
        studentName: String(rec.studentName || '').slice(0, 80),
        secondName: String(rec.secondName || '').slice(0, 60),
        thirdName: String(rec.thirdName || '').slice(0, 60),
        photoDataUrl: rec.hidePhotoInPublic ? '' : String(rec.photoDataUrl || '').slice(0, 180000),
        cartoonAvatarSrc: String(rec.cartoonAvatarSrc || 'assets/images/avatar-noor.jpg').slice(0, 160),
        publicConsent: Boolean(rec.publicConsent),
        hidePhotoInPublic: Boolean(rec.hidePhotoInPublic),
        achievementTypeId: String(rec.achievementTypeId || 'hifz_quran').slice(0, 40),
        achievementTypeLabel: String(rec.achievementTypeLabel || '').slice(0, 80),
        juzCount: Math.max(0, Number(rec.juzCount) || 0),
        surahCount: Math.max(0, Number(rec.surahCount) || 0),
        lessonsCount: Math.max(0, Number(rec.lessonsCount) || 0),
        achievement: String(rec.achievement || '').slice(0, 180),
        extraAchievement: String(rec.extraAchievement || '').slice(0, 140),
        sessionsCount: Math.max(0, Number(rec.sessionsCount) || 0),
        attendanceLevel: String(rec.attendanceLevel || '').slice(0, 80),
        showAttendance: Boolean(rec.showAttendance),
        honorTitle: String(rec.honorTitle || '').slice(0, 80),
        teacherName: String(rec.teacherName || '').slice(0, 80),
        thanksTarget: String(rec.thanksTarget || 'mother').slice(0, 40),
        thanksMessage: String(rec.thanksMessage || '').slice(0, 280),
        closingTarget: String(rec.closingTarget || 'general').slice(0, 40),
        closingMessage: String(rec.closingMessage || '').slice(0, 240),
        certified: Boolean(rec.certified),
        dateLabel: String(rec.dateLabel || '').slice(0, 60),
        createdAt: Number(rec.createdAt) || Date.now(),
        updatedAt: Date.now()
      };
      await mods.setDoc(mods.doc(db, 'ayat_ceremonies', rec.id), cloudSafeDoc, { merge: true });
      return true;
    } catch (_e) {
      return false;
    }
  }

  async function fetchCloudCeremonyById(cerId) {
    try {
      if (!cerId || !global.AyatAuthGate || typeof global.AyatAuthGate.getFirebaseHandles !== 'function') return null;
      const handles = global.AyatAuthGate.getFirebaseHandles();
      if (!handles || !handles.db || !handles.mods || !handles.auth || !handles.auth.currentUser) return null;
      const snap = await handles.mods.getDoc(handles.mods.doc(handles.db, 'ayat_ceremonies', cerId));
      return (snap && snap.exists()) ? snap.data() : null;
    } catch (_e) {
      return null;
    }
  }

  function mountShell() {
    const sec = document.getElementById('screen-ceremony');
    if (!sec) return null;
    const educator = isEducator();
    const owner = isOwnerAdmin();
    const roleSig = `${educator}:${owner}`;
    if (_domReady && _mountedRoleSig === roleSig && sec.querySelector('#cer-builder-form')) return sec;
    _domReady = true;
    _mountedRoleSig = roleSig;

    const cfg = E().getAcademyConfig ? E().getAcademyConfig() : {
      academyName: 'أكاديمية آيات',
      stageBannerTitle: 'حفل تكريم أبطال رحاب القرآن',
      logoDataUrl: 'assets/images/brand-ayat-academy.jpg',
      waTemplate: ''
    };
    const trackOpts = E().SUBJECT_TRACKS
      ? Object.values(E().SUBJECT_TRACKS).map((t) => `<option value="${esc(t.id)}">${esc(t.optionLabel)}</option>`).join('')
      : '<option value="quran">📖 القرآن الكريم والتجويد والقراءات</option>';

    sec.innerHTML = `
      <div class="cer-container">
        <div class="cer-hero">
          <div>
            <h1 class="cer-hero-title">🏆 <span id="cer-hero-banner-title">${esc(cfg.stageBannerTitle)}</span> — ختام العام الدراسي</h1>
            <p class="cer-hero-sub">حفل تفاعلي مستقل للقرآن الكريم ولأي مادة دراسية أخرى، بشخصية الطالب وصورته وإنجازه مع شهادة A4 فورية وإرسال واتساب</p>
          </div>
          <div class="cer-subnav">
            <button type="button" class="cer-subtab is-active" data-cer-tab="stage">🎭 المسرح والحفل</button>
            <button type="button" class="cer-subtab" data-cer-tab="certs">📜 الشهادات وسجل الإرسال</button>
            ${owner ? `<button type="button" class="cer-subtab" data-cer-tab="settings">⚙️ إعدادات الأكاديمية والواتساب</button>` : ''}
            <button type="button" id="cer-quick-celebrate-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#fbbf24,#d97706);box-shadow:0 5px 0 #92400e;color:#fff;">🎉 إطلاق احتفال فوري!</button>
          </div>
        </div>

        <!-- TAB 1: Main Stage & Teacher Control Panel -->
        <div id="cer-view-stage" class="cer-layout">
          <!-- Left Form: Teacher & Admin Complete Control Panel -->
          <form id="cer-builder-form" class="cer-builder-card ${educator ? '' : 'hidden'}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <h2 style="margin:0;font-size:1.08rem;font-weight:900;color:#831843;">🎖️ لوحة تحكم المعلمة — إعداد الحفل</h2>
              <button type="button" id="cer-new-reset-btn" class="lib-mini-btn" title="بدء طالب جديد">➕ طالب جديد</button>
            </div>

            <div class="cer-two-col">
              <div>
                <label class="cer-field-label" for="cer-mode-sel">نوع التتويج</label>
                <select id="cer-mode-sel" class="cer-input">
                  <option value="solo">👑 تكريم فردي ملكي</option>
                  <option value="podium">🥇 منصة الفائزين الثلاثة</option>
                </select>
              </div>
              <div>
                <label class="cer-field-label" for="cer-gender-sel">تصميم الشهادة</label>
                <select id="cer-gender-sel" class="cer-input">
                  <option value="girl">🌸 بنات (Baby Pink)</option>
                  <option value="boy">💎 أولاد (Baby Blue)</option>
                </select>
              </div>
            </div>

            <div class="cer-section-box" style="background:linear-gradient(135deg,#fff9fb,#f0f9ff);border-color:#f9a8d4;">
              <div>
                <label class="cer-field-label" for="cer-subject-sel">🎓 مجال / مادة التكريم (القرآن أو أي مادة أخرى)</label>
                <select id="cer-subject-sel" class="cer-input">${trackOpts}</select>
              </div>
              <div id="cer-subject-custom-wrap" class="hidden">
                <label class="cer-field-label" for="cer-subject-custom">اكتبي اسم المادة أو المسابقة *</label>
                <input type="text" id="cer-subject-custom" class="cer-input" maxlength="80" placeholder="مثال: الخط العربي / الفيزياء / الدراسات / الحساب الذهني" />
              </div>
            </div>

            <div>
              <label class="cer-field-label" for="cer-child-preset">اختيار طالب من ملفات المنصة</label>
              <select id="cer-child-preset" class="cer-input"></select>
            </div>

            <div>
              <label class="cer-field-label" for="cer-student-name">الاسم الثلاثي للطالب *</label>
              <input type="text" id="cer-student-name" class="cer-input" required maxlength="80" placeholder="مثال: أحمد عبد الرحمن محمد" />
            </div>

            <div id="cer-podium-extra" class="hidden" style="display:grid;gap:8px;">
              <div class="cer-two-col">
                <div>
                  <label class="cer-field-label" for="cer-podium-2-inp">🥈 المركز الثاني</label>
                  <input type="text" id="cer-podium-2-inp" class="cer-input" maxlength="60" placeholder="مثال: نور الهدى" />
                </div>
                <div>
                  <label class="cer-field-label" for="cer-podium-3-inp">🥉 المركز الثالث</label>
                  <input type="text" id="cer-podium-3-inp" class="cer-input" maxlength="60" placeholder="مثال: يوسف أحمد" />
                </div>
              </div>
            </div>

            <!-- Real Student Photo + Cartoon + Privacy -->
            <div class="cer-section-box">
              <div style="font-weight:900;font-size:0.84rem;color:#831843;">📸 صورة الطالب والشخصية المتحركة والخصوصية</div>
              <div style="display:flex;align-items:center;gap:10px;">
                <img id="cer-photo-preview" src="assets/images/avatar-noor.jpg" alt="صورة الطالب" style="width:54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid #f59e0b;background:#fff;" />
                <div style="flex:1;display:grid;gap:4px;">
                  <input type="file" id="cer-photo-file-inp" accept="image/*" class="cer-input" style="padding:5px;font-size:0.78rem;" />
                  <button type="button" id="cer-clear-photo-btn" class="lib-mini-btn" style="justify-self:start;">إزالة الصورة الحقيقية (استخدام كرتون)</button>
                </div>
              </div>
              <div>
                <label class="cer-field-label" for="cer-cartoon-sel">الشخصية الكرتونية البديلة / المرافقة</label>
                <select id="cer-cartoon-sel" class="cer-input">
                  ${CARTOON_AVATARS.map((c) => `<option value="${esc(c.src)}">${esc(c.label)}</option>`).join('')}
                </select>
              </div>
              <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="cer-public-consent-chk" checked />
                <span>موافقة ولي الأمر على العرض العام في لوحة الشرف</span>
              </label>
              <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="cer-hide-photo-public-chk" />
                <span>إظهار الشخصية الكرتونية بدل الصورة الحقيقية للعامة</span>
              </label>
            </div>

            <!-- Achievement Type & Metrics -->
            <div class="cer-section-box">
              <div style="font-weight:900;font-size:0.84rem;color:#831843;">📖 تفاصيل الإنجاز والحضور</div>
              <div class="cer-two-col">
                <div>
                  <label class="cer-field-label" for="cer-ach-type-sel">نوع الإنجاز</label>
                  <select id="cer-ach-type-sel" class="cer-input">
                    ${ACHIEVEMENT_TYPES.map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="cer-field-label" for="cer-badge-sel">الوسام / اللقب</label>
                  <select id="cer-badge-sel" class="cer-input">
                    ${HONOR_BADGES.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join('')}
                    <option value="__custom__">✏️ لقب / وسام مخصص...</option>
                  </select>
                </div>
              </div>
              <div id="cer-badge-custom-wrap" class="hidden">
                <label class="cer-field-label" for="cer-badge-custom">عنوان الوسام / اللقب المخصص</label>
                <input type="text" id="cer-badge-custom" class="cer-input" maxlength="80" placeholder="مثال: 🏆 بطلة الإملاء والخط" />
              </div>
              <div class="cer-three-col">
                <div>
                  <label class="cer-field-label" id="cer-lbl-u1" for="cer-juz-count">الأجزاء</label>
                  <input type="number" id="cer-juz-count" class="cer-input" min="0" max="500" placeholder="0" />
                </div>
                <div>
                  <label class="cer-field-label" id="cer-lbl-u2" for="cer-surah-count">السور</label>
                  <input type="number" id="cer-surah-count" class="cer-input" min="0" max="500" placeholder="0" />
                </div>
                <div>
                  <label class="cer-field-label" id="cer-lbl-u3" for="cer-lessons-count">الدروس</label>
                  <input type="number" id="cer-lessons-count" class="cer-input" min="0" max="500" placeholder="0" />
                </div>
              </div>
              <div>
                <label class="cer-field-label" for="cer-achievement-inp">ملخص الإنجاز الظاهر على الشهادة والمسرح *</label>
                <input type="text" id="cer-achievement-inp" class="cer-input" required maxlength="160" value="حفظ القرآن الكريم وإتقان التلاوة بتفوق" />
              </div>
              <div>
                <label class="cer-field-label" for="cer-extra-ach">إنجازات أخرى (اختياري)</label>
                <input type="text" id="cer-extra-ach" class="cer-input" maxlength="120" placeholder="مثال: التميز في الاختبارات، حسن الخط، أو مخارج الحروف" />
              </div>
              <div class="cer-two-col">
                <div>
                  <label class="cer-field-label" for="cer-sessions-count">عدد الحصص</label>
                  <input type="number" id="cer-sessions-count" class="cer-input" min="0" max="500" placeholder="24" />
                </div>
                <div>
                  <label class="cer-field-label" for="cer-attendance-sel">الانتظام بالحضور</label>
                  <select id="cer-attendance-sel" class="cer-input">
                    <option value="ممتاز ومواظب 100%">ممتاز ومواظب</option>
                    <option value="منتظم جدًا">منتظم جدًا</option>
                    <option value="ملتزم ومتعاون">ملتزم ومتعاون</option>
                  </select>
                </div>
              </div>
              <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="cer-show-attendance-chk" checked />
                <span>إظهار تميّز الطالب في الانتظام بالحضور على المسرح والشهادة</span>
              </label>
            </div>

            <!-- Heart Speech ("كلمة من القلب") + Teacher + Certificate Closing -->
            <div class="cer-section-box">
              <div style="font-weight:900;font-size:0.84rem;color:#831843;">💌 «كلمة من القلب» وبيانات المعلم والواتساب</div>
              <div class="cer-two-col">
                <div>
                  <label class="cer-field-label" for="cer-teacher-name">اسم المعلم / المعلمة</label>
                  <input type="text" id="cer-teacher-name" class="cer-input" maxlength="80" placeholder="أ. اسم المعلم/ة الحقيقي" />
                </div>
                <div>
                  <label class="cer-field-label" for="cer-parent-name">اسم ولي الأمر / المستلم</label>
                  <input type="text" id="cer-parent-name" class="cer-input" maxlength="80" placeholder="ولي أمر الطالب" />
                </div>
              </div>
              <div>
                <label class="cer-field-label" for="cer-parent-wa">رقم واتساب ولي الأمر (أو الطالب عند السماح)</label>
                <input type="tel" id="cer-parent-wa" class="cer-input" dir="ltr" placeholder="010xxxxxxxx أو +2010..." />
              </div>
              <div>
                <label class="cer-field-label" for="cer-thanks-target">رسالة الشكر موجّهة إلى</label>
                <select id="cer-thanks-target" class="cer-input">
                  ${Object.keys(THANKS_TARGETS).map((k) => `<option value="${esc(k)}">${esc(THANKS_TARGETS[k].label)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="cer-field-label" for="cer-thanks-msg">رسالة الطالب (قابلة للتعديل بالكامل)</label>
                <textarea id="cer-thanks-msg" rows="2" class="cer-input" maxlength="260">${esc(THANKS_TARGETS.mother.speech)}</textarea>
              </div>
              <div>
                <label class="cer-field-label" for="cer-closing-target">الرسالة الختامية على الشهادة موجهة إلى</label>
                <select id="cer-closing-target" class="cer-input">
                  <option value="student_m">الطالب</option>
                  <option value="student_f">الطالبة</option>
                  <option value="mother">الأم</option>
                  <option value="father">الأب</option>
                  <option value="teacher_f">المعلمة</option>
                  <option value="teacher_m">المعلم</option>
                  <option value="both_parents">الوالدين معًا</option>
                  <option value="general" selected>رسالة عامة</option>
                </select>
              </div>
              <div>
                <label class="cer-field-label" for="cer-note-inp">نص الرسالة الختامية / الدعاء</label>
                <textarea id="cer-note-inp" rows="2" class="cer-input" maxlength="220">${esc(CLOSING_TARGETS.general)}</textarea>
              </div>
            </div>

            <!-- Customizable Announcer Phrases -->
            <details class="cer-section-box">
              <summary style="font-weight:900;font-size:0.84rem;color:#831843;cursor:pointer;">🎙️ تخصيص عبارات المذيع (تعديل/حذف/إضافة)</summary>
              <div>
                <label class="cer-field-label" for="cer-announcer-intro">1. عبارة الترحيب والدخول</label>
                <textarea id="cer-announcer-intro" rows="2" class="cer-input" maxlength="240">${esc(DEFAULT_ANNOUNCER.intro)}</textarea>
              </div>
              <div>
                <label class="cer-field-label" for="cer-announcer-ach">2. فقرة الإعلان عن الإنجاز</label>
                <textarea id="cer-announcer-ach" rows="2" class="cer-input" maxlength="320">${esc(DEFAULT_ANNOUNCER.ach)}</textarea>
              </div>
              <div>
                <label class="cer-field-label" for="cer-announcer-outro">3. عبارة نهاية الحفل</label>
                <textarea id="cer-announcer-outro" rows="2" class="cer-input" maxlength="240">${esc(DEFAULT_ANNOUNCER.outro)}</textarea>
              </div>
            </details>

            <div class="cer-two-col">
              <button type="button" id="cer-preview-btn" class="btn-3d btn-sm btn-3d--sky">👁️ معاينة الحفل</button>
              <button type="button" id="cer-start-show-btn" class="btn-3d btn-sm btn-3d--gold">🎬 بدء الحفل التفاعلي</button>
            </div>

            <button type="submit" id="cer-launch-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 6px 0 #9d174d;color:#fff;width:100%;">
              🎊 حفظ بيانات الحفل وتجهيز التتويج
            </button>
          </form>

          <!-- Right Interactive Luxury Theater Stage + Cards -->
          <div style="display:grid;gap:18px;grid-column:${educator ? 'auto' : '1 / -1'};">
            <div class="cer-stage-card is-curtain-open" id="cer-stage-card">
              <div class="cer-islamic-lattice"></div>
              <div class="cer-spotlight cer-spotlight--gold"></div>
              <div class="cer-spotlight cer-spotlight--pink"></div>
              <div class="cer-curtain-top"></div>
              <div class="cer-curtain-wing cer-curtain-wing--left"></div>
              <div class="cer-curtain-wing cer-curtain-wing--right"></div>
              <canvas id="cer-confetti-canvas" class="cer-confetti-canvas"></canvas>

              <!-- Scene Progress Bar -->
              <div class="cer-phase-pills" id="cer-phase-pills">
                <button type="button" class="cer-phase-pill is-now" data-cer-phase="1">1. فتح الستارة</button>
                <button type="button" class="cer-phase-pill" data-cer-phase="2">2. دخول البطل</button>
                <button type="button" class="cer-phase-pill" data-cer-phase="3">3. الإنجاز</button>
                <button type="button" class="cer-phase-pill" data-cer-phase="4">4. كلمة من القلب</button>
                <button type="button" class="cer-phase-pill" data-cer-phase="5">5. التتويج والختام</button>
              </div>

              <div class="cer-stage-content">
                <!-- Grand Back Screen -->
                <div class="cer-big-screen">
                  <div class="cer-screen-academy">
                    <img id="cer-stage-logo-img" src="${esc(cfg.logoDataUrl)}" alt="شعار الأكاديمية" />
                    <span id="cer-stage-academy-title">${esc(cfg.stageBannerTitle)} • ${esc(cfg.academyName)}</span>
                  </div>
                  <div id="cer-stage-subject-pill" style="display:inline-block;margin:2px 0;padding:2px 12px;border-radius:999px;background:#fef3c7;border:1.5px solid #f59e0b;color:#92400e;font-size:0.78rem;font-weight:900;">📖 القرآن الكريم</div>
                  <div class="cer-badge-ribbon" id="cer-stage-badge">🏆 بطل القرآن الكريم</div>
                  <h2 class="cer-honoree-name" id="cer-stage-name">نور الصغيرة</h2>
                  <div class="cer-achievement-pill" id="cer-stage-ach">حفظ القرآن الكريم وإتقان التلاوة بتفوق</div>
                </div>

                <!-- Red Carpet + Hero Puppet -->
                <div class="cer-red-carpet-stage" id="cer-solo-center">
                  <div class="cer-puppet-actor is-center" id="cer-puppet-actor">
                    <div class="cer-stage-stars-orbit" id="cer-puppet-stars">✨ ⭐ ✨</div>
                    <div class="cer-puppet-crown">👑</div>
                    <div class="cer-puppet-head-wrap">
                      <img id="cer-puppet-avatar" src="assets/images/avatar-noor.jpg" alt="بطل التكريم" />
                    </div>
                    <div class="cer-puppet-torso" id="cer-puppet-torso">
                      <div class="cer-puppet-arm cer-puppet-arm--left"></div>
                      <span id="cer-puppet-torso-lbl">بطل القرآن</span>
                      <div class="cer-puppet-arm cer-puppet-arm--right"></div>
                    </div>
                  </div>
                  <div class="cer-gold-pedestal"></div>
                  <div class="cer-red-carpet"></div>
                </div>

                <div class="cer-centerpiece">
                  <button type="button" id="cer-gift-box-btn" class="cer-gift-btn" title="اضغط لفتح هديتك">
                    <span id="cer-gift-emoji" style="font-size:2.4rem;">🎁</span>
                    <span id="cer-gift-label" style="font-size:0.82rem;">افتح هديتك!</span>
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

                <!-- Dynamic Announcer / "كلمة من القلب" Bubble -->
                <div class="cer-announcer-box" id="cer-stage-announcer">
                  مرحبًا بكم في مسرح التكريم — اضغط «🎬 بدء الحفل التفاعلي» أو استمتع بالمشهد!
                </div>
                <p id="cer-stage-note" style="margin:2px 0 0;max-width:580px;font-weight:800;color:#fde68a;font-size:0.9rem;"></p>
              </div>

              <!-- Stage Controls -->
              <div class="cer-fx-bar">
                <button type="button" id="cer-stage-replay-btn" class="btn-3d btn-sm btn-3d--sky">🎬 تشغيل / إعادة الحفل</button>
                <button type="button" id="cer-curtain-toggle-btn" class="btn-3d btn-sm btn-3d--soft">🎭 فتح/إغلاق الستارة</button>
                <button type="button" id="cer-mute-toggle-btn" class="btn-3d btn-sm btn-3d--soft">🔊 الصوت: يعمل</button>
                <button type="button" id="cer-text-only-btn" class="btn-3d btn-sm btn-3d--soft">📝 النصوص + المذيع</button>
                <button type="button" id="cer-snapshot-memorial-btn" class="btn-3d btn-sm btn-3d--gold">📸 تحميل صورة التذكار</button>
                <button type="button" id="cer-fx-fireworks-btn" class="btn-3d btn-sm btn-3d--gold">🎆 ألعاب نارية</button>
                <button type="button" id="cer-fx-applause-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#ff3d94,#db1d74);box-shadow:0 5px 0 #9d174d;color:#fff;">👏 تصفيق وتشجيع</button>
              </div>
            </div>

            <!-- Certificate + Hero Card Dual Preview Card -->
            <div class="cer-cert-card">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
                <div>
                  <h3 id="cer-dual-heading" style="margin:0;color:#831843;font-size:1.08rem;font-weight:900;">📜 شهادة التقدير (A4 أفقي) و«بطاقة بطل القرآن»</h3>
                  <div id="cer-cert-approval-status" style="margin-top:4px;"></div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  <button type="button" id="cer-preview-cert-btn" class="btn-3d btn-sm btn-3d--soft">🔍 معاينة الشهادة</button>
                  ${educator ? `<button type="button" id="cer-edit-cert-btn" class="btn-3d btn-sm btn-3d--soft">✏️ تعديل الشهادة</button>` : ''}
                  ${educator ? `<button type="button" id="cer-approve-cert-btn" class="btn-3d btn-sm btn-3d--gold">✅ اعتماد الشهادة</button>` : ''}
                  <button type="button" id="cer-dl-pdf-btn" class="btn-3d btn-sm btn-3d--pink">📄 تحميل الشهادة PDF</button>
                  <button type="button" id="cer-dl-cert-btn" class="btn-3d btn-sm btn-3d--sky">🖼️ تحميل PNG</button>
                  <button type="button" id="cer-print-cert-btn" class="btn-3d btn-sm btn-3d--soft">🖨️ طباعة</button>
                  <button type="button" id="cer-wa-cert-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#22c55e,#15803d);box-shadow:0 5px 0 #14532d;color:#fff;">💬 إرسال عبر واتساب</button>
                </div>
              </div>

              <div class="cer-dual-previews">
                <div class="cer-cert-preview-wrap">
                  <canvas id="cer-cert-canvas" width="1754" height="1240"></canvas>
                </div>
                <div style="display:grid;gap:8px;">
                  <div class="cer-cert-preview-wrap">
                    <canvas id="cer-hero-card-canvas" width="1080" height="1350"></canvas>
                  </div>
                  <button type="button" id="cer-dl-hero-card-btn" class="btn-3d btn-sm btn-3d--gold" style="width:100%;">🏅 تحميل «بطاقة بطل القرآن»</button>
                </div>
              </div>
            </div>

            <!-- Student Independent Ceremonies / Honor Roll Archive -->
            <div class="cer-cert-card">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
                <h3 style="margin:0;color:#831843;font-size:1.08rem;font-weight:900;">🌟 سجل الحفلات المستقلة للطلاب (لوحة الشرف)</h3>
                ${owner ? `<button type="button" id="cer-batch-send-btn" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#22c55e,#15803d);box-shadow:0 4px 0 #14532d;color:#fff;">📨 إرسال شهادات جميع الطلاب</button>` : ''}
              </div>
              <div id="cer-archive-grid" class="cer-archive-grid"></div>
            </div>
          </div>
        </div>

        <!-- TAB 2: Admin Certificates Registry & WhatsApp Send Log -->
        <div id="cer-view-certs" class="hidden" style="display:grid;gap:16px;">
          <div class="cer-cert-card">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
              <h2 style="margin:0;font-size:1.15rem;color:#831843;">📋 سجل الشهادات الصادرة وحالة الاعتماد</h2>
              ${owner ? `<button type="button" id="cer-batch-send-btn-2" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#22c55e,#15803d);box-shadow:0 4px 0 #14532d;color:#fff;">📨 إرسال شهادات جميع الطلاب</button>` : ''}
            </div>
            <div class="cer-table-wrap">
              <table class="cer-table">
                <thead>
                  <tr>
                    <th>الطالب</th>
                    <th>المادة</th>
                    <th>المعلم/ة</th>
                    <th>التاريخ</th>
                    <th>الإنجاز</th>
                    <th>رقم المستلم</th>
                    <th>الاعتماد</th>
                    <th>الإجراءات</th>
                  </tr>
                </thead>
                <tbody id="cer-registry-tbody"></tbody>
              </table>
            </div>
          </div>

          <div class="cer-cert-card">
            <h2 style="margin:0;font-size:1.15rem;color:#831843;">📨 سجل محاولات الإرسال عبر واتساب</h2>
            <div class="cer-table-wrap">
              <table class="cer-table">
                <thead>
                  <tr>
                    <th>التوقيت</th>
                    <th>الطالب</th>
                    <th>المستلم والرقم</th>
                    <th>الطريقة</th>
                    <th>الحالة الفعلية</th>
                  </tr>
                </thead>
                <tbody id="cer-sendlog-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- TAB 3: Academy Branding, Logo & WhatsApp Cloud API Settings (Owner Only) -->
        ${owner ? `
          <div id="cer-view-settings" class="hidden">
            <form id="cer-academy-cfg-form" class="cer-cert-card" style="max-width:780px;margin:0 auto;">
              <h2 style="margin:0;color:#831843;">⚙️ إعدادات الأكاديمية والشعار وتكامل الواتساب</h2>
              <div class="cer-two-col">
                <div>
                  <label class="cer-field-label" for="cer-cfg-acad-name">اسم الأكاديمية</label>
                  <input id="cer-cfg-acad-name" class="cer-input" value="${esc(cfg.academyName)}" />
                </div>
                <div>
                  <label class="cer-field-label" for="cer-cfg-banner">عنوان شاشة المسرح الافتراضي (يتبدل تلقائيًا للمواد الأخرى إذا تركتِه الافتراضي)</label>
                  <input id="cer-cfg-banner" class="cer-input" value="${esc(cfg.stageBannerTitle)}" />
                </div>
              </div>
              <div class="cer-two-col">
                <div>
                  <label class="cer-field-label" for="cer-cfg-subtitle">الشعار النصي / العنوان الفرعي</label>
                  <input id="cer-cfg-subtitle" class="cer-input" value="${esc(cfg.academySubtitle)}" />
                </div>
                <div>
                  <label class="cer-field-label" for="cer-cfg-director">اسم مديرة الأكاديمية (اختياري للتوقيع)</label>
                  <input id="cer-cfg-director" class="cer-input" value="${esc(cfg.directorName)}" placeholder="اتركيه فارغًا إن لم ترغبي بتوقيع إضافي" />
                </div>
              </div>
              <div class="cer-section-box">
                <div style="font-weight:900;font-size:0.86rem;color:#831843;">🏅 شعار الأكاديمية المستقل (يحافظ افتراضيًا على اللوجو الأخضر والذهبي الأصلي)</div>
                <div style="display:flex;align-items:center;gap:12px;">
                  <img id="cer-cfg-logo-prev" src="${esc(cfg.logoDataUrl)}" alt="معاينة الشعار" style="width:62px;height:62px;border-radius:50%;object-fit:cover;border:2px solid #d4af37;" />
                  <input type="file" id="cer-cfg-logo-file" accept="image/*" class="cer-input" style="flex:1;" />
                  <button type="button" id="cer-cfg-logo-reset" class="lib-mini-btn">استعادة الشعار الأصلي</button>
                </div>
              </div>
              <div>
                <label class="cer-field-label" for="cer-cfg-wa-tpl">قالب رسالة الواتساب الجاهزة (يدعم {اسم_الطالب} و{المادة} و{الإنجاز} و{الدعاء} و{اسم_الأكاديمية})</label>
                <textarea id="cer-cfg-wa-tpl" rows="5" class="cer-input">${esc(cfg.waTemplate)}</textarea>
              </div>
              <div class="cer-section-box">
                <div style="font-weight:900;font-size:0.86rem;color:#065f46;">🔗 تكامل WhatsApp Business Cloud API (الطريقة الثانية — إرسال مباشر عبر خادم آمن)</div>
                <label style="display:flex;align-items:center;gap:6px;font-size:0.8rem;font-weight:800;cursor:pointer;">
                  <input type="checkbox" id="cer-cfg-wacloud-on" ${cfg.waCloudEnabled ? 'checked' : ''} />
                  <span>تفعيل الإرسال المباشر لملفات PDF عبر خادم Cloud API الوسيط</span>
                </label>
                <div class="cer-two-col">
                  <div>
                    <label class="cer-field-label" for="cer-cfg-wacloud-url">رابط الخادم الوسيط الآمن (HTTPS Proxy URL)</label>
                    <input id="cer-cfg-wacloud-url" type="url" dir="ltr" class="cer-input" value="${esc(cfg.waCloudProxyUrl)}" placeholder="https://your-relay.example.com/wa-cert" />
                  </div>
                  <div>
                    <label class="cer-field-label" for="cer-cfg-wacloud-pid">Phone Number ID (اختياري)</label>
                    <input id="cer-cfg-wacloud-pid" dir="ltr" class="cer-input" value="${esc(cfg.waCloudPhoneId)}" placeholder="مثال: 1092837465" />
                  </div>
                </div>
              </div>
              <button type="submit" class="btn-3d btn-sm btn-3d--pink">💾 حفظ إعدادات الأكاديمية والشعار والواتساب</button>
            </form>
          </div>
        ` : ''}
      </div>

      <!-- Host for Interactive Modals (Certificate Preview / WhatsApp Confirmation / Batch Send) -->
      <div id="cer-modal-host"></div>
    `;

    bindEvents();
    return sec;
  }

  function buildRecordFromForm(preserveEditing = false) {
    const mode = document.getElementById('cer-mode-sel')?.value || 'solo';
    const certTheme = document.getElementById('cer-gender-sel')?.value === 'boy' ? 'boy' : 'girl';
    const subjectId = document.getElementById('cer-subject-sel')?.value || 'quran';
    const subjectName = String(document.getElementById('cer-subject-custom')?.value || '').trim().slice(0, 80);
    const track = getTrackForUi(subjectId, subjectName);
    const studentName = String(document.getElementById('cer-student-name')?.value || 'نور الصغيرة').trim();
    const secondName = String(document.getElementById('cer-podium-2-inp')?.value || 'بطل المركز الثاني').trim();
    const thirdName = String(document.getElementById('cer-podium-3-inp')?.value || 'بطل المركز الثالث').trim();
    const achTypeId = document.getElementById('cer-ach-type-sel')?.value || track.defaultAchType || 'hifz_quran';
    const achTypeObj = ACHIEVEMENT_TYPES.find((x) => x.id === achTypeId);
    const badgeSelVal = document.getElementById('cer-badge-sel')?.value || track.defaultBadge;
    const honorTitle = badgeSelVal === '__custom__'
      ? (String(document.getElementById('cer-badge-custom')?.value || '').trim() || track.defaultBadge)
      : badgeSelVal;
    const juzCount = Math.max(0, Number(document.getElementById('cer-juz-count')?.value) || 0);
    const surahCount = Math.max(0, Number(document.getElementById('cer-surah-count')?.value) || 0);
    const lessonsCount = Math.max(0, Number(document.getElementById('cer-lessons-count')?.value) || 0);
    const achievement = String(document.getElementById('cer-achievement-inp')?.value || '').trim() || track.defaultAchievement;
    const extraAchievement = String(document.getElementById('cer-extra-ach')?.value || '').trim();
    const sessionsCount = Math.max(0, Number(document.getElementById('cer-sessions-count')?.value) || 0);
    const attendanceLevel = String(document.getElementById('cer-attendance-sel')?.value || 'ممتاز ومواظب 100%');
    const showAttendance = Boolean(document.getElementById('cer-show-attendance-chk')?.checked);
    const teacherName = String(document.getElementById('cer-teacher-name')?.value || '').trim();
    const parentName = String(document.getElementById('cer-parent-name')?.value || 'ولي الأمر').trim() || 'ولي الأمر';
    const parentWa = String(document.getElementById('cer-parent-wa')?.value || '').trim();
    const thanksTarget = document.getElementById('cer-thanks-target')?.value || 'mother';
    const thanksMessage = String(document.getElementById('cer-thanks-msg')?.value || '').trim();
    const closingTarget = document.getElementById('cer-closing-target')?.value || 'general';
    const note = String(document.getElementById('cer-note-inp')?.value || '').trim();
    const cartoonAvatarSrc = safeAvatarUrl(document.getElementById('cer-cartoon-sel')?.value, certTheme === 'boy' ? 'assets/images/avatar-kareem.jpg' : 'assets/images/avatar-noor.jpg');
    const publicConsent = Boolean(document.getElementById('cer-public-consent-chk')?.checked);
    const hidePhotoInPublic = Boolean(document.getElementById('cer-hide-photo-public-chk')?.checked);
    const childId = document.getElementById('cer-child-preset')?.value || '';
    const announcerIntro = String(document.getElementById('cer-announcer-intro')?.value || track.announcerIntro || DEFAULT_ANNOUNCER.intro).trim();
    const announcerAch = String(document.getElementById('cer-announcer-ach')?.value || track.announcerAch || DEFAULT_ANNOUNCER.ach).trim();
    const announcerOutro = String(document.getElementById('cer-announcer-outro')?.value || track.announcerOutro || DEFAULT_ANNOUNCER.outro).trim();

    const prevExisting = (preserveEditing && _editingId) ? loadLog().find((x) => x.id === _editingId) : null;
    return {
      id: prevExisting ? prevExisting.id : ('cer-' + Date.now()),
      childId,
      subjectId: track.id,
      subjectName,
      mode,
      certTheme,
      gender: certTheme,
      studentName,
      secondName,
      thirdName,
      photoDataUrl: _stagedPhotoDataUrl || (prevExisting ? prevExisting.photoDataUrl : ''),
      cartoonAvatarSrc,
      publicConsent,
      hidePhotoInPublic,
      achievementTypeId: achTypeId,
      achievementTypeLabel: achTypeObj ? achTypeObj.label : '',
      juzCount,
      surahCount,
      lessonsCount,
      achievement,
      extraAchievement,
      sessionsCount,
      attendanceLevel,
      showAttendance,
      honorTitle,
      teacherName,
      parentName,
      parentWa,
      thanksTarget,
      thanksMessage,
      closingTarget,
      closingMessage: note,
      note,
      announcerIntro,
      announcerAch,
      announcerOutro,
      certified: prevExisting ? Boolean(prevExisting.certified) : false,
      dateLabel: (prevExisting && prevExisting.dateLabel) || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }),
      createdAt: (prevExisting && prevExisting.createdAt) || Date.now(),
      updatedAt: Date.now()
    };
  }

  function syncSubjectUiLabels(track) {
    const lbl1 = document.getElementById('cer-lbl-u1');
    const lbl2 = document.getElementById('cer-lbl-u2');
    const lbl3 = document.getElementById('cer-lbl-u3');
    const customWrap = document.getElementById('cer-subject-custom-wrap');
    if (lbl1) lbl1.textContent = track.u1Label || 'الوحدات';
    if (lbl2) lbl2.textContent = track.u2Label || 'الإنجازات';
    if (lbl3) lbl3.textContent = track.u3Label || 'الدروس';
    if (customWrap) customWrap.classList.toggle('hidden', track.id !== 'custom');
  }

  function setBadgeControls(badgeTitle) {
    const sel = document.getElementById('cer-badge-sel');
    const wrap = document.getElementById('cer-badge-custom-wrap');
    const inp = document.getElementById('cer-badge-custom');
    if (!sel) return;
    const val = String(badgeTitle || '').trim();
    const isPreset = Array.from(sel.options).some((o) => o.value === val && o.value !== '__custom__');
    if (isPreset) {
      sel.value = val;
      if (wrap) wrap.classList.add('hidden');
    } else {
      sel.value = '__custom__';
      if (wrap) wrap.classList.remove('hidden');
      if (inp) inp.value = val;
    }
  }

  function populateFormFromRecord(rec) {
    if (!rec) return;
    _editingId = rec.id || '';
    _stagedPhotoDataUrl = safeAvatarUrl(rec.photoDataUrl, '');
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v != null ? String(v) : ''; };
    const setChk = (id, b) => { const el = document.getElementById(id); if (el) el.checked = Boolean(b); };

    const track = getTrackForUi(rec.subjectId || 'quran', rec.subjectName || '');
    setVal('cer-mode-sel', rec.mode || 'solo');
    setVal('cer-gender-sel', rec.certTheme || 'girl');
    setVal('cer-subject-sel', track.id);
    setVal('cer-subject-custom', rec.subjectName || '');
    syncSubjectUiLabels(track);
    setVal('cer-child-preset', rec.childId || '');
    setVal('cer-student-name', rec.studentName || '');
    setVal('cer-podium-2-inp', rec.secondName || '');
    setVal('cer-podium-3-inp', rec.thirdName || '');
    setVal('cer-ach-type-sel', rec.achievementTypeId || track.defaultAchType || 'hifz_quran');
    setBadgeControls(rec.honorTitle || track.defaultBadge || HONOR_BADGES[0]);
    setVal('cer-juz-count', rec.juzCount || '');
    setVal('cer-surah-count', rec.surahCount || '');
    setVal('cer-lessons-count', rec.lessonsCount || '');
    setVal('cer-achievement-inp', rec.achievement || track.defaultAchievement);
    setVal('cer-extra-ach', rec.extraAchievement || '');
    setVal('cer-sessions-count', rec.sessionsCount || '');
    setVal('cer-attendance-sel', rec.attendanceLevel || 'ممتاز ومواظب 100%');
    setChk('cer-show-attendance-chk', rec.showAttendance !== false);
    setVal('cer-teacher-name', rec.teacherName || '');
    setVal('cer-parent-name', rec.parentName || '');
    setVal('cer-parent-wa', rec.parentWa || '');
    setVal('cer-thanks-target', rec.thanksTarget || 'mother');
    setVal('cer-thanks-msg', rec.thanksMessage || getThanksSpeechForTrack(rec.thanksTarget || 'mother', track));
    setVal('cer-closing-target', rec.closingTarget || 'general');
    setVal('cer-note-inp', rec.closingMessage || rec.note || getClosingTextForTrack(rec.closingTarget || 'general', track));
    setVal('cer-cartoon-sel', rec.cartoonAvatarSrc || 'assets/images/avatar-noor.jpg');
    setChk('cer-public-consent-chk', rec.publicConsent !== false);
    setChk('cer-hide-photo-public-chk', Boolean(rec.hidePhotoInPublic));
    setVal('cer-announcer-intro', rec.announcerIntro || track.announcerIntro || DEFAULT_ANNOUNCER.intro);
    setVal('cer-announcer-ach', rec.announcerAch || track.announcerAch || DEFAULT_ANNOUNCER.ach);
    setVal('cer-announcer-outro', rec.announcerOutro || track.announcerOutro || DEFAULT_ANNOUNCER.outro);

    const prevImg = document.getElementById('cer-photo-preview');
    if (prevImg) prevImg.src = _stagedPhotoDataUrl || rec.cartoonAvatarSrc || 'assets/images/avatar-noor.jpg';
    const podiumExtra = document.getElementById('cer-podium-extra');
    if (podiumExtra) podiumExtra.classList.toggle('hidden', (rec.mode || 'solo') !== 'podium');
  }

  function updateApprovalBadge() {
    const el = document.getElementById('cer-cert-approval-status');
    if (!el || !_activeRecord) return;
    const isCert = Boolean(_activeRecord.certified);
    el.innerHTML = isCert
      ? `<span class="cer-cert-badge-ok">✅ الشهادة معتمدة وجاهزة للإرسال عبر واتساب</span>`
      : `<span class="cer-cert-badge-pending">⏳ مسودة للمعاينة — اضغطي «✅ اعتماد الشهادة» قبل الإرسال لولي الأمر</span>`;
  }

  function setActorPose(stateClass) {
    const actor = document.getElementById('cer-puppet-actor');
    if (!actor) return;
    actor.classList.remove('is-entering', 'is-center', 'is-waving', 'is-victory', 'is-exiting');
    stateClass.split(' ').filter(Boolean).forEach((c) => actor.classList.add(c));
  }

  function setPhaseHighlight(phaseNum) {
    _currentPhase = phaseNum;
    document.querySelectorAll('.cer-phase-pill').forEach((p) => {
      p.classList.toggle('is-now', Number(p.getAttribute('data-cer-phase')) === phaseNum);
    });
  }

  function showPhase(phaseNum, withAudio = false) {
    if (!_activeRecord) return;
    setPhaseHighlight(phaseNum);
    const stageCard = document.getElementById('cer-stage-card');
    const annBox = document.getElementById('cer-stage-announcer');
    const rec = _activeRecord;
    const cfg = E().getAcademyConfig ? E().getAcademyConfig() : { academyName: 'أكاديمية آيات', stageBannerTitle: 'حفل تكريم أبطال رحاب القرآن', academySubtitle: 'رحاب القرآن' };
    const track = getTrackForUi(rec.subjectId, rec.subjectName);
    const bannerTitle = E().resolveStageBanner ? E().resolveStageBanner(rec, cfg) : cfg.stageBannerTitle;

    if (phaseNum === 1) {
      _curtainOpen = false;
      if (stageCard) stageCard.classList.remove('is-curtain-open');
      setActorPose('');
      if (annBox) {
        annBox.classList.remove('cer-heart-speech');
        annBox.textContent = `🎭 يُرفع الستار عن ${bannerTitle}...`;
      }
      setTimeout(() => {
        _curtainOpen = true;
        if (stageCard) stageCard.classList.add('is-curtain-open');
      }, 380);
    } else if (phaseNum === 2) {
      _curtainOpen = true;
      if (stageCard) stageCard.classList.add('is-curtain-open');
      setActorPose('is-entering is-waving');
      const introTxt = interpolateScript(rec.announcerIntro || track.announcerIntro || DEFAULT_ANNOUNCER.intro, rec);
      if (annBox) {
        annBox.classList.remove('cer-heart-speech');
        annBox.textContent = `🎙️ ${introTxt}`;
      }
      if (withAudio) {
        playEffectsIfAllowed('win');
        speakTextIfAllowed(introTxt);
      }
    } else if (phaseNum === 3) {
      _curtainOpen = true;
      if (stageCard) stageCard.classList.add('is-curtain-open');
      setActorPose('is-center is-victory');
      let achTxt = interpolateScript(rec.announcerAch || track.announcerAch || DEFAULT_ANNOUNCER.ach, rec);
      if (rec.showAttendance && rec.attendanceLevel) {
        achTxt += ` · المواظبة: ${rec.attendanceLevel}${Number(rec.sessionsCount) > 0 ? ` (${rec.sessionsCount} ${track.sessionUnit})` : ''}`;
      }
      if (annBox) {
        annBox.classList.remove('cer-heart-speech');
        annBox.textContent = `🌟 ${achTxt}`;
      }
      launchConfetti(140);
      if (withAudio) {
        playEffectsIfAllowed('clap');
        speakTextIfAllowed(achTxt);
      }
    } else if (phaseNum === 4) {
      _curtainOpen = true;
      setActorPose('is-center is-waving');
      const targetObj = THANKS_TARGETS[rec.thanksTarget];
      const msg = String(rec.thanksMessage || '').trim() || getThanksSpeechForTrack(rec.thanksTarget, track);
      const hasRecipient = rec.thanksTarget && rec.thanksTarget !== 'none' && targetObj;
      if (annBox) {
        annBox.classList.add('cer-heart-speech');
        annBox.innerHTML = `<div style="font-size:0.86rem;color:#be185d;margin-bottom:4px;">💌 كلمة من القلب${hasRecipient ? ` — موجّهة إلى: ${esc(targetObj.label)}` : ''}</div><div>«${esc(msg)}»</div>`;
      }
      if (withAudio && msg) speakTextIfAllowed(msg);
    } else if (phaseNum === 5) {
      _curtainOpen = true;
      setActorPose('is-center is-victory');
      const outroTxt = `${interpolateScript(rec.announcerOutro || track.announcerOutro || DEFAULT_ANNOUNCER.outro, rec)} — ${track.isQuran ? (cfg.academySubtitle || 'رحاب القرآن') : track.subjectLabel}... ${track.footerTagline}.`;
      if (annBox) {
        annBox.classList.remove('cer-heart-speech');
        annBox.textContent = `🏆 ${outroTxt}`;
      }
      launchConfetti(180);
      if (withAudio) {
        playEffectsIfAllowed('all');
        speakTextIfAllowed(outroTxt);
      }
    }
  }

  function startInteractiveShow() {
    if (!_activeRecord) _activeRecord = buildRecordFromForm(true);
    applyRecordToStage(_activeRecord);
    clearShowTimers();
    showPhase(1, false);
    _showTimers.push(setTimeout(() => showPhase(2, true), 1650));
    _showTimers.push(setTimeout(() => showPhase(3, true), 6200));
    _showTimers.push(setTimeout(() => showPhase(4, true), 11800));
    _showTimers.push(setTimeout(() => showPhase(5, true), 17400));
    _showTimers.push(setTimeout(() => {
      setActorPose('is-center is-waving');
    }, 22000));
  }

  function applyRecordToStage(rec) {
    if (!rec) return;
    _activeRecord = rec;
    _giftOpened = false;

    const cfg = E().getAcademyConfig ? E().getAcademyConfig() : { academyName: 'أكاديمية آيات', stageBannerTitle: 'حفل تكريم أبطال رحاب القرآن', logoDataUrl: 'assets/images/brand-ayat-academy.jpg' };
    const track = getTrackForUi(rec.subjectId, rec.subjectName);
    const bannerTitle = E().resolveStageBanner ? E().resolveStageBanner(rec, cfg) : cfg.stageBannerTitle;
    const badgeEl = document.getElementById('cer-stage-badge');
    const nameEl = document.getElementById('cer-stage-name');
    const achEl = document.getElementById('cer-stage-ach');
    const noteEl = document.getElementById('cer-stage-note');
    const soloEl = document.getElementById('cer-solo-center');
    const podEl = document.getElementById('cer-podium-view');
    const giftBtn = document.getElementById('cer-gift-box-btn');
    const giftEmoji = document.getElementById('cer-gift-emoji');
    const giftLbl = document.getElementById('cer-gift-label');
    const avImg = document.getElementById('cer-puppet-avatar');
    const torso = document.getElementById('cer-puppet-torso');
    const torsoLbl = document.getElementById('cer-puppet-torso-lbl');
    const stageLogo = document.getElementById('cer-stage-logo-img');
    const stageAcadTitle = document.getElementById('cer-stage-academy-title');
    const subjectPill = document.getElementById('cer-stage-subject-pill');
    const heroBannerEl = document.getElementById('cer-hero-banner-title');
    const dualHeading = document.getElementById('cer-dual-heading');
    const dlHeroBtn = document.getElementById('cer-dl-hero-card-btn');

    if (badgeEl) badgeEl.textContent = rec.honorTitle || track.defaultBadge;
    if (nameEl) nameEl.textContent = rec.studentName;
    if (achEl) achEl.textContent = E().formatAchievementSentence ? E().formatAchievementSentence(rec) : rec.achievement;
    if (noteEl) noteEl.textContent = rec.closingMessage || rec.note || '';
    if (stageLogo) stageLogo.src = safeAvatarUrl(cfg.logoDataUrl, 'assets/images/brand-ayat-academy.jpg');
    if (stageAcadTitle) stageAcadTitle.textContent = `${bannerTitle} • ${cfg.academyName}`;
    if (subjectPill) subjectPill.textContent = `${track.isQuran ? '📖' : '🎓'} المادة: ${track.subjectLabel}`;
    if (heroBannerEl) heroBannerEl.textContent = bannerTitle;
    if (torsoLbl) torsoLbl.textContent = track.shortBadge;
    const cleanHeroTitle = track.heroCardTitle.replace(/🌟\s*/g, '').trim();
    if (dualHeading) dualHeading.textContent = `📜 شهادة التقدير (A4 أفقي) و«${cleanHeroTitle}»`;
    if (dlHeroBtn) dlHeroBtn.textContent = `🏅 تحميل «${cleanHeroTitle}»`;

    if (avImg) avImg.src = getDisplayAvatarForRecord(rec);
    if (torso) torso.classList.toggle('is-boy', rec.certTheme === 'boy');

    const isPodium = rec.mode === 'podium';
    if (soloEl) soloEl.classList.toggle('hidden', isPodium);
    if (podEl) podEl.classList.toggle('hidden', !isPodium);

    if (isPodium) {
      const p1 = document.getElementById('cer-p1-name');
      const p2 = document.getElementById('cer-p2-name');
      const p3 = document.getElementById('cer-p3-name');
      if (p1) p1.textContent = rec.studentName;
      if (p2) p2.textContent = rec.secondName || 'المركز الثاني';
      if (p3) p3.textContent = rec.thirdName || 'المركز الثالث';
    }

    if (giftBtn) giftBtn.classList.remove('is-opened');
    if (giftEmoji) giftEmoji.textContent = '🎁';
    if (giftLbl) giftLbl.textContent = 'افتح هديتك!';

    setActorPose('is-center');
    updateApprovalBadge();

    const certCv = document.getElementById('cer-cert-canvas');
    const heroCv = document.getElementById('cer-hero-card-canvas');
    const hidePhoto = shouldHideRealPhotoForViewer(rec);
    if (E().renderA4CertificateCanvas && certCv) {
      E().renderA4CertificateCanvas(certCv, rec, { hideRealPhoto: hidePhoto });
    }
    if (E().renderHeroCardCanvas && heroCv) {
      E().renderHeroCardCanvas(heroCv, rec, { hideRealPhoto: hidePhoto });
    }
  }

  function switchSubtab(tabId) {
    _activeSubtab = tabId;
    ['stage', 'certs', 'settings'].forEach((id) => {
      const el = document.getElementById(`cer-view-${id}`);
      if (el) el.classList.toggle('hidden', id !== tabId);
    });
    document.querySelectorAll('[data-cer-tab]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-cer-tab') === tabId);
    });
    if (tabId === 'certs') {
      renderRegistryAndLogs();
    }
  }

  function renderModalBackdrop(innerHtml, onMount) {
    const host = document.getElementById('cer-modal-host');
    if (!host) return;
    host.innerHTML = `<div class="cer-modal-backdrop" id="cer-modal-backdrop"><div class="cer-modal-box">${innerHtml}</div></div>`;
    const bd = document.getElementById('cer-modal-backdrop');
    bd?.addEventListener('click', (e) => {
      if (e.target === bd) host.innerHTML = '';
    });
    host.querySelector('[data-cer-close-modal]')?.addEventListener('click', () => { host.innerHTML = ''; });
    if (onMount) onMount(host);
  }

  async function renderRecordPdfBlob(rec) {
    const tmpCv = document.createElement('canvas');
    tmpCv.width = 1754;
    tmpCv.height = 1240;
    await E().renderA4CertificateCanvas(tmpCv, rec, { hideRealPhoto: shouldHideRealPhotoForViewer(rec) });
    return {
      pdfBlob: E().buildA4LandscapePdfBlobFromCanvas(tmpCv),
      previewDataUrl: tmpCv.toDataURL('image/png')
    };
  }

  async function openWhatsAppConfirmModal(rec) {
    if (!rec) return;
    if (!rec.certified) {
      alert('⚠️ لا يمكن إرسال الشهادة عبر واتساب قبل اعتمادها من المعلمة أو الإدارة — اضغطي «✅ اعتماد الشهادة» أولاً.');
      return;
    }
    const { pdfBlob, previewDataUrl } = await renderRecordPdfBlob(rec);
    const cfg = E().getAcademyConfig();
    const defaultWa = rec.parentWa || '';
    const defaultMsg = E().formatWaMessage(rec);
    const hasCloud = Boolean(cfg.waCloudEnabled && cfg.waCloudProxyUrl && /^https:\/\/.+/i.test(cfg.waCloudProxyUrl));

    renderModalBackdrop(`
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;color:#831843;">💬 تأكيد إرسال شهادة التقدير عبر واتساب</h3>
        <button type="button" class="lib-mini-btn" data-cer-close-modal="1">✕ إغلاق</button>
      </div>
      <div class="cer-two-col" style="background:#fff9fb;padding:10px;border-radius:14px;border:1.5px solid #fbcfe8;">
        <div><strong>اسم الطالب:</strong> ${esc(rec.studentName)}</div>
        <div><strong>اسم المستلم:</strong> <input id="cer-wa-recip-inp" class="cer-input" value="${esc(rec.parentName || 'ولي الأمر')}" style="padding:4px 8px;margin-top:2px;" /></div>
      </div>
      <div>
        <label class="cer-field-label" for="cer-wa-phone-inp">رقم واتساب المستلم (يمكن تعديله قبل الإرسال)</label>
        <input id="cer-wa-phone-inp" type="tel" dir="ltr" class="cer-input" value="${esc(defaultWa)}" placeholder="مثال: 010xxxxxxxx أو +2010..." />
      </div>
      <div>
        <label class="cer-field-label" for="cer-wa-msg-inp">رسالة التهنئة المرفقة</label>
        <textarea id="cer-wa-msg-inp" rows="4" class="cer-input">${esc(defaultMsg)}</textarea>
      </div>
      <div class="cer-cert-preview-wrap" style="max-height:220px;">
        <img src="${esc(previewDataUrl)}" alt="معاينة الشهادة" style="max-height:215px;width:auto;margin:0 auto;display:block;" />
      </div>
      <div id="cer-wa-send-status" class="hidden" style="padding:8px 12px;border-radius:12px;font-weight:800;font-size:0.84rem;"></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">
        <button type="button" id="cer-wa-exec-web" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#22c55e,#15803d);box-shadow:0 4px 0 #14532d;color:#fff;">
          📱 تجهيز ملف PDF وفتح واتساب
        </button>
        ${hasCloud ? `
          <button type="button" id="cer-wa-exec-cloud" class="btn-3d btn-sm btn-3d--sky">
            ☁️ إرسال ملف PDF مباشرة عبر Cloud API
          </button>
        ` : ''}
      </div>
    `, (host) => {
      const statusEl = document.getElementById('cer-wa-send-status');
      const showStatus = (txt, kind) => {
        if (!statusEl) return;
        statusEl.classList.remove('hidden');
        statusEl.style.background = kind === 'err' ? '#fef2f2' : kind === 'warn' ? '#fffbeb' : '#ecfdf5';
        statusEl.style.color = kind === 'err' ? '#991b1b' : kind === 'warn' ? '#92400e' : '#065f46';
        statusEl.textContent = txt;
      };

      const validateWa = () => {
        const raw = document.getElementById('cer-wa-phone-inp')?.value || '';
        const format = global.AyatAuthGate && global.AyatAuthGate.formatWaDigits;
        const digits = format ? format(raw) : String(raw).replace(/\D+/g, '');
        if (!digits || digits.length < 8) {
          throw new Error('يرجى إدخال رقم واتساب صحيح (8 أرقام على الأقل) قبل الإرسال.');
        }
        return {
          waDigits: digits,
          recipName: String(document.getElementById('cer-wa-recip-inp')?.value || 'ولي الأمر').trim() || 'ولي الأمر',
          msg: String(document.getElementById('cer-wa-msg-inp')?.value || defaultMsg).trim()
        };
      };

      document.getElementById('cer-wa-exec-web')?.addEventListener('click', async () => {
        try {
          const { waDigits, recipName, msg } = validateWa();
          const res = await E().sendViaWhatsAppWebAndPdf({ rec, waDigits, message: msg, pdfBlob });
          E().appendCertLog({
            ceremonyId: rec.id,
            studentName: rec.studentName,
            teacherName: rec.teacherName,
            dateLabel: rec.dateLabel,
            achievement: E().formatAchievementSentence(rec),
            recipientName: recipName,
            recipientWa: waDigits,
            method: res.usedNativeShare ? 'native_share_pdf' : 'wa_me_pdf_download',
            status: 'opened_whatsapp',
            statusLabel: res.usedNativeShare
              ? 'تمت مشاركة PDF عبر النظام — بانتظار تأكيد الإرسال'
              : `تم تحميل ${res.downloadedFilename} وفتح واتساب — أرفقي الملف وأكّدي الإرسال`
          });
          showStatus(
            res.usedNativeShare
              ? '✅ تم فتح قائمة المشاركة مع ملف PDF الشهادة — يرجى تأكيد الإرسال داخل واتساب.'
              : `✅ تم تحميل ملف الشهادة (${res.downloadedFilename}) وفتح محادثة واتساب — أرفقي الملف واضغطي إرسال داخل واتساب.`,
            'warn'
          );
          renderRegistryAndLogs();
        } catch (err) {
          showStatus(`⚠️ ${err && err.message ? err.message : 'تعذر الإرسال'}`, 'err');
        }
      });

      document.getElementById('cer-wa-exec-cloud')?.addEventListener('click', async () => {
        const btn = document.getElementById('cer-wa-exec-cloud');
        if (btn) btn.disabled = true;
        try {
          const { waDigits, recipName, msg } = validateWa();
          showStatus('⏳ جاري إرسال ملف الشهادة PDF فعليًا عبر WhatsApp Cloud API...', 'warn');
          const res = await E().sendViaWhatsAppCloudApi({ rec, waDigits, message: msg, pdfBlob });
          if (res && res.sent) {
            E().appendCertLog({
              ceremonyId: rec.id,
              studentName: rec.studentName,
              teacherName: rec.teacherName,
              dateLabel: rec.dateLabel,
              achievement: E().formatAchievementSentence(rec),
              recipientName: recipName,
              recipientWa: waDigits,
              method: 'whatsapp_cloud_api',
              status: 'sent_confirmed',
              statusLabel: `✅ تم التسليم عبر Cloud API (${res.messageId})`
            });
            showStatus(`✅ تم إرسال ملف الشهادة PDF بنجاح فعلي إلى الرقم (${waDigits})!`, 'ok');
            renderRegistryAndLogs();
          }
        } catch (err) {
          E().appendCertLog({
            ceremonyId: rec.id,
            studentName: rec.studentName,
            teacherName: rec.teacherName,
            dateLabel: rec.dateLabel,
            achievement: E().formatAchievementSentence(rec),
            recipientName: rec.parentName || 'ولي الأمر',
            recipientWa: document.getElementById('cer-wa-phone-inp')?.value || '',
            method: 'whatsapp_cloud_api',
            status: 'failed',
            statusLabel: `❌ فشل: ${err && err.message ? err.message.slice(0, 80) : 'خطأ اتصال'}`
          });
          showStatus(`❌ ${err && err.message ? err.message : 'فشل الإرسال عبر Cloud API'}`, 'err');
          renderRegistryAndLogs();
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    });
  }

  function openBatchSendModal() {
    if (!isOwnerAdmin()) return;
    const all = loadLog().filter((r) => r && r.certified);
    renderModalBackdrop(`
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;color:#831843;">📨 إرسال شهادات جميع الطلاب (مُعزول وآمن لكل ولي أمر)</h3>
        <button type="button" class="lib-mini-btn" data-cer-close-modal="1">✕ إغلاق</button>
      </div>
      <p style="margin:0;font-size:0.84rem;color:#475569;font-weight:700;">
        تُعرض هنا الشهادات المعتمدة فقط، ويُرسل كل طالب بشهادته ورقم ولي أمره بشكل منفصل لمنع إرسال شهادة طالب إلى رقم طالب آخر.
      </p>
      <div id="cer-batch-list" style="display:grid;gap:8px;">
        ${all.length ? all.map((r) => `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:10px;border:1.5px solid #fbcfe8;border-radius:14px;background:#fff9fb;">
            <div>
              <strong style="color:#831843;">${esc(r.studentName)}</strong>
              <div style="font-size:0.78rem;color:#475569;">${esc(r.achievement)} • ولي الأمر: ${esc(r.parentName || 'ولي الأمر')} (<span dir="ltr">${esc(r.parentWa || 'غير مسجل')}</span>)</div>
            </div>
            <button type="button" class="btn-3d btn-sm" style="background:linear-gradient(180deg,#22c55e,#15803d);color:#fff;" data-cer-batch-one="${esc(r.id)}">💬 مراجعة وإرسال</button>
          </div>
        `).join('') : '<div style="text-align:center;color:#92400e;font-weight:800;padding:16px;">لا توجد شهادات معتمدة بعد — اعتمدي الشهادات أولاً قبل الإرسال.</div>'}
      </div>
    `, (host) => {
      host.querySelectorAll('[data-cer-batch-one]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rec = loadLog().find((x) => x.id === btn.getAttribute('data-cer-batch-one'));
          if (rec) openWhatsAppConfirmModal(rec);
        });
      });
    });
  }

  function renderArchive() {
    const grid = document.getElementById('cer-archive-grid');
    if (!grid) return;
    const educator = isEducator();
    const activeChild = global.RNProfiles && typeof global.RNProfiles.getActiveChild === 'function' ? global.RNProfiles.getActiveChild() : null;

    let items = loadLog();
    if (!educator) {
      items = items.filter((it) => it.publicConsent !== false || (activeChild && it.childId === activeChild.id));
    }

    if (!items.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:#6b7280;font-weight:700;padding:18px;">لم يتم حفظ أي حفل تكريم بعد — اضغطي «🎊 حفظ بيانات الحفل وتجهيز التتويج» لتسجيل أول بطل!</div>`;
      return;
    }

    grid.innerHTML = items.map((item) => {
      const av = getDisplayAvatarForRecord(item);
      const tInfo = getTrackForUi(item.subjectId, item.subjectName);
      return `
        <div class="cer-archive-item">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${esc(av)}" alt="${esc(item.studentName)}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #fbbf24;" />
            <div>
              <div style="font-size:0.74rem;color:#0369a1;font-weight:900;">${esc(tInfo.subjectLabel)}</div>
              <div style="font-size:0.78rem;color:#b45309;font-weight:900;">${esc(item.honorTitle)}</div>
              <div style="font-size:1.02rem;color:#831843;font-weight:900;">${esc(item.studentName)}</div>
            </div>
          </div>
          <div style="font-size:0.8rem;color:#4b5563;font-weight:700;">${esc(E().formatAchievementSentence ? E().formatAchievementSentence(item) : item.achievement)}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.74rem;color:#9ca3af;">
            <span>${esc(item.dateLabel)}</span>
            <span>${item.certified ? '✅ معتمدة' : '⏳ مسودة'}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px;">
            <button type="button" class="lib-mini-btn lib-mini-btn--publish" data-cer-replay="${esc(item.id)}">🎬 تشغيل الحفل</button>
            <button type="button" class="lib-mini-btn" data-cer-link="${esc(item.id)}">🔗 رابط مستقل</button>
            ${educator ? `<button type="button" class="lib-mini-btn" data-cer-edit="${esc(item.id)}">✏️ تعديل</button>` : ''}
            ${educator ? `<button type="button" class="lib-mini-btn lib-mini-btn--danger" data-cer-del="${esc(item.id)}">🗑️</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-cer-replay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-cer-replay');
        const found = loadLog().find((x) => x.id === id);
        if (found) {
          if (educator) populateFormFromRecord(found);
          applyRecordToStage(found);
          startInteractiveShow();
        }
      });
    });

    grid.querySelectorAll('[data-cer-link]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-cer-link');
        const baseUrl = global.location ? `${global.location.origin}${global.location.pathname}` : '';
        const link = `${baseUrl}?ceremony=${encodeURIComponent(id)}`;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(link);
          }
          if (global.RNApp && typeof global.RNApp.showToast === 'function') {
            global.RNApp.showToast(`✅ تم نسخ رابط الحفل المستقل للطالب: ${link}`, 'success');
          }
        } catch (_e) {}
      });
    });

    grid.querySelectorAll('[data-cer-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!educator) return;
        const id = btn.getAttribute('data-cer-edit');
        const found = loadLog().find((x) => x.id === id);
        if (found) {
          populateFormFromRecord(found);
          applyRecordToStage(found);
          switchSubtab('stage');
          document.getElementById('cer-student-name')?.focus();
        }
      });
    });

    grid.querySelectorAll('[data-cer-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!educator) return;
        const id = btn.getAttribute('data-cer-del');
        saveLog(loadLog().filter((x) => x.id !== id));
        renderArchive();
        renderRegistryAndLogs();
      });
    });
  }

  function renderRegistryAndLogs() {
    const regBody = document.getElementById('cer-registry-tbody');
    const logBody = document.getElementById('cer-sendlog-tbody');
    const educator = isEducator();
    const list = loadLog();

    if (regBody) {
      const visibleList = educator ? list : list.filter((x) => x.publicConsent !== false);
      regBody.innerHTML = visibleList.map((r) => {
        const tInfo = getTrackForUi(r.subjectId, r.subjectName);
        return `
        <tr>
          <td><strong>${esc(r.studentName)}</strong> (${r.certTheme === 'boy' ? 'أولاد' : 'بنات'})</td>
          <td>${esc(tInfo.subjectLabel)}</td>
          <td>${esc(r.teacherName || '—')}</td>
          <td>${esc(r.dateLabel)}</td>
          <td>${esc(E().formatAchievementSentence ? E().formatAchievementSentence(r) : r.achievement)}</td>
          <td dir="ltr">${educator ? esc(r.parentWa || 'غير مسجل') : '🔒 محمي'}</td>
          <td>${r.certified ? '<span class="cer-cert-badge-ok">✅ معتمدة</span>' : '<span class="cer-cert-badge-pending">⏳ مسودة</span>'}</td>
          <td>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              <button type="button" class="lib-mini-btn" data-reg-pdf="${esc(r.id)}">📄 PDF</button>
              ${educator ? `<button type="button" class="lib-mini-btn lib-mini-btn--publish" data-reg-wa="${esc(r.id)}">💬 واتساب</button>` : ''}
            </div>
          </td>
        </tr>
      `;
      }).join('') || '<tr><td colspan="8" style="text-align:center;color:#64748b;">لا توجد شهادات مسجلة بعد.</td></tr>';

      regBody.querySelectorAll('[data-reg-pdf]').forEach((b) => {
        b.addEventListener('click', async () => {
          const rec = loadLog().find((x) => x.id === b.getAttribute('data-reg-pdf'));
          if (rec) {
            const { pdfBlob } = await renderRecordPdfBlob(rec);
            E().downloadBlob(pdfBlob, E().buildCleanFileName(rec.studentName, 'pdf'));
          }
        });
      });

      regBody.querySelectorAll('[data-reg-wa]').forEach((b) => {
        b.addEventListener('click', () => {
          const rec = loadLog().find((x) => x.id === b.getAttribute('data-reg-wa'));
          if (rec) openWhatsAppConfirmModal(rec);
        });
      });
    }

    if (logBody) {
      const logs = E().loadCertLogs ? E().loadCertLogs() : [];
      logBody.innerHTML = logs.map((l) => `
        <tr>
          <td>${esc(new Date(l.at).toLocaleString('ar-EG'))}</td>
          <td><strong>${esc(l.studentName)}</strong></td>
          <td>${esc(l.recipientName)} (<span dir="ltr">${educator ? esc(l.recipientWa) : '🔒'}</span>)</td>
          <td>${esc(l.method)}</td>
          <td><strong>${esc(l.statusLabel)}</strong></td>
        </tr>
      `).join('') || '<tr><td colspan="5" style="text-align:center;color:#64748b;">لم يتم إرسال أي شهادة عبر واتساب بعد.</td></tr>';
    }
  }

  function bindEvents() {
    document.querySelectorAll('[data-cer-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchSubtab(btn.getAttribute('data-cer-tab')));
    });

    document.querySelectorAll('[data-cer-phase]').forEach((btn) => {
      btn.addEventListener('click', () => {
        clearShowTimers();
        showPhase(Number(btn.getAttribute('data-cer-phase')) || 1, true);
      });
    });

    const modeSel = document.getElementById('cer-mode-sel');
    const podiumExtra = document.getElementById('cer-podium-extra');
    modeSel?.addEventListener('change', () => {
      if (podiumExtra) podiumExtra.classList.toggle('hidden', modeSel.value !== 'podium');
      applyRecordToStage(buildRecordFromForm(true));
    });

    document.getElementById('cer-gender-sel')?.addEventListener('change', (e) => {
      const carSel = document.getElementById('cer-cartoon-sel');
      if (carSel) {
        carSel.value = e.target.value === 'boy' ? 'assets/images/avatar-kareem.jpg' : 'assets/images/avatar-noor.jpg';
        if (!_stagedPhotoDataUrl) {
          const prev = document.getElementById('cer-photo-preview');
          if (prev) prev.src = carSel.value;
        }
      }
      applyRecordToStage(buildRecordFromForm(true));
    });

    document.getElementById('cer-cartoon-sel')?.addEventListener('change', (e) => {
      if (!_stagedPhotoDataUrl) {
        const prev = document.getElementById('cer-photo-preview');
        if (prev) prev.src = e.target.value;
      }
      applyRecordToStage(buildRecordFromForm(true));
    });

    document.getElementById('cer-photo-file-inp')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const dataUrl = await E().compressAvatarFile(f, 360);
        _stagedPhotoDataUrl = dataUrl;
        const prev = document.getElementById('cer-photo-preview');
        if (prev) prev.src = dataUrl;
        applyRecordToStage(buildRecordFromForm(true));
      } catch (err) {
        alert(err && err.message ? err.message : 'تعذر قراءة صورة الطالب.');
      }
    });

    document.getElementById('cer-clear-photo-btn')?.addEventListener('click', () => {
      _stagedPhotoDataUrl = '';
      const fInp = document.getElementById('cer-photo-file-inp');
      if (fInp) fInp.value = '';
      const prev = document.getElementById('cer-photo-preview');
      const car = document.getElementById('cer-cartoon-sel')?.value || 'assets/images/avatar-noor.jpg';
      if (prev) prev.src = car;
      applyRecordToStage(buildRecordFromForm(true));
    });

    let _lastAutoTrackSig = 'quran|';
    const applySubjectTrackToForm = () => {
      const subId = document.getElementById('cer-subject-sel')?.value || 'quran';
      const subName = String(document.getElementById('cer-subject-custom')?.value || '').trim();
      const [prevId, prevName] = _lastAutoTrackSig.split('|');
      const prevTrack = getTrackForUi(prevId, prevName);
      const nextTrack = getTrackForUi(subId, subName);
      syncSubjectUiLabels(nextTrack);

      const achTypeEl = document.getElementById('cer-ach-type-sel');
      if (achTypeEl && nextTrack.defaultAchType) achTypeEl.value = nextTrack.defaultAchType;
      setBadgeControls(nextTrack.defaultBadge);

      const achInp = document.getElementById('cer-achievement-inp');
      if (achInp) {
        const curAch = achInp.value.trim();
        if (!curAch || curAch === prevTrack.defaultAchievement || Object.values(E().SUBJECT_TRACKS || {}).some((t) => curAch === t.defaultAchievement) || curAch.startsWith('التفوق والتميز في مادة ')) {
          achInp.value = nextTrack.defaultAchievement;
        }
      }

      const tSel = document.getElementById('cer-thanks-target')?.value || 'mother';
      const tMsg = document.getElementById('cer-thanks-msg');
      if (tMsg && (tMsg.value.trim() === getThanksSpeechForTrack(tSel, prevTrack) || !tMsg.value.trim())) {
        tMsg.value = getThanksSpeechForTrack(tSel, nextTrack);
      }

      const cSel = document.getElementById('cer-closing-target')?.value || 'general';
      const nInp = document.getElementById('cer-note-inp');
      if (nInp && (nInp.value.trim() === getClosingTextForTrack(cSel, prevTrack) || !nInp.value.trim())) {
        nInp.value = getClosingTextForTrack(cSel, nextTrack);
      }

      const aIn = document.getElementById('cer-announcer-intro');
      const aAch = document.getElementById('cer-announcer-ach');
      const aOut = document.getElementById('cer-announcer-outro');
      if (aIn && aIn.value.trim() === (prevTrack.announcerIntro || DEFAULT_ANNOUNCER.intro)) {
        aIn.value = nextTrack.announcerIntro || DEFAULT_ANNOUNCER.intro;
      }
      if (aAch && aAch.value.trim() === (prevTrack.announcerAch || DEFAULT_ANNOUNCER.ach)) {
        aAch.value = nextTrack.announcerAch || DEFAULT_ANNOUNCER.ach;
      }
      if (aOut && aOut.value.trim() === (prevTrack.announcerOutro || DEFAULT_ANNOUNCER.outro)) {
        aOut.value = nextTrack.announcerOutro || DEFAULT_ANNOUNCER.outro;
      }

      _lastAutoTrackSig = `${subId}|${subName}`;
      applyRecordToStage(buildRecordFromForm(true));
    };

    document.getElementById('cer-subject-sel')?.addEventListener('change', applySubjectTrackToForm);
    document.getElementById('cer-subject-custom')?.addEventListener('input', applySubjectTrackToForm);

    document.getElementById('cer-badge-sel')?.addEventListener('change', (e) => {
      const wrap = document.getElementById('cer-badge-custom-wrap');
      const isCustom = e.target.value === '__custom__';
      if (wrap) wrap.classList.toggle('hidden', !isCustom);
      if (isCustom) {
        const curCustom = document.getElementById('cer-badge-custom');
        if (curCustom && !curCustom.value.trim()) {
          const track = getTrackForUi(document.getElementById('cer-subject-sel')?.value, document.getElementById('cer-subject-custom')?.value);
          curCustom.value = track.defaultBadge;
        }
      }
      applyRecordToStage(buildRecordFromForm(true));
    });
    document.getElementById('cer-badge-custom')?.addEventListener('input', () => applyRecordToStage(buildRecordFromForm(true)));

    document.getElementById('cer-thanks-target')?.addEventListener('change', (e) => {
      const track = getTrackForUi(document.getElementById('cer-subject-sel')?.value, document.getElementById('cer-subject-custom')?.value);
      const msgEl = document.getElementById('cer-thanks-msg');
      if (msgEl) msgEl.value = getThanksSpeechForTrack(e.target.value, track);
    });

    document.getElementById('cer-closing-target')?.addEventListener('change', (e) => {
      const track = getTrackForUi(document.getElementById('cer-subject-sel')?.value, document.getElementById('cer-subject-custom')?.value);
      const noteEl = document.getElementById('cer-note-inp');
      if (noteEl) noteEl.value = getClosingTextForTrack(e.target.value, track);
    });

    document.getElementById('cer-new-reset-btn')?.addEventListener('click', () => {
      _editingId = '';
      _stagedPhotoDataUrl = '';
      document.getElementById('cer-student-name').value = '';
      document.getElementById('cer-student-name').focus();
    });

    const presetSel = document.getElementById('cer-child-preset');
    presetSel?.addEventListener('change', () => {
      const opt = presetSel.options[presetSel.selectedIndex];
      if (opt && opt.value) {
        const stuName = opt.getAttribute('data-name') || opt.value;
        const nameInp = document.getElementById('cer-student-name');
        if (nameInp) nameInp.value = stuName;
        const hero = opt.getAttribute('data-hero') || '';
        const genderSel = document.getElementById('cer-gender-sel');
        if (genderSel && (hero === 'kareem' || hero === 'salem')) genderSel.value = 'boy';
        else if (genderSel && (hero === 'noor' || hero === 'layan')) genderSel.value = 'girl';
        const contact = lookupSavedContactForChild(opt.value, stuName);
        const waInp = document.getElementById('cer-parent-wa');
        const pNameInp = document.getElementById('cer-parent-name');
        if (waInp && contact.wa) waInp.value = contact.wa;
        if (pNameInp && contact.parentName) pNameInp.value = contact.parentName;
      }
    });

    document.getElementById('cer-builder-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!isEducator()) return;
      const rec = buildRecordFromForm(Boolean(_editingId));
      // Save guardian phone cleanly back onto local student profile so future certificates auto-fill
      if (rec.childId && rec.parentWa && global.RNStorage) {
        const st = global.RNStorage.getState();
        const k = (st.children || []).find((c) => c.id === rec.childId);
        if (k) {
          k.parentWa = rec.parentWa;
          k.parentName = rec.parentName;
          global.RNStorage.saveState();
        }
      }
      const list = loadLog();
      const idx = list.findIndex((x) => x.id === rec.id);
      if (idx >= 0) list[idx] = rec;
      else list.unshift(rec);
      _editingId = rec.id;
      saveLog(list);
      trySyncCeremonyCloud(rec);
      applyRecordToStage(rec);
      renderArchive();
      renderRegistryAndLogs();
      launchConfetti(170);
      playCeremonyAudio(rec.studentName);
    });

    document.getElementById('cer-preview-btn')?.addEventListener('click', () => {
      const rec = buildRecordFromForm(true);
      applyRecordToStage(rec);
      showPhase(2, false);
    });

    document.getElementById('cer-start-show-btn')?.addEventListener('click', startInteractiveShow);
    document.getElementById('cer-stage-replay-btn')?.addEventListener('click', startInteractiveShow);

    document.getElementById('cer-curtain-toggle-btn')?.addEventListener('click', () => {
      _curtainOpen = !_curtainOpen;
      document.getElementById('cer-stage-card')?.classList.toggle('is-curtain-open', _curtainOpen);
    });

    document.getElementById('cer-mute-toggle-btn')?.addEventListener('click', (e) => {
      _soundMuted = !_soundMuted;
      savePrefs();
      e.target.textContent = _soundMuted ? '🔇 الصوت: مكتوم' : '🔊 الصوت: يعمل';
      if (_soundMuted && global.speechSynthesis) try { global.speechSynthesis.cancel(); } catch (_e) {}
    });

    document.getElementById('cer-text-only-btn')?.addEventListener('click', (e) => {
      _textOnlyAnnouncer = !_textOnlyAnnouncer;
      savePrefs();
      e.target.textContent = _textOnlyAnnouncer ? '📝 نصوص فقط (صامت)' : '📝 النصوص + المذيع';
    });

    document.getElementById('cer-quick-celebrate-btn')?.addEventListener('click', () => {
      const rec = isEducator() ? buildRecordFromForm(true) : (_activeRecord || buildRecordFromForm(true));
      applyRecordToStage(rec);
      startInteractiveShow();
    });

    document.getElementById('cer-fx-fireworks-btn')?.addEventListener('click', () => launchConfetti(160));
    document.getElementById('cer-fx-applause-btn')?.addEventListener('click', () => {
      launchConfetti(110);
      playCeremonyAudio(_activeRecord ? _activeRecord.studentName : '');
    });

    document.getElementById('cer-gift-box-btn')?.addEventListener('click', () => {
      const btn = document.getElementById('cer-gift-box-btn');
      const em = document.getElementById('cer-gift-emoji');
      const lbl = document.getElementById('cer-gift-label');
      const track = _activeRecord ? getTrackForUi(_activeRecord.subjectId, _activeRecord.subjectName) : getTrackForUi('quran', '');
      _giftOpened = !_giftOpened;
      if (btn) btn.classList.toggle('is-opened', _giftOpened);
      if (em) em.textContent = _giftOpened ? '🏆' : '🎁';
      if (lbl) lbl.textContent = _giftOpened ? `وسام ${track.shortBadge} لك!` : 'افتح هديتك!';
      if (_giftOpened) {
        launchConfetti(180);
        playCeremonyAudio(_activeRecord ? _activeRecord.studentName : '');
      }
    });

    // Certificate Controls
    document.getElementById('cer-preview-cert-btn')?.addEventListener('click', () => {
      const cv = document.getElementById('cer-cert-canvas');
      if (!cv) return;
      const imgUrl = cv.toDataURL('image/png');
      renderModalBackdrop(`
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;color:#831843;">📜 معاينة شهادة التقدير (A4 أفقي)</h3>
          <button type="button" class="lib-mini-btn" data-cer-close-modal="1">✕ إغلاق</button>
        </div>
        <img src="${esc(imgUrl)}" alt="شهادة التقدير" style="width:100%;height:auto;border-radius:14px;border:2px solid #fbbf24;" />
      `);
    });

    document.getElementById('cer-edit-cert-btn')?.addEventListener('click', () => {
      switchSubtab('stage');
      document.getElementById('cer-student-name')?.focus();
    });

    document.getElementById('cer-approve-cert-btn')?.addEventListener('click', () => {
      if (!isEducator()) return;
      const rec = buildRecordFromForm(true);
      rec.certified = true;
      const list = loadLog();
      const idx = list.findIndex((x) => x.id === rec.id);
      if (idx >= 0) list[idx] = rec;
      else list.unshift(rec);
      _editingId = rec.id;
      saveLog(list);
      trySyncCeremonyCloud(rec);
      applyRecordToStage(rec);
      renderArchive();
      renderRegistryAndLogs();
    });

    document.getElementById('cer-dl-pdf-btn')?.addEventListener('click', () => {
      const cv = document.getElementById('cer-cert-canvas');
      const rec = _activeRecord || buildRecordFromForm(true);
      if (!cv) return;
      const pdfBlob = E().buildA4LandscapePdfBlobFromCanvas(cv);
      E().downloadBlob(pdfBlob, E().buildCleanFileName(rec.studentName, 'pdf'));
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

    document.getElementById('cer-dl-hero-card-btn')?.addEventListener('click', () => {
      const cv = document.getElementById('cer-hero-card-canvas');
      if (!cv) return;
      const track = _activeRecord ? getTrackForUi(_activeRecord.subjectId, _activeRecord.subjectName) : getTrackForUi('quran', '');
      const a = document.createElement('a');
      const cleanName = (_activeRecord && _activeRecord.studentName ? _activeRecord.studentName : 'hero_card').replace(/[^\w\u0600-\u06FF-]+/g, '_');
      a.download = `${track.heroCardFilePrefix || 'بطاقة_التكريم'}_${cleanName}.png`;
      a.href = cv.toDataURL('image/png');
      a.click();
    });

    document.getElementById('cer-snapshot-memorial-btn')?.addEventListener('click', () => {
      const cv = document.getElementById('cer-hero-card-canvas');
      if (!cv) return;
      const a = document.createElement('a');
      const cleanName = (_activeRecord && _activeRecord.studentName ? _activeRecord.studentName : 'memorial').replace(/[^\w\u0600-\u06FF-]+/g, '_');
      a.download = `صورة_تذكارية_الحفل_${cleanName}.png`;
      a.href = cv.toDataURL('image/png');
      a.click();
    });

    document.getElementById('cer-print-cert-btn')?.addEventListener('click', () => {
      global.print();
    });

    document.getElementById('cer-wa-cert-btn')?.addEventListener('click', () => {
      if (!isEducator()) {
        alert('إرسال الشهادة عبر واتساب متاح للمعلمة أو الإدارة فقط.');
        return;
      }
      const rec = _activeRecord || buildRecordFromForm(true);
      openWhatsAppConfirmModal(rec);
    });

    document.getElementById('cer-batch-send-btn')?.addEventListener('click', openBatchSendModal);
    document.getElementById('cer-batch-send-btn-2')?.addEventListener('click', openBatchSendModal);

    // Owner Settings Form
    document.getElementById('cer-cfg-logo-file')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const dataUrl = await E().compressAvatarFile(f, 320);
      E().saveAcademyConfig({ logoDataUrl: dataUrl });
      const prev = document.getElementById('cer-cfg-logo-prev');
      if (prev) prev.src = dataUrl;
      applyRecordToStage(_activeRecord || buildRecordFromForm(true));
    });

    document.getElementById('cer-cfg-logo-reset')?.addEventListener('click', () => {
      E().saveAcademyConfig({ logoDataUrl: E().DEFAULT_LOGO_PATH });
      const prev = document.getElementById('cer-cfg-logo-prev');
      if (prev) prev.src = E().DEFAULT_LOGO_PATH;
      applyRecordToStage(_activeRecord || buildRecordFromForm(true));
    });

    document.getElementById('cer-academy-cfg-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!isOwnerAdmin()) return;
      E().saveAcademyConfig({
        academyName: document.getElementById('cer-cfg-acad-name')?.value,
        stageBannerTitle: document.getElementById('cer-cfg-banner')?.value,
        academySubtitle: document.getElementById('cer-cfg-subtitle')?.value,
        directorName: document.getElementById('cer-cfg-director')?.value,
        waTemplate: document.getElementById('cer-cfg-wa-tpl')?.value,
        waCloudEnabled: Boolean(document.getElementById('cer-cfg-wacloud-on')?.checked),
        waCloudProxyUrl: document.getElementById('cer-cfg-wacloud-url')?.value,
        waCloudPhoneId: document.getElementById('cer-cfg-wacloud-pid')?.value
      });
      applyRecordToStage(_activeRecord || buildRecordFromForm(true));
      alert('✅ تم حفظ إعدادات الأكاديمية والشعار وتكامل الواتساب بنجاح ✓');
    });
  }

  function checkDeepLinkedCeremonyId() {
    try {
      const sp = new URLSearchParams(global.location ? global.location.search : '');
      return String(sp.get('ceremony') || '').trim();
    } catch (_e) {
      return '';
    }
  }

  async function refreshCeremony() {
    loadPrefs();
    mountShell();
    const st = global.RNStorage ? global.RNStorage.getState() : { children: [] };
    const children = Array.isArray(st.children) ? st.children : [];
    const presetSel = document.getElementById('cer-child-preset');
    if (presetSel) {
      presetSel.innerHTML = `<option value="">-- اختيار طالب من القائمة (اختياري) --</option>` +
        children.map((c) => `<option value="${esc(c.id)}" data-name="${esc(c.nickname)}" data-hero="${esc(c.heroId)}">${esc(c.nickname)} (⭐ ${Number(c.stars) || 0})</option>`).join('');
    }
    const nameInp = document.getElementById('cer-student-name');
    if (nameInp && !nameInp.value.trim() && children[0]) {
      nameInp.value = children[0].nickname || 'نور الصغيرة';
      const contact = lookupSavedContactForChild(children[0].id, children[0].nickname);
      const waInp = document.getElementById('cer-parent-wa');
      if (waInp && !waInp.value.trim() && contact.wa) waInp.value = contact.wa;
    }

    const muteBtn = document.getElementById('cer-mute-toggle-btn');
    if (muteBtn) muteBtn.textContent = _soundMuted ? '🔇 الصوت: مكتوم' : '🔊 الصوت: يعمل';
    const txtBtn = document.getElementById('cer-text-only-btn');
    if (txtBtn) txtBtn.textContent = _textOnlyAnnouncer ? '📝 نصوص فقط (صامت)' : '📝 النصوص + المذيع';

    const deepId = checkDeepLinkedCeremonyId();
    if (deepId && deepId !== _lastFocusedRecordId) {
      _lastFocusedRecordId = deepId;
      let found = loadLog().find((x) => x.id === deepId);
      if (!found) {
        found = await fetchCloudCeremonyById(deepId);
      }
      if (found) {
        if (isEducator()) populateFormFromRecord(found);
        applyRecordToStage(found);
      }
    }

    if (!_activeRecord) {
      applyRecordToStage(buildRecordFromForm(false));
    } else {
      applyRecordToStage(_activeRecord);
    }
    renderArchive();
    renderRegistryAndLogs();
  }

  global.AyatCeremonyScreen = {
    refreshCeremony,
    launchConfetti,
    startInteractiveShow,
    showPhase,
    THANKS_TARGETS,
    ACHIEVEMENT_TYPES
  };
})(window);
