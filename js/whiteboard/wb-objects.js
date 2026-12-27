/* ==========================================================================
   مدير العناصر التفاعلية فوق السبورة:
   الملاحظات اللاصقة 3D (14 شكلاً) · الصور · الإيموجي · المجسمات والأشكال الهندسية 2D/3D
   ========================================================================== */
(function (global) {
  'use strict';

  const STICKY_SHAPES = [
    { id: 'strawberry', ar: 'فراولة', en: 'Strawberry', img: 'assets/images/plush/note-strawberry.png', emoji: '🍓', bg: '#FF7FB4' },
    { id: 'apple', ar: 'تفاحة', en: 'Apple', img: 'assets/images/plush/note-apple.png', emoji: '🍎', bg: '#FF6B7F' },
    { id: 'banana', ar: 'موزة', en: 'Banana', img: 'assets/images/plush/note-banana.png', emoji: '🍌', bg: '#FACC15' },
    { id: 'orange', ar: 'برتقالة', en: 'Orange', img: 'assets/images/plush/note-orange.png', emoji: '🍊', bg: '#FB923C' },
    { id: 'watermelon', ar: 'بطيخة', en: 'Watermelon', img: 'assets/images/plush/note-watermelon.png', emoji: '🍉', bg: '#34D399' },
    { id: 'heart', ar: 'قلب', en: 'Heart', img: 'assets/images/plush/note-heart.png', emoji: '💖', bg: '#F472B6' },
    { id: 'star', ar: 'نجمة', en: 'Star', img: 'assets/images/plush/note-star.png', emoji: '⭐', bg: '#FBBF24' },
    { id: 'flower', ar: 'زهرة', en: 'Flower', img: 'assets/images/plush/note-flower.png', emoji: '🌸', bg: '#EC4899' },
    { id: 'cat', ar: 'قطة', en: 'Kitty Cat', img: 'assets/images/plush/note-cat.png', emoji: '🐱', bg: '#FF85BD' },
    { id: 'rabbit', ar: 'أرنب', en: 'Rabbit', img: 'assets/images/plush/note-rabbit.png', emoji: '🐰', bg: '#38BDF8' },
    { id: 'butterfly', ar: 'فراشة', en: 'Butterfly', img: 'assets/images/plush/note-butterfly.png', emoji: '🦋', bg: '#A78BFA' },
    { id: 'bear', ar: 'دب', en: 'Teddy Bear', img: 'assets/images/plush/note-bear.png', emoji: '🧸', bg: '#F59E0B' },
    { id: 'baby_bunny', ar: 'أرنب صغير', en: 'Baby Bunny', img: 'assets/images/plush/note-baby-bunny.png', emoji: '🐇', bg: '#22D3EE' },
    { id: 'cloud_rainbow', ar: 'غيمة لطيفة', en: 'Cloud Note', img: 'assets/images/plush/note-cloud.png', emoji: '🌈', bg: '#0EA5E9' }
  ];

  const STICKY_COLORS = ['#FF7FB4', '#38BDF8', '#FACC15', '#34D399', '#A78BFA', '#FB923C'];

  const GEOM_SHAPES = [
    { id: 'circle', ar: 'دائرة', en: 'Circle' },
    { id: 'square', ar: 'مربع', en: 'Square' },
    { id: 'rect', ar: 'مستطيل', en: 'Rectangle' },
    { id: 'rightTriangle', ar: 'مثلث قائم', en: 'Right Triangle' },
    { id: 'eqTriangle', ar: 'مثلث متساوي الأضلاع', en: 'Equilateral △' },
    { id: 'rhombus', ar: 'معين', en: 'Rhombus' },
    { id: 'parallelogram', ar: 'متوازي أضلاع', en: 'Parallelogram' },
    { id: 'angleLines', ar: 'خطوط وزوايا', en: 'Lines & Angles' },
    { id: 'cube3d', ar: 'مكعب 3D', en: '3D Cube' },
    { id: 'cylinder3d', ar: 'أسطوانة 3D', en: '3D Cylinder' },
    { id: 'cone3d', ar: 'مخروط 3D', en: '3D Cone' },
    { id: 'pyramid3d', ar: 'هرم 3D', en: '3D Pyramid' }
  ];

  const EMOJI_CATEGORIES = [
    { id: 'faces', ar: 'الوجوه', en: 'Faces', items: [
      ['😀','سعيد happy'],['😄','ابتسامة smile'],['🥰','حب love'],['😍','اعجاب adore'],['🤩','مبهر star'],['🥳','حفلة party'],['😇','ملاك angel'],['😊','لطيف blush'],['🤗','حضن hug'],['🤔','تفكير think'],['🤓','ذكي smart'],['😮','مندهش wow'],['😴','نوم sleep'],['😌','هادئ calm']
    ]},
    { id: 'joy', ar: 'الضحك والفرح', en: 'Joy', items: [
      ['😂','ضحك laugh'],['🤣','قهقهة lol'],['😆','فرح haha'],['😁','اسنان grin'],['🙌','تشجيع hooray'],['🎉','احتفال confetti'],['🎊','مبروك congrats'],['🎈','بالون balloon'],['🎁','هدية gift'],['🎀','فيونكة bow'],['🏆','كأس trophy'],['🥇','اول gold']
    ]},
    { id: 'clap', ar: 'التصفيق والتحفيز', en: 'Clap & Boost', items: [
      ['👏','تصفيق clap'],['👏🏻','تصفيق clap'],['👍','احسنت good'],['👌','ممتاز ok'],['💪','قوي strong'],['🏅','ميدالية medal'],['🥈','فضة silver'],['🥉','برونز bronze'],['💯','مية 100'],['✅','صح check'],['🌟','مبدع star']
    ]},
    { id: 'hearts', ar: 'القلوب', en: 'Hearts', items: [
      ['💖','قلب لامع sparkle heart'],['💗','قلب نابض pink heart'],['💓','قلب نبض beat'],['💞','قلوب hearts'],['💕','قلبان two hearts'],['❤️','احمر red heart'],['🩷','وردي pink'],['🩵','لبني sky'],['💜','بنفسجي purple'],['💛','اصفر yellow'],['💚','اخضر green'],['🧡','برتقالي orange'],['🤍','ابيض white']
    ]},
    { id: 'stars', ar: 'النجوم واللمعان', en: 'Stars', items: [
      ['⭐','نجمة star'],['🌟','نجمة ساطعة glow'],['✨','لمعان sparkle'],['💫','شهاب dizzy'],['🌠','نيزك shooting'],['☀️','شمس sun'],['🌙','هلال moon'],['🌈','قوس قزح rainbow'],['☁️','سحابة cloud'],['❄️','ثلج snow'],['⚡','برق flash'],['💥','تأثير boom']
    ]},
    { id: 'animals', ar: 'الحيوانات', en: 'Animals', items: [
      ['🐱','قطة cat'],['🐰','أرنب rabbit'],['🦋','فراشة butterfly'],['🐻','دب bear'],['🧸','دبدوب teddy'],['🐼','باندا panda'],['🦁','اسد lion'],['🐸','ضفدع frog'],['🐝','نحلة bee'],['🐢','سلحفاة turtle'],['🐥','كتكوت chick'],['🦊','ثعلب fox'],['🐬','دولفين dolphin'],['🦄','يونيكورن unicorn']
    ]},
    { id: 'food', ar: 'الفواكه والطعام', en: 'Fruits & Food', items: [
      ['🍓','فراولة strawberry'],['🍎','تفاحة apple'],['🍌','موزة banana'],['🍊','برتقالة orange'],['🍉','بطيخ watermelon'],['🍇','عنب grapes'],['🍒','كرز cherry'],['🍑','خوخ peach'],['🍍','اناناس pineapple'],['🥭','مانجو mango'],['🍔','برجر burger'],['🍕','بيتزا pizza'],['🧁','كب كيك cupcake'],['🍦','ايس كريم icecream'],['🍯','عسل honey']
    ]},
    { id: 'edu', ar: 'رموز تعليمية وإسلامية', en: 'Education & Quran', items: [
      ['📖','قرآن كتاب quran book'],['🕌','مسجد mosque'],['🕋','كعبة kaaba'],['📿','سبحة tasbih'],['✏️','قلم pencil'],['🖊️','قلم حبر pen'],['📏','مسطرة ruler'],['📐','مثلث triangle'],['🧮','عداد حاسبة math'],['🔬','مجهر science'],['🔭','تلسكوب space'],['💡','فكرة idea'],['🧠','عقل brain'],['➕','زائد plus'],['➖','ناقص minus'],['✖️','ضرب multiply'],['➗','قسمة divide'],['❓','سؤال question'],['❗','تنبيه alert']
    ]},
    { id: 'activity', ar: 'الأنشطة والطبيعة', en: 'Activities & Nature', items: [
      ['🌸','زهرة sakura'],['🌺','وردة hibiscus'],['🌻','عباد الشمس sunflower'],['🌷','توليب tulip'],['🌳','شجرة tree'],['🌴','نخلة palm'],['⚽','كرة football'],['🏀','سلة basketball'],['🎨','ألوان art'],['🎯','هدف target'],['🧩','بازل puzzle'],['🚂','قطار train'],['✈️','طائرة plane'],['🚀','صاروخ rocket'],['⛵','قارب boat']
    ]}
  ];

  let _selectedId = null;
  let _callbacks = {};

  function getLayer() {
    return document.getElementById('wb-objects-layer');
  }

  function nextId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function buildShapeSvg(type, w, h, color) {
    const c = color || '#EC4899';
    const fill = 'rgba(255, 228, 242, 0.55)';
    const skyFill = 'rgba(186, 230, 253, 0.58)';
    const strokeW = 4;
    let body = '';
    if (type === 'circle') {
      const r = Math.min(w, h) * 0.42;
      body = `<circle cx="${w / 2}" cy="${h / 2}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="${strokeW}"/>`;
    } else if (type === 'square') {
      const s = Math.min(w, h) * 0.78;
      body = `<rect x="${(w - s) / 2}" y="${(h - s) / 2}" width="${s}" height="${s}" rx="8" fill="${fill}" stroke="${c}" stroke-width="${strokeW}"/>`;
    } else if (type === 'rect') {
      body = `<rect x="10" y="16" width="${w - 20}" height="${h - 32}" rx="10" fill="${skyFill}" stroke="${c}" stroke-width="${strokeW}"/>`;
    } else if (type === 'rightTriangle') {
      body = `<polygon points="18,${h - 18} 18,18 ${w - 18},${h - 18}" fill="${fill}" stroke="${c}" stroke-width="${strokeW}" stroke-linejoin="round"/>
              <polyline points="18,${h - 40} 40,${h - 40} 40,${h - 18}" fill="none" stroke="${c}" stroke-width="2.5"/>`;
    } else if (type === 'eqTriangle') {
      body = `<polygon points="${w / 2},16 ${w - 18},${h - 18} 18,${h - 18}" fill="${skyFill}" stroke="${c}" stroke-width="${strokeW}" stroke-linejoin="round"/>`;
    } else if (type === 'rhombus') {
      body = `<polygon points="${w / 2},14 ${w - 14},${h / 2} ${w / 2},${h - 14} 14,${h / 2}" fill="${fill}" stroke="${c}" stroke-width="${strokeW}" stroke-linejoin="round"/>`;
    } else if (type === 'parallelogram') {
      body = `<polygon points="${w * 0.25},18 ${w - 14},18 ${w * 0.75},${h - 18} 14,${h - 18}" fill="${skyFill}" stroke="${c}" stroke-width="${strokeW}" stroke-linejoin="round"/>`;
    } else if (type === 'angleLines') {
      body = `<line x1="22" y1="${h - 24}" x2="${w - 18}" y2="${h - 24}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
              <line x1="22" y1="${h - 24}" x2="${w * 0.72}" y2="24" stroke="#0284C7" stroke-width="4" stroke-linecap="round"/>
              <path d="M 68 ${h - 24} A 46 46 0 0 0 54 ${h - 58}" fill="none" stroke="#F43F5E" stroke-width="3"/>
              <text x="74" y="${h - 44}" font-size="16" font-weight="bold" fill="#831843">45°</text>`;
    } else if (type === 'cube3d') {
      const m = w * 0.2, x0 = m, x1 = w - m * 1.4, y0 = h * 0.3, y1 = h - m * 0.8;
      const dx = m * 0.85, dy = -h * 0.16;
      body = `<polygon points="${x0},${y0} ${x1},${y0} ${x1 + dx},${y0 + dy} ${x0 + dx},${y0 + dy}" fill="#BAE6FD" stroke="${c}" stroke-width="3"/>
              <polygon points="${x1},${y0} ${x1 + dx},${y0 + dy} ${x1 + dx},${y1 + dy} ${x1},${y1}" fill="#FFC4DF" stroke="${c}" stroke-width="3"/>
              <rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#FFEAF4" stroke="${c}" stroke-width="3"/>
              <line x1="${x0}" y1="${y1}" x2="${x0 + dx}" y2="${y1 + dy}" stroke="${c}" stroke-dasharray="5 5" stroke-width="2"/>
              <line x1="${x0 + dx}" y1="${y0 + dy}" x2="${x0 + dx}" y2="${y1 + dy}" stroke="${c}" stroke-dasharray="5 5" stroke-width="2"/>`;
    } else if (type === 'cylinder3d') {
      const rx = w * 0.32, ry = h * 0.11, cx = w / 2, topY = h * 0.22, botY = h * 0.80;
      body = `<path d="M ${cx - rx} ${topY} L ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY} L ${cx + rx} ${topY} Z" fill="${skyFill}" stroke="${c}" stroke-width="3"/>
              <ellipse cx="${cx}" cy="${topY}" rx="${rx}" ry="${ry}" fill="#FFEAF4" stroke="${c}" stroke-width="3"/>`;
    } else if (type === 'cone3d') {
      const rx = w * 0.35, ry = h * 0.12, cx = w / 2, botY = h * 0.82;
      body = `<path d="M ${cx} 16 L ${cx + rx} ${botY} A ${rx} ${ry} 0 0 1 ${cx - rx} ${botY} Z" fill="${fill}" stroke="${c}" stroke-width="3"/>
              <ellipse cx="${cx}" cy="${botY}" rx="${rx}" ry="${ry}" fill="rgba(186,230,253,0.7)" stroke="${c}" stroke-width="2.5"/>`;
    } else if (type === 'pyramid3d') {
      const apexX = w * 0.5, apexY = 16;
      body = `<polygon points="${apexX},${apexY} 20,${h * 0.76} ${w * 0.55},${h * 0.88}" fill="#FFEAF4" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
              <polygon points="${apexX},${apexY} ${w * 0.55},${h * 0.88} ${w - 18},${h * 0.68}" fill="#BAE6FD" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
              <line x1="20" y1="${h * 0.76}" x2="${w - 18}" y2="${h * 0.68}" stroke="${c}" stroke-dasharray="5 4" stroke-width="2"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  }

  function snapshotMutation() {
    if (_callbacks.onCommit) _callbacks.onCommit();
  }

  function renderAll(page, opts) {
    const layer = getLayer();
    if (!layer || !page) return;
    layer.innerHTML = '';
    const mode = (opts && opts.interactionMode) || 'draw';
    const isOwner = Boolean(global.AyatAuthGate && global.AyatAuthGate.isOwner());

    (page.objects || []).forEach((obj) => {
      const visitorLocked = Boolean(obj.ownerLocked && !isOwner);
      const wrap = document.createElement('div');
      wrap.className = 'wb-obj' + (_selectedId === obj.id ? ' is-selected' : '') + (visitorLocked ? ' is-owner-locked' : '');
      wrap.dataset.objId = obj.id;
      wrap.tabIndex = 0;
      wrap.style.left = `${obj.x}px`;
      wrap.style.top = `${obj.y}px`;
      wrap.style.width = `${obj.w}px`;
      wrap.style.height = obj.kind === 'note' && obj.collapsed ? 'auto' : `${obj.h}px`;
      wrap.style.transform = `rotate(${obj.rot || 0}deg)`;
      // إذا كان وضع اليد (التحريك) مفعلاً أو العنصر مثبتاً مع وضع الرسم أو محمياً للزائر، تمر الأحداث بسلاسة
      wrap.style.pointerEvents = (mode === 'hand' || (visitorLocked && obj.kind !== 'note') || (obj.pinned && mode === 'draw')) ? 'none' : 'auto';

      // شريط التحكم بالعنصر (مخفي للعناصر الأصلية المحمية للزوار)
      if (!visitorLocked) {
        const ctrls = document.createElement('div');
        ctrls.className = 'wb-obj-controls';

        const pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = 'wb-obj-ctrl-btn';
        pinBtn.title = obj.pinned ? global.WBI18n.t('unpin') : global.WBI18n.t('pin');
        pinBtn.textContent = obj.pinned ? '🔒' : '📌';
        pinBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          obj.pinned = !obj.pinned;
          snapshotMutation();
          renderAll(page, opts);
        });

        const frontBtn = document.createElement('button');
        frontBtn.type = 'button';
        frontBtn.className = 'wb-obj-ctrl-btn';
        frontBtn.title = '↑';
        frontBtn.textContent = '⬆️';
        frontBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = page.objects.findIndex((o) => o.id === obj.id);
          if (idx >= 0 && idx < page.objects.length - 1) {
            const [item] = page.objects.splice(idx, 1);
            page.objects.push(item);
            snapshotMutation();
            renderAll(page, opts);
          }
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'wb-obj-ctrl-btn';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          page.objects = page.objects.filter((o) => o.id !== obj.id);
          if (_selectedId === obj.id) _selectedId = null;
          snapshotMutation();
          renderAll(page, opts);
        });

        ctrls.append(pinBtn, frontBtn, delBtn);
        wrap.appendChild(ctrls);
      }

      // المحتوى حسب النوع
      if (obj.kind === 'image') {
        const img = document.createElement('img');
        img.src = obj.src;
        img.alt = obj.name || 'صورة';
        img.draggable = false;
        img.style.cssText = 'width:100%;height:100%;object-fit:contain;border-radius:16px;display:block;pointer-events:none;box-shadow:0 10px 24px rgba(190,24,93,0.16);border:3px solid #fff;';
        wrap.appendChild(img);
      } else if (obj.kind === 'emoji') {
        const em = document.createElement('div');
        em.textContent = obj.emoji || '⭐';
        em.style.cssText = `width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:${Math.max(28, Math.floor(Math.min(obj.w, obj.h) * 0.78))}px;line-height:1;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.16));`;
        wrap.appendChild(em);
      } else if (obj.kind === 'shape') {
        const box = document.createElement('div');
        box.style.cssText = 'width:100%;height:100%;pointer-events:none;';
        box.innerHTML = buildShapeSvg(obj.shapeType, obj.w, obj.h, obj.color || '#EC4899');
        wrap.appendChild(box);
      } else if (obj.kind === 'note') {
        const shape = STICKY_SHAPES.find((s) => s.id === obj.shapeId) || STICKY_SHAPES[0];
        const card = document.createElement('div');
        card.className = 'wb-note-card' + (obj.collapsed ? ' is-collapsed' : '');
        card.style.background = `linear-gradient(155deg, ${obj.color || shape.bg} 0%, #FFFFFF 140%)`;

        const head = document.createElement('div');
        head.className = 'wb-note-header';

        const left = document.createElement('div');
        left.style.cssText = 'display:flex;align-items:center;gap:7px;';
        const iconImg = document.createElement('img');
        iconImg.className = 'wb-note-badge-img';
        iconImg.src = shape.img;
        iconImg.alt = shape.ar;
        iconImg.onerror = () => {
          iconImg.style.display = 'none';
          fallbackSpan.style.display = 'inline-block';
        };
        const fallbackSpan = document.createElement('span');
        fallbackSpan.textContent = shape.emoji;
        fallbackSpan.style.cssText = 'font-size:2rem;display:none;';

        const titleSpan = document.createElement('span');
        titleSpan.textContent = global.WBI18n.getLang() === 'en' ? shape.en : shape.ar;
        titleSpan.style.cssText = 'font-weight:900;font-size:0.86rem;color:#831843;';
        left.append(iconImg, fallbackSpan, titleSpan);

        const rightBtns = document.createElement('div');
        rightBtns.style.cssText = 'display:flex;gap:4px;';
        const togBtn = document.createElement('button');
        togBtn.type = 'button';
        togBtn.className = 'wb-obj-ctrl-btn';
        togBtn.textContent = obj.collapsed ? '🔽' : '➖';
        togBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          obj.collapsed = !obj.collapsed;
          snapshotMutation();
          renderAll(page, opts);
        });
        const closeNoteBtn = document.createElement('button');
        closeNoteBtn.type = 'button';
        closeNoteBtn.className = 'wb-obj-ctrl-btn';
        closeNoteBtn.textContent = '✕';
        closeNoteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (visitorLocked) return;
          page.objects = page.objects.filter((o) => o.id !== obj.id);
          snapshotMutation();
          renderAll(page, opts);
        });
        if (!visitorLocked) rightBtns.append(togBtn, closeNoteBtn);
        else rightBtns.append(togBtn);
        head.append(left, rightBtns);

        const ta = document.createElement('textarea');
        ta.className = 'wb-note-textarea';
        ta.value = obj.text || '';
        ta.readOnly = visitorLocked;
        ta.placeholder = global.WBI18n.getLang() === 'en' ? 'Write your note here...' : 'اكتبي ملاحظتك هنا...';
        ta.addEventListener('pointerdown', (e) => e.stopPropagation());
        ta.addEventListener('input', () => {
          if (visitorLocked) { ta.value = obj.text || ''; return; }
          obj.text = ta.value;
          global.WBStorage.scheduleSave();
        });

        const cols = document.createElement('div');
        cols.className = 'wb-note-colors';
        STICKY_COLORS.forEach((colHex) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'wb-note-color-dot';
          dot.style.background = colHex;
          dot.addEventListener('click', (e) => {
            e.stopPropagation();
            if (visitorLocked) return;
            obj.color = colHex;
            card.style.background = `linear-gradient(155deg, ${colHex} 0%, #FFFFFF 140%)`;
            global.WBStorage.scheduleSave();
          });
          cols.appendChild(dot);
        });

        if (!visitorLocked) card.append(head, ta, cols);
        else card.append(head, ta);
        wrap.appendChild(card);
      }

      // مقابض التكبير والتدوير
      if (!obj.pinned && !visitorLocked) {
        const resH = document.createElement('div');
        resH.className = 'wb-obj-resize-handle';
        attachResize(resH, wrap, obj, page);
        const rotH = document.createElement('div');
        rotH.className = 'wb-obj-rotate-handle';
        rotH.textContent = '↻';
        attachRotate(rotH, wrap, obj, page);
        wrap.append(resH, rotH);
      }

      // سحب العنصر دون تحريك السبورة
      wrap.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button') || e.target.closest('textarea') || e.target.closest('.wb-obj-resize-handle') || e.target.closest('.wb-obj-rotate-handle')) {
          return;
        }
        if (visitorLocked) return;
        e.stopPropagation();

        // وضع الممحاة للعناصر
        if (_callbacks.isObjectEraser && _callbacks.isObjectEraser()) {
          page.objects = page.objects.filter((o) => o.id !== obj.id);
          snapshotMutation();
          renderAll(page, opts);
          return;
        }

        _selectedId = obj.id;
        layer.querySelectorAll('.wb-obj').forEach((n) => n.classList.toggle('is-selected', n.dataset.objId === _selectedId));

        if (obj.pinned) return;
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = obj.x;
        const origY = obj.y;
        const zoom = _callbacks.getZoom ? _callbacks.getZoom() : 1;
        let moved = false;

        wrap.setPointerCapture(e.pointerId);
        const onMove = (ev) => {
          const dx = (ev.clientX - startX) / zoom;
          const dy = (ev.clientY - startY) / zoom;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
          obj.x = origX + dx;
          obj.y = origY + dy;
          wrap.style.left = `${obj.x}px`;
          wrap.style.top = `${obj.y}px`;
        };
        const onUp = () => {
          wrap.removeEventListener('pointermove', onMove);
          wrap.removeEventListener('pointerup', onUp);
          if (moved) snapshotMutation();
        };
        wrap.addEventListener('pointermove', onMove);
        wrap.addEventListener('pointerup', onUp);
      });

      layer.appendChild(wrap);
    });
  }

  function attachResize(handle, wrap, obj) {
    handle.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const startX = e.clientX, startY = e.clientY;
      const origW = obj.w, origH = obj.h;
      const zoom = _callbacks.getZoom ? _callbacks.getZoom() : 1;
      handle.setPointerCapture(e.pointerId);
      const onMove = (ev) => {
        obj.w = Math.max(64, origW + (ev.clientX - startX) / zoom);
        obj.h = Math.max(64, origH + (ev.clientY - startY) / zoom);
        wrap.style.width = `${obj.w}px`;
        wrap.style.height = obj.kind === 'note' && obj.collapsed ? 'auto' : `${obj.h}px`;
        if (obj.kind === 'emoji') {
          const d = wrap.querySelector('div:not(.wb-obj-controls):not(.wb-obj-resize-handle):not(.wb-obj-rotate-handle)');
          if (d) d.style.fontSize = `${Math.max(28, Math.floor(Math.min(obj.w, obj.h) * 0.78))}px`;
        } else if (obj.kind === 'shape') {
          const box = wrap.querySelector('div:not(.wb-obj-controls):not(.wb-obj-resize-handle):not(.wb-obj-rotate-handle)');
          if (box) box.innerHTML = buildShapeSvg(obj.shapeType, obj.w, obj.h, obj.color || '#EC4899');
        }
      };
      const onUp = () => {
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        snapshotMutation();
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
    });
  }

  function attachRotate(handle, wrap, obj) {
    handle.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const rect = wrap.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      handle.setPointerCapture(e.pointerId);
      const onMove = (ev) => {
        const ang = Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI) + 45;
        obj.rot = Math.round(ang);
        wrap.style.transform = `rotate(${obj.rot}deg)`;
      };
      const onUp = () => {
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        snapshotMutation();
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
    });
  }

  function centerCoords(w, h) {
    const pos = _callbacks.getViewportCenter ? _callbacks.getViewportCenter() : { x: 420, y: 260 };
    return { x: pos.x - w / 2, y: pos.y - h / 2 };
  }

  function addStickyNote(shapeId) {
    const page = global.WBStorage.getActivePage();
    const shape = STICKY_SHAPES.find((s) => s.id === shapeId) || STICKY_SHAPES[0];
    const w = 230, h = 195;
    const pt = centerCoords(w, h);
    const id = nextId('note');
    page.objects.push({
      id,
      kind: 'note',
      shapeId: shape.id,
      color: shape.bg,
      text: '',
      collapsed: false,
      x: pt.x,
      y: pt.y,
      w,
      h,
      rot: 0,
      pinned: false
    });
    _selectedId = id;
    snapshotMutation();
    if (_callbacks.requestRender) _callbacks.requestRender();
  }

  function addImageDataUrl(src, name, wOrig, hOrig) {
    const page = global.WBStorage.getActivePage();
    const ratio = wOrig && hOrig ? wOrig / hOrig : 1;
    const w = Math.min(340, Math.max(160, wOrig || 260));
    const h = Math.round(w / ratio);
    const pt = centerCoords(w, h);
    const id = nextId('img');
    page.objects.push({ id, kind: 'image', src, name: name || 'صورة', x: pt.x, y: pt.y, w, h, rot: 0, pinned: false });
    _selectedId = id;
    snapshotMutation();
    if (_callbacks.requestRender) _callbacks.requestRender();
  }

  function addEmoji(emojiChar) {
    const page = global.WBStorage.getActivePage();
    const size = 110;
    const pt = centerCoords(size, size);
    const id = nextId('em');
    page.objects.push({ id, kind: 'emoji', emoji: emojiChar, x: pt.x, y: pt.y, w: size, h: size, rot: 0, pinned: false });
    _selectedId = id;
    snapshotMutation();
    if (_callbacks.requestRender) _callbacks.requestRender();
  }

  function addGeomShape(shapeType, color) {
    const page = global.WBStorage.getActivePage();
    const w = 180, h = shapeType === 'rect' || shapeType === 'parallelogram' ? 130 : 170;
    const pt = centerCoords(w, h);
    const id = nextId('shp');
    page.objects.push({ id, kind: 'shape', shapeType, color: color || '#EC4899', x: pt.x, y: pt.y, w, h, rot: 0, pinned: false });
    _selectedId = id;
    snapshotMutation();
    if (_callbacks.requestRender) _callbacks.requestRender();
  }

  function clearSelection() {
    _selectedId = null;
    const layer = getLayer();
    if (layer) layer.querySelectorAll('.wb-obj.is-selected').forEach((n) => n.classList.remove('is-selected'));
  }

  function configure(cbs) {
    _callbacks = Object.assign(_callbacks, cbs || {});
  }

  global.WBObjects = {
    STICKY_SHAPES,
    GEOM_SHAPES,
    EMOJI_CATEGORIES,
    configure,
    renderAll,
    buildShapeSvg,
    addStickyNote,
    addImageDataUrl,
    addEmoji,
    addGeomShape,
    clearSelection
  };
})(window);
