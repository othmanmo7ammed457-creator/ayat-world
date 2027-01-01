/* ==========================================================================
   ayat-world — بوابة الدخول والحماية والصلاحيات (المالكة / المشتركون)
   يدعم: البريد وكلمة المرور + Google + تجربة 7 أيام (قابلة للتعديل) + 4 باقات + سجل العمليات
   ========================================================================== */
(function (global) {
  'use strict';

  const OWNER_KEY_HASH = '4204ebaf1f2211cf69d56bd638ee28fb514c2b5eed1d678994b9498114502fb5';
  const LS_USERS = 'ayat_gate_users_v1';
  const LS_ALLOW = 'ayat_gate_allow_v1';
  const LS_EMAIL_OWNER_NAMES = 'ayat_gate_email_owner_names_v1';
  const LS_CODES = 'ayat_gate_codes_v1';
  const LS_SETTINGS = 'ayat_gate_settings_v1';
  const LS_SESSION = 'ayat_gate_session_v1';
  const LS_AUDIT = 'ayat_gate_audit_v1';
  const LS_OWNER_TRUST = 'ayat_owner_trusted_session_v1';
  const LS_FB_CFG = 'ayat_firebase_cfg_v1';
  const OWNER_WHATSAPP_DEFAULT = '201041447832';
  const LS_UPDATES = 'ayat_platform_updates_v1';
  const LS_SEEN_UPD = 'ayat_seen_platform_update_v1';
  const LS_OWNER_LOCK = 'ayat_owner_lock_enabled_v1';
  const LS_RATE_LIMIT = 'ayat_auth_rl_v1';
  const SS_META_SYNC_TS = 'ayat_meta_sync_ts_v1';
  const SS_UPD_SYNC_TS = 'ayat_upd_sync_ts_v1';
  const RL_MAX_ATTEMPTS = 5;
  const RL_WINDOW_MS = 15 * 60 * 1000;
  const META_SYNC_TTL_MS = 180 * 1000; // 3 minutes cache to cut Firestore reads at 1M+ visitors
  const WATCHER_LOCAL_MS = 60 * 1000; // 1 min local expiry check (0 network reads)
  const WATCHER_CLOUD_MIN_MS = 300 * 1000; // 5-6 min cloud poll with jitter

  function escAg(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function assertAuthRateLimit(bucket) {
    const key = String(bucket || 'login');
    const rec = readJson(LS_RATE_LIMIT, {})[key];
    const now = Date.now();
    if (rec && rec.lockedUntil && rec.lockedUntil > now) {
      const secs = Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000));
      throw new Error(`⏳ تم حظر المحاولات مؤقتاً لحماية المنصة — يرجى الانتظار ${secs} ثانية ثم المحاولة مجدداً.`);
    }
  }

  function recordAuthFailure(bucket) {
    const key = String(bucket || 'login');
    const now = Date.now();
    const map = readJson(LS_RATE_LIMIT, {});
    const prev = map[key];
    const fresh = !prev || (now - (prev.firstAt || 0) > RL_WINDOW_MS && (!prev.lockedUntil || prev.lockedUntil <= now));
    const count = fresh ? 1 : (Number(prev.count) || 0) + 1;
    let lockedUntil = 0;
    if (count >= RL_MAX_ATTEMPTS) {
      const mult = Math.min(8, Math.pow(2, count - RL_MAX_ATTEMPTS));
      lockedUntil = now + 60000 * mult;
    }
    map[key] = { count, firstAt: fresh ? now : prev.firstAt, lockedUntil };
    writeJson(LS_RATE_LIMIT, map);
    return map[key];
  }

  function clearAuthFailures(bucket) {
    const key = String(bucket || 'login');
    const map = readJson(LS_RATE_LIMIT, {});
    if (map[key]) {
      delete map[key];
      writeJson(LS_RATE_LIMIT, map);
    }
  }

  /** Normalize phone number digits; converts Egyptian 01x 11-digit numbers to international 201x format. */
  function formatWaDigits(raw) {
    let d = String(raw || '').replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('01') && d.length === 11) d = '20' + d.slice(1);
    return d;
  }

  const DEFAULT_PACKAGES = [
    { id: 'monthly', name: 'الباقة الشهرية', days: 30, price: 150, currency: 'ج.م', enabled: true },
    { id: 'quarterly', name: 'الباقة ربع السنوية (3 شهور)', days: 90, price: 400, currency: 'ج.م', enabled: true },
    { id: 'semiannual', name: 'الباقة نصف السنوية (6 شهور)', days: 180, price: 750, currency: 'ج.م', enabled: true },
    { id: 'annual', name: 'الباقة السنوية (سنة كاملة)', days: 365, price: 1300, currency: 'ج.م', enabled: true }
  ];

  function normalizePackages(raw) {
    const arr = Array.isArray(raw) ? raw : [];
    return DEFAULT_PACKAGES.map((def, idx) => {
      const f = arr.find((x) => x && x.id === def.id) || arr[idx] || {};
      return {
        id: def.id,
        name: String(f.name || def.name).trim().slice(0, 80) || def.name,
        days: Math.max(1, Math.min(3650, Math.round(Number(f.days) || def.days))),
        price: Math.max(0, Number(f.price ?? def.price) || 0),
        currency: String(f.currency || def.currency).trim().slice(0, 16) || def.currency,
        enabled: f.enabled !== undefined ? Boolean(f.enabled) : def.enabled
      };
    });
  }

  const DEFAULT_FIREBASE_CONFIG = {
    projectId: 'ayat-world-edu-2026',
    appId: '1:493906538616:web:1d721a4ca6d55a46393d8d',
    storageBucket: 'ayat-world-edu-2026.firebasestorage.app',
    apiKey: 'AIzaSyDrBqpO5jSknunEyBujUvNRUQMHqKrDelQ',
    authDomain: 'ayat-world-edu-2026.firebaseapp.com',
    messagingSenderId: '493906538616'
  };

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
      return /\/owner\.html$/i.test(p);
    } catch (_e) { return false; }
  }

  function enterOwnerDirectly() {
    if (!isOwnerUrlHint()) {
      throw new Error('غير مصرح بالدخول المباشر إلا عبر بوابة المالكة الرسمية (owner.html).');
    }
    if (isOwnerPasswordRequired()) {
      throw new Error('بوابة المالكة محمية بكلمة سر حالياً — يرجى إدخال مفتاح المالكة.');
    }
    const ownerEmail = 'owner@ayat-world.local';
    const users = getUsersMap();
    const now = Date.now();
    users[ownerEmail] = {
      ...(users[ownerEmail] || {}),
      email: ownerEmail,
      name: (users[ownerEmail] && users[ownerEmail].name) || 'مالكة المنصة',
      accountType: 'teacher',
      authProvider: 'owner-direct',
      role: 'admin',
      status: 'active',
      plan: 'إدارة المنصة الدائمة',
      expiresAt: null,
      trialUsed: false,
      subscriptionStopped: false,
      createdAt: (users[ownerEmail] && users[ownerEmail].createdAt) || now,
      updatedAt: now
    };
    saveUsersMap(users);
    writeJson(LS_OWNER_TRUST, { email: ownerEmail, name: users[ownerEmail].name, sig: 'direct-trusted', issuedAt: now });
    writeJson(LS_SESSION, { email: ownerEmail, role: 'admin', at: now, trusted: true });
    _currentUser = users[ownerEmail];
    return normalizeUserStatus(_currentUser);
  }

  async function issueTrustedOwnerSession(email, name) {
    const e = normEmail(email);
    const sig = await sha256Hex('AYAT-TRUSTED-OWNER::' + e + '::' + OWNER_KEY_HASH);
    writeJson(LS_OWNER_TRUST, { email: e, name: name || 'المالكة', sig, issuedAt: Date.now() });
    writeJson(LS_SESSION, { email: e, role: 'admin', at: Date.now(), trusted: true });
  }

  function restoreTrustedOwnerSession() {
    if (isOwnerPasswordRequired()) return null;
    const ses = readJson(LS_SESSION, null);
    if (ses && ses.email && ses.role && ses.role !== 'admin') return null;
    const trust = readJson(LS_OWNER_TRUST, null);
    if (!trust || !trust.email || !trust.sig) return null;
    const users = getUsersMap();
    const u = users[normEmail(trust.email)];
    if (!u || u.role !== 'admin' || u.status === 'suspended') return null;
    return u;
  }

  function clearTrustedOwnerSession() {
    try { global.localStorage.removeItem(LS_OWNER_TRUST); } catch (_e) {}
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
      trialDays: Math.max(1, Math.min(365, Number(saved.trialDays) || 7)),
      strictWhitelistOnly: Boolean(saved.strictWhitelistOnly),
      whatsappNumber: formatWaDigits(saved.whatsappNumber) || OWNER_WHATSAPP_DEFAULT,
      whatsappWebhookUrl: String(saved.whatsappWebhookUrl || '').trim(),
      serverApiBase: String(saved.serverApiBase || '').trim().replace(/\/+$/, ''),
      packages: normalizePackages(saved.packages),
      updatedAt: Number(saved.updatedAt) || 0
    };
  }

  function saveSettingsLocal(next, skipAudit) {
    const cur = getSettingsLocal();
    const merged = {
      ...cur,
      ...next,
      trialDays: Math.max(1, Math.min(365, Math.round(Number(next.trialDays ?? cur.trialDays) || 7))),
      packages: normalizePackages(next.packages !== undefined ? next.packages : cur.packages),
      updatedAt: Date.now()
    };
    writeJson(LS_SETTINGS, merged);
    if (!skipAudit && isOwner()) {
      appendAuditLog({
        targetEmail: 'system',
        action: 'update_settings',
        actionLabel: 'تحديث إعدادات التجربة والباقات',
        details: `مدة التجربة: ${merged.trialDays} يوم`
      });
    }
    if (_fbDb && _fbMods) {
      const { doc, setDoc } = _fbMods;
      const cloudSettings = { ...merged };
      delete cloudSettings.whatsappWebhookUrl;
      setDoc(doc(_fbDb, 'ayat_meta', 'settings'), cloudSettings).catch(() => {});
    }
    return merged;
  }

  function getUsersMap() { return readJson(LS_USERS, {}); }
  function saveUsersMap(m) { writeJson(LS_USERS, m); }
  function getAllowMap() { return readJson(LS_ALLOW, {}); }
  function saveAllowMap(m) { writeJson(LS_ALLOW, m); }
  function getEmailOwnerNamesMap() {
    const raw = readJson(LS_EMAIL_OWNER_NAMES, {});
    return raw && typeof raw === 'object' ? raw : {};
  }
  function getEmailOwnerName(email) {
    const e = normEmail(email);
    if (!e) return '';
    return String(getEmailOwnerNamesMap()[e] || '').trim();
  }
  function setEmailOwnerName(email, ownerName) {
    const e = normEmail(email);
    if (!e) return '';
    const clean = String(ownerName || '').replace(/[\r\n<>]/g, ' ').trim().slice(0, 80);
    const map = getEmailOwnerNamesMap();
    if (clean) map[e] = clean;
    else delete map[e];
    writeJson(LS_EMAIL_OWNER_NAMES, map);
    return clean;
  }
  function getCodesMap() { return readJson(LS_CODES, {}); }
  function saveCodesMap(m) { writeJson(LS_CODES, m); }
  function getAuditLogs() { return readJson(LS_AUDIT, []); }
  function saveAuditLogs(list) { writeJson(LS_AUDIT, Array.isArray(list) ? list.slice(0, 500) : []); }

  function appendAuditLog({ targetEmail, action, actionLabel, details }) {
    const cur = getCurrentUserSync();
    const rec = {
      id: 'aud-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      at: Date.now(),
      adminEmail: (cur && cur.email) || 'owner',
      targetEmail: String(targetEmail || ''),
      action: String(action || 'other'),
      actionLabel: String(actionLabel || ''),
      details: String(details || '')
    };
    const list = getAuditLogs();
    list.unshift(rec);
    saveAuditLogs(list);
    if (_fbDb && _fbMods) {
      const { doc, setDoc } = _fbMods;
      setDoc(doc(_fbDb, 'ayat_audit', rec.id), rec).catch(() => {});
    }
    return rec;
  }

  function normalizeUserStatus(u) {
    if (!u) return null;
    const now = Date.now();
    const isOwnerRole = u.role === 'admin';
    const stopped = Boolean(!isOwnerRole && u.subscriptionStopped);
    const expired = Boolean(!isOwnerRole && u.expiresAt && u.expiresAt <= now);
    const status = isOwnerRole
      ? 'active'
      : u.status === 'suspended'
        ? 'suspended'
        : stopped
          ? 'stopped'
          : expired
            ? 'expired'
            : u.status;
    const daysLeft = isOwnerRole
      ? null
      : (stopped || u.status === 'suspended')
        ? 0
        : (u.expiresAt && u.expiresAt > now ? Math.ceil((u.expiresAt - now) / (1000 * 60 * 60 * 24)) : (u.expiresAt === null && u.status === 'active' ? null : 0));
    return {
      ...u,
      accountType: u.accountType === 'parent' ? 'parent' : 'teacher',
      trialStartedAt: u.trialStartedAt || null,
      trialEndsAt: u.trialEndsAt || null,
      subscriptionStartedAt: u.subscriptionStartedAt || null,
      subscriptionEndsAt: u.subscriptionEndsAt || null,
      subscriptionStopped: stopped,
      status,
      daysLeft
    };
  }

  function isUserActive(u) {
    if (!u) return false;
    if (u.role === 'admin') return u.status !== 'suspended';
    const norm = normalizeUserStatus(u);
    return norm.status === 'active';
  }

  function isOwner() {
    const u = getCurrentUserSync();
    return Boolean(u && u.role === 'admin' && u.status !== 'suspended');
  }

  function getCurrentUserSync() {
    if (_currentUser) return normalizeUserStatus(_currentUser);
    const ses = readJson(LS_SESSION, null);
    if (ses && ses.email) {
      const users = getUsersMap();
      const u = users[normEmail(ses.email)];
      if (u) {
        const allow = getAllowMap()[normEmail(ses.email)];
        if (u.role !== 'admin' && allow && allow.allowed === false) {
          return normalizeUserStatus({ ...u, status: 'suspended', plan: 'ممنوع من المالكة' });
        }
        _currentUser = u;
        return normalizeUserStatus(u);
      }
    }
    const trustedAdmin = restoreTrustedOwnerSession();
    if (trustedAdmin) {
      _currentUser = trustedAdmin;
      return normalizeUserStatus(trustedAdmin);
    }
    return null;
  }

  let _fbInitPromise = null;
  let _lastCloudFailAt = 0;

  function withNetTimeout(promise, ms, code) {
    let tid = 0;
    return Promise.race([
      Promise.resolve(promise),
      new Promise((_, rej) => {
        tid = setTimeout(() => {
          const err = new Error(code || 'NETWORK_TIMEOUT');
          err.code = code || 'auth/network-request-failed';
          rej(err);
        }, ms);
      })
    ]).finally(() => { if (tid) clearTimeout(tid); });
  }

  async function loadFirebaseIfConfigured(opts) {
    if (_cloudInitDone && _fbAuth) return { configured: true, config: _fbConfig };
    if (!(opts && opts.force) && _lastCloudFailAt && (Date.now() - _lastCloudFailAt < 25000)) {
      return { configured: false, config: _fbConfig, cachedFailure: true };
    }
    if (_fbInitPromise) return _fbInitPromise;

    _fbInitPromise = (async () => {
      let cfg = readJson(LS_FB_CFG, null);
      const isFileProto = Boolean(global.location && global.location.protocol === 'file:');
      if ((!cfg || !cfg.apiKey) && !isFileProto) {
        try {
          const res = await withNetTimeout(fetch('data/firebase-config.json', { cache: 'default' }), 4000, 'CONFIG_TIMEOUT');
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
        cfg = DEFAULT_FIREBASE_CONFIG;
      }
      _fbConfig = cfg;
      try {
        const base = 'https://www.gstatic.com/firebasejs/10.14.1/';
        const [appMod, authMod, fsMod] = await withNetTimeout(
          Promise.all([
            import(base + 'firebase-app.js'),
            import(base + 'firebase-auth.js'),
            import(base + 'firebase-firestore.js')
          ]),
          8500,
          'auth/network-request-failed'
        );
        _fbMods = { ...appMod, ...authMod, ...fsMod };
        _fbApp = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(cfg);
        _fbAuth = authMod.getAuth(_fbApp);
        _fbDb = fsMod.getFirestore(_fbApp);
        _cloudInitDone = true;
        _lastCloudFailAt = 0;
        return { configured: true, config: cfg };
      } catch (err) {
        console.warn('Firebase SDK load error:', err);
        _fbAuth = null;
        _fbDb = null;
        _cloudInitDone = false;
        _lastCloudFailAt = Date.now();
        return { configured: false, config: cfg, error: String(err && err.message ? err.message : err) };
      }
    })().finally(() => {
      _fbInitPromise = null;
    });

    return _fbInitPromise;
  }

  async function refreshCurrentUserFromCloud(forceMeta = false) {
    if (!_fbDb || !_fbMods) return null;
    const { doc, getDoc } = _fbMods;
    const cur = getCurrentUserSync();
    let shouldFetchSettings = Boolean(forceMeta);
    try {
      const lastTs = Number(global.sessionStorage.getItem(SS_META_SYNC_TS) || '0');
      if (!lastTs || (Date.now() - lastTs) >= META_SYNC_TTL_MS) shouldFetchSettings = true;
    } catch (_e) { shouldFetchSettings = true; }
    if (shouldFetchSettings) {
      const settingsSnap = await getDoc(doc(_fbDb, 'ayat_meta', 'settings')).catch(() => null);
      if (settingsSnap && settingsSnap.exists()) {
        saveSettingsLocal(settingsSnap.data(), true);
        try { global.sessionStorage.setItem(SS_META_SYNC_TS, String(Date.now())); } catch (_e) {}
      }
    }
    if (!cur || !cur.email || cur.role === 'admin') return cur;
    const e = normEmail(cur.email);
    const [uSnap, aSnap] = await withNetTimeout(
      Promise.all([
        getDoc(doc(_fbDb, 'ayat_users', e)).catch(() => null),
        getDoc(doc(_fbDb, 'ayat_allow', e)).catch(() => null)
      ]),
      6000,
      'FIRESTORE_TIMEOUT'
    ).catch(() => [null, null]);
    const users = getUsersMap();
    if (uSnap && uSnap.exists()) {
      const cData = uSnap.data();
      const locTs = Number((users[e] && users[e].updatedAt) || 0);
      const cldTs = Number((cData && cData.updatedAt) || 0);
      if (!users[e] || cldTs >= locTs) {
        users[e] = { ...(users[e] || {}), ...cData };
      }
    }
    if (aSnap && aSnap.exists()) {
      const allowRec = aSnap.data();
      const allowMap = getAllowMap();
      allowMap[e] = allowRec;
      saveAllowMap(allowMap);
      if (users[e] && users[e].role !== 'admin') {
        const allowTs = Number(allowRec.updatedAt || 0);
        const userTs = Number(users[e].updatedAt || 0);
        if (allowRec.allowed === false) {
          users[e].status = 'suspended';
        } else if (allowRec.allowed === true && allowTs >= userTs) {
          const d = Number(allowRec.days || 0);
          const end = d === 0 ? null : allowTs + d * 86400000;
          users[e].status = 'active';
          users[e].subscriptionStopped = false;
          users[e].subscriptionStoppedAt = null;
          users[e].plan = allowRec.label || (d === 0 ? 'سماح مفتوح من المالكة' : `تصريح (${d} يوم)`);
          users[e].subscriptionStartedAt = users[e].subscriptionStartedAt || allowTs;
          users[e].subscriptionEndsAt = end;
          users[e].expiresAt = end;
          users[e].updatedAt = allowTs;
        }
      }
    }
    if (users[e]) {
      saveUsersMap(users);
      _currentUser = users[e];
    }
    return getCurrentUserSync();
  }

  async function syncCloudUserRecord(email, defaults) {
    if (!_fbDb || !_fbMods) return null;
    const { doc, getDoc, setDoc } = _fbMods;
    const e = normEmail(email);
    const allowRef = doc(_fbDb, 'ayat_allow', e);
    const userRef = doc(_fbDb, 'ayat_users', e);
    const settingsRef = doc(_fbDb, 'ayat_meta', 'settings');
    const [allowSnap, userSnap, setSnap] = await withNetTimeout(
      Promise.all([
        getDoc(allowRef).catch(() => null),
        getDoc(userRef).catch(() => null),
        getDoc(settingsRef).catch(() => null)
      ]),
      7000,
      'FIRESTORE_TIMEOUT'
    ).catch(() => [null, null, null]);
    const allow = allowSnap && allowSnap.exists() ? allowSnap.data() : null;
    const settings = setSnap && setSnap.exists() ? setSnap.data() : getSettingsLocal();
    if (allow && allow.allowed === false && (!defaults || defaults.role !== 'admin')) {
      throw new Error('هذا البريد الإلكتروني ممنوع أو تم إخراجه بقرار مالكة المنصة.');
    }
    if (userSnap && userSnap.exists()) {
      const existing = userSnap.data();
      let cloudChanged = false;
      if (((defaults && defaults.role === 'admin') || e === 'othman.mo7ammed457@gmail.com') && existing.role !== 'admin') {
        existing.role = 'admin';
        existing.status = 'active';
        existing.plan = 'إدارة المنصة الدائمة';
        cloudChanged = true;
      }
      if (defaults && defaults.whatsapp) {
        existing.whatsapp = defaults.whatsapp;
        existing.whatsappRaw = defaults.whatsappRaw || defaults.whatsapp;
        existing.whatsappOptIn = true;
        existing.whatsappUpdatedAt = Date.now();
        existing.updatedAt = Date.now();
        cloudChanged = true;
      }
      if (cloudChanged) {
        await withNetTimeout(setDoc(userRef, existing, { merge: true }), 5000, 'FIRESTORE_WRITE_TIMEOUT').catch(() => {});
      }
      if (existing.status === 'suspended' && existing.role !== 'admin') {
        throw new Error('تم إيقاف أو إخراج هذا الحساب بقرار مالكة المنصة.');
      }
      return existing;
    }
    const now = Date.now();
    const isDesignatedAdmin = e === 'othman.mo7ammed457@gmail.com';
    const role = (defaults && defaults.role === 'admin') || isDesignatedAdmin ? 'admin' : 'subscriber';
    let status = 'pending';
    let plan = 'بانتظار السماح';
    let expiresAt = null;
    let trialUsed = false;
    let trialStartedAt = null;
    let trialEndsAt = null;
    let subscriptionStartedAt = null;
    let subscriptionEndsAt = null;
    if (role === 'admin') {
      status = 'active';
      plan = 'إدارة المنصة الدائمة';
    } else if (allow && allow.allowed) {
      status = 'active';
      plan = allow.label || (allow.days === 0 ? 'سماح مفتوح من المالكة' : `تصريح (${allow.days} يوم)`);
      subscriptionStartedAt = now;
      subscriptionEndsAt = allow.days === 0 ? null : now + allow.days * 86400000;
      expiresAt = subscriptionEndsAt;
    } else if (!settings.strictWhitelistOnly && settings.autoTrialEnabled !== false) {
      const td = Math.max(1, Math.min(365, Number(settings.trialDays) || 7));
      status = 'active';
      plan = `تجربة مجانية (${td} أيام)`;
      trialStartedAt = now;
      trialEndsAt = now + td * 86400000;
      expiresAt = trialEndsAt;
      trialUsed = true;
    }
    const created = {
      email: e,
      name: (defaults && defaults.name) || e.split('@')[0],
      accountType: (defaults && defaults.accountType) === 'parent' ? 'parent' : 'teacher',
      authProvider: (defaults && defaults.authProvider) || 'password',
      role,
      status,
      plan,
      expiresAt,
      trialUsed,
      trialStartedAt,
      trialEndsAt,
      subscriptionStartedAt,
      subscriptionEndsAt,
      subscriptionStopped: false,
      subscriptionStoppedAt: null,
      whatsapp: (defaults && defaults.whatsapp) || null,
      whatsappRaw: (defaults && defaults.whatsappRaw) || null,
      whatsappOptIn: Boolean(defaults && defaults.whatsapp),
      whatsappUpdatedAt: (defaults && defaults.whatsapp) ? now : null,
      uid: (defaults && defaults.uid) || null,
      createdAt: now,
      updatedAt: now
    };
    await withNetTimeout(setDoc(userRef, created), 5000, 'FIRESTORE_WRITE_TIMEOUT').catch(() => {});
    return created;
  }

  async function registerEmail({ name, accountType, email, password, whatsapp, inviteCode, ownerKey }) {
    const e = normEmail(email);
    const cleanName = String(name || '').trim().slice(0, 80);
    const accType = accountType === 'parent' ? 'parent' : 'teacher';
    const pwd = String(password || '');
    const waDigits = formatWaDigits(whatsapp);
    const waRaw = String(whatsapp || '').trim().slice(0, 36);
    const codeStr = String(inviteCode || '').trim().toUpperCase();
    if (!cleanName || cleanName.length < 2) throw new Error('يرجى كتابة الاسم الكامل.');
    if (!validEmail(e)) throw new Error('يرجى كتابة بريد إلكتروني صحيح.');
    if (pwd.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
    if (waRaw && waDigits.length < 8) throw new Error('يرجى كتابة رقم واتساب صحيح (مثال: 010xxxxxxxx).');

    if (ownerKey) assertAuthRateLimit('owner_key');
    const keyOk = ownerKey ? await verifyOwnerKey(ownerKey) : false;
    if (ownerKey && !keyOk) {
      recordAuthFailure('owner_key');
      throw new Error('مفتاح المالكة غير صحيح.');
    }
    if (keyOk) clearAuthFailures('owner_key');
    const role = keyOk ? 'admin' : 'subscriber';

    await loadFirebaseIfConfigured();
    if (_fbAuth && _fbMods) {
      let cred;
      try {
        cred = await withNetTimeout(_fbMods.createUserWithEmailAndPassword(_fbAuth, e, pwd), 10000, 'auth/network-request-failed');
      } catch (err) {
        const c = String((err && err.code) || '');
        if (c === 'auth/email-already-in-use') throw new Error('هذا البريد الإلكتروني مسجل بالفعل — يمكنكِ تسجيل الدخول أو الدخول بحساب Google.');
        if (c === 'auth/weak-password') throw new Error('كلمة المرور ضعيفة — يجب أن تكون 6 أحرف على الأقل.');
        if (c === 'auth/invalid-email') throw new Error('صيغة البريد الإلكتروني غير صحيحة.');
        if (c === 'auth/network-request-failed') throw new Error('تعذر الاتصال بخدمة الحسابات السحابية — تحققي من اتصال الإنترنت ثم حاولي مجدداً.');
        if (c === 'auth/too-many-requests') throw new Error('محاولات كثيرة مؤقتاً — يرجى الانتظار قليلاً ثم المحاولة مجدداً.');
        throw err;
      }
      const u = await syncCloudUserRecord(e, {
        name: cleanName,
        accountType: accType,
        role,
        authProvider: 'password',
        uid: cred.user.uid,
        whatsapp: waDigits || null,
        whatsappRaw: waRaw || null
      });
      const users = getUsersMap();
      users[e] = { ...u, uid: cred.user.uid, whatsapp: u.whatsapp || waDigits || null, whatsappRaw: u.whatsappRaw || waRaw || null, whatsappOptIn: Boolean(u.whatsapp || waDigits) };
      saveUsersMap(users);
      if (u.role === 'admin') await issueTrustedOwnerSession(e, u.name);
      else writeJson(LS_SESSION, { email: e, role: u.role, at: Date.now() });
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
    let trialStartedAt = null;
    let trialEndsAt = null;
    let subscriptionStartedAt = null;
    let subscriptionEndsAt = null;

    if (codeStr) {
      const cr = codes[codeStr];
      if (!cr || cr.usedBy) throw new Error('كود التفعيل غير صحيح أو مُستخدم مسبقاً.');
      cr.usedBy = e;
      cr.usedAt = now;
      saveCodesMap(codes);
      status = 'active';
      plan = cr.label || `اشتراك (${cr.days} يوم)`;
      subscriptionStartedAt = now;
      subscriptionEndsAt = cr.days === 0 ? null : now + cr.days * 86400000;
      expiresAt = subscriptionEndsAt;
    } else if (role === 'admin') {
      status = 'active';
      plan = 'إدارة المنصة الدائمة';
    } else if (allowRec && allowRec.allowed) {
      status = 'active';
      plan = allowRec.label || (allowRec.days === 0 ? 'سماح مفتوح من المالكة' : `تصريح المالكة (${allowRec.days} يوم)`);
      subscriptionStartedAt = now;
      subscriptionEndsAt = allowRec.days === 0 ? null : now + allowRec.days * 86400000;
      expiresAt = subscriptionEndsAt;
    } else if (!settings.strictWhitelistOnly && settings.autoTrialEnabled) {
      status = 'active';
      plan = `تجربة مجانية (${settings.trialDays} أيام)`;
      trialStartedAt = now;
      trialEndsAt = now + settings.trialDays * 86400000;
      expiresAt = trialEndsAt;
      trialUsed = true;
    }

    const pwdHash = await sha256Hex('AYAT-USER-PWD::' + e + '::' + pwd);
    const user = {
      email: e,
      name: cleanName,
      accountType: accType,
      passwordHash: pwdHash,
      authProvider: 'password',
      role,
      status,
      plan,
      expiresAt,
      trialUsed,
      trialStartedAt,
      trialEndsAt,
      subscriptionStartedAt,
      subscriptionEndsAt,
      subscriptionStopped: false,
      subscriptionStoppedAt: null,
      whatsapp: waDigits || null,
      whatsappRaw: waRaw || null,
      whatsappOptIn: Boolean(waDigits),
      whatsappUpdatedAt: waDigits ? now : null,
      uid: null,
      createdAt: now,
      updatedAt: now
    };
    users[e] = user;
    saveUsersMap(users);
    if (user.role === 'admin') await issueTrustedOwnerSession(e, user.name);
    else writeJson(LS_SESSION, { email: e, role: user.role, at: now });
    _currentUser = user;
    return normalizeUserStatus(user);
  }

  async function loginEmail({ email, password, whatsapp, ownerKey }) {
    assertAuthRateLimit('login');
    if (ownerKey) assertAuthRateLimit('owner_key');
    const e = normEmail(email);
    const pwd = String(password || '');
    const waDigits = formatWaDigits(whatsapp);
    const waRaw = String(whatsapp || '').trim().slice(0, 36);
    if (!validEmail(e) || !pwd) throw new Error('أدخلي البريد الإلكتروني وكلمة المرور.');
    if (waRaw && waDigits.length < 8) throw new Error('يرجى كتابة رقم واتساب صحيح (مثال: 010xxxxxxxx).');
    const keyOk = ownerKey ? await verifyOwnerKey(ownerKey) : false;
    if (ownerKey && !keyOk) {
      recordAuthFailure('owner_key');
      throw new Error('مفتاح المالكة غير صحيح.');
    }
    if (keyOk) clearAuthFailures('owner_key');

    await loadFirebaseIfConfigured();
    if (_fbAuth && _fbMods) {
      let cred;
      try {
        cred = await withNetTimeout(_fbMods.signInWithEmailAndPassword(_fbAuth, e, pwd), 10000, 'auth/network-request-failed');
      } catch (err) {
        const c = String((err && err.code) || '');
        if (c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/user-not-found') {
          recordAuthFailure('login');
          throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
        }
        if (c === 'auth/network-request-failed') throw new Error('تعذر الاتصال بخدمة الحسابات السحابية — تحققي من اتصال الإنترنت ثم حاولي مجدداً.');
        if (c === 'auth/too-many-requests') throw new Error('محاولات كثيرة مؤقتاً — يرجى الانتظار قليلاً ثم المحاولة مجدداً.');
        throw err;
      }
      clearAuthFailures('login');
      const u = await syncCloudUserRecord(e, {
        role: keyOk ? 'admin' : 'subscriber',
        authProvider: 'password',
        uid: cred.user.uid,
        whatsapp: waDigits || undefined,
        whatsappRaw: waRaw || undefined
      });
      const users = getUsersMap();
      users[e] = { ...u, uid: cred.user.uid };
      saveUsersMap(users);
      if (u.role === 'admin') await issueTrustedOwnerSession(e, u.name);
      else writeJson(LS_SESSION, { email: e, role: u.role, at: Date.now() });
      _currentUser = users[e];
      return normalizeUserStatus(users[e]);
    }

    const users = getUsersMap();
    const user = users[e];
    if (!user) {
      recordAuthFailure('login');
      throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }
    const pwdHash = await sha256Hex('AYAT-USER-PWD::' + e + '::' + pwd);
    if (user.passwordHash !== pwdHash) {
      recordAuthFailure('login');
      throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }
    clearAuthFailures('login');

    const allow = getAllowMap()[e];
    if (user.role !== 'admin' && (user.status === 'suspended' || (allow && allow.allowed === false))) {
      throw new Error('تم إيقاف أو منع هذا البريد الإلكتروني بقرار مالكة المنصة.');
    }
    if (waDigits) {
      user.whatsapp = waDigits;
      user.whatsappRaw = waRaw;
      user.whatsappOptIn = true;
      user.whatsappUpdatedAt = Date.now();
      user.updatedAt = Date.now();
      users[e] = user;
      saveUsersMap(users);
    }
    if (keyOk && user.role !== 'admin') {
      user.role = 'admin';
      user.status = 'active';
      user.plan = 'إدارة المنصة الدائمة';
      user.subscriptionStopped = false;
      user.updatedAt = Date.now();
      users[e] = user;
      saveUsersMap(users);
    }
    if (user.role === 'admin') await issueTrustedOwnerSession(e, user.name);
    else writeJson(LS_SESSION, { email: e, role: user.role, at: Date.now() });
    _currentUser = user;
    return normalizeUserStatus(user);
  }

  async function loginWithGoogle({ ownerKey, accountType, whatsapp } = {}) {
    if (ownerKey) assertAuthRateLimit('owner_key');
    const keyOk = ownerKey ? await verifyOwnerKey(ownerKey) : false;
    if (ownerKey && !keyOk) {
      recordAuthFailure('owner_key');
      throw new Error('مفتاح المالكة غير صحيح.');
    }
    if (keyOk) clearAuthFailures('owner_key');
    const waDigits = formatWaDigits(whatsapp);
    const waRaw = String(whatsapp || '').trim().slice(0, 36);
    const fb = await loadFirebaseIfConfigured();
    if (!fb.configured || !_fbAuth || !_fbMods) {
      const err = new Error('تسجيل Google غير مرتبط بمشروع Firebase بعد.');
      err.code = 'FIREBASE_NOT_CONFIGURED';
      throw err;
    }
    const provider = new _fbMods.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    let cred;
    try {
      cred = await _fbMods.signInWithPopup(_fbAuth, provider);
    } catch (err) {
      const code = err && err.code ? String(err.code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error('تم إغلاق نافذة تسجيل الدخول بحساب Google قبل إتمام الدخول.');
      }
      if (code === 'auth/unauthorized-domain') {
        throw new Error('هذا النطاق غير مضاف في قائمة النطاقات المصرح بها داخل Firebase Auth.');
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error('مزود تسجيل الدخول بحساب Google غير مفعّل بعد في مشروع Firebase.');
      }
      throw err;
    }
    const e = normEmail(cred.user.email);
    const accType = accountType === 'parent' ? 'parent' : 'teacher';
    const u = await syncCloudUserRecord(e, {
      name: cred.user.displayName || e.split('@')[0],
      accountType: accType,
      role: keyOk ? 'admin' : 'subscriber',
      authProvider: 'google',
      uid: cred.user.uid,
      whatsapp: waDigits || undefined,
      whatsappRaw: waRaw || undefined
    });
    const users = getUsersMap();
    users[e] = { ...u, uid: cred.user.uid };
    saveUsersMap(users);
    if (u.role === 'admin') await issueTrustedOwnerSession(e, u.name);
    else writeJson(LS_SESSION, { email: e, role: u.role, at: Date.now() });
    _currentUser = users[e];
    return normalizeUserStatus(_currentUser);
  }

  async function redeemActivationCode(codeRaw) {
    assertAuthRateLimit('redeem_code');
    const u = getCurrentUserSync();
    if (!u) throw new Error('يجب تسجيل الدخول أولاً.');
    const code = String(codeRaw || '').trim().toUpperCase();
    const codes = getCodesMap();
    const cr = codes[code];
    if (!cr || cr.usedBy) {
      recordAuthFailure('redeem_code');
      throw new Error('كود التفعيل غير صحيح أو مُستخدم من قبل.');
    }
    clearAuthFailures('redeem_code');
    const now = Date.now();
    cr.usedBy = u.email;
    cr.usedAt = now;
    saveCodesMap(codes);
    const users = getUsersMap();
    const curRec = users[u.email] || {};
    const base = !curRec.subscriptionStopped && curRec.expiresAt > now ? curRec.expiresAt : now;
    const end = cr.days === 0 ? null : base + cr.days * 86400000;
    users[u.email] = {
      ...curRec,
      status: 'active',
      subscriptionStopped: false,
      subscriptionStoppedAt: null,
      plan: cr.label || `اشتراك (${cr.days} يوم)`,
      subscriptionStartedAt: curRec.subscriptionStartedAt || now,
      subscriptionEndsAt: end,
      expiresAt: end,
      updatedAt: now
    };
    saveUsersMap(users);
    _currentUser = users[u.email];
    return normalizeUserStatus(_currentUser);
  }

  function adminAssertOwner() {
    if (!isOwner()) throw new Error('للمالكة فقط.');
  }

  function findUserEntry(users, email) {
    const e = normEmail(email);
    if (!e || !users) return null;
    if (users[e]) return { key: e, user: users[e] };
    for (const k of Object.keys(users)) {
      const u = users[k];
      if (normEmail(k) === e || (u && normEmail(u.email) === e)) {
        return { key: k, user: u };
      }
    }
    return null;
  }

  function sanitizeCloudUserDoc(u) {
    if (!u || !u.email) return null;
    const e = normEmail(u.email);
    const now = Date.now();
    const rawStatus = String(u.status || 'active');
    const cleanStatus = (rawStatus === 'pending' || rawStatus === 'suspended') ? rawStatus : 'active';
    const rawPlan = String(u.plan || 'مفعّل').replace(/[\r\n<>]/g, ' ').trim().slice(0, 120) || 'مفعّل';
    const out = {
      email: e,
      name: String(u.name || e.split('@')[0]).replace(/[\r\n<>]/g, ' ').trim().slice(0, 120) || e.split('@')[0],
      accountType: u.accountType === 'parent' ? 'parent' : 'teacher',
      authProvider: (u.authProvider === 'google' || u.authProvider === 'owner-direct') ? u.authProvider : 'password',
      role: u.role === 'admin' ? 'admin' : 'subscriber',
      status: cleanStatus,
      plan: rawPlan,
      expiresAt: u.expiresAt == null ? null : Number(u.expiresAt),
      trialUsed: Boolean(u.trialUsed),
      trialStartedAt: u.trialStartedAt == null ? null : Number(u.trialStartedAt),
      trialEndsAt: u.trialEndsAt == null ? null : Number(u.trialEndsAt),
      subscriptionStartedAt: u.subscriptionStartedAt == null ? null : Number(u.subscriptionStartedAt),
      subscriptionEndsAt: u.subscriptionEndsAt == null ? null : Number(u.subscriptionEndsAt),
      subscriptionStopped: Boolean(u.subscriptionStopped),
      subscriptionStoppedAt: u.subscriptionStoppedAt == null ? null : Number(u.subscriptionStoppedAt),
      createdAt: Number(u.createdAt) || now,
      updatedAt: Number(u.updatedAt) || now
    };
    if (u.subscriptionPlanId) out.subscriptionPlanId = String(u.subscriptionPlanId).replace(/[\r\n<>]/g, '').slice(0, 40);
    if (u.uid) out.uid = String(u.uid).replace(/[\r\n<>]/g, '').slice(0, 128);
    if (u.whatsapp) {
      const wa = formatWaDigits(u.whatsapp);
      if (wa && wa.length >= 6) {
        out.whatsapp = wa;
        out.whatsappRaw = String(u.whatsappRaw || wa).replace(/[\r\n<>]/g, '').slice(0, 36);
        out.whatsappOptIn = Boolean(u.whatsappOptIn !== false);
        out.whatsappUpdatedAt = Number(u.whatsappUpdatedAt) || now;
      }
    }
    return out;
  }

  async function persistUserCloud(u) {
    const clean = sanitizeCloudUserDoc(u);
    if (!_fbDb || !_fbMods || !clean) return false;
    try {
      const { doc, setDoc } = _fbMods;
      await withNetTimeout(
        setDoc(doc(_fbDb, 'ayat_users', clean.email), clean, { merge: true }),
        4500,
        'FIRESTORE_WRITE_TIMEOUT'
      );
      return true;
    } catch (_e) {
      return false;
    }
  }

  async function adminStopSubscription(email) {
    adminAssertOwner();
    const e = normEmail(email);
    const cur = getCurrentUserSync();
    if (cur && e === cur.email) throw new Error('لا يمكن إيقاف حساب المالكة.');
    const users = getUsersMap();
    const found = findUserEntry(users, e);
    if (!found) throw new Error('المستخدم غير موجود.');
    const u = { ...found.user, email: e };
    if (u.role === 'admin') throw new Error('حساب المالكة مستثنى من الإيقاف.');
    const now = Date.now();
    u.subscriptionStopped = true;
    u.subscriptionStoppedAt = now;
    u.updatedAt = now;
    if (found.key !== e) delete users[found.key];
    users[e] = u;
    saveUsersMap(users);
    await loadFirebaseIfConfigured();
    const cloudSynced = await persistUserCloud(u);
    appendAuditLog({ targetEmail: e, action: 'stop_subscription', actionLabel: 'إيقاف الاشتراك فورًا', details: `أُوقف الاشتراك مع حفظ البيانات (${u.plan})` });
    return { ...normalizeUserStatus(u), cloudSynced };
  }

  async function adminReactivateSubscription(email, days) {
    adminAssertOwner();
    const e = normEmail(email);
    const users = getUsersMap();
    const found = findUserEntry(users, e);
    if (!found) throw new Error('المستخدم غير موجود.');
    const u = { ...found.user, email: e };
    const now = Date.now();
    const targetDays = (days && Number(days) > 0) ? Math.max(1, Math.min(3650, Math.round(Number(days)))) : 30;
    const end = now + targetDays * 86400000;
    const cleanExistingPlan = String(u.plan || '').trim();
    const activeLabel = (days && Number(days) > 0)
      ? `إعادة تفعيل (${targetDays} يوم)`
      : (!cleanExistingPlan || /بانتظار|ممنوع|موقوف|معلق|انتهت/.test(cleanExistingPlan)
        ? `تفعيل من المالكة (${targetDays} يوم)`
        : cleanExistingPlan);

    u.status = 'active';
    u.subscriptionStopped = false;
    u.subscriptionStoppedAt = null;
    if (!u.expiresAt || u.expiresAt <= now || (days && Number(days) > 0) || found.user.status !== 'active') {
      u.plan = activeLabel;
      u.subscriptionStartedAt = u.subscriptionStartedAt || now;
      u.subscriptionEndsAt = end;
      u.expiresAt = end;
    }
    u.updatedAt = now;
    if (found.key !== e) delete users[found.key];
    users[e] = u;
    saveUsersMap(users);
    const allowRes = await adminAllowOrBlockEmail({ email: e, allowed: true, days: targetDays, label: u.plan, _skipAudit: true });
    appendAuditLog({ targetEmail: e, action: 'reactivate_subscription', actionLabel: 'إعادة تفعيل الاشتراك', details: u.plan });
    const latest = findUserEntry(getUsersMap(), e);
    return { ...normalizeUserStatus(latest ? latest.user : u), cloudSynced: Boolean(allowRes && allowRes.cloudSynced) };
  }

  async function adminExtendSubscription(email, amount, unit) {
    adminAssertOwner();
    const e = normEmail(email);
    const users = getUsersMap();
    const u = users[e];
    if (!u) throw new Error('المستخدم غير موجود.');
    const n = Math.max(1, Math.min(3650, Math.round(Number(amount) || 0)));
    if (!n) throw new Error('يرجى إدخال مدة صحيحة.');
    const now = Date.now();
    const base = !u.subscriptionStopped && u.expiresAt && u.expiresAt > now ? u.expiresAt : now;
    let newExp;
    if (unit === 'months') {
      const dt = new Date(base);
      dt.setMonth(dt.getMonth() + n);
      newExp = dt.getTime();
    } else {
      newExp = base + n * 86400000;
    }
    u.status = 'active';
    u.subscriptionStopped = false;
    u.subscriptionStoppedAt = null;
    u.subscriptionStartedAt = u.subscriptionStartedAt || now;
    u.subscriptionEndsAt = newExp;
    u.expiresAt = newExp;
    u.plan = unit === 'months' ? `تمديد (+${n} شهر)` : `تمديد (+${n} يوم)`;
    u.updatedAt = now;
    users[e] = u;
    saveUsersMap(users);
    await loadFirebaseIfConfigured();
    persistUserCloud(u);
    appendAuditLog({ targetEmail: e, action: 'extend_subscription', actionLabel: 'تمديد الاشتراك', details: `+${n} ${unit === 'months' ? 'شهر' : 'يوم'}` });
    return normalizeUserStatus(u);
  }

  async function adminGrantFreeDays(email, days) {
    adminAssertOwner();
    const e = normEmail(email);
    const users = getUsersMap();
    const u = users[e];
    if (!u) throw new Error('المستخدم غير موجود.');
    const d = Math.max(1, Math.min(365, Math.round(Number(days) || 0)));
    if (!d) throw new Error('يرجى تحديد عدد الأيام المجانية.');
    const now = Date.now();
    const base = !u.subscriptionStopped && u.expiresAt && u.expiresAt > now ? u.expiresAt : now;
    const newExp = base + d * 86400000;
    u.status = 'active';
    u.subscriptionStopped = false;
    u.subscriptionStoppedAt = null;
    u.trialStartedAt = u.trialStartedAt || now;
    u.trialEndsAt = newExp;
    u.expiresAt = newExp;
    u.plan = `فترة مجانية إضافية (${d} يوم)`;
    u.updatedAt = now;
    users[e] = u;
    saveUsersMap(users);
    await loadFirebaseIfConfigured();
    persistUserCloud(u);
    appendAuditLog({ targetEmail: e, action: 'grant_free_days', actionLabel: 'منح فترة مجانية إضافية', details: `${d} يوم مجاني إضافي` });
    return normalizeUserStatus(u);
  }

  async function adminSuspendOrRestoreAccount(email, suspend) {
    adminAssertOwner();
    const e = normEmail(email);
    const cur = getCurrentUserSync();
    if (suspend && cur && e === cur.email) throw new Error('لا يمكن إيقاف حساب المالكة.');
    const users = getUsersMap();
    const u = users[e];
    if (!u) throw new Error('المستخدم غير موجود.');
    if (suspend && u.role === 'admin') throw new Error('حساب المالكة مستثنى من الإيقاف.');
    const now = Date.now();
    u.status = suspend ? 'suspended' : 'active';
    if (!suspend) {
      u.subscriptionStopped = false;
      u.subscriptionStoppedAt = null;
    }
    u.updatedAt = now;
    users[e] = u;
    saveUsersMap(users);
    await loadFirebaseIfConfigured();
    persistUserCloud(u);
    appendAuditLog({
      targetEmail: e,
      action: suspend ? 'suspend_account' : 'reactivate_account',
      actionLabel: suspend ? 'إيقاف حساب بالكامل' : 'إعادة تفعيل الحساب',
      details: suspend ? 'أُوقف الحساب مع حفظ كل بياناته' : 'أُعيد تفعيل الحساب بكامل بياناته'
    });
    return normalizeUserStatus(u);
  }

  async function adminActivatePackage(email, packageId) {
    adminAssertOwner();
    const e = normEmail(email);
    const st = getSettingsLocal();
    const pkg = (st.packages || []).find((p) => p.id === packageId);
    if (!pkg) throw new Error('الباقة غير موجودة.');
    const users = getUsersMap();
    const u = users[e];
    if (!u) throw new Error('المستخدم غير موجود.');
    const now = Date.now();
    const end = now + pkg.days * 86400000;
    u.status = 'active';
    u.subscriptionStopped = false;
    u.subscriptionStoppedAt = null;
    u.subscriptionPlanId = pkg.id;
    u.plan = `${pkg.name} (${pkg.price} ${pkg.currency})`;
    u.subscriptionStartedAt = now;
    u.subscriptionEndsAt = end;
    u.expiresAt = end;
    u.updatedAt = now;
    users[e] = u;
    saveUsersMap(users);
    await loadFirebaseIfConfigured();
    persistUserCloud(u);
    appendAuditLog({ targetEmail: e, action: 'renew_subscription', actionLabel: 'تجديد / تفعيل باقة', details: `${pkg.name} (${pkg.price} ${pkg.currency})` });
    return normalizeUserStatus(u);
  }

  async function adminAllowOrBlockEmail({ email, ownerName, allowed, days, label, _skipAudit }) {
    if (!isOwner()) throw new Error('للمالكة فقط.');
    const e = normEmail(email);
    if (!validEmail(e)) throw new Error('صيغة البريد الإلكتروني غير صحيحة.');
    const cur = getCurrentUserSync();
    if (!allowed && cur && e === cur.email) throw new Error('لا يمكن حظر بريد المالكة.');
    const now = Date.now();
    const d = Number(days) === 0 ? 0 : Math.max(1, Math.min(3650, Number(days) || 30));
    const finalLabel = allowed ? (label || (d === 0 ? 'سماح مفتوح من المالكة' : `تصريح (${d} يوم)`)) : 'مطرود / ممنوع من الدخول';
    if (ownerName !== undefined) {
      setEmailOwnerName(e, ownerName);
    }
    const savedOwnerName = getEmailOwnerName(e);

    const allowMap = getAllowMap();
    const cleanAllow = {
      email: e,
      allowed: Boolean(allowed),
      days: d,
      label: String(finalLabel).replace(/[\r\n<>]/g, ' ').trim().slice(0, 160) || 'تصريح من المالكة',
      updatedAt: now
    };
    allowMap[e] = savedOwnerName ? { ...cleanAllow, ownerName: savedOwnerName } : cleanAllow;
    saveAllowMap(allowMap);

    const users = getUsersMap();
    const foundUser = findUserEntry(users, e);
    if (foundUser) {
      const u = { ...foundUser.user, email: e };
      if (allowed) {
        u.status = 'active';
        u.subscriptionStopped = false;
        u.subscriptionStoppedAt = null;
        u.plan = cleanAllow.label;
        u.subscriptionStartedAt = u.subscriptionStartedAt || now;
        u.subscriptionEndsAt = d === 0 ? null : now + d * 86400000;
        u.expiresAt = u.subscriptionEndsAt;
      } else if (u.role !== 'admin') {
        u.status = 'suspended';
      }
      u.updatedAt = now;
      if (foundUser.key !== e) delete users[foundUser.key];
      users[e] = u;
      saveUsersMap(users);
    }

    await loadFirebaseIfConfigured();
    let cloudSynced = false;
    if (_fbDb && _fbMods) {
      const { doc, setDoc } = _fbMods;
      try {
        await withNetTimeout(
          setDoc(doc(_fbDb, 'ayat_allow', e), cleanAllow),
          4500,
          'FIRESTORE_WRITE_TIMEOUT'
        );
        if (users[e]) {
          const cleanU = sanitizeCloudUserDoc(users[e]);
          if (cleanU) {
            await withNetTimeout(
              setDoc(doc(_fbDb, 'ayat_users', e), cleanU, { merge: true }),
              4500,
              'FIRESTORE_WRITE_TIMEOUT'
            );
          }
        }
        cloudSynced = true;
      } catch (_e) {
        cloudSynced = false;
      }
    }
    if (!_skipAudit) {
      appendAuditLog({
        targetEmail: e,
        action: allowed ? 'renew_subscription' : 'suspend_account',
        actionLabel: allowed ? 'سماح وتفعيل عبر البريد' : 'إيقاف ومنع عبر البريد',
        details: finalLabel
      });
    }
    return { ...allowMap[e], cloudSynced };
  }

  function logout() {
    _currentUser = null;
    try { global.localStorage.removeItem(LS_SESSION); } catch (_e) {}
    clearTrustedOwnerSession();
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
      const isEditableTarget = (t) => Boolean(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]'));
      document.addEventListener('contextmenu', (ev) => {
        if (!isOwner() && !isEditableTarget(ev.target)) ev.preventDefault();
      });
      document.addEventListener('dragstart', (ev) => {
        if (!isOwner() && ev.target && (ev.target.tagName === 'IMG' || ev.target.tagName === 'CANVAS')) ev.preventDefault();
      });
      document.addEventListener('copy', (ev) => {
        if (isOwner() || isEditableTarget(ev.target)) return;
        ev.preventDefault();
      });
      document.addEventListener('keydown', (ev) => {
        if (isOwner()) return;
        const k = (ev.key || '').toLowerCase();
        const ctrl = Boolean(ev.ctrlKey || ev.metaKey);
        const inField = isEditableTarget(ev.target);
        if (inField && ctrl && (k === 'c' || k === 'v' || k === 'x' || k === 'a')) return;
        if (ev.key === 'F12') { ev.preventDefault(); return; }
        if (ctrl && (k === 's' || k === 'u' || k === 'p')) { ev.preventDefault(); return; }
        if (ctrl && k === 'c' && !inField) { ev.preventDefault(); return; }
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
      body.ayat-visitor-locked input, body.ayat-visitor-locked textarea, body.ayat-visitor-locked select,
      input, textarea, select { user-select: text !important; -webkit-user-select: text !important; }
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
        background: rgba(255, 232, 245, 0.22);
        backdrop-filter: blur(3px);
        display: flex; align-items: center; justify-content: center; padding: 18px;
        overflow-y: auto; font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
      }
      #ayat-gate-card {
        width: 100%; max-width: 460px; background: rgba(255, 255, 255, 0.96); border: 3px solid #f472b6;
        border-radius: 28px; padding: 24px;
        box-shadow: 0 10px 0 #fbcfe8, 0 24px 60px rgba(219, 39, 119, 0.22);
        direction: rtl; text-align: right; color: #0f172a;
      }
      .ayat-g-btn {
        width: 100%; padding: 11px 14px; border-radius: 16px; border: 2px solid #fbcfe8;
        background: #fff; font-weight: 800; font-size: 13px; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 10px;
      }
      .ayat-g-btn:hover { border-color: #f472b6; background: #fdf2f8; }
      .ayat-g-inp {
        width: 100%; padding: 10px 12px; border-radius: 14px; border: 1.5px solid #f9a8d4;
        font-size: 13px; box-sizing: border-box; margin-top: 4px;
      }
      .ayat-pwd-wrap {
        position: relative;
        display: flex;
        align-items: center;
        margin-top: 4px;
        width: 100%;
      }
      .ayat-pwd-wrap input {
        margin-top: 0 !important;
        padding-right: 76px !important;
        width: 100%;
      }
      .ayat-pwd-actions {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        display: inline-flex;
        align-items: center;
        gap: 4px;
        z-index: 4;
      }
      .ayat-pwd-icon-btn {
        width: 30px;
        height: 28px;
        border-radius: 9px;
        border: 1.5px solid #fbcfe8;
        background: #fdf2f8;
        color: #9d174d;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .ayat-pwd-icon-btn:hover { background: #fce7f3; border-color: #f472b6; }
      .ayat-pwd-icon-btn.is-copied { background: #dcfce7; border-color: #4ade80; color: #166534; }
      .ayat-g-submit {
        width: 100%; padding: 11px; border: none; border-radius: 16px;
        background: linear-gradient(180deg, #ff5ea8, #db2777); color: #fff;
        font-weight: 900; font-size: 14px; cursor: pointer;
        box-shadow: 0 5px 0 #be185d;
      }
      @media (max-width: 640px) {
        #ayat-gate-backdrop {
          padding: 10px !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
          background: rgba(255, 214, 236, 0.85) !important;
        }
        #ayat-gate-card {
          padding: 16px 14px !important;
          border-radius: 22px !important;
          max-height: 92dvh;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
        }
        .ayat-g-inp { font-size: 15px; padding: 10px 12px; }
        .ayat-pwd-icon-btn { width: 34px; height: 32px; }
        .ayat-g-btn, .ayat-g-submit { min-height: 44px; font-size: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  const EYE_OPEN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  const COPY_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

  /** Attach show/hide eye toggle + clipboard copy + full copy/paste support to password inputs. */
  function enhancePasswordInputs(rootEl) {
    ensureGateStyles();
    const scope = rootEl && rootEl.querySelectorAll ? rootEl : document;
    if (!scope) return;
    scope.querySelectorAll('input[type="password"]').forEach((inp) => {
      if (!inp || inp.dataset.ayatPwdEnhanced === '1') return;
      inp.dataset.ayatPwdEnhanced = '1';
      inp.setAttribute('autocomplete', inp.id && inp.id.includes('rg') ? 'new-password' : 'current-password');

      ['copy', 'cut', 'paste', 'contextmenu'].forEach((evtName) => {
        inp.addEventListener(evtName, (ev) => { ev.stopPropagation(); });
      });

      const wrap = document.createElement('div');
      wrap.className = 'ayat-pwd-wrap';
      wrap.setAttribute('dir', 'ltr');
      if (inp.parentNode) {
        inp.parentNode.insertBefore(wrap, inp);
      }
      wrap.appendChild(inp);

      const tools = document.createElement('div');
      tools.className = 'ayat-pwd-actions';

      const eyeBtn = document.createElement('button');
      eyeBtn.type = 'button';
      eyeBtn.className = 'ayat-pwd-icon-btn';
      eyeBtn.title = 'إظهار / إخفاء كلمة المرور';
      eyeBtn.setAttribute('aria-label', 'إظهار أو إخفاء كلمة المرور');
      eyeBtn.setAttribute('aria-pressed', 'false');
      eyeBtn.innerHTML = EYE_OPEN_SVG;
      eyeBtn.onclick = () => {
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        eyeBtn.setAttribute('aria-pressed', String(show));
        eyeBtn.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
        inp.focus();
      };

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'ayat-pwd-icon-btn';
      copyBtn.title = 'نسخ كلمة المرور';
      copyBtn.setAttribute('aria-label', 'نسخ كلمة المرور');
      copyBtn.innerHTML = COPY_SVG;
      copyBtn.onclick = async () => {
        const val = String(inp.value || '');
        if (!val) { inp.focus(); return; }
        let ok = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(val);
            ok = true;
          }
        } catch (_e) {}
        if (!ok) {
          const prevType = inp.type;
          inp.type = 'text';
          inp.select();
          try { ok = document.execCommand('copy'); } catch (_e2) {}
          inp.type = prevType;
        }
        copyBtn.classList.add('is-copied');
        copyBtn.textContent = '✓';
        setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.innerHTML = COPY_SVG;
        }, 1200);
      };

      tools.appendChild(eyeBtn);
      tools.appendChild(copyBtn);
      wrap.appendChild(tools);
    });
  }

  function isGamesRemoteMode() {
    try {
      const sp = new URLSearchParams((global.location && global.location.search) || '');
      const raw = String(sp.get('remote') || '').trim();
      return /^games(?:-u[a-f0-9]{6,16})?$/i.test(raw) ? raw.toLowerCase() : '';
    } catch (_e) {
      return '';
    }
  }

  function renderAuthOverlay(onUnlocked) {
    if (isGamesRemoteMode()) {
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.add('is-student-remote-mode');
      }
      if (onUnlocked) onUnlocked();
      return;
    }
    ensureGateStyles();
    let wrap = document.getElementById('ayat-gate-backdrop');
    if (wrap) wrap.remove();
    const u = getCurrentUserSync();
    const settings = getSettingsLocal();

    wrap = document.createElement('div');
    wrap.id = 'ayat-gate-backdrop';

    if (u && !isUserActive(u)) {
      const reasonText = u.status === 'expired'
        ? `انتهت فترة التجربة المجانية (${settings.trialDays} أيام) أو اشتراككِ — جميع بياناتك وأعمالك محفوظة، وللمتابعة اختاري إحدى الباقات الأربع أدناه أو أدخلي كود التفعيل.`
        : u.status === 'stopped'
          ? 'تم إيقاف اشتراكك فورًا بقرار مالكة المنصة — جميع بياناتك وأعمالك محفوظة، تواصلي مع الإدارة لإعادة التفعيل.'
          : u.status === 'suspended'
            ? 'هذا الحساب موقوف حالياً بقرار مالكة المنصة (جميع بياناتك محفوظة).'
            : 'حسابكِ مسجل وبانتظار موافقة مالكة المنصة أو إدخال كود تفعيل.';
      const pkgs = Array.isArray(settings.packages) ? settings.packages : [];
      const pkgsHtml = pkgs.map((p) => `
        <div style="border:1.5px solid #e9d5ff;border-radius:12px;padding:8px 10px;background:#faf5ff;">
          <div style="font-weight:900;font-size:12px;color:#0f172a;">${escAg(p.name)}</div>
          <div style="font-size:13px;font-weight:900;color:#7c3aed;">${Number(p.price) || 0} ${escAg(p.currency)} <span style="font-size:11px;color:#64748b;">(${Number(p.days) || 0} يوم)</span></div>
        </div>
      `).join('');
      wrap.innerHTML = `
        <div id="ayat-gate-card" style="max-width:520px;">
          <div style="text-align:center;font-size:38px;">🔐</div>
          <h2 style="text-align:center;margin:6px 0 4px;font-size:19px;">انتهاء التجربة / الاشتراك غير مفعّل (${escAg(u.name)})</h2>
          <p style="text-align:center;font-size:12.5px;color:#475569;line-height:1.6;">${escAg(reasonText)}</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0;">${pkgsHtml}</div>
          <div id="ayat-g-msg" style="display:none;margin:10px 0;padding:8px 10px;border-radius:12px;font-size:12px;font-weight:700;"></div>
          <div style="display:grid;gap:8px;margin-top:10px;">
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
          <p style="margin:0;font-size:12px;color:#64748b;">السبورة الذكية 3D • المكتبة الإلكترونية • كل القراء</p>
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
          <div style="background:#f0fdf4;border:1.5px solid #22c55e;border-radius:14px;padding:8px 10px;">
            <label for="ag-in-wa" style="display:block;font-weight:900;font-size:11.5px;color:#065f46;">📱 اكتب رقم الواتساب علشان يوصلك عليه تحديثات المنصة أولاً بأول</label>
            <input id="ag-in-wa" type="tel" class="ayat-g-inp" style="border-color:#22c55e;background:#fff;" placeholder="010xxxxxxxx أو +2010..." dir="ltr" />
          </div>
          <button type="submit" class="ayat-g-submit">دخول إلى المنصة ←</button>
        </form>

        <form id="ayat-reg-f" style="display:none;gap:9px;font-size:12.5px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div><label style="font-weight:700;">الاسم الكامل</label><input id="ag-rg-name" type="text" required minlength="2" class="ayat-g-inp" placeholder="أ. سارة أحمد" /></div>
            <div><label style="font-weight:700;">نوع الحساب</label>
              <select id="ag-rg-type" class="ayat-g-inp">
                <option value="teacher" selected>👩‍🏫 معلم</option>
                <option value="parent">👨‍👩‍👧 ولي أمر</option>
              </select>
            </div>
          </div>
          <div><label style="font-weight:700;">البريد الإلكتروني</label><input id="ag-rg-email" type="email" required class="ayat-g-inp" placeholder="name@gmail.com" dir="ltr" /></div>
          <div><label style="font-weight:700;">كلمة المرور (6 أحرف فأكثر)</label><input id="ag-rg-pwd" type="password" required minlength="6" class="ayat-g-inp" placeholder="••••••••" dir="ltr" /></div>
          <div style="background:#f0fdf4;border:1.5px solid #22c55e;border-radius:14px;padding:8px 10px;">
            <label for="ag-rg-wa" style="display:block;font-weight:900;font-size:11.5px;color:#065f46;">📱 اكتب رقم الواتساب علشان يوصلك عليه تحديثات المنصة أولاً بأول</label>
            <input id="ag-rg-wa" type="tel" required minlength="8" class="ayat-g-inp" style="border-color:#22c55e;background:#fff;" placeholder="010xxxxxxxx أو +2010..." dir="ltr" />
          </div>
          <div><label style="font-weight:700;">كود الاشتراك (اختياري)</label><input id="ag-rg-code" type="text" class="ayat-g-inp" placeholder="AYAT-XXXXXX" dir="ltr" /></div>
          <div style="font-size:11.5px;color:#0f766e;font-weight:800;">${trialLine}</div>
          <button type="submit" class="ayat-g-submit">إنشاء الحساب وبدء الـ ${settings.trialDays} أيام المجانية ✨</button>
        </form>
      </div>
    `;
    document.body.appendChild(wrap);
    enhancePasswordInputs(wrap);
    ensureFloatingWhatsAppWidget();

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

    async function finalizeUnlock(user) {
      wrap.remove();
      applyProtectionLocks();
      if (user && user.role !== 'admin' && !user.whatsapp) {
        await promptVisitorWhatsappAfterAuth(user);
      }
      checkAndShowPlatformUpdateBanner().catch(() => {});
      if (onUnlocked) onUnlocked();
    }

    document.getElementById('ayat-g-google-btn').onclick = async () => {
      try {
        const typeEl = document.getElementById('ag-rg-type');
        const waVal = document.getElementById('ag-in-wa')?.value || document.getElementById('ag-rg-wa')?.value || '';
        const res = await loginWithGoogle({ accountType: typeEl ? typeEl.value : 'teacher', whatsapp: waVal });
        if (!isUserActive(res)) { renderAuthOverlay(onUnlocked); return; }
        await finalizeUnlock(res);
      } catch (err) {
        if (err && err.code === 'FIREBASE_NOT_CONFIGURED') {
          showMsg('تسجيل Google بانتظار ربط إعدادات مشروع Firebase.', true);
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
          password: document.getElementById('ag-in-pwd').value,
          whatsapp: document.getElementById('ag-in-wa')?.value || ''
        });
        if (!isUserActive(res)) { renderAuthOverlay(onUnlocked); return; }
        await finalizeUnlock(res);
      } catch (err) { showMsg(err.message, true); }
    };

    rf.onsubmit = async (ev) => {
      ev.preventDefault();
      try {
        const res = await registerEmail({
          name: document.getElementById('ag-rg-name').value,
          accountType: document.getElementById('ag-rg-type')?.value || 'teacher',
          email: document.getElementById('ag-rg-email').value,
          password: document.getElementById('ag-rg-pwd').value,
          whatsapp: document.getElementById('ag-rg-wa')?.value || '',
          inviteCode: document.getElementById('ag-rg-code').value
        });
        if (!isUserActive(res)) { renderAuthOverlay(onUnlocked); return; }
        await finalizeUnlock(res);
      } catch (err) { showMsg(err.message, true); }
    };
  }

  /** Save or update the current logged-in user's WhatsApp number in both local cache and Firestore. */
  async function updateCurrentUserWhatsapp(rawPhone) {
    const waDigits = formatWaDigits(rawPhone);
    const waRaw = String(rawPhone || '').trim().slice(0, 36);
    if (!waDigits || waDigits.length < 8) {
      throw new Error('يرجى كتابة رقم واتساب صحيح (مثال: 010xxxxxxxx).');
    }
    const cur = getCurrentUserSync();
    if (!cur || !cur.email) throw new Error('يرجى تسجيل الدخول أولاً.');
    const now = Date.now();
    const users = getUsersMap();
    const rec = {
      ...(users[cur.email] || cur),
      whatsapp: waDigits,
      whatsappRaw: waRaw,
      whatsappOptIn: true,
      whatsappUpdatedAt: now,
      updatedAt: now
    };
    users[cur.email] = rec;
    saveUsersMap(users);
    _currentUser = rec;
    await loadFirebaseIfConfigured().catch(() => {});
    if (_fbDb && _fbMods) {
      const { doc, setDoc } = _fbMods;
      await setDoc(doc(_fbDb, 'ayat_users', cur.email), {
        whatsapp: waDigits,
        whatsappRaw: waRaw,
        whatsappOptIn: true,
        whatsappUpdatedAt: now,
        updatedAt: now
      }, { merge: true }).catch(() => {});
    }
    return normalizeUserStatus(rec);
  }

  /** Prompt Google/returning visitors without a stored WhatsApp number cleanly right after login. */
  function promptVisitorWhatsappAfterAuth(user) {
    return new Promise((resolve) => {
      if (typeof document === 'undefined' || !document.body) { resolve(); return; }
      const existing = document.getElementById('ayat-wa-collect-modal');
      if (existing) existing.remove();
      const modal = document.createElement('div');
      modal.id = 'ayat-wa-collect-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:10020;background:rgba(15,23,42,0.52);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:16px;';
      modal.innerHTML = `
        <div style="width:100%;max-width:420px;background:#fff;border:3px solid #22c55e;border-radius:26px;padding:22px;box-shadow:0 12px 0 #bbf7d0,0 24px 60px rgba(0,0,0,0.25);direction:rtl;text-align:right;font-family:system-ui,-apple-system,sans-serif;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <div style="width:42px;height:42px;border-radius:14px;background:linear-gradient(145deg,#00F26A,#16A34A);display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px;box-shadow:0 4px 0 #0A6E3B;">💬</div>
            <div>
              <h3 style="margin:0;font-size:17px;color:#065f46;font-weight:900;">مرحباً ${escAg(user.name || '')} ✨</h3>
              <div style="font-size:12px;color:#15803d;font-weight:800;">اكتب رقم الواتساب علشان يوصلك عليه تحديثات المنصة أولاً بأول</div>
            </div>
          </div>
          <div id="ayat-wac-err" style="display:none;margin:8px 0;padding:7px 10px;border-radius:10px;background:#fef2f2;color:#991b1b;font-size:12px;font-weight:700;"></div>
          <input id="ayat-wac-inp" type="tel" class="ayat-g-inp" style="border-color:#22c55e;" placeholder="مثال: 010xxxxxxxx أو +2010..." dir="ltr" />
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button id="ayat-wac-save" type="button" style="flex:1;padding:10px;border:none;border-radius:14px;background:linear-gradient(180deg,#25D366,#16A34A);color:#fff;font-weight:900;font-size:13px;cursor:pointer;box-shadow:0 4px 0 #0F766E;">حفظ واستقبال التحديثات ✓</button>
            <button id="ayat-wac-skip" type="button" style="padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:14px;background:#f8fafc;color:#475569;font-weight:800;font-size:12px;cursor:pointer;">لاحقاً</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      document.getElementById('ayat-wac-save').onclick = async () => {
        try {
          await updateCurrentUserWhatsapp(document.getElementById('ayat-wac-inp').value);
          modal.remove();
          resolve();
        } catch (err) {
          const eBox = document.getElementById('ayat-wac-err');
          eBox.style.display = 'block';
          eBox.textContent = err.message;
        }
      };
      document.getElementById('ayat-wac-skip').onclick = () => { modal.remove(); resolve(); };
    });
  }

  /** Build vivid glossy 3D floating WhatsApp button linked to Owner WhatsApp (+201041447832). */
  function ensureFloatingWhatsAppWidget() {
    if (typeof document === 'undefined' || !document.body) return;
    if (!document.getElementById('ayat-wa-float-style')) {
      const stEl = document.createElement('style');
      stEl.id = 'ayat-wa-float-style';
      stEl.textContent = `
        #ayat-wa-float-link {
          position: fixed;
          bottom: 18px;
          left: 18px;
          z-index: 10060;
          display: inline-flex;
          align-items: center;
          gap: 9px;
          text-decoration: none;
          direction: rtl;
          transition: transform 0.16s ease, filter 0.16s ease;
        }
        #ayat-wa-float-link:hover {
          transform: translateY(-4px) scale(1.04);
          filter: brightness(1.04);
        }
        #ayat-wa-float-link:active {
          transform: translateY(2px);
        }
        body.ayat-hide-wa-float #ayat-wa-float-link {
          display: none !important;
        }
        .ayat-wa-3d-badge {
          width: 56px;
          height: 56px;
          border-radius: 18px;
          background: linear-gradient(155deg, #00FF75 0%, #25D366 48%, #0CA64E 100%);
          border: 2.5px solid #00E676;
          box-shadow:
            inset 0 3px 4px rgba(255, 255, 255, 0.72),
            0 7px 0 #077D3B,
            0 16px 32px rgba(0, 215, 92, 0.48);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .ayat-wa-3d-pill {
          background: linear-gradient(180deg, #059669 0%, #047857 100%);
          color: #FFFFFF;
          border: 2px solid #34D399;
          padding: 8px 14px;
          border-radius: 999px;
          font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
          font-weight: 900;
          font-size: 13px;
          box-shadow: 0 5px 0 #065F46, 0 12px 24px rgba(4, 120, 87, 0.35);
          white-space: nowrap;
        }
        @media (max-width: 560px) {
          .ayat-wa-3d-pill { display: none; }
        }
      `;
      document.head.appendChild(stEl);
    }

    const st = getSettingsLocal();
    const num = formatWaDigits(st.whatsappNumber) || OWNER_WHATSAPP_DEFAULT;
    const msg = encodeURIComponent('السلام عليكم، لدي استفسار بخصوص منصة ayat-world');
    const href = `https://wa.me/${num}?text=${msg}`;

    let btn = document.getElementById('ayat-wa-float-link');
    if (!btn) {
      btn = document.createElement('a');
      btn.id = 'ayat-wa-float-link';
      btn.target = '_blank';
      btn.rel = 'noopener noreferrer';
      btn.setAttribute('aria-label', 'اسألني على واتساب');
      btn.title = 'تواصل مباشرة عبر واتساب على الرقم 01041447832';
      btn.innerHTML = `
        <span class="ayat-wa-3d-badge" aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path fill="#FFFFFF" d="M16 3C8.82 3 3 8.82 3 16c0 2.66.8 5.14 2.18 7.21L3.6 28.4l5.36-1.53A12.92 12.92 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3Zm7.56 18.23c-.32.9-1.85 1.72-2.55 1.82-.66.09-1.48.13-2.39-.15-.55-.18-1.26-.41-2.16-.8-3.8-1.64-6.28-5.48-6.47-5.73-.19-.25-1.55-2.06-1.55-3.93s.98-2.79 1.33-3.17c.35-.38.76-.48 1.02-.48.25 0 .5 0 .72.01.23.01.54-.09.85.64.32.76 1.08 2.64 1.18 2.83.09.19.16.41.03.66-.13.25-.19.41-.38.63-.19.22-.4.5-.57.67-.19.19-.39.4-.17.78.22.38.98 1.62 2.1 2.62 1.44 1.29 2.66 1.69 3.04 1.88.38.19.6.16.82-.09.22-.25.95-1.11 1.2-1.49.25-.38.5-.32.85-.19.35.13 2.21 1.04 2.59 1.23.38.19.63.29.72.45.1.16.1.94-.22 1.84Z"/>
          </svg>
        </span>
        <span class="ayat-wa-3d-pill">تواصل واتساب</span>
      `;
      document.body.appendChild(btn);
    }
    btn.href = href;
    const startScr = document.getElementById('screen-start');
    if (startScr && startScr.classList.contains('hidden')) {
      document.body.classList.add('ayat-hide-wa-float');
    }
  }

  /** Publish platform update announcement locally & to Firestore (+ optional webhook dispatch). */
  async function publishPlatformUpdate({ title, body, link }) {
    adminAssertOwner();
    const cleanTitle = String(title || '').trim().slice(0, 200);
    const cleanBody = String(body || '').trim().slice(0, 1500);
    const cleanLink = String(link || '').trim().slice(0, 300);
    if (!cleanTitle || !cleanBody) throw new Error('يرجى كتابة عنوان ونص التحديث.');
    const cur = getCurrentUserSync();
    const upd = {
      id: 'upd-' + Date.now(),
      title: cleanTitle,
      body: cleanBody,
      link: cleanLink,
      at: Date.now(),
      by: (cur && cur.email) || 'owner'
    };
    writeJson(LS_UPDATES, upd);
    appendAuditLog({
      targetEmail: 'all_whatsapp_subscribers',
      action: 'publish_update',
      actionLabel: 'نشر تحديث للمنصة',
      details: cleanTitle
    });
    await loadFirebaseIfConfigured().catch(() => {});
    if (_fbDb && _fbMods) {
      const { doc, setDoc } = _fbMods;
      await setDoc(doc(_fbDb, 'ayat_meta', 'latest_update'), upd).catch(() => {});
    }
    const st = getSettingsLocal();
    let webhookSent = false;
    if (st.whatsappWebhookUrl && /^https?:\/\//i.test(st.whatsappWebhookUrl)) {
      try {
        const recipients = getWhatsAppSubscribers();
        await fetch(st.whatsappWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'platform_update', update: upd, recipients })
        });
        webhookSent = true;
      } catch (_e) {}
    }
    return { update: upd, webhookSent };
  }

  async function getLatestPlatformUpdate(forceFresh = false) {
    const cachedUpd = readJson(LS_UPDATES, null);
    let cacheFresh = false;
    try {
      const ts = Number(global.sessionStorage.getItem(SS_UPD_SYNC_TS) || '0');
      cacheFresh = Boolean(cachedUpd && ts && (Date.now() - ts) < META_SYNC_TTL_MS);
    } catch (_e) {}
    if (!forceFresh && cacheFresh) return cachedUpd;

    await loadFirebaseIfConfigured().catch(() => {});
    if (_fbDb && _fbMods) {
      try {
        const snap = await _fbMods.getDoc(_fbMods.doc(_fbDb, 'ayat_meta', 'latest_update'));
        if (snap && snap.exists()) {
          const d = snap.data();
          writeJson(LS_UPDATES, d);
          try { global.sessionStorage.setItem(SS_UPD_SYNC_TS, String(Date.now())); } catch (_e) {}
          return d;
        }
      } catch (_e) {}
    }
    return cachedUpd;
  }

  function getWhatsAppSubscribers() {
    return Object.values(getUsersMap())
      .map(normalizeUserStatus)
      .filter((u) => u && u.whatsapp && u.role !== 'admin');
  }

  async function checkAndShowPlatformUpdateBanner() {
    if (typeof document === 'undefined' || !document.body || isOwner()) return;
    const upd = await getLatestPlatformUpdate();
    if (!upd || !upd.id) return;
    let seenId = '';
    try { seenId = global.localStorage.getItem(LS_SEEN_UPD) || ''; } catch (_e) {}
    if (seenId === upd.id) return;
    if (document.getElementById('ayat-update-toast')) return;
    const toast = document.createElement('div');
    toast.id = 'ayat-update-toast';
    toast.style.cssText = 'position:fixed;bottom:84px;left:18px;z-index:10055;max-width:340px;background:#fff;border:2.5px solid #22c55e;border-radius:18px;padding:12px 14px;box-shadow:0 12px 32px rgba(6,95,70,0.22);direction:rtl;text-align:right;font-family:system-ui,sans-serif;';
    toast.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
        <strong style="font-size:13px;color:#065f46;">📢 تحديث جديد في المنصة</strong>
        <button id="ayat-upd-close" type="button" style="border:none;background:#f1f5f9;border-radius:8px;padding:2px 7px;cursor:pointer;font-weight:900;">✕</button>
      </div>
      <div style="font-weight:900;font-size:12.5px;color:#0f172a;margin-bottom:3px;">${escAg(upd.title)}</div>
      <div style="font-size:12px;color:#475569;line-height:1.5;">${escAg(upd.body)}</div>
    `;
    document.body.appendChild(toast);
    document.getElementById('ayat-upd-close').onclick = () => {
      try { global.localStorage.setItem(LS_SEEN_UPD, upd.id); } catch (_e) {}
      toast.remove();
    };
  }

  let _expiryWatcherStarted = false;
  let _lastCloudWatchAt = Date.now();
  function startExpiryWatcher(onReady) {
    if (_expiryWatcherStarted) return;
    _expiryWatcherStarted = true;
    const jitterMs = Math.floor(Math.random() * 60000);
    setInterval(async () => {
      const u = getCurrentUserSync();
      if (!u || u.role === 'admin') return;
      const now = Date.now();
      const visible = typeof document === 'undefined' || !document.hidden;
      if (visible && _fbDb && _fbMods && (now - _lastCloudWatchAt) >= (WATCHER_CLOUD_MIN_MS + jitterMs)) {
        _lastCloudWatchAt = now;
        await refreshCurrentUserFromCloud().catch(() => null);
      }
      const latest = getCurrentUserSync();
      if (!latest || !isUserActive(latest)) {
        applyProtectionLocks();
        if (!document.getElementById('ayat-gate-backdrop')) {
          renderAuthOverlay(onReady);
        }
      }
    }, WATCHER_LOCAL_MS);
  }

  async function requireAuth(opts = {}) {
    if (isGamesRemoteMode()) {
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.add('is-student-remote-mode');
      }
      ensureFloatingWhatsAppWidget();
      if (opts.onReady) opts.onReady();
      return true;
    }

    const syncUser = getCurrentUserSync();
    const syncActive = Boolean(syncUser && isUserActive(syncUser));
    applyProtectionLocks();
    ensureFloatingWhatsAppWidget();
    startExpiryWatcher(opts.onReady);

    const runBackgroundCloudSync = () => {
      loadFirebaseIfConfigured().then(async () => {
        try {
          if (_fbAuth && _fbAuth.currentUser && normEmail(_fbAuth.currentUser.email) === 'othman.mo7ammed457@gmail.com') {
            const fbUser = _fbAuth.currentUser;
            const e = normEmail(fbUser.email);
            const u = await syncCloudUserRecord(e, {
              name: fbUser.displayName || 'مالكة المنصة',
              role: 'admin',
              authProvider: 'google',
              uid: fbUser.uid
            }).catch(() => null);
            if (u) {
              const users = getUsersMap();
              users[e] = { ...u, uid: fbUser.uid };
              saveUsersMap(users);
              await issueTrustedOwnerSession(e, u.name);
              _currentUser = users[e];
              const bd = document.getElementById('ayat-gate-backdrop');
              if (bd) bd.remove();
              applyProtectionLocks();
              if (!syncActive && opts.onReady) opts.onReady();
              return;
            }
          } else if (_fbDb && _fbMods) {
            await refreshCurrentUserFromCloud().catch(() => null);
          }
          const latest = getCurrentUserSync();
          if (syncActive && (!latest || !isUserActive(latest))) {
            applyProtectionLocks();
            if (!document.getElementById('ayat-gate-backdrop')) renderAuthOverlay(opts.onReady);
          } else if (syncActive && latest && isUserActive(latest)) {
            checkAndShowPlatformUpdateBanner().catch(() => {});
          }
        } catch (_e) {}
      }).catch(() => {});
    };

    if (!syncActive) {
      // Render login overlay immediately with zero network wait while Firebase SDK warms in background
      renderAuthOverlay(opts.onReady);
      runBackgroundCloudSync();
      return false;
    }

    // Active cached session: unlock & display platform immediately (~1ms); sync cloud silently in background!
    checkAndShowPlatformUpdateBanner().catch(() => {});
    if (opts.onReady) opts.onReady();
    runBackgroundCloudSync();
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
      const [uSnap, aSnap] = await withNetTimeout(
        Promise.all([
          _fbMods.getDocs(_fbMods.collection(_fbDb, 'ayat_users')),
          _fbMods.getDocs(_fbMods.collection(_fbDb, 'ayat_allow'))
        ]),
        7000,
        'FIRESTORE_READ_TIMEOUT'
      );
      const users = getUsersMap();
      uSnap.forEach((d) => {
        const val = d.data();
        if (val && val.email) {
          const em = normEmail(val.email);
          const localRec = users[em];
          if (!localRec || Number(val.updatedAt || 0) >= Number(localRec.updatedAt || 0)) {
            users[em] = val;
          }
        }
      });
      saveUsersMap(users);
      const allow = getAllowMap();
      aSnap.forEach((d) => {
        const val = d.data();
        if (val && val.email) {
          const em = normEmail(val.email);
          const localAllow = allow[em];
          if (!localAllow || Number(val.updatedAt || 0) >= Number(localAllow.updatedAt || 0)) {
            allow[em] = val;
          }
        }
      });
      saveAllowMap(allow);
      return true;
    } catch (_e) {
      return false;
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { enhancePasswordInputs(document); ensureFloatingWhatsAppWidget(); });
    } else {
      enhancePasswordInputs(document);
      ensureFloatingWhatsAppWidget();
    }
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
    getEmailOwnerNamesMap,
    getEmailOwnerName,
    setEmailOwnerName,
    getCodesMap,
    saveCodesMap,
    getAuditLogs,
    appendAuditLog,
    normalizeUserStatus,
    getCurrentUserSync,
    isUserActive,
    isOwner,
    isGamesRemoteMode,
    registerEmail,
    loginEmail,
    loginWithGoogle,
    redeemActivationCode,
    adminAllowOrBlockEmail,
    adminStopSubscription,
    adminReactivateSubscription,
    adminExtendSubscription,
    adminGrantFreeDays,
    adminSuspendOrRestoreAccount,
    adminActivatePackage,
    loadFirebaseIfConfigured,
    loadMasterBoardJson,
    saveMasterBoardCloud,
    loadAcademyBoardCloud,
    saveAcademyBoardCloud,
    syncCloudDirectory,
    applyProtectionLocks,
    enhancePasswordInputs,
    ensureFloatingWhatsAppWidget,
    formatWaDigits,
    updateCurrentUserWhatsapp,
    publishPlatformUpdate,
    getLatestPlatformUpdate,
    getWhatsAppSubscribers,
    checkAndShowPlatformUpdateBanner,
    requireAuth,
    logout,
    getFirebaseHandles() {
      return { app: _fbApp, auth: _fbAuth, db: _fbDb, mods: _fbMods, config: _fbConfig };
    },
    isCloudAdminVerified() {
      return Boolean(_fbAuth && _fbAuth.currentUser && normEmail(_fbAuth.currentUser.email) === 'othman.mo7ammed457@gmail.com' && _fbAuth.currentUser.emailVerified);
    },
    saveFirebaseConfig(cfg) { writeJson(LS_FB_CFG, cfg); _cloudInitDone = false; _lastCloudFailAt = 0; },
    getFirebaseConfig() { return readJson(LS_FB_CFG, null); }
  };
})(window);
