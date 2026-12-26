'use strict';
// ============================================================
//  ONLINE LINK FOR THE WEBSITE (GitHub Pages)
//  The game itself (net.js) is the same everywhere; this file only finds players and carries messages:
//   * Matchmaking + a relay that works on almost any network: a public MQTT server over
//     secure websockets (works through home routers, mobile data and most school wifi).
//   * When the two networks allow it, each guest also opens a DIRECT WebRTC link to the
//     host (much lower lag) and the game switches to it automatically.
//  IU Arena uses net-iu.js instead of this file (see tools/build-arena.mjs).
// ============================================================
const MQTT_URLS = ['js/mqtt.min.js', 'https://unpkg.com/mqtt@5.17.0/dist/mqtt.min.js', 'https://cdn.jsdelivr.net/npm/mqtt@5.17.0/dist/mqtt.min.js'];
const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const TOPIC = 'rndfight/v4';
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const NET_NOTE = ' Needs internet. Use the game website or app (not the claude.ai preview).';
const netOnline = () => !!NET.mq;
function loadMqtt(cb, i = 0) {
  if (window.mqtt) return cb();
  if (i >= MQTT_URLS.length) { NET.status = 'Could not load the online module. Check your internet connection.'; NET.busy = false; return; }
  NET.status = 'Loading online module...';
  const s = document.createElement('script');
  s.src = MQTT_URLS[i];
  s.onload = () => window.mqtt ? cb() : loadMqtt(cb, i + 1);
  s.onerror = () => loadMqtt(cb, i + 1);
  document.head.appendChild(s);
}
function pub(sub, obj, retain) { if (NET.mq) { try { NET.mq.publish(TOPIC + '/' + sub, typeof obj === 'string' ? obj : JSON.stringify(obj), { qos: 0, retain: !!retain }); } catch (e) { } } }
// connect to the first public server that answers
function mqConnect(cb, idx = 0) {
  if (idx >= BROKERS.length) { NET.busy = false; NET.status = 'Could not reach the online servers.'; NET.hint = 'Check your internet connection and try again.'; return; }
  NET.status = 'Connecting to the online server' + (idx ? ' (backup ' + idx + ')' : '') + '...';
  let opened = false;
  const c = window.mqtt.connect(BROKERS[idx], {
    clientId: 'rf_' + NET.myId, connectTimeout: 7000, reconnectPeriod: 2500, keepalive: 20, clean: true,
    will: { topic: TOPIC + '/lobby/' + NET.myId, payload: '', retain: true, qos: 0 },
  });
  const to = setTimeout(() => { if (!opened) { try { c.end(true); } catch (e) { } mqConnect(cb, idx + 1); } }, 8000);
  c.on('connect', () => { if (opened) return; opened = true; clearTimeout(to); NET.mq = c; NET.brokerIdx = idx; cb(); });
  c.on('message', (t, buf) => { if (NET.mq === c) onMq(t, buf); });
  c.on('error', () => { });
}
function onMq(topic, buf) {
  const rest = topic.slice(TOPIC.length + 1);
  const s = buf.toString();
  if (rest.startsWith('lobby/')) {
    const id = rest.slice(6);
    if (!s) { NET.rooms.delete(id); return; }
    try { const r = JSON.parse(s); r.id = id; r.rx = Date.now(); NET.rooms.set(id, r); } catch (e) { }
    return;
  }
  let m; try { m = JSON.parse(s); } catch (e) { return; }
  if (NET.role === 'host') hostMsg(m); else clientMsg(m);
}

// ---------------- quick play: find an arena or open one ----------------
function netQuickPlay() {
  netClose(true);
  NET.myId = makeId(); NET.busy = true; NET.hint = ''; NET.tried = new Set(); NET.rooms.clear(); NET.waited = false;
  loadMqtt(() => mqConnect(() => {
    NET.status = 'Looking for players online...';
    NET.mq.subscribe(TOPIC + '/lobby/+');
    NET.searchTimer = setTimeout(tryRooms, 2200);
  }));
}
function openRooms() {
  const now = Date.now();
  return [...NET.rooms.values()].filter(r => r.v === NET_VER && r.n < r.max && Math.abs(now - r.ts) < 30000 && r.id !== NET.myId);
}
function tryRooms() {
  if (!NET.mq || NET.role === 'host' || NET.role === 'client') return;
  const list = openRooms().filter(r => !NET.tried.has(r.id)).sort((a, b) => b.n - a.n);
  if (!list.length) {
    // nobody found: wait a random moment and look once more, so two people searching together don't both open an arena
    if (!NET.waited) { NET.waited = true; NET.status = 'Looking for players online...'; NET.searchTimer = setTimeout(tryRooms, 600 + Math.random() * 2400); return; }
    return hostRoom();
  }
  const r = list[0]; NET.tried.add(r.id);
  NET.role = 'joining'; NET.room = r.id; NET.roomName = r.name;
  NET.status = 'Joining ' + r.name + "'s arena (" + r.n + '/' + r.max + ')...';
  NET.mq.subscribe(TOPIC + '/r/' + r.id + '/c/' + NET.myId);
  pub('r/' + r.id + '/h', { t: 'join', id: NET.myId, v: NET_VER, prof: myProf() });
  NET.joinTimer = setTimeout(() => {
    if (NET.role !== 'joining') return;
    try { NET.mq.unsubscribe(TOPIC + '/r/' + r.id + '/c/' + NET.myId); } catch (e) { }
    NET.role = null; tryRooms();
  }, 5000);
}
function linkFull() { tryRooms(); }
function linkClose(silent) {
  if (NET.mq) {
    try {
      if (NET.role === 'host') pub('lobby/' + NET.myId, '', true);
      if (NET.role === 'client' && !silent) netSendHost({ t: 'bye', id: NET.myId });
    } catch (e) { }
    const c = NET.mq; setTimeout(() => { try { c.end(true); } catch (e) { } }, 150);
  }
  closeP2P();
  for (const g of NET.guests.values()) closeGuestP2P(g);
  NET.mq = null;
}

// ---------------- arenas ----------------
function linkHostOpen() { NET.mq.subscribe(TOPIC + '/r/' + NET.room + '/h'); }
function linkWelcome() { NET.mq.subscribe(TOPIC + '/r/' + NET.room + '/s'); startP2P(); }
// an arena with nobody else in it moves into another open arena (so players always end up together)
function mergeArenas() {
  if (NET.role !== 'host' || NET.guests.size) return false;
  const r = openRooms().filter(q => q.id < NET.myId).sort((a, b) => b.n - a.n)[0];
  if (!r) return false;
  pub('lobby/' + NET.myId, '', true);
  try { NET.mq.unsubscribe(TOPIC + '/r/' + NET.room + '/h'); } catch (e) { }
  NET.role = null; NET.tried = new Set(); NET.waited = true; NET.status = 'Moving to a bigger arena...';
  G.net = null;
  tryRooms();
  return true;
}
function advertise() {
  if (NET.role !== 'host') return;
  pub('lobby/' + NET.myId, { name: PROFILE.name || 'PLAYER', n: humanCount(), max: MAX_PLAYERS, map: world.map.name, v: NET_VER, ts: Date.now() }, true);
}

// ---------------- messages ----------------
const isDirect = g => !!(g.dc && g.dc.readyState === 'open');
function sendGuest(g, m) {
  const s = JSON.stringify(m);
  if (g.dc && g.dc.readyState === 'open') { try { g.dc.send(s); return; } catch (e) { } }
  pub('r/' + NET.room + '/c/' + g.id, s);
}
function linkRefuse(id, m) { pub('r/' + NET.room + '/c/' + id, m); }
function linkPing(m) { for (const g of NET.guests.values()) sendGuest(g, m); }
function linkGap() { return [...NET.guests.values()].some(g => !isDirect(g)) ? 1 / 20 : 1 / 30; }
function linkSnap(s) {
  const json = JSON.stringify(s), all = [...NET.guests.values()];
  for (const g of all) if (isDirect(g)) { try { g.dc.send(json); } catch (e) { } }
  if (all.some(g => !isDirect(g))) pub('r/' + NET.room + '/s', json);
}
function netSendHost(m) {
  m.id = NET.myId;
  const s = JSON.stringify(m);
  if (NET.dc && NET.dc.readyState === 'open') { try { NET.dc.send(s); return; } catch (e) { } }
  pub('r/' + NET.room + '/h', s);
}

// ---------------- DIRECT LINK (WebRTC), signalled through the online server ----------------
function closeP2P() { try { if (NET.dc) NET.dc.close(); } catch (e) { } try { if (NET.pc) NET.pc.close(); } catch (e) { } NET.pc = null; NET.dc = null; NET.direct = false; }
function closeGuestP2P(g) { try { if (g.dc) g.dc.close(); } catch (e) { } try { if (g.pc) g.pc.close(); } catch (e) { } g.pc = null; g.dc = null; }
async function startP2P() {
  if (typeof RTCPeerConnection === 'undefined') return;
  try {
    const pc = new RTCPeerConnection({ iceServers: STUN }); NET.pc = pc;
    const dc = pc.createDataChannel('g', { ordered: false }); NET.dc = dc;
    dc.onopen = () => { NET.direct = true; };
    dc.onclose = () => { NET.direct = false; };
    dc.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } clientMsg(m); };
    pc.onicecandidate = ev => { if (ev.candidate) netSendHostRelay({ t: 'sig', cand: ev.candidate.toJSON() }); };
    await pc.setLocalDescription(await pc.createOffer());
    netSendHostRelay({ t: 'sig', sdp: pc.localDescription.toJSON() });
  } catch (e) { closeP2P(); }
}
function netSendHostRelay(m) { m.id = NET.myId; pub('r/' + NET.room + '/h', m); }
async function clientSignal(m) {
  const pc = NET.pc; if (!pc) return;
  try { if (m.sdp) await pc.setRemoteDescription(m.sdp); if (m.cand) await pc.addIceCandidate(m.cand); } catch (e) { }
}
async function hostSignal(g, m) {
  if (typeof RTCPeerConnection === 'undefined') return;
  try {
    if (m.sdp && m.sdp.type === 'offer') {
      closeGuestP2P(g);
      const pc = new RTCPeerConnection({ iceServers: STUN }); g.pc = pc;
      pc.ondatachannel = ev => {
        g.dc = ev.channel;
        g.dc.onmessage = me => { let msg; try { msg = JSON.parse(me.data); } catch (e) { return; } hostMsg(msg); };
        g.dc.onopen = () => { NET.forceTiles = true; };
      };
      pc.onicecandidate = ev => { if (ev.candidate) pub('r/' + NET.room + '/c/' + g.id, { t: 'sig', cand: ev.candidate.toJSON() }); };
      await pc.setRemoteDescription(m.sdp);
      await pc.setLocalDescription(await pc.createAnswer());
      pub('r/' + NET.room + '/c/' + g.id, { t: 'sig', sdp: pc.localDescription.toJSON() });
      for (const c of g.cands.splice(0)) { try { await pc.addIceCandidate(c); } catch (e) { } }
    } else if (m.cand) {
      if (g.pc && g.pc.remoteDescription) await g.pc.addIceCandidate(m.cand); else g.cands.push(m.cand);
    }
  } catch (e) { }
}
// how many open arenas / players are online right now (for the menu)
function onlineSummary() { const rs = openRooms(); return { rooms: rs.length, players: rs.reduce((s, r) => s + r.n, 0) }; }
