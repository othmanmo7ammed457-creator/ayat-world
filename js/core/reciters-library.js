/* ==========================================================================
   مكتبة القراء والقراءات والروايات (247+ قارئاً • 20 رواية وقراءة + الآية بالآية)
   مشتركة بين index.html و academy.html وتعمل فورياً من البيانات المضمنة مع بث مباشر
   ========================================================================== */
(function (global) {
  'use strict';

  const SURAH_COUNTS = [
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98,
    135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
    54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11,
    11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25,
    22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6
  ];

  const SURAH_NAMES_AR = [
    'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
    'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
    'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
    'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
    'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
    'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
    'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
    'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
    'التكوير', 'الإنفطار', 'المطففين', 'الإنشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
    'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
    'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
    'المسد', 'الإخلاص', 'الفلق', 'الناس'
  ];

  const LS_PREF = 'ayat_reciter_pref_v1';
  let _audioEl = null;
  let _selectedMode = 'surah'; // 'surah' | 'ayah'
  let _selectedRiwaya = 'all';
  let _selectedReciterId = 1;
  let _selectedMoshafIdx = 0;
  let _selectedAyahEdition = 'ar.alafasy';
  let _searchTerm = '';
  let _currentSurah = 1;
  let _currentAyah = 1;
  let _onPlayState = null;

  function loadPrefs() {
    try {
      const p = JSON.parse(global.localStorage.getItem(LS_PREF) || '{}');
      if (p.mode === 'ayah' || p.mode === 'surah') _selectedMode = p.mode;
      if (p.riwaya != null) _selectedRiwaya = String(p.riwaya);
      if (p.reciterId) _selectedReciterId = Number(p.reciterId);
      if (p.moshafIdx != null) _selectedMoshafIdx = Number(p.moshafIdx) || 0;
      if (p.ayahEdition) _selectedAyahEdition = String(p.ayahEdition);
      if (p.surah) _currentSurah = Math.max(1, Math.min(114, Number(p.surah) || 1));
    } catch (_e) {}
  }

  function savePrefs() {
    try {
      global.localStorage.setItem(LS_PREF, JSON.stringify({
        mode: _selectedMode,
        riwaya: _selectedRiwaya,
        reciterId: _selectedReciterId,
        moshafIdx: _selectedMoshafIdx,
        ayahEdition: _selectedAyahEdition,
        surah: _currentSurah
      }));
    } catch (_e) {}
  }

  function getCatalog() {
    const d = global.AYAT_RECITERS_DATA || {};
    return {
      riwayat: Array.isArray(d.riwayat) ? d.riwayat : [],
      reciters: Array.isArray(d.reciters) ? d.reciters : [],
      ayahEditions: Array.isArray(d.ayahEditions) ? d.ayahEditions : [
        { id: 'ar.alafasy', name: 'مشاري العفاسي' },
        { id: 'ar.husary', name: 'محمود خليل الحصري' }
      ]
    };
  }

  function getGlobalAyahNumber(surahNum, ayahNum) {
    const s = Math.max(1, Math.min(114, Number(surahNum) || 1));
    const maxA = SURAH_COUNTS[s - 1] || 7;
    const a = Math.max(1, Math.min(maxA, Number(ayahNum) || 1));
    let sum = 0;
    for (let i = 0; i < s - 1; i++) sum += SURAH_COUNTS[i];
    return sum + a;
  }

  function getFilteredReciters(riwayaId, search) {
    const cat = getCatalog();
    const rw = String(riwayaId || 'all');
    const q = String(search || '').trim();
    const out = [];
    for (const r of cat.reciters) {
      if (q && !r.name.includes(q) && !r.moshafs.some((m) => m.name.includes(q))) continue;
      const matchingMoshafs = rw === 'all' ? r.moshafs : r.moshafs.filter((m) => String(m.rw) === rw);
      if (matchingMoshafs.length) out.push({ id: r.id, name: r.name, moshafs: matchingMoshafs });
    }
    return out;
  }

  function ensureAudio() {
    if (_audioEl) return _audioEl;
    _audioEl = new Audio();
    _audioEl.preload = 'none';
    _audioEl.addEventListener('ended', () => {
      if (_selectedMode === 'ayah') {
        const maxA = SURAH_COUNTS[_currentSurah - 1] || 7;
        if (_currentAyah < maxA) {
          _currentAyah += 1;
          playCurrent();
          return;
        }
      }
      if (_onPlayState) _onPlayState({ status: 'ended' });
    });
    _audioEl.addEventListener('error', () => {
      if (_onPlayState) _onPlayState({ status: 'error', message: 'تعذر تحميل التلاوة — تأكد من الإنترنت أو جرّب مصحفاً آخر لنفس القارئ.' });
    });
    _audioEl.addEventListener('play', () => {
      if (_onPlayState) _onPlayState({ status: 'playing' });
    });
    _audioEl.addEventListener('pause', () => {
      if (_onPlayState) _onPlayState({ status: 'paused' });
    });
    return _audioEl;
  }

  function mapReciterToEveryAyahFolder(reciterName, moshafName, riwayaId) {
    const rw = Number(riwayaId || 1);
    const nm = String(reciterName || '');
    const mName = String(moshafName || '');
    const isMuallim = rw === 21 || /المعلم/.test(mName);
    const isMujawwad = rw === 22 || /المجود|مجود/.test(mName);

    // Warsh (رواية ورش عن نافع) direct per-ayah reciters
    if (rw === 2 || rw === 18 || /ورش/.test(mName)) {
      if (nm.includes('ياسين')) return 'warsh/warsh_yassin_al_jazaery_64kbps';
      if (nm.includes('إبراهيم الدوسري') || nm.includes('الدوسري')) return 'warsh/warsh_ibrahim_aldosary_128kbps';
      if (nm.includes('عبدالباسط')) return 'warsh/warsh_Abdul_Basit_128kbps';
      return '';
    }

    if (rw !== 1 && !isMuallim && !isMujawwad) return '';

    if (nm.includes('العفاسي')) return 'Alafasy_128kbps';
    if (nm.includes('الحصري')) {
      if (isMuallim) return 'Husary_Muallim_128kbps';
      if (isMujawwad) return 'Husary_128kbps_Mujawwad';
      return 'Husary_128kbps';
    }
    if (nm.includes('المنشاوي')) {
      if (isMuallim) return 'Minshawy_Teacher_128kbps';
      if (isMujawwad) return 'Minshawy_Mujawwad_192kbps';
      return 'Minshawy_Murattal_128kbps';
    }
    if (nm.includes('عبدالباسط')) {
      return isMujawwad ? 'Abdul_Basit_Mujawwad_128kbps' : 'Abdul_Basit_Murattal_192kbps';
    }
    if (nm.includes('السديس')) return 'Abdurrahmaan_As-Sudais_192kbps';
    if (nm.includes('الشريم')) return 'Saood_ash-Shuraym_128kbps';
    if (nm.includes('المعيقلي')) return 'MaherAlMuaiqly128kbps';
    if (nm.includes('ياسر الدوسري')) return 'Yasser_Ad-Dussary_128kbps';
    if (nm.includes('القطامي')) return 'Nasser_Alqatami_128kbps';
    if (nm.includes('فارس عباد')) return 'Fares_Abbad_64kbps';
    if (nm.includes('الغامدي')) return 'Ghamadi_40kbps';
    if (nm.includes('العجمي')) return 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net';
    if (nm.includes('سويد')) return 'Ayman_Sowaid_64kbps';
    if (nm.includes('علي الحذيفي') || nm === 'علي بن عبدالرحمن الحذيفي') return 'Hudhaify_128kbps';
    if (nm.includes('الشاطري')) return 'Abu_Bakr_Ash-Shaatree_128kbps';
    if (nm.includes('الجهني')) return 'Abdullaah_3awwaad_Al-Juhaynee_128kbps';
    if (nm.includes('بصفر')) return 'Abdullah_Basfar_192kbps';
    if (nm.includes('المطرود')) return 'Abdullah_Matroud_128kbps';
    if (nm.includes('أيوب')) return 'Muhammad_Ayyoub_128kbps';
    if (nm.includes('جبريل')) return 'Muhammad_Jibreel_128kbps';
    if (nm.includes('الأخضر')) return 'Ibrahim_Akhdar_64kbps';
    if (nm.includes('الطبلاوي')) return 'Mohammad_al_Tablaway_128kbps';
    if (nm.includes('مصطفى إسماعيل')) return 'Mustafa_Ismail_48kbps';
    if (nm.includes('الطنيجي')) return 'khalefa_al_tunaiji_64kbps';
    if (nm.includes('البنا')) return 'mahmoud_ali_al_banna_32kbps';
    if (nm.includes('القحطاني')) return 'Khaalid_Abdullaah_al-Qahtaanee_192kbps';
    if (nm.includes('علي جابر')) return 'Ali_Jaber_64kbps';
    if (nm.includes('القاسم')) return 'Muhsin_Al_Qasim_192kbps';
    if (nm.includes('ياسر سلامة')) return 'Yaser_Salamah_128kbps';
    if (nm.includes('هاني الرفاعي')) return 'Hani_Rifai_192kbps';
    if (nm.includes('نبيل الرفاعي')) return 'Nabil_Rifa3i_48kbps';
    if (nm.includes('البدير')) return 'Salah_Al_Budair_128kbps';
    if (nm.includes('سهل ياسين')) return 'Sahl_Yassin_128kbps';
    if (nm.includes('بو خاطر') || nm.includes('بوخاطر')) return 'Salaah_AbdulRahman_Bukhatir_128kbps';
    if (nm.includes('العلاقمي')) return 'Akram_AlAlaqimy_128kbps';
    if (nm.includes('محمد عبدالكريم')) return 'Muhammad_AbdulKareem_128kbps';
    if (nm.includes('نعي') || nm.includes('نعيـ')) return 'Ahmed_Neana_128kbps';
    if (nm.includes('السويسي')) return 'Ali_Hajjaj_AlSuesy_128kbps';
    return '';
  }

  function buildEveryAyahUrl(folder, surahNum, ayahNum) {
    const s = String(Math.max(1, Math.min(114, Number(surahNum) || 1))).padStart(3, '0');
    const a = String(Math.max(1, Number(ayahNum) || 1)).padStart(3, '0');
    return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
  }

  function moshafIncludesSurah(moshaf, surahNum) {
    if (!moshaf) return false;
    if (moshaf.list === 'ALL') return true;
    const avail = String(moshaf.list || '').split(',').map(Number);
    return avail.includes(Number(surahNum) || 1);
  }

  function pickBestMoshafIndex(reciter, riwayaId, surahNum) {
    if (!reciter || !Array.isArray(reciter.moshafs) || !reciter.moshafs.length) return 0;
    const rw = String(riwayaId || 'all');
    const scored = reciter.moshafs.map((m, i) => {
      let score = 0;
      if (rw !== 'all' && String(m.rw) === rw) score += 100;
      if (moshafIncludesSurah(m, surahNum)) score += 40;
      if (m.list === 'ALL') score += 20;
      if (rw === 'all' && Number(m.rw) === 1) score += 15;
      if (/مرتل/.test(m.name || '')) score += 5;
      return { i, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].i;
  }

  function mapReciterToAyahEdition(reciterName, riwayaId) {
    const rw = Number(riwayaId || 1);
    const nm = String(reciterName || '');
    // AlQuran Cloud / Islamic Network ayah editions are mostly Hafs (rw=1) or specific Warsh/Khalaf;
    // match well-known Sheikhs cleanly when reading in Hafs or Mujawwad!
    if (rw !== 1 && rw !== 21 && rw !== 22) return '';
    if (nm.includes('العفاسي')) return 'ar.alafasy';
    if (nm.includes('الحصري')) return rw === 22 ? 'ar.husarymujawwad' : 'ar.husary';
    if (nm.includes('المنشاوي')) return rw === 22 ? 'ar.minshawimujawwad' : 'ar.minshawi';
    if (nm.includes('عبدالباسط')) return rw === 22 ? 'ar.abdulbasitmujawwad' : 'ar.abdulsamad';
    if (nm.includes('السديس')) return 'ar.abdurrahmaansudais';
    if (nm.includes('الشريم')) return 'ar.saoodshuraym';
    if (nm.includes('المعيقلي')) return 'ar.mahermuaiqly';
    if (nm.includes('الحذيفي')) return 'ar.hudhaify';
    if (nm.includes('الشاطري')) return 'ar.shaatree';
    if (nm.includes('العجمي')) return 'ar.ahmedajamy';
    if (nm.includes('بصفر')) return 'ar.abdullahbasfar';
    if (nm.includes('الأخضر')) return 'ar.ibrahimakhbar';
    if (nm.includes('أيوب')) return 'ar.muhammadayyoub';
    if (nm.includes('جبريل')) return 'ar.muhammadjibreel';
    if (nm.includes('هاني الرفاعي')) return 'ar.hanirifai';
    if (nm.includes('سويد')) return 'ar.aymanswoaid';
    return '';
  }

  function buildSurahAudioUrl(server, surahNum) {
    const base = String(server || '').endsWith('/') ? String(server) : String(server || '') + '/';
    return base + String(Math.max(1, Math.min(114, Number(surahNum) || 1))).padStart(3, '0') + '.mp3';
  }

  function buildAyahAudioUrl(editionId, surahNum, ayahNum) {
    const gNum = getGlobalAyahNumber(surahNum, ayahNum);
    return `https://cdn.islamic.network/quran/audio/128/${encodeURIComponent(editionId || 'ar.alafasy')}/${gNum}.mp3`;
  }

  function getActiveMoshaf() {
    const list = getFilteredReciters(_selectedRiwaya, _searchTerm);
    const rec = list.find((r) => r.id === Number(_selectedReciterId)) || list[0];
    if (!rec) return null;
    const m = rec.moshafs[Math.min(_selectedMoshafIdx, rec.moshafs.length - 1)] || rec.moshafs[0];
    return { reciter: rec, moshaf: m };
  }

  function playCurrent() {
    const audio = ensureAudio();
    let url = '';
    if (_selectedMode === 'ayah') {
      url = buildAyahAudioUrl(_selectedAyahEdition, _currentSurah, _currentAyah);
    } else {
      const sel = getActiveMoshaf();
      if (!sel || !sel.moshaf) {
        if (_onPlayState) _onPlayState({ status: 'error', message: 'لا يوجد قارئ مطابق لهذا الفلتر.' });
        return;
      }
      if (sel.moshaf.list !== 'ALL') {
        const avail = String(sel.moshaf.list || '').split(',').map(Number);
        if (!avail.includes(_currentSurah)) {
          if (_onPlayState) _onPlayState({ status: 'error', message: `هذه التلاوة لا تشمل سورة ${SURAH_NAMES_AR[_currentSurah - 1]}.` });
          return;
        }
      }
      url = buildSurahAudioUrl(sel.moshaf.srv, _currentSurah);
    }
    audio.src = url;
    audio.play().catch(() => {
      if (_onPlayState) _onPlayState({ status: 'paused', message: 'اضغط تشغيل للاستماع للتلاوة.' });
    });
    syncAllWidgets();
  }

  function stop() {
    if (_audioEl) {
      try { _audioEl.pause(); } catch (_e) {}
    }
    syncAllWidgets();
  }

  async function refreshFromLiveApi() {
    const isFile = global.location && global.location.protocol === 'file:';
    if (isFile) return false;
    try {
      const [riw, rec] = await Promise.all([
        fetch('https://www.mp3quran.net/api/v3/riwayat?language=ar').then((r) => r.json()),
        fetch('https://www.mp3quran.net/api/v3/reciters?language=ar').then((r) => r.json())
      ]);
      if (Array.isArray(rec.reciters) && rec.reciters.length) {
        const full114 = Array.from({ length: 114 }, (_, i) => i + 1).join(',');
        global.AYAT_RECITERS_DATA = {
          ...(global.AYAT_RECITERS_DATA || {}),
          riwayat: (riw.riwayat || []).map((r) => ({ id: r.id, name: r.name })),
          reciters: rec.reciters.map((r) => ({
            id: r.id,
            name: r.name,
            moshafs: (r.moshaf || []).map((m) => ({
              id: m.id, name: m.name, rw: m.rewaya_id, srv: m.server, n: m.surah_total,
              list: m.surah_list === full114 ? 'ALL' : m.surah_list
            }))
          }))
        };
        syncAllWidgets();
        return true;
      }
    } catch (_e) {}
    return false;
  }

  const _mountedContainers = new Set();

  function syncAllWidgets() {
    _mountedContainers.forEach((el) => {
      if (el && el.isConnected) renderWidgetInto(el);
    });
  }

  function escRec(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderWidgetInto(container) {
    loadPrefs();
    const cat = getCatalog();
    const filtered = getFilteredReciters(_selectedRiwaya, _searchTerm);
    const activePair = getActiveMoshaf();
    if (activePair) {
      _selectedReciterId = activePair.reciter.id;
    }
    const maxAyah = SURAH_COUNTS[_currentSurah - 1] || 7;
    if (_currentAyah > maxAyah) _currentAyah = 1;

    container.innerHTML = `
      <div class="ayat-reciters-box" style="background:#f8fafc;border:1.5px solid #c4b5fd;border-radius:16px;padding:10px 12px;display:grid;gap:8px;font-size:12px;direction:rtl;text-align:right;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="color:#5b21b6;font-size:13px;">🎧 القرآن الكريم — جميع القراء والقراءات</strong>
            <span style="padding:2px 8px;border-radius:999px;background:#ede9fe;color:#5b21b6;font-weight:800;font-size:11px;">${cat.reciters.length} قارئ • ${cat.riwayat.length} رواية وقراءة + الآية بالآية</span>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button type="button" data-ar-mode="surah" style="padding:4px 10px;border-radius:10px;border:1.5px solid ${_selectedMode === 'surah' ? '#7c3aed' : '#cbd5e1'};background:${_selectedMode === 'surah' ? '#7c3aed' : '#fff'};color:${_selectedMode === 'surah' ? '#fff' : '#334155'};font-weight:800;cursor:pointer;">📖 سور كاملة (${cat.reciters.length} قارئ)</button>
            <button type="button" data-ar-mode="ayah" style="padding:4px 10px;border-radius:10px;border:1.5px solid ${_selectedMode === 'ayah' ? '#0f766e' : '#cbd5e1'};background:${_selectedMode === 'ayah' ? '#0f766e' : '#fff'};color:${_selectedMode === 'ayah' ? '#fff' : '#334155'};font-weight:800;cursor:pointer;">🔁 آية بآية (${cat.ayahEditions.length})</button>
            <button type="button" data-ar-sync="1" style="padding:4px 8px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:700;" title="تحديث القائمة من mp3quran.net">🔄 تحديث</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px;">
          ${_selectedMode === 'surah' ? `
            <div>
              <label style="font-weight:800;color:#475569;display:block;margin-bottom:2px;">📜 القراءة / الرواية:</label>
              <select data-ar-rw="1" style="width:100%;padding:6px 8px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font-weight:700;font-size:12px;">
                <option value="all" ${_selectedRiwaya === 'all' ? 'selected' : ''}>الكل (جميع القراءات والروايات)</option>
                ${cat.riwayat.map((rw) => `<option value="${escRec(rw.id)}" ${String(_selectedRiwaya) === String(rw.id) ? 'selected' : ''}>${escRec(rw.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-weight:800;color:#475569;display:block;margin-bottom:2px;">🔍 بحث باسم القارئ:</label>
              <input data-ar-search="1" type="text" value="${escRec(_searchTerm)}" placeholder="مثال: الحصري، المنشاوي، ورش..." style="width:100%;padding:6px 8px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font-size:12px;box-sizing:border-box;" />
            </div>
            <div>
              <label style="font-weight:800;color:#475569;display:block;margin-bottom:2px;">🎙️ القارئ والمصحف (${filtered.length}):</label>
              <select data-ar-reciter="1" style="width:100%;padding:6px 8px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font-weight:700;font-size:12px;">
                ${filtered.map((r) => r.moshafs.map((m, mi) => `<option value="${Number(r.id)}:${mi}" ${r.id === _selectedReciterId && mi === _selectedMoshafIdx ? 'selected' : ''}>${escRec(r.name)} — ${escRec(m.name)}</option>`).join('')).join('') || '<option value="">لا نتائج مطابقة</option>'}
              </select>
            </div>
          ` : `
            <div>
              <label style="font-weight:800;color:#475569;display:block;margin-bottom:2px;">🎙️ قارئ الآية بالآية:</label>
              <select data-ar-ayahed="1" style="width:100%;padding:6px 8px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font-weight:700;font-size:12px;">
                ${cat.ayahEditions.map((ed) => `<option value="${escRec(ed.id)}" ${_selectedAyahEdition === ed.id ? 'selected' : ''}>${escRec(ed.name)}</option>`).join('')}
              </select>
            </div>
          `}
          <div style="display:flex;gap:4px;align-items:flex-end;">
            <div style="flex:1;">
              <label style="font-weight:800;color:#475569;display:block;margin-bottom:2px;">📖 السورة:</label>
              <select data-ar-surah="1" style="width:100%;padding:6px 8px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font-weight:700;font-size:12px;">
                ${SURAH_NAMES_AR.map((nm, idx) => `<option value="${idx + 1}" ${_currentSurah === idx + 1 ? 'selected' : ''}>${idx + 1}. ${escRec(nm)}</option>`).join('')}
              </select>
            </div>
            ${_selectedMode === 'ayah' ? `
              <div style="width:72px;">
                <label style="font-weight:800;color:#475569;display:block;margin-bottom:2px;">آية:</label>
                <input data-ar-ayah="1" type="number" min="1" max="${maxAyah}" value="${_currentAyah}" style="width:100%;padding:6px;border-radius:10px;border:1.5px solid #cbd5e1;text-align:center;font-weight:800;box-sizing:border-box;" />
              </div>
            ` : ''}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
          <button type="button" data-ar-play="1" style="padding:6px 14px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:900;cursor:pointer;">▶️ تشغيل التلاوة</button>
          <button type="button" data-ar-stop="1" style="padding:6px 12px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font-weight:800;cursor:pointer;">⏹️ إيقاف</button>
          <span data-ar-status="1" style="font-weight:700;color:#475569;font-size:11.5px;">${activePair && _selectedMode === 'surah' ? `${escRec(activePair.reciter.name)} (${escRec(activePair.moshaf.name)}) — سورة ${escRec(SURAH_NAMES_AR[_currentSurah - 1])}` : `الآية ${_currentAyah} من سورة ${escRec(SURAH_NAMES_AR[_currentSurah - 1])}`}</span>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-ar-mode]').forEach((b) => {
      b.onclick = () => { _selectedMode = b.dataset.arMode; savePrefs(); syncAllWidgets(); };
    });
    const rwSel = container.querySelector('[data-ar-rw]');
    if (rwSel) rwSel.onchange = () => { _selectedRiwaya = rwSel.value; _selectedMoshafIdx = 0; savePrefs(); syncAllWidgets(); };

    const sInp = container.querySelector('[data-ar-search]');
    if (sInp) {
      sInp.oninput = () => {
        _searchTerm = sInp.value;
        renderWidgetInto(container);
        const nxt = container.querySelector('[data-ar-search]');
        if (nxt) { nxt.focus(); nxt.setSelectionRange(nxt.value.length, nxt.value.length); }
      };
    }

    const recSel = container.querySelector('[data-ar-reciter]');
    if (recSel) recSel.onchange = () => {
      const [rid, mi] = String(recSel.value || '').split(':');
      _selectedReciterId = Number(rid) || 1;
      _selectedMoshafIdx = Number(mi) || 0;
      savePrefs();
      syncAllWidgets();
    };

    const edSel = container.querySelector('[data-ar-ayahed]');
    if (edSel) edSel.onchange = () => { _selectedAyahEdition = edSel.value; savePrefs(); syncAllWidgets(); };

    const surSel = container.querySelector('[data-ar-surah]');
    if (surSel) surSel.onchange = () => {
      _currentSurah = Math.max(1, Math.min(114, Number(surSel.value) || 1));
      _currentAyah = 1;
      savePrefs();
      if (typeof container._onSurahPick === 'function') container._onSurahPick(_currentSurah);
      syncAllWidgets();
    };

    const ayInp = container.querySelector('[data-ar-ayah]');
    if (ayInp) ayInp.onchange = () => { _currentAyah = Math.max(1, Math.min(maxAyah, Number(ayInp.value) || 1)); syncAllWidgets(); };

    container.querySelector('[data-ar-play]')?.addEventListener('click', () => playCurrent());
    container.querySelector('[data-ar-stop]')?.addEventListener('click', () => stop());
    container.querySelector('[data-ar-sync]')?.addEventListener('click', async () => {
      const stEl = container.querySelector('[data-ar-status]');
      if (stEl) stEl.textContent = '⏳ جاري تحديث قائمة القراء...';
      const ok = await refreshFromLiveApi();
      if (stEl) stEl.textContent = ok ? '✅ تم التحديث من mp3quran.net' : 'تمت القراءة من القائمة المضمنة محلياً.';
    });

    _onPlayState = (st) => {
      container.querySelectorAll('[data-ar-status]').forEach((el) => {
        if (st.status === 'playing') el.textContent = _selectedMode === 'ayah' ? `🔊 يتلو: سورة ${SURAH_NAMES_AR[_currentSurah - 1]} — آية ${_currentAyah}` : `🔊 يتلو: ${SURAH_NAMES_AR[_currentSurah - 1]}`;
        else if (st.status === 'error') el.textContent = '⚠️ ' + st.message;
        else if (st.status === 'ended') el.textContent = '✅ انتهت التلاوة';
        else el.textContent = st.message || 'متوقف';
      });
    };
  }

  function mountPlayerWidget(container, opts = {}) {
    if (!container) return;
    container._onSurahPick = opts.onSurahChange || null;
    if (opts.surah) _currentSurah = Math.max(1, Math.min(114, Number(opts.surah) || 1));
    _mountedContainers.add(container);
    renderWidgetInto(container);
  }

  function getActiveAyahEdition() {
    loadPrefs();
    return _selectedAyahEdition || 'ar.alafasy';
  }

  async function openModal(initialSurah) {
    if (initialSurah) _currentSurah = Math.max(1, Math.min(114, Number(initialSurah) || 1));
    let bd = document.getElementById('ayat-reciters-modal');
    if (bd) bd.remove();
    bd = document.createElement('div');
    bd.id = 'ayat-reciters-modal';
    bd.style.cssText = 'position:fixed;inset:0;z-index:9950;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;padding:16px;';

    let mushafBooks = [];
    try {
      if (global.AyatDigitalLibrary && typeof global.AyatDigitalLibrary.listBooks === 'function') {
        const all = await global.AyatDigitalLibrary.listBooks();
        mushafBooks = (all || []).filter((b) =>
          b && (b.category === 'المصحف' || /مصحف|قر[آا]ن|تلاو[ةه]|جزء|سورة|حفص|ورش|قالون/i.test(String(b.title || '')) || Number(b.numPages || 0) >= 300)
        );
      }
    } catch (_e) {}

    const maxA = SURAH_COUNTS[_currentSurah - 1] || 7;
    bd.innerHTML = `
      <div style="width:100%;max-width:820px;background:#fff;border:3px solid #38bdf8;border-radius:24px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,0.3);direction:rtl;max-height:92vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
          <h3 style="margin:0;color:#0369a1;font-size:18px;font-weight:900;">🎧 كل القراء والقراءات المدمجة مع المصحف المرفوع</h3>
          <button type="button" id="ayat-rec-modal-x" style="border:none;background:#f1f5f9;border-radius:10px;padding:5px 11px;font-weight:900;cursor:pointer;">✕</button>
        </div>

        <div style="background:linear-gradient(135deg,#f0f9ff,#fdf2f8);border:2px solid #7dd3fc;border-radius:16px;padding:12px;margin-bottom:12px;display:grid;gap:8px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
            <strong style="color:#0c4a6e;font-size:13.5px;">📖 عرض الآيات والتكرار بالبيبي بلو مباشرة على المصحف المرفوع على المنصة</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" id="ar-mod-reader-rec" style="padding:5px 10px;border-radius:10px;border:1.5px solid #0284c7;background:#0284c7;color:#fff;font-weight:800;cursor:pointer;">🎙️ القارئ يقرأ</button>
              <button type="button" id="ar-mod-reader-tch" style="padding:5px 10px;border-radius:10px;border:1.5px solid #bae6fd;background:#fff;color:#0369a1;font-weight:800;cursor:pointer;">👩‍🏫 المعلم يقرأ</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;align-items:end;">
            <div>
              <label style="font-weight:800;font-size:11.5px;color:#0369a1;display:block;">📚 المصحف المرفوع</label>
              <select id="ar-mod-book" style="width:100%;padding:6px 8px;border-radius:10px;border:1.5px solid #bae6fd;font-weight:800;">
                ${mushafBooks.length
                  ? mushafBooks.map((b) => `<option value="${escRec(b.id)}">${escRec(b.title)} (${Number(b.numPages) || 1} ص)</option>`).join('')
                  : '<option value="">لا يوجد مصحف مرفوع بعد — افتحي المكتبة لرفعه</option>'}
              </select>
            </div>
            <div>
              <label style="font-weight:800;font-size:11.5px;color:#0369a1;display:block;">من الآية</label>
              <input id="ar-mod-from" type="number" min="1" max="${maxA}" value="1" style="width:100%;padding:6px;border-radius:10px;border:1.5px solid #bae6fd;font-weight:800;text-align:center;box-sizing:border-box;" />
            </div>
            <div>
              <label style="font-weight:800;font-size:11.5px;color:#0369a1;display:block;">إلى الآية</label>
              <input id="ar-mod-to" type="number" min="1" max="${maxA}" value="${maxA}" style="width:100%;padding:6px;border-radius:10px;border:1.5px solid #bae6fd;font-weight:800;text-align:center;box-sizing:border-box;" />
            </div>
            <div>
              <label style="font-weight:800;font-size:11.5px;color:#0369a1;display:block;">🔁 عدد التكرار (مفتوح 1–100)</label>
              <input id="ar-mod-rep" type="number" min="1" max="100" value="3" placeholder="1 - 100" style="width:100%;padding:6px;border-radius:10px;border:1.5px solid #bae6fd;font-weight:800;text-align:center;box-sizing:border-box;" />
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">
            <button type="button" id="ar-mod-open-mushaf-btn" style="padding:8px 16px;border-radius:12px;border:none;background:linear-gradient(180deg,#ff3d94,#db1d74);color:#fff;font-weight:900;font-size:13px;cursor:pointer;box-shadow:0 4px 0 #9d174d;">
              📖 فتح السورة والآيات داخل المصحف المرفوع ◀
            </button>
          </div>
        </div>

        <div id="ayat-rec-modal-host"></div>
      </div>
    `;
    document.body.appendChild(bd);
    document.getElementById('ayat-rec-modal-x').onclick = () => bd.remove();
    bd.onclick = (e) => { if (e.target === bd) bd.remove(); };

    let chosenReaderMode = 'reciter';
    const recModeBtn = document.getElementById('ar-mod-reader-rec');
    const tchModeBtn = document.getElementById('ar-mod-reader-tch');
    const paintModeBtns = () => {
      if (recModeBtn) {
        recModeBtn.style.background = chosenReaderMode === 'reciter' ? '#0284c7' : '#fff';
        recModeBtn.style.color = chosenReaderMode === 'reciter' ? '#fff' : '#0369a1';
      }
      if (tchModeBtn) {
        tchModeBtn.style.background = chosenReaderMode === 'teacher' ? '#0284c7' : '#fff';
        tchModeBtn.style.color = chosenReaderMode === 'teacher' ? '#fff' : '#0369a1';
      }
    };
    if (recModeBtn) recModeBtn.onclick = () => { chosenReaderMode = 'reciter'; paintModeBtns(); };
    if (tchModeBtn) tchModeBtn.onclick = () => { chosenReaderMode = 'teacher'; paintModeBtns(); };

    mountPlayerWidget(document.getElementById('ayat-rec-modal-host'), {
      onSurahChange: (newSurah) => {
        const mx = SURAH_COUNTS[newSurah - 1] || 7;
        const fEl = document.getElementById('ar-mod-from');
        const tEl = document.getElementById('ar-mod-to');
        if (fEl) { fEl.max = String(mx); fEl.value = '1'; }
        if (tEl) { tEl.max = String(mx); tEl.value = String(mx); }
      }
    });

    const openMushafBtn = document.getElementById('ar-mod-open-mushaf-btn');
    if (openMushafBtn) {
      openMushafBtn.onclick = async () => {
        const bookId = document.getElementById('ar-mod-book')?.value || '';
        const fromA = Math.max(1, Number(document.getElementById('ar-mod-from')?.value) || 1);
        const toA = Math.max(fromA, Number(document.getElementById('ar-mod-to')?.value) || fromA);
        const rep = Math.max(1, Math.min(100, Math.round(Number(document.getElementById('ar-mod-rep')?.value) || 1)));
        bd.remove();
        if (global.RNApp && typeof global.RNApp.showView === 'function') global.RNApp.showView('library');
        else document.getElementById('nav-library-btn')?.click();
        if (global.AyatLibraryScreen && typeof global.AyatLibraryScreen.openMushafWithReciterConfig === 'function') {
          await global.AyatLibraryScreen.openMushafWithReciterConfig({
            bookId,
            riwayaId: _selectedRiwaya,
            reciterId: _selectedReciterId,
            moshafIdx: _selectedMoshafIdx,
            surahNum: _currentSurah,
            fromAyah: fromA,
            toAyah: toA,
            repeatCount: rep,
            readerMode: chosenReaderMode
          });
        }
      };
    }
  }

  loadPrefs();

  global.AyatReciters = {
    SURAH_COUNTS,
    SURAH_NAMES_AR,
    getCatalog,
    getFilteredReciters,
    getGlobalAyahNumber,
    buildSurahAudioUrl,
    buildAyahAudioUrl,
    buildEveryAyahUrl,
    mapReciterToEveryAyahFolder,
    moshafIncludesSurah,
    pickBestMoshafIndex,
    mapReciterToAyahEdition,
    getActiveAyahEdition,
    mountPlayerWidget,
    openModal,
    playSurah: (s) => { _currentSurah = Math.max(1, Math.min(114, Number(s) || 1)); _selectedMode = 'surah'; playCurrent(); },
    playAyah: (s, a) => { _currentSurah = Number(s) || 1; _currentAyah = Number(a) || 1; _selectedMode = 'ayah'; playCurrent(); },
    stop,
    refreshFromLiveApi
  };
})(window);
