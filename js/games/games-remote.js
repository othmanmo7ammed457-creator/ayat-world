/**
 * Ayat World — Fixed-Link Two-Way Interactive Games Remote Control
 * - Single permanent student URL (`?remote=games` for Owner/Academy, deterministic hash for other teachers)
 * - Instant cross-tab sync (BroadcastChannel + localStorage) + cross-device sync (Phone & Laptop via redundant MQTT-over-WSS)
 * - Teacher can Allow/Enable or Stop/Revoke Student Remote Control at any instant
 */
(function (global) {
  'use strict';

  const BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ];
  const HOST_ORIGIN_KEY = (() => {
    try {
      const h = String((global.location && global.location.host) || 'local').toLowerCase().replace(/[^a-z0-9.-]/g, '_');
      return h || 'local';
    } catch (_e) {
      return 'local';
    }
  })();
  const TOPIC_NS = `ayatworld/edu2026/${HOST_ORIGIN_KEY}/remote/games/`;
  const SESSION_HOST_ID = 'h_' + Math.random().toString(36).slice(2, 10);
  const LS_ENABLED_PREFIX = 'ayat_games_remote_enabled_v1_';
  const LS_STATE_PREFIX = 'ayat_games_remote_state_v1_';
  const LS_CMD_PREFIX = 'ayat_games_remote_cmd_v1_';
  const STUDENT_ID = 'st_' + Math.random().toString(36).slice(2, 10);
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function hash8(str) {
    let h = 0x811c9dc5;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function getQueryRemoteParam() {
    try {
      const search = String((global.location && global.location.search) || '');
      let raw = '';
      if (typeof global.URLSearchParams === 'function') {
        raw = String(new global.URLSearchParams(search).get('remote') || '').trim();
      } else {
        const m = search.match(/[?&]remote=([^&#]+)/i);
        raw = m ? decodeURIComponent(m[1]).trim() : '';
      }
      if (/^games(?:-u[a-f0-9]{6,16})?$/i.test(raw)) return raw.toLowerCase();
    } catch (_e) {}
    return '';
  }

  function isStudentMode() {
    return Boolean(getQueryRemoteParam());
  }

  function getTeacherRoomParam() {
    const q = getQueryRemoteParam();
    if (q) return q;
    try {
      const gate = global.AyatAuthGate;
      if (gate && typeof gate.getCurrentUserSync === 'function') {
        const u = gate.getCurrentUserSync();
        const isAdm = (gate.isOwner && gate.isOwner()) || (u && u.role === 'admin');
        if (!isAdm && u && u.email) {
          return 'games-u' + hash8(String(u.email).trim().toLowerCase());
        }
      }
    } catch (_e) {}
    return 'games';
  }

  function getRoomSlug() {
    const p = getTeacherRoomParam();
    if (p === 'games') return 'main';
    return p.replace(/^games-/, '');
  }

  function getFixedRemoteUrl() {
    const param = getTeacherRoomParam();
    try {
      const base = String((global.location && global.location.href) || '').split('?')[0].split('#')[0];
      return `${base}?remote=${param}`;
    } catch (_e) {
      return `?remote=${param}`;
    }
  }

  function readLsJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function writeLsJson(key, val) {
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (_e) {}
  }

  function detectDeviceLabel() {
    try {
      const ua = String((global.navigator && global.navigator.userAgent) || '');
      if (/iphone|ipad|ipod|android|mobile/i.test(ua)) return '📱 هاتف / تابلت';
    } catch (_e) {}
    return '💻 كمبيوتر / لابتوب';
  }

  /* =========================================================
     Minimal Zero-Dependency MQTT 3.1.1 over WebSocket Client
  ========================================================= */
  function encodeVarInt(n) {
    const bytes = [];
    let x = Math.max(0, n | 0);
    do {
      let b = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) b |= 128;
      bytes.push(b);
    } while (x > 0);
    return bytes;
  }

  function encodeMqttStr(str) {
    const b = enc.encode(String(str || ''));
    const out = new Uint8Array(2 + b.length);
    out[0] = (b.length >> 8) & 0xff;
    out[1] = b.length & 0xff;
    out.set(b, 2);
    return out;
  }

  function buildPacket(firstByte, chunks) {
    let remLen = 0;
    for (const c of chunks) remLen += c.length;
    const vh = encodeVarInt(remLen);
    const out = new Uint8Array(1 + vh.length + remLen);
    out[0] = firstByte;
    out.set(vh, 1);
    let off = 1 + vh.length;
    for (const c of chunks) {
      out.set(c, off);
      off += c.length;
    }
    return out;
  }

  function pktConnect(clientId) {
    const header = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 25]);
    return buildPacket(0x10, [header, encodeMqttStr(clientId)]);
  }

  function pktSubscribe(pid, topics) {
    const chunks = [new Uint8Array([(pid >> 8) & 0xff, pid & 0xff])];
    for (const t of topics) {
      chunks.push(encodeMqttStr(t));
      chunks.push(new Uint8Array([0x00]));
    }
    return buildPacket(0x82, chunks);
  }

  function pktPublish(topic, payloadStr, retain) {
    const tb = encodeMqttStr(topic);
    const pb = enc.encode(String(payloadStr || ''));
    return buildPacket(0x30 | (retain ? 0x01 : 0x00), [tb, pb]);
  }

  function parseMqttFrames(rxBuf, onFrame) {
    let off = 0;
    while (off + 2 <= rxBuf.length) {
      const hdr = rxBuf[off];
      let mult = 1;
      let remLen = 0;
      let viBytes = 0;
      let complete = true;
      for (let i = 0; i < 4; i++) {
        if (off + 1 + i >= rxBuf.length) {
          complete = false;
          break;
        }
        const byte = rxBuf[off + 1 + i];
        remLen += (byte & 0x7f) * mult;
        mult *= 128;
        viBytes += 1;
        if ((byte & 0x80) === 0) break;
      }
      if (!complete) break;
      const total = 1 + viBytes + remLen;
      if (off + total > rxBuf.length) break;
      const bodyStart = off + 1 + viBytes;
      const bodyEnd = off + total;
      onFrame(hdr, rxBuf.subarray(bodyStart, bodyEnd));
      off += total;
    }
    return off > 0 ? rxBuf.slice(off) : rxBuf;
  }

  /* =========================================================
     Remote Engine State & Subscriptions
  ========================================================= */
  let _started = false;
  let _activeSlug = '';
  let _enabled = false;
  let _hasRemoteState = false;
  let _studentOnline = false;
  let _studentLastSeenAt = 0;
  let _studentDeviceLabel = '';
  let _wsConnected = false;
  let _brokerIdx = 0;
  let _ws = null;
  let _wsConnectedReady = false;
  let _rxBuf = new Uint8Array(0);
  let _pingTimer = 0;
  let _reconnTimer = 0;
  let _presenceTimer = 0;
  let _reconnDelay = 1500;
  let _pid = 1;
  let _bc = null;
  let _lastSnapshot = null;
  let _lastStateUpdatedAt = 0;
  let _lastHostId = '';
  let _lastHostSeq = 0;
  let _hostSeq = 0;
  let _pendingStatePacket = null;
  let _storageBound = false;
  const _seenCmdIds = new Set();
  const _stateListeners = new Set();
  const _cmdListeners = new Set();
  const _statusListeners = new Set();

  function rememberCmd(id) {
    if (!id) return true;
    if (_seenCmdIds.has(id)) return false;
    _seenCmdIds.add(id);
    if (_seenCmdIds.size > 120) {
      const first = _seenCmdIds.values().next().value;
      if (first !== undefined) _seenCmdIds.delete(first);
    }
    return true;
  }

  function lsEnabledKey(slug) { return LS_ENABLED_PREFIX + (slug || getRoomSlug()); }
  function lsStateKey(slug) { return LS_STATE_PREFIX + (slug || getRoomSlug()); }
  function lsCmdKey(slug) { return LS_CMD_PREFIX + (slug || getRoomSlug()); }

  function emitStatus() {
    const st = getStatus();
    _statusListeners.forEach((fn) => { try { fn(st); } catch (_e) {} });
  }

  function wsSendRaw(bytes) {
    if (!_ws || _ws.readyState !== 1 || !_wsConnectedReady) return false;
    try {
      _ws.send(bytes);
      return true;
    } catch (_e) {
      return false;
    }
  }

  function publishMqtt(subTopic, obj, retain) {
    const slug = _activeSlug || getRoomSlug();
    const pkt = pktPublish(`${TOPIC_NS}${slug}/${subTopic}`, JSON.stringify(obj), Boolean(retain));
    return wsSendRaw(pkt);
  }

  function handleIncomingStateMsg(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (!isStudentMode()) return; // Teacher is authoritative for state!
    const ts = Number(msg.updatedAt) || 0;
    const hId = String(msg.hostId || '');
    const hSeq = Number(msg.hostSeq) || 0;
    if (hId && hId === _lastHostId && hSeq > 0 && hSeq < _lastHostSeq) {
      return;
    }
    if (ts > 0 && _lastStateUpdatedAt > 0 && ts < _lastStateUpdatedAt) {
      return; // Never let a stale retained broker packet overwrite newer state
    }
    if (hId) {
      _lastHostId = hId;
      _lastHostSeq = hSeq;
    }
    if (ts > _lastStateUpdatedAt) _lastStateUpdatedAt = ts;
    _hasRemoteState = true;
    const prevEnabled = _enabled;
    _enabled = Boolean(msg.enabled);
    if (msg.snapshot) _lastSnapshot = msg.snapshot;
    if (prevEnabled !== _enabled) emitStatus();
    else emitStatus();
    _stateListeners.forEach((fn) => { try { fn(msg); } catch (_e) {} });
  }

  function handleIncomingCmdMsg(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (isStudentMode()) return;
    if (!rememberCmd(msg.cmdId)) return;
    _studentLastSeenAt = Date.now();
    _studentOnline = true;
    if (msg.deviceLabel) _studentDeviceLabel = String(msg.deviceLabel).slice(0, 40);
    emitStatus();
    if (!_enabled) {
      // Teacher stopped remote: reject command and re-assert locked state immediately!
      broadcastStateEnvelope({ force: true });
      return;
    }
    _cmdListeners.forEach((fn) => { try { fn(msg); } catch (_e) {} });
  }

  function handleIncomingPresenceMsg(msg) {
    if (!msg || typeof msg !== 'object' || isStudentMode()) return;
    _studentLastSeenAt = Date.now();
    _studentOnline = true;
    if (msg.deviceLabel) _studentDeviceLabel = String(msg.deviceLabel).slice(0, 40);
    emitStatus();
    broadcastStateEnvelope({ force: true });
  }

  function broadcastBc(kind, data) {
    if (!_bc) return;
    try { _bc.postMessage({ kind, data }); } catch (_e) {}
  }

  function broadcastStateEnvelope() {
    if (isStudentMode()) return;
    const slug = _activeSlug || getRoomSlug();
    _hostSeq += 1;
    const env = {
      v: 1,
      slug,
      hostId: SESSION_HOST_ID,
      hostSeq: _hostSeq,
      enabled: Boolean(_enabled),
      hostOnline: true,
      updatedAt: Date.now(),
      snapshot: _lastSnapshot
    };
    writeLsJson(lsStateKey(slug), env);
    broadcastBc('state', env);
    _pendingStatePacket = env;
    publishMqtt('state', env, true);
  }

  function connectMqtt() {
    if (typeof global.WebSocket !== 'function') return;
    if (global.location && global.location.protocol === 'file:') return;
    if (_ws && (_ws.readyState === 0 || _ws.readyState === 1)) return;

    const slug = _activeSlug || getRoomSlug();
    const brokerUrl = BROKERS[_brokerIdx % BROKERS.length];
    _wsConnectedReady = false;
    _rxBuf = new Uint8Array(0);

    let ws;
    try {
      ws = new global.WebSocket(brokerUrl, 'mqtt');
      ws.binaryType = 'arraybuffer';
    } catch (_e) {
      scheduleReconnect(true);
      return;
    }
    _ws = ws;

    ws.onopen = () => {
      if (_ws !== ws) return;
      const cid = `ayat_${isStudentMode() ? 's' : 't'}_${slug}_${Math.random().toString(16).slice(2, 8)}`;
      try {
        ws.send(pktConnect(cid));
      } catch (_e) {
        try { ws.close(); } catch (_c) {}
      }
    };

    ws.onmessage = (ev) => {
      if (_ws !== ws || !ev || !ev.data || typeof ev.data.byteLength !== 'number') return;
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(_rxBuf.length + chunk.length);
      merged.set(_rxBuf, 0);
      merged.set(chunk, _rxBuf.length);
      _rxBuf = parseMqttFrames(merged, (hdr, body) => {
        const type = hdr & 0xf0;
        if (type === 0x20) {
          // CONNACK
          if (body.length >= 2 && body[1] === 0) {
            _wsConnectedReady = true;
            _wsConnected = true;
            _reconnDelay = 1500;
            const prefix = `${TOPIC_NS}${slug}/`;
            const subs = isStudentMode()
              ? [prefix + 'state']
              : [prefix + 'cmd', prefix + 'presence'];
            try { ws.send(pktSubscribe(_pid++, subs)); } catch (_e) {}
            if (!isStudentMode()) {
              if (_pendingStatePacket) publishMqtt('state', _pendingStatePacket, true);
              else broadcastStateEnvelope();
            } else {
              publishMqtt('presence', {
                studentId: STUDENT_ID,
                deviceLabel: detectDeviceLabel(),
                at: Date.now()
              }, false);
            }
            emitStatus();
          }
        } else if (type === 0x30) {
          // PUBLISH
          if (body.length < 2) return;
          const tLen = (body[0] << 8) | body[1];
          let pos = 2 + tLen;
          if (pos > body.length) return;
          const topic = dec.decode(body.subarray(2, pos));
          const qos = (hdr >> 1) & 0x03;
          if (qos > 0) pos += 2;
          if (pos > body.length) return;
          let parsed = null;
          try {
            parsed = JSON.parse(dec.decode(body.subarray(pos)));
          } catch (_e) {
            return;
          }
          if (topic.endsWith('/state')) handleIncomingStateMsg(parsed);
          else if (topic.endsWith('/cmd')) handleIncomingCmdMsg(parsed);
          else if (topic.endsWith('/presence')) handleIncomingPresenceMsg(parsed);
        }
      });
    };

    ws.onerror = () => {
      if (_ws !== ws) return;
      _wsConnectedReady = false;
      _wsConnected = false;
    };

    ws.onclose = () => {
      if (_ws !== ws) return;
      _ws = null;
      _wsConnectedReady = false;
      _wsConnected = false;
      emitStatus();
      scheduleReconnect(true);
    };

    clearInterval(_pingTimer);
    _pingTimer = global.setInterval(() => {
      if (_ws && _ws.readyState === 1 && _wsConnectedReady) {
        try { _ws.send(new Uint8Array([0xc0, 0x00])); } catch (_e) {}
      }
    }, 18000);
  }

  function scheduleReconnect(rotateBroker) {
    clearTimeout(_reconnTimer);
    if (!_started) return;
    if (rotateBroker) _brokerIdx += 1;
    const wait = _reconnDelay;
    _reconnDelay = Math.min(8000, Math.round(_reconnDelay * 1.5));
    _reconnTimer = global.setTimeout(() => {
      if (_started) connectMqtt();
    }, wait);
  }

  function ensureStarted() {
    const slug = getRoomSlug();
    if (_started && _activeSlug === slug) return;
    _started = true;
    _activeSlug = slug;

    if (!isStudentMode()) {
      try {
        _enabled = global.localStorage.getItem(lsEnabledKey(slug)) === '1';
      } catch (_e) {
        _enabled = false;
      }
    } else {
      const existing = readLsJson(lsStateKey(slug), null);
      if (existing && typeof existing.enabled === 'boolean') {
        _hasRemoteState = true;
        _enabled = Boolean(existing.enabled);
        _lastStateUpdatedAt = Number(existing.updatedAt) || 0;
        if (existing.hostId) {
          _lastHostId = String(existing.hostId);
          _lastHostSeq = Number(existing.hostSeq) || 0;
        }
        if (existing.snapshot) _lastSnapshot = existing.snapshot;
      } else {
        _enabled = false;
      }
    }

    if (_bc) {
      try { _bc.close(); } catch (_e) {}
      _bc = null;
    }
    if (typeof global.BroadcastChannel === 'function') {
      try {
        _bc = new global.BroadcastChannel(`ayat_games_remote_v1_${slug}`);
        _bc.onmessage = (ev) => {
          const msg = ev && ev.data;
          if (!msg) return;
          if (msg.kind === 'state') handleIncomingStateMsg(msg.data);
          else if (msg.kind === 'cmd') handleIncomingCmdMsg(msg.data);
          else if (msg.kind === 'presence') handleIncomingPresenceMsg(msg.data);
        };
      } catch (_e) {}
    }

    if (!_storageBound) {
      _storageBound = true;
      global.addEventListener('storage', (ev) => {
        const curSlug = _activeSlug || getRoomSlug();
        if (!ev || !ev.key || !ev.newValue) return;
        let parsed = null;
        try { parsed = JSON.parse(ev.newValue); } catch (_e) { return; }
        if (ev.key === lsStateKey(curSlug)) handleIncomingStateMsg(parsed);
        else if (ev.key === lsCmdKey(curSlug)) handleIncomingCmdMsg(parsed);
      });
    }

    connectMqtt();

    clearInterval(_presenceTimer);
    if (isStudentMode()) {
      const pMsg = { studentId: STUDENT_ID, deviceLabel: detectDeviceLabel(), at: Date.now() };
      broadcastBc('presence', pMsg);
      _presenceTimer = global.setInterval(() => {
        if (!_started) return;
        const m = { studentId: STUDENT_ID, deviceLabel: detectDeviceLabel(), at: Date.now() };
        broadcastBc('presence', m);
        publishMqtt('presence', m, false);
      }, 16000);
    }
    emitStatus();
  }

  function setEnabled(nextBool) {
    if (isStudentMode()) return _enabled;
    ensureStarted();
    _enabled = Boolean(nextBool);
    try {
      global.localStorage.setItem(lsEnabledKey(_activeSlug), _enabled ? '1' : '0');
    } catch (_e) {}
    broadcastStateEnvelope();
    emitStatus();
    return _enabled;
  }

  function publishState(snapshot) {
    if (isStudentMode()) return;
    ensureStarted();
    _lastSnapshot = snapshot || null;
    broadcastStateEnvelope();
  }

  function sendCommand(type, payload) {
    if (!isStudentMode()) return false;
    ensureStarted();
    if (!_enabled) return false;
    const cmd = {
      cmdId: `${STUDENT_ID}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: String(type || ''),
      payload: payload || {},
      at: Date.now(),
      deviceLabel: detectDeviceLabel()
    };
    writeLsJson(lsCmdKey(_activeSlug), cmd);
    broadcastBc('cmd', cmd);
    publishMqtt('cmd', cmd, false);
    return true;
  }

  function onState(fn) {
    if (typeof fn !== 'function') return () => {};
    _stateListeners.add(fn);
    if (isStudentMode() && (_hasRemoteState || _lastSnapshot)) {
      try {
        fn({ v: 1, slug: _activeSlug, enabled: _enabled, snapshot: _lastSnapshot });
      } catch (_e) {}
    }
    return () => _stateListeners.delete(fn);
  }

  function onCommand(fn) {
    if (typeof fn !== 'function') return () => {};
    _cmdListeners.add(fn);
    return () => _cmdListeners.delete(fn);
  }

  function onStatus(fn) {
    if (typeof fn !== 'function') return () => {};
    _statusListeners.add(fn);
    try { fn(getStatus()); } catch (_e) {}
    return () => _statusListeners.delete(fn);
  }

  function getStatus() {
    const freshStudent = Boolean(_studentOnline && (Date.now() - _studentLastSeenAt) < 45000);
    return {
      started: _started,
      isStudent: isStudentMode(),
      roomParam: getTeacherRoomParam(),
      roomSlug: _activeSlug || getRoomSlug(),
      remoteUrl: getFixedRemoteUrl(),
      enabled: Boolean(_enabled),
      hasRemoteState: _hasRemoteState,
      wsConnected: _wsConnected,
      studentOnline: freshStudent,
      studentDeviceLabel: _studentDeviceLabel,
      lastSnapshot: _lastSnapshot
    };
  }

  // Auto-start if in student mode immediately on script load, OR if teacher previously enabled remote
  if (isStudentMode()) {
    ensureStarted();
  } else {
    try {
      const slug = getRoomSlug();
      if (global.localStorage.getItem(lsEnabledKey(slug)) === '1') {
        ensureStarted();
      }
    } catch (_e) {}
  }

  global.AyatGamesRemote = {
    isStudentMode,
    getQueryRemoteParam,
    getRoomSlug,
    getFixedRemoteUrl,
    ensureStarted,
    isEnabled: () => Boolean(_enabled),
    setEnabled,
    publishState,
    sendCommand,
    onState,
    onCommand,
    onStatus,
    getStatus
  };
})(window);
