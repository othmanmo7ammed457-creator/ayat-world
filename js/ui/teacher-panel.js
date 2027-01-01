/* ==========================================================================
   لوحة تحكم المعلم وولي الأمر — إدارة الأطفال، التسميع، السور الـ 114، والتتبع الشهري
   ========================================================================== */
(function (global) {
  'use strict';

  function escTp(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function openTeacherPanel() {
    global.RNStartScreen.disposeStartScene();
    if (global.RNChildHub && global.RNChildHub.disposeHubScene) global.RNChildHub.disposeHubScene();
    global.RNGameShell.destroyActiveGame();
    global.RNApp.showView('teacher');
    render();
    if (global.RNQuran && !global.RNQuran.isLoaded()) {
      global.RNQuran.initQuranLibrary().then(() => {
        if (!document.getElementById('screen-teacher')?.classList.contains('hidden')) renderVersePreview();
      }).catch(() => {});
    }
  }

  function render() {
    const st = global.RNStorage.getState();
    const child = global.RNProfiles.getActiveChild();
    const sum = global.RNProfiles.getChildSummary(child);
    const cfg = st.teacherConfig;
    const surahsMeta = global.RNQuran.getAllMeta();
    const catalog = global.RNGameCatalog || [];

    // 1. قائمة اختيار الطفل وتعديل بياناته
    const childSel = document.getElementById('tp-child-select');
    if (childSel) {
      childSel.innerHTML = st.children.map((c) => `<option value="${escTp(c.id)}" ${c.id === child.id ? 'selected' : ''}>${escTp(c.nickname)} (${Number(c.stars) || 0} نجمة)</option>`).join('');
    }
    const editNick = document.getElementById('tp-edit-nickname');
    if (editNick) editNick.value = child.nickname;
    const editHero = document.getElementById('tp-edit-hero');
    if (editHero) editHero.value = child.heroId;

    // 2. اختيار السورة والآيات واللعبة
    const surahSel = document.getElementById('tp-surah-select');
    if (surahSel && surahsMeta.length) {
      surahSel.innerHTML = surahsMeta.map((s) => `<option value="${Number(s.number)}" ${s.number === Number(cfg.selectedSurah) ? 'selected' : ''}>${Number(s.number)}. ${escTp(s.name)} (${Number(s.ayahCount)} آية — ${escTp(s.revelationType)})</option>`).join('');
    }
    const activeMeta = global.RNQuran.getSurahMeta(cfg.selectedSurah) || { ayahCount: 7, name: 'سُورَةُ ٱلْفَاتِحَةِ' };
    const fromEl = document.getElementById('tp-ayah-from');
    const toEl = document.getElementById('tp-ayah-to');
    if (fromEl) {
      fromEl.max = String(activeMeta.ayahCount);
      fromEl.value = String(Math.min(activeMeta.ayahCount, Number(cfg.ayahFrom) || 1));
    }
    if (toEl) {
      toEl.max = String(activeMeta.ayahCount);
      toEl.value = String(Math.min(activeMeta.ayahCount, Math.max(Number(cfg.ayahFrom) || 1, Number(cfg.ayahTo) || activeMeta.ayahCount)));
    }
    document.getElementById('tp-review-mode').value = cfg.reviewMode || 'range';
    document.getElementById('tp-diff-select').value = cfg.difficulty || 'easy';
    document.getElementById('tp-reciter-url').value = cfg.reciterUrl || '';

    const recHost = document.getElementById('tp-reciter-widget');
    if (recHost && global.AyatReciters && typeof global.AyatReciters.mountPlayerWidget === 'function') {
      global.AyatReciters.mountPlayerWidget(recHost, { surah: cfg.selectedSurah });
    }

    const gameSel = document.getElementById('tp-game-select');
    if (gameSel) {
      gameSel.innerHTML = catalog.length
        ? catalog.map((g) => `<option value="${Number(g.id)}" ${g.id === Number(cfg.selectedGameId) ? 'selected' : ''}>${Number(g.id)}. ${escTp(g.title)} (${escTp(g.world)})</option>`).join('')
        : '<option value="0">لا توجد ألعاب حالياً — وضع التسميع والمراجعة المباشر</option>';
    }

    // معاينة النص العثماني الموثوق للمقطع المختار
    renderVersePreview();

    // 3. بطاقة تتبع الطفل ومقارنة الأداء الشهري والنتائج
    renderChildProgressDetails(child, sum);
  }

  function renderVersePreview() {
    const st = global.RNStorage.getState();
    const cfg = st.teacherConfig;
    const ayahs = global.RNQuran.getAyahRange(cfg.selectedSurah, cfg.ayahFrom, cfg.ayahTo);
    const meta = global.RNQuran.getSurahMeta(cfg.selectedSurah);
    const box = document.getElementById('tp-verse-preview');
    const srcLbl = document.getElementById('tp-quran-source-lbl');
    if (srcLbl) srcLbl.textContent = `مصدر النص القرآني: ${global.RNQuran.getSourceLabel()} (${global.RNQuran.getAllMeta().length} سورة)`;
    if (box) {
      box.textContent = ayahs.length
        ? ayahs.map((a) => `${a.t} ﴿${a.n}﴾`).join(' ')
        : `اختر نطاقاً صحيحاً من ${meta ? meta.name : 'السورة'}`;
    }
  }

  function renderChildProgressDetails(child, sum) {
    const kpiWrap = document.getElementById('tp-child-kpis');
    if (kpiWrap) {
      kpiWrap.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
          <img src="${escTp(sum.hero.avatarImg)}" style="width:54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid #F59E0B;" alt="${escTp(child.nickname)}" />
          <div>
            <div style="font-weight:900;font-size:1.1rem;">${escTp(child.nickname)} — ${escTp(sum.rank.title)}</div>
            <div style="font-size:0.86rem;color:#47637D;">النجوم: ${Number(child.stars) || 0} • الألعاب المنجزة: ${Number(sum.completedGamesCount) || 0}/20 • المستوى الكلي: ${Number(sum.overallScorePct) || 0}%</div>
          </div>
        </div>
        <div class="trend-chip ${escTp(sum.trend.badgeClass)}" style="display:inline-block;margin-bottom:10px;">
          حالة التتبع الشهري: ${escTp(sum.trend.summaryText)}
        </div>
      `;
    }

    // رسم الأعمدة الشهرية للمقارنة بين الشهور (ارتفاع / انخفاض / ثبات)
    const barsEl = document.getElementById('tp-monthly-bars');
    if (barsEl) {
      const months = sum.trend.months;
      if (!months.length) {
        barsEl.innerHTML = '<div style="margin:auto;color:#64748B;">لم تُسجل جلسات شهرية بعد لهذا الطفل.</div>';
      } else {
        barsEl.innerHTML = months.map((m) => `
          <div class="month-col">
            <div class="month-score-lbl">${Number(m.avgScore) || 0}%</div>
            <div class="month-bar" style="height:${Math.max(14, Math.round((Number(m.avgScore) || 0) * 1.05))}px;" title="الجلسات: ${Number(m.count) || 0} • النجوم: ${Number(m.stars) || 0}"></div>
            <div class="month-name-lbl">${escTp(m.label)}</div>
          </div>
        `).join('');
      }
    }

    // السور المتقنة والسور قيد العمل ومواضع المراجعة
    const surahsBox = document.getElementById('tp-surahs-progress');
    if (surahsBox) {
      const masteredNames = child.masteredSurahs.map((num) => {
        const m = global.RNQuran.getSurahMeta(num);
        return `<span class="stat-chip" style="background:#DCFCE7;border-color:#86EFAC;">✅ ${escTp(m ? m.name : 'سورة ' + num)}</span>`;
      }).join(' ') || '<span style="color:#64748B;">لم تُعتمد سورة متقنة بعد.</span>';

      const workingNames = child.workingSurahs.map((num) => {
        const m = global.RNQuran.getSurahMeta(num);
        return `<span class="stat-chip">📖 ${escTp(m ? m.name : 'سورة ' + num)}</span>`;
      }).join(' ');

      const reviewItems = (child.reviewQueue || []).map((r, i) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;margin-top:6px;">
          <span style="font-size:0.86rem;"><strong>${escTp(r.surahName)}</strong> (آية ${Number(r.ayahFrom) || 1}–${Number(r.ayahTo) || 1}) — ${escTp(r.note || 'مراجعة')}</span>
          <button type="button" class="btn-3d btn-sm btn-3d--sky" data-start-review="${i}">بدء المراجعة</button>
        </div>
      `).join('') || '<div style="font-size:0.86rem;color:#16A34A;margin-top:6px;">لا توجد مقاطع معلّقة للمراجعة حالياً.</div>';

      surahsBox.innerHTML = `
        <div style="margin-bottom:8px;"><strong>السور التي أتقن تسميعها بتقييم المعلم:</strong><div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:6px;">${masteredNames}</div></div>
        <div style="margin-bottom:8px;"><strong>السور التي يعمل عليها:</strong><div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:6px;">${workingNames}</div></div>
        <div><strong>المواضع التي تحتاج لمراجعة:</strong>${reviewItems}</div>
      `;

      surahsBox.querySelectorAll('[data-start-review]').forEach((b) => {
        b.addEventListener('click', () => {
          const item = child.reviewQueue[Number(b.getAttribute('data-start-review'))];
          if (!item) return;
          const st = global.RNStorage.getState();
          st.teacherConfig.selectedSurah = item.surahNumber;
          st.teacherConfig.ayahFrom = item.ayahFrom;
          st.teacherConfig.ayahTo = item.ayahTo;
          st.teacherConfig.reviewMode = 'range';
          global.RNStorage.saveState();
          global.RNGameShell.launchGame(18);
        });
      });
    }

    // سجل الأنشطة السابقة مع زر "إعادة النشاط"
    const tbody = document.getElementById('tp-sessions-tbody');
    if (tbody) {
      const cat = global.RNGameCatalog || [];
      const recent = (child.sessions || []).slice().reverse().slice(0, 12);
      tbody.innerHTML = recent.map((s) => {
        const g = cat.find((x) => x.id === Number(s.gameId));
        const m = global.RNQuran.getSurahMeta(s.surahNumber);
        const vLabel = s.verdict === 'correct' ? '✅ أتقن التسميع' : s.verdict === 'review' ? '🔁 يحتاج مراجعة' : '🎮 نشاط تدريبي';
        const gTitle = g ? g.title : 'جلسة تسميع ومراجعة';
        const canReplay = Boolean(g);
        return `
          <tr>
            <td>${escTp(String(s.dateISO).slice(0, 10))}</td>
            <td>${escTp(gTitle)}</td>
            <td>${escTp(m ? m.shortName : 'سورة ' + s.surahNumber)} (${Number(s.ayahFrom) || 1}–${Number(s.ayahTo) || 1})</td>
            <td><strong>${Number(s.scorePct) || 0}%</strong> (⭐${Number(s.starsEarned) || 0})</td>
            <td>${vLabel}</td>
            <td>${canReplay ? `<button type="button" class="btn-3d btn-sm btn-3d--soft" data-replay-game="${Number(s.gameId) || 0}" data-replay-surah="${Number(s.surahNumber) || 1}" data-replay-from="${Number(s.ayahFrom) || 1}" data-replay-to="${Number(s.ayahTo) || 1}">إعادة</button>` : '<span style="color:#64748B;font-size:0.8rem;">تقييم معلم</span>'}</td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="6" style="text-align:center;color:#64748B;">لا توجد جلسات مسجلة بعد.</td></tr>';

      tbody.querySelectorAll('[data-replay-game]').forEach((b) => {
        b.addEventListener('click', () => {
          const st = global.RNStorage.getState();
          st.teacherConfig.selectedSurah = Number(b.getAttribute('data-replay-surah')) || 1;
          st.teacherConfig.ayahFrom = Number(b.getAttribute('data-replay-from')) || 1;
          st.teacherConfig.ayahTo = Number(b.getAttribute('data-replay-to')) || 7;
          st.teacherConfig.selectedGameId = Number(b.getAttribute('data-replay-game')) || 1;
          global.RNStorage.saveState();
          global.RNGameShell.launchGame(st.teacherConfig.selectedGameId);
        });
      });
    }
  }

  function bindEvents() {
    document.getElementById('tp-child-select')?.addEventListener('change', (e) => {
      global.RNProfiles.setActiveChild(e.target.value);
      global.RNApp.refreshTopBar();
      render();
    });

    document.getElementById('tp-add-child-btn')?.addEventListener('click', () => {
      const nick = document.getElementById('tp-new-nickname').value;
      const hero = document.getElementById('tp-new-hero').value;
      global.RNProfiles.addChild(nick, hero);
      document.getElementById('tp-new-nickname').value = '';
      global.RNApp.refreshTopBar();
      global.RNApp.showToast('تم إنشاء ملف الطفل المستقل بنجاح.', 'success');
      render();
    });

    document.getElementById('tp-save-child-btn')?.addEventListener('click', () => {
      const child = global.RNProfiles.getActiveChild();
      global.RNProfiles.updateChild(
        child.id,
        document.getElementById('tp-edit-nickname').value,
        document.getElementById('tp-edit-hero').value
      );
      global.RNApp.refreshTopBar();
      global.RNApp.showToast('تم تحديث ملف الطفل بنجاح.', 'success');
      render();
    });

    document.getElementById('tp-delete-child-btn')?.addEventListener('click', () => {
      const st = global.RNStorage.getState();
      if (st.children.length <= 1) {
        global.RNApp.showToast('يجب الإبقاء على ملف طفل واحد على الأقل داخل المنصة.', 'warn');
        return;
      }
      const child = global.RNProfiles.getActiveChild();
      if (window.confirm(`هل أنت متأكد من حذف ملف الطفل "${child.nickname}" وسجله؟`)) {
        global.RNProfiles.deleteChild(child.id);
        global.RNApp.refreshTopBar();
        global.RNApp.showToast('تم حذف الملف بنجاح.', 'info');
        render();
      }
    });

    const syncConfigFromForm = () => {
      const st = global.RNStorage.getState();
      st.teacherConfig.selectedSurah = Number(document.getElementById('tp-surah-select').value) || 1;
      const meta = global.RNQuran.getSurahMeta(st.teacherConfig.selectedSurah);
      const maxN = meta ? meta.ayahCount : 7;
      let f = Math.max(1, Math.min(maxN, Number(document.getElementById('tp-ayah-from').value) || 1));
      let t = Math.max(f, Math.min(maxN, Number(document.getElementById('tp-ayah-to').value) || maxN));
      st.teacherConfig.ayahFrom = f;
      st.teacherConfig.ayahTo = t;
      st.teacherConfig.reviewMode = document.getElementById('tp-review-mode').value;
      st.teacherConfig.selectedGameId = Number(document.getElementById('tp-game-select').value) || 1;
      st.teacherConfig.difficulty = document.getElementById('tp-diff-select').value;
      st.teacherConfig.reciterUrl = document.getElementById('tp-reciter-url').value;
      global.RNStorage.saveState();
      renderVersePreview();
    };

    document.getElementById('tp-surah-select')?.addEventListener('change', () => {
      const st = global.RNStorage.getState();
      const sNum = Number(document.getElementById('tp-surah-select').value) || 1;
      const meta = global.RNQuran.getSurahMeta(sNum);
      st.teacherConfig.selectedSurah = sNum;
      st.teacherConfig.ayahFrom = 1;
      st.teacherConfig.ayahTo = Math.min(10, meta ? meta.ayahCount : 7);
      global.RNStorage.saveState();
      render();
    });

    ['tp-ayah-from', 'tp-ayah-to', 'tp-review-mode', 'tp-game-select', 'tp-diff-select', 'tp-reciter-url'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', syncConfigFromForm);
    });

    document.getElementById('tp-start-session-btn')?.addEventListener('click', () => {
      syncConfigFromForm();
      const catalog = global.RNGameCatalog || [];
      const gid = Number(document.getElementById('tp-game-select').value) || 0;
      if (!catalog.length || gid === 0) {
        global.RNApp.showToast('تم تفريغ الألعاب الحالية؛ استخدم مشغل التلاوة والتقييم اليدوي هنا أو أضف ألعاباً جديدة لاحقاً.', 'info');
        document.getElementById('tp-verse-preview')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      global.RNGameShell.launchGame(gid);
    });

    // تقييم التسميع اليدوي من المعلم مباشرة من اللوحة
    const logManualEval = (verdict) => {
      syncConfigFromForm();
      const st = global.RNStorage.getState();
      const note = document.getElementById('tp-eval-note').value;
      const isOk = verdict === 'correct';
      global.RNProfiles.recordGameSession({
        gameId: st.teacherConfig.selectedGameId || 0,
        difficulty: st.teacherConfig.difficulty,
        surahNumber: st.teacherConfig.selectedSurah,
        ayahFrom: st.teacherConfig.ayahFrom,
        ayahTo: st.teacherConfig.ayahTo,
        scorePct: isOk ? 100 : 72,
        starsEarned: isOk ? 3 : 1,
        verdict,
        markSurahMastered: isOk,
        notes: note
      });
      document.getElementById('tp-eval-note').value = '';
      global.RNApp.refreshTopBar();
      global.RNApp.showToast(isOk ? 'تم تسجيل إتقان التسميع للطفل وإضاءة إنجازاته!' : 'تم تسجيل المقطع للمراجعة الهادئة.', isOk ? 'success' : 'info');
      render();
    };
    document.getElementById('tp-eval-correct-btn')?.addEventListener('click', () => logManualEval('correct'));
    document.getElementById('tp-eval-review-btn')?.addEventListener('click', () => logManualEval('review'));

    // مشغل التلاوة باللوحة
    document.getElementById('tp-recite-play')?.addEventListener('click', () => {
      syncConfigFromForm();
      const cfg = global.RNStorage.getState().teacherConfig;
      const ayahs = global.RNQuran.getAyahRange(cfg.selectedSurah, cfg.ayahFrom, cfg.ayahTo);
      global.RNAudio.startRecitationQueue(cfg.selectedSurah, ayahs.map((a) => a.n), (st) => {
        const el = document.getElementById('tp-recite-status');
        if (el) el.textContent = st.error || (st.playing ? `تشغيل الآية ${(st.index || 0) + 1} من ${st.total || 1}` : 'متوقف مؤقتاً');
      });
    });
    document.getElementById('tp-recite-pause')?.addEventListener('click', () => global.RNAudio.togglePauseRecitation());
    document.getElementById('tp-recite-local')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) global.RNAudio.loadLocalRecitationFile(f);
    });

    // استخراج تقرير مبسط
    document.getElementById('tp-export-report-btn')?.addEventListener('click', () => {
      const child = global.RNProfiles.getActiveChild();
      const sum = global.RNProfiles.getChildSummary(child);
      const reportBox = document.getElementById('tp-report-output');
      const mLines = sum.trend.months.map((m) => `- ${m.label}: متوسط ${m.avgScore}% (${m.count} جلسات، ⭐ ${m.stars})`).join('\n');
      const txt = [
        `تقرير أداء الطفل — منصة ayat-world`,
        `الاسم المستعار: ${child.nickname}`,
        `المستوى والوسام: ${sum.rank.title} (${sum.overallScorePct}%)`,
        `إجمالي النجوم: ${child.stars}`,
        `السور المتقنة بتقييم المعلم: ${child.masteredSurahs.map((n) => global.RNQuran.getSurahMeta(n)?.shortName || n).join('، ') || 'لا يوجد بعد'}`,
        `اتجاه التقدم الشهري: ${sum.trend.summaryText}`,
        mLines
      ].join('\n');
      if (reportBox) {
        reportBox.value = txt;
        reportBox.classList.remove('hidden');
      }
      global.RNApp.showToast('تم تجهيز التقرير المبسط أدناه.', 'success');
    });

    // تصدير واستيراد نسخة احتياطية JSON
    document.getElementById('tp-backup-export-btn')?.addEventListener('click', () => {
      const jsonStr = global.RNStorage.exportBackupJson();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ayat-world-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      global.RNApp.showToast('تم حفظ النسخة الاحتياطية على جهازك.', 'success');
    });

    document.getElementById('tp-backup-import-file')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          global.RNStorage.importBackupJson(String(reader.result));
          global.RNApp.refreshTopBar();
          global.RNApp.showToast('تمت استعادة النسخة الاحتياطية بنجاح.', 'success');
          render();
        } catch (err) {
          global.RNApp.showToast(err.message || 'تعذر استيراد النسخة الاحتياطية.', 'warn');
        }
      };
      reader.readAsText(f);
    });

    // استيراد قاعدة بيانات قرآنية مراجعة بصيغة JSON
    document.getElementById('tp-quran-import-file')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const res = global.RNQuran.importVerifiedJson(String(reader.result));
          global.RNApp.showToast(`تم تحميل ${res.surahs} سورة من (${res.source}).`, 'success');
          render();
        } catch (err) {
          global.RNApp.showToast(err.message || 'صيغة ملف القرآن غير صالحة.', 'warn');
        }
      };
      reader.readAsText(f);
    });
  }

  global.RNTeacherPanel = {
    openTeacherPanel,
    render,
    bindEvents
  };
})(window);
