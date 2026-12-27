/* ==========================================================================
   ayat-world — بوابة الدخول والحماية والصلاحيات (المالكة / المشتركون)
   يدعم: البريد وكلمة المرور + Google (عبر Firebase اختياري) + 3 أيام مجاني + التحكم بالإيميلات
   ========================================================================== */
(function (global) {
  'use strict';

  const OWNER_KEY_HASH = '4204ebaf1f2211cf69d56bd638ee28fb514c2b5eed1d678994b9498114502fb5';
  const LS_USERS = 'ayat_gate_users_v1';
  const LS_ALLOW = 'ayat_gate_allow_v1';
  const LS_CODES = 'ayat_gate_codes_v1';
  const LS_SETTINGS = 'ayat_gate_settings_v1';
  const LS_SESSION = 'ayat_gate_session_v1';
  const LS_FB_CFG = 'ayat_firebase_cfg_v1';
  const LS_OWNER_LOCK = 'ayat_owner_lock_enabled_v1';

  function isOwnerPasswordRequired() {
    try { return global.localStorage.getItem(LS_OWNER_LOCK) === '1'; } catch (_e) { return false; }
  }

  function setOwnerPasswordRequired(enabled) {
    try {
      if (enabled) global.localStorage.setItem(LS_OWNER_LOCK, '1');
      else global.localStorage.removeItem(LS_OWNER_LOCK);
    } catch (_e) {}
  }

  function isOwnerUrlHint() {
    try {
      const p = String((global.location && global.location.pathname) || '');
      const q = new URLSearchParams((global.location && global.location.search) || '');
      return /\/owner\.html$/i.test(p) || q.get('mode') === 'owner';
    } catch (_e) { return false; }
  }

  function enterOwnerDirectly() {
    const ownerEmail = 'owner@ayat-world.local';
    const users = getUsersMap();
    const now = Date.now();
    users[ownerEmail] = {
      ...(users[ownerEmail] || {}),
      email: ownerEmail,
      name: (users[ownerEmail] && users[ownerEmail].name) || 'المالكة',
      authProvider: 'owner-direct',
      role: 'admin',
      status: 'active',
      plan: 'إدارة المنصة (دخول مباشر)',
      expiresAt: null,
      createdAt: (users[ownerEmail] && users[ownerEmail].createdAt) || now,
      updatedAt: now
    };
    saveUsersMap(users);
    writeJson(LS_SESSION, { email: ownerEmail, role: 'admin', at: now });
    _currentUser = users[ownerEmail];
    return normalizeUserStatus(_currentUser);
  }

  let _fbApp = null;
  let _fbAuth = null;
  let _fbDb = null;
  let _fbMods = null;
  let _fbConfig = null;
  let _cloudInitDone = false;
  let _currentUser = null;
  let _listenersBound = false;

  function normEmail(raw) {
    return String(raw || '').trim().toLowerCase();
  }

  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
  }

  async function sha256Hex(str) {
    if (global.crypto && global.crypto.subtle && global.TextEncoder) {
      const buf = await global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str || '')));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Lightweight fallback hash only when SubtleCrypto unavailable (file:// insecure origin)
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fnv_' + (h >>> 0).toString(16);
  }

  async function verifyOwnerKey(rawKey) {
    const clean = String(rawKey || '').trim();
    if (!clean) return false;
    if (global.crypto && global.crypto.subtle) {
      const digest = await sha256Hex('AYAT-OWNER-SALT::' + clean);
      return digest === OWNER_KEY_HASH;
    }
    return false;
  }

  function readJson(key, fallback) {
    try {
      const s = global.localStorage.getItem(key);
      return s ? JSON.parse(s) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (_e) {}
  }

  function getSettingsLocal() {
    const saved = readJson(LS_SETTINGS, {});
    return {
      autoTrialEnabled: saved.autoTrialEnabled !== false,
      trialDays: Math.max(1, Math.min(30, Number(saved.trialDays) || 3)),
      strictWhitelistOnly: Boolean(saved.strictWhitelistOnly),
      whatsappNumber: String(saved.whatsappNumber || ''),
      updatedAt: Number(saved.updatedAt) || 0
    };
  }

  function saveSettingsLocal(next) {
    const merged = Object.assign(getSettingsLocal(), next, { updatedAt: Date.now() });
    writeJson(LS_SETTINGS, merged);
    return merged;
  }

  function getUsersMap() { return readJson(LS_USERS, {}); }
  function saveUsersMap(m) { writeJson(LS_USERS, m); }
  function getAllowMap() { return readJson(LS_ALLOW, {}); }
  function saveAllowMap(m) { writeJson(LS_ALLOW, m); }
  function getCodesMap() { return readJson(LS_CODES, {}); }
  function saveCodesMap(m) { writeJson(LS_CODES, m); }

  function normalizeUserStatus(u) {
    if (!u) return null;
    const now = Date.now();
    const expired = u.role !== 'admin' && u.expiresAt && u.expiresAt <= now;
    const status = u.status === 'suspended' ? 'suspended' : u.role === 'admin' ? 'active' : expired ? 'expired' : u.status;
    const daysLeft = u.role === 'admin'
      ? null
      : (u.expiresAt && u.expiresAt > now ? Math.ceil((u.expiresAt - now) / (1000 * 60 * 60 * 24)) : (u.expiresAt === null && u.status === 'active' ? null : 0));
    return { ...u, status, daysLeft };
  }

  function isUserActive(u) {
    if (!u) return false;
    const norm = normalizeUserStatus(u);
    if (norm.role === 'admin') return norm.status !== 'suspended';
    return norm.status === 'active';
  }

  function isOwner() {
    const u = getCurrentUserSync();
    return Boolean(u && u.role === 'admin' && u.status !== 'suspended');
  }

  function getCurrentUserSync() {
    if (_currentUser) return normalizeUserStatus(_currentUser);
    const ses = readJson(LS_SESSION, null);
    if (!ses || !ses.email) return null;
    const users = getUsersMap();
    const u = users[normEmail(ses.email)];
    if (!u) return null;
    const allow = getAllowMap()[normEmail(ses.email)];
    if (u.role !== 'admin' && allow && allow.allowed === false) {
      return normalizeUserStatus({ ...u, status: 'suspended', plan: 'ممنوع من المالكة' });
    }
    _currentUser = u;
    return normalizeUserStatus(u);
  }

  async function loadFirebaseIfConfigured() {
    if (_cloudInitDone) return { configured: Boolean(_fbAuth), config: _fbConfig };
    _cloudInitDone = true;
    let cfg = readJson(LS_FB_CFG, null);
    const isFileProto = Boolean(global.location && global.location.protocol === 'file:');
    if ((!cfg || !cfg.apiKey) && !isFileProto) {
      try {
        const res = await fetch('data/firebase-config.json', { cache: 'no-store' });
        if (res.ok) {
          const parsed = await res.json();
          if (parsed && parsed.apiKey && parsed.authDomain && parsed.projectId) {
            cfg = parsed;
            writeJson(LS_FB_CFG, cfg);
          }
        }
      } catch (_e) {}
    }
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.authDomain) {
      return { configured: false, config: null };
    }
    _fbConfig = cfg;
    try {
      const base = 'https://www.gstatic.com/firebasejs/10.14.1/';
      const [appMod, authMod, fsMod] = await Promise.all([
        import(base + 'firebase-app.js'),
        import(base + 'firebase-auth.js'),
        import(base + 'firebase-firestore.js')
      ]);
      _fbMods = { ...appMod, ...authMod, ...fsMod };
      _fbApp = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(cfg);
      _fbAuth = authMod.getAuth(_fbApp);
      _fbDb = fsMod.getFirestore(_fbApp);
      return { configured: true, config: cfg };
    } catch (err) {
      console.warn('Firebase SDK load error:', err);
      _fbAuth = null;
      _fbDb = null;
      return { configured: false, config: cfg, error: String(err && err.message ? err.message : err) };
    }
  }

  async function syncCloudUserRecord(email, defaults) {
    if (!_fbDb || !_fbMods) return null;
    const { doc, getDoc, setDoc } = _fbMods;
    const e = normEmail(email);
    const allowRef = doc(_fbDb, 'ayat_allow', e);
    const userRef = doc(_fbDb, 'ayat_users', e);
    const settingsRef = doc(_fbDb, 'ayat_meta', 'settings');
    const [allowSnap, userSnap, setSnap] = await Promise.all([
      getDoc(allowRef).catch(() => null),
      getDoc(userRef).catch(() => null),
      getDoc(settingsRef).catch(() => null)
    ]);
    const allow = allowSnap && allowSnap.exists() ? allowSnap.data() : null;
    const settings = setSnap && setSnap.exists() ? setSnap.data() : getSettingsLocal();
    if (allow && allow.allowed === false && (!defaults || defaults.role !== 'admin')) {
      throw new Error('هذا البريد الإلكتروني ممنوع أو تم إخراجه بقرار مالكة المنصة.');
    }
    if (userSnap && userSnap.exists()) {
      const existing = userSnap.data();
      if (defaults && defaults.role === 'admin' && existing.role !== 'admin') {
        existing.role = 'admin';
        existing.status = 'active';
        existing.plan = 'إدارة المنصة';
        await setDoc(userRef, existing, { merge: true }).catch(() => {});
      }
      if (existing.status === 'suspended' && existing.role !== 'admin') {
        throw new Error('تم إيقاف أو إخراج هذا الحساب بقرار مالكة المنصة.');
      }
      return existing;
    }
    const now = Date.now();
    const role = defaults && defaults.role === 'admin' ? 'admin' : 'subscriber';
    let status = 'pending';
    let plan = 'بانتظار السماح';
    let expiresAt = null;
    let trialUsed = false;
    if (role === 'admin') {
      status = 'active';
      plan = 'إدارة المنصة';
    } else if (allow && allow.allowed) {
      status = 'active';
      plan = allow.label || (allow.days === 0 ? 'سماح مفتوح من المالكة' : `تصريح (${allow.days} يوم)`);
      expiresAt = allow.days === 0 ? null : now + allow.days * 86400000;
    } else if (!settings.strictWhitelistOnly && settings.autoTrialEnabled !== false) {
      const td = Math.max(1, Math.min(30, Number(settings.trialDays) || 3));
      status = 'active';
      plan = `تجربة مجانية (${td} أيام)`;
      expiresAt = now + td * 86400000;
      trialUsed = true;
    }
    const created = {
      email: e,
      name: (defaults && defaults.name) || e.split('@')[0],
      authProvider: (defaults && defaults.authProvider) || 'password',
      role,
      status,
      plan,
      expiresAt,
      trialUsed,
      createdAt: now,
      updatedAt: now
    };
    await setDoc(userRef, created).catch(() => {});
    return created;
  }

  async function registerEmail({ name, email, password, inviteCode, ownerKey }) {
    const e = normEmail(email);
    const cleanName = String(name || '').trim().slice(0, 80);
    const pwd = String(password || '');
    const codeStr = String(inviteCode || '').trim().toUpperCase();
    if (!cleanName || cleanName.length < 2) throw new Error('يرجى كتابة الاسم الكامل.');
    if (!validEmail(e)) throw new Error('يرجى كتابة بريد إلكتروني صحيح.');
    if (pwd.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');

    const keyOk = ownerKey ? await verifyOwnerKey(ownerKey) : false;
    if (ownerKey && !keyOk) throw new Error('مفتاح المالكة غير صحيح.');
    const role = keyOk ? 'admin' : 'subscriber';

    await loadFirebaseIfConfigured();
    if (_fbAuth && _fbMods) {
      const cred = await _fbMods.createUserWithEmailAndPassword(_fbAuth, e, pwd);
      const u = await syncCloudUserRecord(e, { name: cleanName, role, authProvider: 'password' });
      const users = getUsersMap();
      users[e] = { ...u, uid: cred.user.uid };
      saveUsersMap(users);
      writeJson(LS_SESSION, { email: e, role: u.role, at: Date.now() });
      _currentUser = users[e];
      return normalizeUserStatus(_currentUser);
    }

    const allowMap = getAllowMap();
    const allowRec = allowMap[e];
    if (role !== 'admin' && allowRec && allowRec.allowed === false) {
      throw new Error('هذا البريد الإلكتروني ممنوع أو تم طرده من مالكة المنصة.');
    }
    const users = getUsersMap();
    if (users[e]) throw new Error('هذا البريد مسجل بالفعل — استخدمي تبويب تسجيل الدخول.');

    const settings = getSettingsLocal();
    const codes = getCodesMap();
    const now = Date.now();
    let status = 'pending';
    let plan = 'بانتظار السماح';
    let expiresAt = null;
    let trialUsed = false;

    if (codeStr) {
      const cr = codes[codeStr];
      if (!cr || cr.usedBy) throw new Error('كود التفعيل غير صحيح أو مُستخدم مسبقاً.');
      cr.usedBy = e;
      cr.usedAt = now;
      saveCodesMap(codes);
      status = 'active';
      plan = cr.label || `اشتراك (${cr.days} يوم)`;
      expiresAt = cr.days === 0 ? null : now + cr.days * 86400000;
    } else if (role === 'admin') {
      status = 'active';
      plan = 'إدارة المنصة';
    } else if (allowRec && allowRec.allowed) {
      status = 'active';
      plan = allowRec.label || (allowRec.days === 0 ? 'سماح مفتوح من المالكة' : `تصريح المالكة (${allowRec.days} يوم)`);
      expiresAt = allowRec.days === 0 ? null : now + allowRec.days * 86400000;
    } else if (!settings.strictWhitelistOnly && settings.autoTrialEnabled) {
      status = 'active';
      plan = `تجربة مجانية (${settings.trialDays} أيام)`;
      expiresAt = now + settings.trialDays * 86400000;
      trialUsed = true;
    }

    const pwdHash = await sha256Hex('AYAT-USER-PWD::' + e + '::' + pwd);
    const user = {
      email: e,
      name: cleanName,
      passwordHash: pwdHash,
      authProvider: 'password',
      role,
      status,
      plan,
      expiresAt,
      trialUsed,
      createdAt: now,
      updatedAt: now
    };
    users[e] = user;
    saveUsersMap(users);
    writeJson(LS_SESSION, { email: e, role: user.role, at: now });
    _currentUser = user;
    return normalizeUserStatus(user);
  }

  async function loginEmail({ email, password, ownerKey }) {
    const e = normEmail(email);
    const pwd = String(password || '');
    if (!validEmail(e) || !pwd) throw new Error('أدخلي البريد الإلكتروني وكلمة المرور.');
    const keyOk = ownerKey ? await verifyOwnerKey(ownerKey) : false;
    if (ownerKey && !keyOk) throw new Error('مفتاح المالكة غير صحيح.');

    await loadFirebaseIfConfigured();
    if (_fbAuth && _fbMods) {
      await _fbMods.signInWithEmailAndPassword(_fbAuth, e, pwd);
      const u = await syncCloudUserRecord(e, { role: keyOk ? 'admin' : 'subscriber', authProvider: 'password' });
      const users = getUsersMap();
      users[e] = u;
      saveUsersMap(users);
      writeJson(LS_SESSION, { email: e, role: u.role, at: Date.now() });
      _currentUser = u;
      return normalizeUserStatus(u);
    }

    const users = getUsersMap();
    const user = users[e];
    if (!user) throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    const pwdHash = await sha256Hex('AYAT-USER-PWD::' + e + '::' + pwd);
    if (user.passwordHash !== pwdHash) throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');

    const allow = getAllowMap()[e];
    if (user.role !== 'admin' && (user.status === 'suspended' || (allow && allow.allowed === false))) {
      throw new Error('تم إيقاف أو منع هذا البريد الإلكتروني بقرار مالكة المنصة.');
    }
    if (keyOk && user.role !== 'admin') {
      user.role = 'admin';
      user.status = 'active';
      user.plan = 'إدارة المنصة';
      user.updatedAt = Date.now();
      users[e] = user;
      saveUsersMap(users);
    }
    writeJson(LS_SESSION, { email: e, role: user.role, at: Date.now() });
    _currentUser = user;
    return normalizeUserStatus(user);
  }

  async function loginWithGoogle({ ownerKey } = {}) {
    const keyOk = ownerKey ? await verifyOwnerKey(ownerKey) : false;
    if (ownerKey && !keyOk) throw new Error('مفتاح المالكة غير صحيح.');
    const fb = await loadFirebaseIfConfigured();
    if (!fb.configured || !_fbAuth || !_fbMods) {
      const err = new Error('تسجيل Google غير مرتبط بمشروع Firebase بعد.');
      err.code = 'FIREBASE_NOT_CONFIGURED';
      throw err;
    }
    const provider = new _fbMods.GoogleAuthProvider();
    const cred = await _fbMods.signInWithPopup(_fbAuth, provider);
    const e = normEmail(cred.user.email);
    const u = await syncCloudUserRecord(e, {
      name: cred.user.displayName || e.split('@')[0],
      role: keyOk ? 'admin' : 'subscriber',
      authProvider: 'google'
    });
    const users = getUsersMap();
    users[e] = u;
    saveUsersMap(users);
    writeJson(LS_SESSION, { email: e, role: u.role, at: Date.now() });
    _currentUser = u;
    return normalizeUserStatus(u);
  }

  async function redeemActivationCode(codeRaw) {
    const u = getCurrentUserSync();
    if (!u) throw new Error('يجب تسجيل الدخول أولاً.');
    const code = String(codeRaw || '').trim().toUpperCase();
    const codes = getCodesMap();
    const cr = codes[code];
    if (!cr || cr.usedBy) throw new Error('كود التفعيل غير صحيح أو مُستخدم من قبل.');
    const now = Date.now();
    cr.usedBy = u.email;
    cr.usedAt = now;
    saveCodesMap(codes);
    const users = getUsersMap();
    const base = users[u.email]?.expiresAt > now ? users[u.email].expiresAt : now;
    users[u.email] = {
      ...users[u.email],
      status: 'active',
      plan: cr.label || `اشتراك (${cr.days} يوم)`,
      expiresAt: cr.days === 0 ? null : base + cr.days * 86400000,
      updatedAt: now
    };
    saveUsersMap(users);
    _currentUser = users[u.email];
    return normalizeUserStatus(_currentUser);
  }

  async function adminAllowOrBlockEmail({ email, allowed, days, label }) {
    if (!isOwner()) throw new Error('للمالكة فقط.');
    const e = normEmail(email);
    if (!validEmail(e)) throw new Error('صيغة البريد الإلكتروني غير صحيحة.');
    const cur = getCurrentUserSync();
    if (!allowed && cur && e === cur.email) throw new Error('لا يمكن حظر بريد المالكة.');
    const now = Date.now();
    const d = Number(days) === 0 ? 0 : Math.max(1, Math.min(3650, Number(days) || 30));
    const finalLabel = allowed ? (label || (d === 0 ? 'سماح مفتوح من المالكة' : `تصريح (${d} يوم)`)) : 'مطرود / ممنوع من الدخول';

    const allowMap = getAllowMap();
    allowMap[e] = { email: e, allowed: Boolean(allowed), days: d, label: finalLabel, updatedAt: now };
    saveAllowMap(allowMap);

    const users = getUsersMap();
    if (users[e]) {
      if (allowed) {
        users[e].status = 'active';
        users[e].plan = finalLabel;
        users[e].expiresAt = d === 0 ? null : now + d * 86400000;
      } else if (users[e].role !== 'admin') {
        users[e].status = 'suspended';
        users[e].plan = finalLabel;
      }
      users[e].updatedAt = now;
      saveUsersMap(users);
    }

    await loadFirebaseIfConfigured();
    if (_fbDb && _fbMods) {
      const { doc, setDoc } = _fbMods;
      await setDoc(doc(_fbDb, 'ayat_allow', e), allowMap[e]).catch(() => {});
      if (users[e]) await setDoc(doc(_fbDb, 'ayat_users', e), users[e], { merge: true }).catch(() => {});
    }
    return allowMap[e];
  }

  function logout() {
    _currentUser = null;
    try { global.localStorage.removeItem(LS_SESSION); } catch (_e) {}
    if (_fbAuth && _fbMods && _fbMods.signOut) {
      try { _fbMods.signOut(_fbAuth); } catch (_e) {}
    }
  }

  function applyProtectionLocks() {
    ensureGateStyles();
    const owner = isOwner();
    if (document.body) {
      document.body.classList.toggle('ayat-visitor-locked', !owner);
      document.body.classList.toggle('ayat-owner-active', owner);
    }
    if (!owner && !_listenersBound) {
      _listenersBound = true;
      document.addEventListener('contextmenu', (ev) => {
        if (!isOwner()) ev.preventDefault();
      });
      document.addEventListener('dragstart', (ev) => {
        if (!isOwner() && ev.target && (ev.target.tagName === 'IMG' || ev.target.tagName === 'CANVAS')) ev.preventDefault();
      });
      document.addEventListener('copy', (ev) => {
        if (isOwner()) return;
        const tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') ev.preventDefault();
      });
      document.addEventListener('keydown', (ev) => {
        if (isOwner()) return;
        const k = (ev.key || '').toLowerCase();
        const ctrl = Boolean(ev.ctrlKey || ev.metaKey);
        const tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (ev.key === 'F12') { ev.preventDefault(); return; }
        if (ctrl && (k === 's' || k === 'u' || k === 'p')) { ev.preventDefault(); return; }
        if (ctrl && k === 'c' && tag !== 'INPUT' && tag !== 'TEXTAREA') { ev.preventDefault(); return; }
        if (ctrl && ev.shiftKey && (k === 'i' || k === 'j' || k === 'c')) { ev.preventDefault(); return; }
      });
    }
  }

  function ensureGateStyles() {
    if (document.getElementById('ayat-auth-gate-styles')) return;
    const style = document.createElement('style');
    style.id = 'ayat-auth-gate-styles';
    style.textContent = `
      @media print { body.ayat-visitor-locked { display: none !important; } }
      body.ayat-visitor-locked { user-select: none; -webkit-user-select: none; }
      body.ayat-visitor-locked input, body.ayat-visitor-locked textarea, body.ayat-visitor-locked select { user-select: text; -webkit-user-select: text; }
      body.ayat-visitor-locked #nav-teacher-btn,
      body.ayat-visitor-locked #btn-open-teacher,
      body.ayat-visitor-locked #wb-new-page-btn,
      body.ayat-visitor-locked #wb-del-page-btn,
      body.ayat-visitor-locked #wb-pop-save-now,
      body.ayat-visitor-locked #wb-export-png,
      body.ayat-visitor-locked #wb-export-pdf,
      body.ayat-visitor-locked .wb-owner-only,
      body.ayat-visitor-locked [data-bg] { opacity: 0.92; }
      body.ayat-visitor-locked #wb-new-page-btn,
      body.ayat-visitor-locked #wb-del-page-btn,
      body.ayat-visitor-locked #wb-pop-save-now,
      body.ayat-visitor-locked #wb-export-png,
      body.ayat-visitor-locked #wb-export-pdf,
      body.ayat-visitor-locked .wb-owner-only { display: none !important; }
      #ayat-gate-backdrop {
        position: fixed; inset: 0; z-index: 9999;
        background: linear-gradient(145deg, #fff1f8 0%, #f5f3ff 55%, #e0f2fe 100%);
        display: flex; align-items: center; justify-content: center; padding: 18px;
        overflow-y: auto; font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
      }
      #ayat-gate-card {
        width: 100%; max-width: 460px; background: #fff; border: 3px solid #f472b6;
        border-radius: 26px; padding: 24px; box-shadow: 0 20px 50px rgba(124, 58, 237, 0.16);
        direction: rtl; text-align: right; color: #0f172a;
      }
      .ayat-g-btn {
        width: 100%; padding: 11px 14px; border-radius: 16px; border: 2px solid #e2e8f0;
        background: #fff; font-weight: 800; font-size: 13px; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 10px;
      }
      .ayat-g-btn:hover { border-color: #c4b5fd; background: #faf5ff; }
      .ayat-g-inp {
        width: 100%; padding: 10px 12px; border-radius: 14px; border: 1.5px solid #cbd5e1;
        font-size: 13px; box-sizing: border-box; margin-top: 4px;
      }
      .ayat-g-submit {
        width: 100%; padding: 11px; border: none; border-radius: 16px;
        background: linear-gradient(180deg, #db2777, #be185d); color: #fff;
        font-weight: 900; font-size: 14px; cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  function renderAuthOverlay(onUnlocked) {
    ensureGateStyles();
    let wrap = document.getElementById('ayat-gate-backdrop');
    if (wrap) wrap.remove();
    const u = getCurrentUserSync();
    const settings = getSettingsLocal();

    wrap = document.createElement('div');
    wrap.id = 'ayat-gate-backdrop';

    if (u && !isUserActive(u)) {
      const reasonText = u.status === 'expired'
        ? `انتهت فترة التجربة المجانية (${settings.trialDays} أيام) أو اشتراككِ — لتجديد الاشتراك ومتابعة استخدام السبورة والألعاب والمصحف أدخلي كود التفعيل أو تواصلي مع المالكة.`
        : u.status === 'suspended'
          ? 'هذا البريد غير مسموح له بالدخول حالياً بقرار مالكة المنصة.'
          : 'حسابكِ مسجل وبانتظار موافقة مالكة المنصة أو إدخال كود تفعيل.';
      wrap.innerHTML = `
        <div id="ayat-gate-card">
          <div style="text-align:center;font-size:38px;">🔐</div>
          <h2 style="text-align:center;margin:6px 0 4px;font-size:19px;">الاشتراك غير مفعّل (${u.name})</h2>
          <p style="text-align:center;font-size:12.5px;color:#475569;line-height:1.6;">${reasonText}</p>
          <div id="ayat-g-msg" style="display:none;margin:10px 0;padding:8px 10px;border-radius:12px;font-size:12px;font-weight:700;"></div>
          <div style="display:grid;gap:8px;margin-top:12px;">
            <input id="ayat-g-redeem" class="ayat-g-inp" placeholder="أدخلي كود الاشتراك (AYAT-...)" dir="ltr" />
            <button id="ayat-g-redeem-btn" class="ayat-g-submit">تفعيل الاشتراك والمتابعة ✓</button>
            <button id="ayat-g-switch-btn" class="ayat-g-btn">تسجيل الخروج / التبديل لحساب آخر</button>
          </div>
        </div>
      `;
      document.body.appendChild(wrap);
      const showMsg = (txt, err) => {
        const m = document.getElementById('ayat-g-msg');
        m.style.display = 'block';
        m.style.background = err ? '#fef2f2' : '#ecfdf5';
        m.style.color = err ? '#991b1b' : '#065f46';
        m.textContent = txt;
      };
      document.getElementById('ayat-g-redeem-btn').onclick = async () => {
        try {
          await redeemActivationCode(document.getElementById('ayat-g-redeem').value);
          wrap.remove();
          applyProtectionLocks();
          if (onUnlocked) onUnlocked();
        } catch (err) { showMsg(err.message, true); }
      };
      document.getElementById('ayat-g-switch-btn').onclick = () => {
        logout();
        renderAuthOverlay(onUnlocked);
      };
      return;
    }

    const trialLine = settings.strictWhitelistOnly
      ? '🔐 يتطلب الدخول سماح المالكة لإيميلك أو كود اشتراك'
      : `🎁 أول ${settings.trialDays} أيام مجانية عند التسجيل، وبعدها يتطلب اشتراكاً`;

    wrap.innerHTML = `
      <div id="ayat-gate-card">
        <div style="text-align:center;margin-bottom:12px;">
          <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;background:#fce7f3;color:#9d174d;font-size:11.5px;font-weight:900;">✨ منصة ayat-world التفاعلية المحمية</div>
          <h2 style="margin:8px 0 4px;font-size:20px;">تسجيل الدخول للمنصة</h2>
          <p style="margin:0;font-size:12px;color:#64748b;">السبورة الذكية 3D • المصحف التجويدي • نور البيان • الألعاب</p>
        </div>
        <div id="ayat-g-msg" style="display:none;margin-bottom:10px;padding:8px 10px;border-radius:12px;font-size:12px;font-weight:700;"></div>

        <button id="ayat-g-google-btn" type="button" class="ayat-g-btn">
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.49 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/><path fill="#4285F4" d="M23.64 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.54c-.29 1.52-1.14 2.82-2.4 3.68l3.7 2.87c2.16-1.99 3.8-4.93 3.8-8.79z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#34A853" d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/></svg>
          <span>الدخول أو التسجيل بحساب Google</span>
        </button>

        <div style="display:flex;align-items:center;gap:8px;margin:12px 0;font-size:11px;color:#94a3b8;">
          <span style="flex:1;height:1px;background:#e2e8f0;"></span><span>أو بالبريد الإلكتروني وكلمة المرور</span><span style="flex:1;height:1px;background:#e2e8f0;"></span>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#f8fafc;padding:4px;border-radius:14px;margin-bottom:10px;">
          <button id="ayat-tab-login" type="button" style="padding:7px;border:none;border-radius:10px;background:#fff;color:#be185d;font-weight:800;font-size:12px;cursor:pointer;">تسجيل الدخول</button>
          <button id="ayat-tab-reg" type="button" style="padding:7px;border:none;border-radius:10px;background:transparent;color:#475569;font-weight:800;font-size:12px;cursor:pointer;">حساب جديد</button>
        </div>

        <form id="ayat-login-f" style="display:grid;gap:9px;font-size:12.5px;">
          <div><label style="font-weight:700;">البريد الإلكتروني</label><input id="ag-in-email" type="email" required class="ayat-g-inp" placeholder="name@gmail.com" dir="ltr" /></div>
          <div><label style="font-weight:700;">كلمة المرور</label><input id="ag-in-pwd" type="password" required minlength="6" class="ayat-g-inp" placeholder="••••••••" dir="ltr" /></div>
          <button type="submit" class="ayat-g-submit">دخول إلى المنصة ←</button>
        </form>

        <form id="ayat-reg-f" style="display:none;gap:9px;font-size:12.5px;">
          <div><label style="font-weight:700;">الاسم الكامل</label><input id="ag-rg-name" type="text" required minlength="2" class="ayat-g-inp" placeholder="أ. سارة أحمد" /></div>
          <div><label style="font-weight:700;">البريد الإلكتروني</label><input id="ag-rg-email" type="email" required class="ayat-g-inp" placeholder="name@gmail.com" dir="ltr" /></div>
          <div><label style="font-weight:700;">كلمة المرور (6 أحرف فأكثر)</label><input id="ag-rg-pwd" type="password" required minlength="6" class="ayat-g-inp" placeholder="••••••••" dir="ltr" /></div>
          <div><label style="font-weight:700;">كود الاشتراك (اختياري)</label><input id="ag-rg-code" type="text" class="ayat-g-inp" placeholder="AYAT-XXXXXX" dir="ltr" /></div>
          <div style="font-size:11.5px;color:#0f766e;font-weight:800;">${trialLine}</div>
          <button type="submit" class="ayat-g-submit">إنشاء الحساب والدخول ✨</button>
        </form>
      </div>
    `;
    document.body.appendChild(wrap);

    const showMsg = (txt, err) => {
      const m = document.getElementById('ayat-g-msg');
      m.style.display = 'block';
      m.style.background = err ? '#fef2f2' : '#fffbeb';
      m.style.color = err ? '#991b1b' : '#92400e';
      m.textContent = txt;
    };

    const lf = document.getElementById('ayat-login-f');
    const rf = document.getElementById('ayat-reg-f');
    const tl = document.getElementById('ayat-tab-login');
    const tr = document.getElementById('ayat-tab-reg');
    tl.onclick = () => { lf.style.display = 'grid'; rf.style.display = 'none'; tl.style.background = '#fff'; tl.style.color = '#be185d'; tr.style.background = 'transparent'; tr.style.color = '#475569'; };
    tr.onclick = () => { lf.style.display = 'none'; rf.style.display = 'grid'; tr.style.background = '#fff'; tr.style.color = '#be185d'; tl.style.background = 'transparent'; tl.style.color = '#475569'; };

    document.getElementById('ayat-g-google-btn').onclick = async () => {
      try {
        const res = await loginWithGoogle();
        if (!isUserActive(res)) { renderAuthOverlay(onUnlocked); return; }
        wrap.remove(); applyProtectionLocks(); if (onUnlocked) onUnlocked();
      } catch (err) {
        if (err && err.code === 'FIREBASE_NOT_CONFIGURED') {
          showMsg('لتفعيل الدخول بحسابات Google بين جميع الأجهزة، أضيفي إعدادات Firebase المجانية في صفحة المالكة (owner.html). التسجيل بالإيميل وكلمة المرور يعمل الآن بالأسفل.', false);
        } else {
          showMsg(err.message || 'تعذر تسجيل الدخول عبر Google', true);
        }
      }
    };

    lf.onsubmit = async (ev) => {
      ev.preventDefault();
      try {
        const res = await loginEmail({
          email: document.getElementById('ag-in-email').value,
          password: document.getElementById('ag-in-pwd').value
        });
        if (!isUserActive(res)) { renderAuthOverlay(onUnlocked); return; }
        wrap.remove(); applyProtectionLocks(); if (onUnlocked) onUnlocked();
      } catch (err) { showMsg(err.message, true); }
    };

    rf.onsubmit = async (ev) => {
      ev.preventDefault();
      try {
        const res = await registerEmail({
          name: document.getElementById('ag-rg-name').value,
          email: document.getElementById('ag-rg-email').value,
          password: document.getElementById('ag-rg-pwd').value,
          inviteCode: document.getElementById('ag-rg-code').value
        });
        if (!isUserActive(res)) { renderAuthOverlay(onUnlocked); return; }
        wrap.remove(); applyProtectionLocks(); if (onUnlocked) onUnlocked();
      } catch (err) { showMsg(err.message, true); }
    };
  }

  async function requireAuth(opts = {}) {
    await loadFirebaseIfConfigured();
    if (isOwnerUrlHint() && !isOwnerPasswordRequired()) {
      enterOwnerDirectly();
    }
    const u = getCurrentUserSync();
    applyProtectionLocks();
    if (!u || !isUserActive(u)) {
      renderAuthOverlay(opts.onReady);
      return false;
    }
    if (opts.onReady) opts.onReady();
    return true;
  }

  async function loadMasterBoardJson() {
    if (_fbDb && _fbMods) {
      try {
        const snap = await _fbMods.getDoc(_fbMods.doc(_fbDb, 'ayat_meta', 'master_board'));
        if (snap && snap.exists()) return snap.data();
      } catch (_e) {}
    }
    const isFileProto = Boolean(global.location && global.location.protocol === 'file:');
    if (!isFileProto) {
      try {
        const r = await fetch('data/master-board.json', { cache: 'no-store' });
        if (r.ok) return await r.json();
      } catch (_e) {}
    }
    return null;
  }

  async function saveMasterBoardCloud(payload) {
    if (!isOwner()) return false;
    await loadFirebaseIfConfigured();
    if (_fbDb && _fbMods) {
      await _fbMods.setDoc(_fbMods.doc(_fbDb, 'ayat_meta', 'master_board'), { ...payload, updatedAt: Date.now() });
      return true;
    }
    return false;
  }

  async function loadAcademyBoardCloud() {
    await loadFirebaseIfConfigured();
    if (_fbDb && _fbMods) {
      try {
        const snap = await _fbMods.getDoc(_fbMods.doc(_fbDb, 'ayat_meta', 'academy_board'));
        if (snap && snap.exists()) return snap.data();
      } catch (_e) {}
    }
    const m = await loadMasterBoardJson();
    return (m && m.academyMaster) ? m.academyMaster : null;
  }

  async function saveAcademyBoardCloud(payload) {
    if (!isOwner()) return false;
    await loadFirebaseIfConfigured();
    if (_fbDb && _fbMods) {
      await _fbMods.setDoc(_fbMods.doc(_fbDb, 'ayat_meta', 'academy_board'), { ...payload, updatedAt: Date.now() });
      return true;
    }
    return false;
  }

  async function syncCloudDirectory() {
    if (!isOwner()) return false;
    await loadFirebaseIfConfigured();
    if (!_fbDb || !_fbMods || !_fbMods.collection || !_fbMods.getDocs) return false;
    try {
      const [uSnap, aSnap] = await Promise.all([
        _fbMods.getDocs(_fbMods.collection(_fbDb, 'ayat_users')),
        _fbMods.getDocs(_fbMods.collection(_fbDb, 'ayat_allow'))
      ]);
      const users = getUsersMap();
      uSnap.forEach((d) => {
        const val = d.data();
        if (val && val.email) users[normEmail(val.email)] = val;
      });
      saveUsersMap(users);
      const allow = getAllowMap();
      aSnap.forEach((d) => {
        const val = d.data();
        if (val && val.email) allow[normEmail(val.email)] = val;
      });
      saveAllowMap(allow);
      return true;
    } catch (_e) {
      return false;
    }
  }

  if (isOwnerUrlHint() && !isOwnerPasswordRequired()) {
    enterOwnerDirectly();
  }

  global.AyatAuthGate = {
    verifyOwnerKey,
    isOwnerPasswordRequired,
    setOwnerPasswordRequired,
    isOwnerUrlHint,
    enterOwnerDirectly,
    sha256Hex,
    getSettingsLocal,
    saveSettingsLocal,
    getUsersMap,
    saveUsersMap,
    getAllowMap,
    saveAllowMap,
    getCodesMap,
    saveCodesMap,
    normalizeUserStatus,
    getCurrentUserSync,
    isUserActive,
    isOwner,
    registerEmail,
    loginEmail,
    loginWithGoogle,
    redeemActivationCode,
    adminAllowOrBlockEmail,
    loadFirebaseIfConfigured,
    loadMasterBoardJson,
    saveMasterBoardCloud,
    loadAcademyBoardCloud,
    saveAcademyBoardCloud,
    syncCloudDirectory,
    applyProtectionLocks,
    requireAuth,
    logout,
    saveFirebaseConfig(cfg) { writeJson(LS_FB_CFG, cfg); _cloudInitDone = false; },
    getFirebaseConfig() { return readJson(LS_FB_CFG, null); }
  };
})(window);
