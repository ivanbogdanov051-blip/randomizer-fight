'use strict';
// ============================================================
//  ONLINE FREE-FOR-ALL
//  Press PLAY ONLINE: the game looks for an open arena and joins it, or opens a new one
//  that anyone else can join (2-8 players, bots fill empty spots). Drop in / drop out,
//  endless respawns, you lose all your items when you die.
//
//  How the data travels:
//   * Matchmaking + a relay that works on almost any network: a public MQTT server over
//     secure websockets (works through home routers, mobile data and most school wifi).
//   * When the two networks allow it, each guest also opens a DIRECT WebRTC link to the
//     host (much lower lag) and the game switches to it automatically.
//  The host runs the real game; guests send their buttons and draw what the host sends.
// ============================================================
const MQTT_URLS = ['js/mqtt.min.js', 'https://unpkg.com/mqtt@5.17.0/dist/mqtt.min.js', 'https://cdn.jsdelivr.net/npm/mqtt@5.17.0/dist/mqtt.min.js'];
const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const NET_VER = 4, TOPIC = 'rndfight/v4', MAX_PLAYERS = 8, FILL_TO = 3;
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const BOT_NAMES = ['BOT Zap', 'BOT Bonk', 'BOT Pixel', 'BOT Turbo', 'BOT Nova', 'BOT Chomp', 'BOT Blitz'];
const NET = {
  role: null, mq: null, myId: '', room: '', roomName: '', status: '', hint: '', busy: false,
  events: [], acc: {}, sendT: 0, snapT: 0, adT: 0, pingT: 0, ping: 0, laggy: false, lastRx: 0,
  guests: new Map(), rooms: new Map(), tried: new Set(), joinTimer: null, searchTimer: null,
  nextPid: 0, myPid: -1, inSeq: 0, hist: [], lastSnap: -1, seenSnaps: [], snapSeq: 0,
  tilesVer: -1, tilesT: 0, forceTiles: false, pc: null, dc: null, direct: false, localCtrl: null, brokerIdx: -1,
};
const netActive = () => !!(NET.mq && NET.mq.connected && (NET.role === 'host' || NET.role === 'client'));
const makeId = () => Math.random().toString(36).slice(2, 10);
const r1 = v => Math.round(v * 10) / 10;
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
function myProf() { return { name: PROFILE.name, color: PROFILE.color, hat: PROFILE.hat, pat: PROFILE.pat }; }
function netClose(silent) {
  clearTimeout(NET.joinTimer); clearTimeout(NET.searchTimer);
  if (NET.mq) {
    try {
      if (NET.role === 'host') pub('lobby/' + NET.myId, '', true);
      if (NET.role === 'client' && !silent) netSendHost({ t: 'bye', id: NET.myId });
    } catch (e) { }
    const c = NET.mq; setTimeout(() => { try { c.end(true); } catch (e) { } }, 150);
  }
  closeP2P();
  for (const g of NET.guests.values()) closeGuestP2P(g);
  NET.mq = null; NET.role = null; NET.busy = false; NET.room = ''; NET.events = []; NET.guests = new Map();
  NET.laggy = false; NET.lastRx = 0; NET.myPid = -1; NET.lastSnap = -1; NET.seenSnaps = []; NET.hist = [];
  G.net = null; G.ffa = false;
}
function netLost(msg, rejoin) {
  netClose(true);
  NET.status = msg;
  startDemo();
  G.state = 'online'; UI.sel = 0;
  if (rejoin) setTimeout(() => { if (G.state === 'online' && !NET.role) netQuickPlay(); }, 1200);
}
// old API used around the game
function netSend(m) { if (NET.role === 'client') netSendHost(m); }
function netEvent(e) { if (G.net === 'host') NET.events.push(e); }

// ---------------- HOST ----------------
function hostRoom() {
  NET.role = 'host'; NET.room = NET.myId; NET.busy = false; NET.status = ''; NET.guests = new Map(); NET.nextPid = 0;
  NET.mq.subscribe(TOPIC + '/r/' + NET.room + '/h');
  startMatch('ffa');
  advertise();
}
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
function humanCount() { return G.players.filter(p => !p.isBot).length; }
function advertise() {
  if (NET.role !== 'host') return;
  pub('lobby/' + NET.myId, { name: PROFILE.name || 'PLAYER', n: humanCount(), max: MAX_PLAYERS, map: world.map.name, v: NET_VER, ts: Date.now() }, true);
}
function addPlayer(o) {
  const p = new Player(NET.nextPid++, Object.assign({ lives: 1 }, o));
  p.maxLives = 0; G.players.push(p);
  return p;
}
// keep at least FILL_TO fighters in the arena: bots join when it's quiet and leave when people come
function balanceBots() {
  if (!G.ffa || G.net === 'client') return;
  const humans = humanCount(), bots = G.players.filter(p => p.isBot);
  if (humans + bots.length < FILL_TO) {
    const p = addPlayer({ name: pick(BOT_NAMES.filter(n => !bots.some(b => b.name === n))) || 'BOT', color: hslHex(rand(360), 80, 58), ctrl: new BotCtrl(1 + randi(0, 1)), bot: true });
    p.spawnFx && p.spawnFx(); feedMsg(p.name + ' joined the arena', '#bbbbbb');
  } else if (humans + bots.length > FILL_TO && bots.length) {
    const b = bots[bots.length - 1]; removePlayer(b); feedMsg(b.name + ' left to make room', '#888888');
  }
}
function removePlayer(p) { G.players = G.players.filter(q => q !== p); if (typeof G.localIdx === 'number') G.localIdx = Math.max(0, G.players.findIndex(q => q.i === G.localId)); }
function feedMsg(text, color) { G.feed.unshift({ text, color, t: 4 }); if (G.feed.length > 4) G.feed.pop(); }
function hostMsg(m) {
  if (!m || !m.t) return;
  const g = m.id && NET.guests.get(m.id);
  if (g) g.lastRx = performance.now();
  switch (m.t) {
    case 'join': {
      if (m.v !== NET_VER) { pub('r/' + NET.room + '/c/' + m.id, { t: 'full', why: 'old' }); return; }
      if (g) { sendGuest(g, { t: 'welcome', pid: g.pid, map: G.mapIdx, room: NET.room, name: PROFILE.name }); return; }
      if (humanCount() >= MAX_PLAYERS) { pub('r/' + NET.room + '/c/' + m.id, { t: 'full' }); return; }
      const prof = cleanProfile(m.prof || {});
      // two fighters with nearly the same color are hard to tell apart: the newcomer gets a fresh one
      for (let k = 0; k < 12 && G.players.some(q => colorDist(q.color, prof.color) < 90); k++) prof.color = hslHex(rand(360), 85, 58);
      const ctrl = new RemoteCtrl();
      const p = addPlayer({ name: prof.name, color: prof.color, hat: prof.hat, pat: prof.pat, ctrl });
      const ng = { id: m.id, pid: p.i, ctrl, lastRx: performance.now(), pc: null, dc: null, cands: [], ping: 0 };
      NET.guests.set(m.id, ng);
      sendGuest(ng, { t: 'welcome', pid: p.i, map: G.mapIdx, room: NET.room, name: PROFILE.name });
      feedMsg(p.name + ' joined the arena!', p.color); sfx('pickup');
      NET.forceTiles = true; balanceBots(); advertise();
      break;
    }
    case 'in': if (g) { g.ctrl.push(m); if (m.n > (g.ack || 0)) g.ack = m.n; } break;
    case 'bye': if (g) dropGuest(g, ' left the arena'); break;
    case 'pong': if (g) g.ping = Math.round(performance.now() - m.at); break;
    case 'sig': if (g) hostSignal(g, m); break;
  }
}
function dropGuest(g, why) {
  NET.guests.delete(g.id); closeGuestP2P(g);
  const p = G.players.find(q => q.i === g.pid);
  if (p) { removePlayer(p); feedMsg(p.name + why, '#bbbbbb'); }
  balanceBots(); advertise();
}
function sendGuest(g, m) {
  const s = JSON.stringify(m);
  if (g.dc && g.dc.readyState === 'open') { try { g.dc.send(s); return; } catch (e) { } }
  pub('r/' + NET.room + '/c/' + g.id, s);
}
class RemoteCtrl {
  constructor() { this.held = {}; this.ev = {}; this.aim = null; }
  push(m) { this.held = m.h || {}; this.aim = m.a === undefined ? null : m.a; const e = m.e || {}; for (const k in e) { if (k === 'slot' || k === 'offSlot') this.ev[k] = e[k]; else if (e[k]) this.ev[k] = true; } }
  read() {
    const h = this.held, e = this.ev; this.ev = {};
    return { aim: this.aim, left: !!h.l, right: !!h.r, jump: !!h.j, down: !!h.d, use: !!h.u, jumpP: !!e.jumpP, useP: !!e.useP, altP: !!e.altP, offP: !!e.offP, offNext: !!e.offNext, prev: !!e.prev, next: !!e.next, drop: !!e.drop, slot: e.slot !== undefined ? e.slot : -1, offSlot: e.offSlot !== undefined ? e.offSlot : -1 };
  }
}
class NullCtrl { read() { return {}; } }
// map tiles, run-length encoded (the map changes a lot now that every block can break)
function tilesRLE() {
  let out = '', prev = -1, n = 0;
  const t = world.tiles;
  for (let i = 0; i <= t.length; i++) {
    const v = i < t.length ? t[i] : -2;
    if (v === prev && n < 60) { n++; continue; }
    if (prev >= 0) out += String.fromCharCode(48 + prev) + (n > 1 ? String.fromCharCode(64 + n) : '');
    prev = v; n = 1;
  }
  return out;
}
function applyTilesRLE(s) {
  const t = world.tiles; let k = 0;
  for (let i = 0; i < s.length; i++) {
    const v = s.charCodeAt(i) - 48; let n = 1;
    if (i + 1 < s.length && s.charCodeAt(i + 1) >= 65) { n = s.charCodeAt(i + 1) - 64; i++; }
    for (let j = 0; j < n && k < t.length; j++) t[k++] = v;
  }
  world.dirty = true; world.navVer = (world.navVer || 0) + 1;
}
function snapshot(withTiles) {
  const s = {
    t: 'snap', q: ++NET.snapSeq, mt: r1(G.matchTime), cd: r1(G.countdown),
    feed: G.feed.map(f => [f.text, f.color, r1(f.t)]),
    lucky: G.lucky.map(b => [Math.round(b.x), Math.round(b.y), b.dia ? 1 : 0, b.rb ? 1 : 0]),
    mobs: G.mobs.map(m => [m.id, MOB_KINDS.indexOf(m.kind), r1(m.x), r1(m.y), Math.ceil(m.hp), m.maxHp, m.face, m.grounded ? 1 : 0, m.hitFlash > 0 ? 1 : 0, m.ownerCol || 0]),
    ev: NET.events,
    p: G.players.map(p => {
      const g = !p.isBot && [...NET.guests.values()].find(q => q.pid === p.i);
      return {
        i: p.i, n: p.name, c: p.color, hh: p.hat || 0, pt: p.pat || 0, b: p.isBot ? 1 : 0, aq: g ? g.ack || 0 : 0, pg: g ? g.ping : 0,
        x: r1(p.x), y: r1(p.y), vx: Math.round(p.vx), vy: Math.round(p.vy), f: p.facing, hp: r1(p.hp),
        am: aimOn(p) ? Math.round(p.aimA * 100) / 100 : null,
        d: p.dead ? 1 : 0, inv: r1(p.invuln), sel: p.sel, s2: p.sel2, og: p.onGround ? 1 : 0, kt: r1(p.knockT), ch: r1(p.channel), sl: p.slam ? 1 : 0,
        ds: p.dash ? p.dash.kind || 1 : 0, gr: p.grapple ? [Math.round(p.grapple.x), Math.round(p.grapple.y)] : 0, sq: [r1(p.sqx), r1(p.sqy)], sp: r1(p.spin),
        s: p.slots.map(it => it ? [it.def.id, it.uses === Infinity ? -1 : it.uses, r1(it.cd), it.data.energy !== undefined ? Math.round(it.data.energy) : it.data.fuel !== undefined ? r1(it.data.fuel) : it.data.out ? 1 : 0, it.diamond ? 1 : 0, it.altCd > 0 ? r1(it.altCd) : 0] : 0),
        ef: Object.keys(p.effects).map(n => [n, r1(p.effects[n].t), r1(p.effects[n].max)]),
        stt: [Math.round(p.stats.dmg), Math.round(p.stats.taken), p.stats.kos, p.stats.deaths, p.stats.lucky, p.stats.used],
      };
    }),
  };
  if (withTiles) s.tl = tilesRLE();
  NET.events = [];
  return s;
}
function hostNetTick(dt) {
  if (!NET.mq) return;
  const now = performance.now();
  // guests that went quiet are gone
  for (const g of [...NET.guests.values()]) if (now - g.lastRx > 10000) dropGuest(g, ' lost connection');
  NET.adT -= dt; if (NET.adT <= 0) { NET.adT = 4; advertise(); if (mergeArenas()) return; }
  NET.pingT -= dt; if (NET.pingT <= 0) { NET.pingT = 2; for (const g of NET.guests.values()) sendGuest(g, { t: 'ping', at: now }); }
  NET.snapT -= dt;
  if (NET.snapT > 0) return;
  const relayed = [...NET.guests.values()].filter(g => !(g.dc && g.dc.readyState === 'open'));
  NET.snapT = relayed.length ? 1 / 20 : 1 / 30;
  NET.tilesT -= 1 / 30;
  let tiles = false;
  if (NET.forceTiles || (world.navVer !== NET.tilesVer && NET.tilesT <= 0) || NET.tilesT < -3) { tiles = true; NET.forceTiles = false; NET.tilesVer = world.navVer; NET.tilesT = 0.25; }
  if (!NET.guests.size) { NET.events = []; return; }
  const json = JSON.stringify(snapshot(tiles));
  for (const g of NET.guests.values()) if (g.dc && g.dc.readyState === 'open') { try { g.dc.send(json); } catch (e) { } }
  if (relayed.length) pub('r/' + NET.room + '/s', json);
}

// ---------------- GUEST ----------------
function clientMsg(m) {
  if (!m || !m.t) return;
  switch (m.t) {
    case 'welcome':
      if (NET.role !== 'joining' && NET.role !== 'client') return;
      clearTimeout(NET.joinTimer);
      if (NET.role === 'joining') {
        NET.role = 'client'; NET.myPid = m.pid; NET.roomName = m.name; NET.busy = false; NET.status = '';
        NET.lastRx = performance.now(); NET.lastSnap = -1; NET.seenSnaps = [];
        NET.mq.subscribe(TOPIC + '/r/' + NET.room + '/s');
        startMatch('client', m.map);
        startP2P();
      }
      break;
    case 'full': if (NET.role === 'joining') { clearTimeout(NET.joinTimer); NET.role = null; tryRooms(); } break;
    case 'snap': if (G.net === 'client') { NET.lastRx = performance.now(); applySnapshot(m); } break;
    case 'ping': netSendHost({ t: 'pong', id: NET.myId, at: m.at }); break;
    case 'sig': clientSignal(m); break;
  }
}
function netSendHost(m) {
  m.id = NET.myId;
  const s = JSON.stringify(m);
  if (NET.dc && NET.dc.readyState === 'open') { try { NET.dc.send(s); return; } catch (e) { } }
  pub('r/' + NET.room + '/h', s);
}
function localP() { return G.players.find(p => p.i === NET.myPid); }
function clientStep(dt, ev) {
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  G.time += dt;
  if (performance.now() - NET.lastRx > 9000) { netLost('The arena closed (the host left). Finding a new game...', true); return; }
  NET.laggy = performance.now() - NET.lastRx > 1200;
  const me = localP();
  // read & send local input
  const inp = me ? NET.localCtrl.read(me, ev, dt) : {};
  for (const k of ['jumpP', 'useP', 'altP', 'offP', 'offNext', 'prev', 'next', 'drop']) if (inp[k]) NET.acc[k] = true;
  if (inp.offSlot >= 0) NET.acc.offSlot = inp.offSlot;
  if (inp.useP || inp.altP || inp.offP) NET.lastAim = inp.aim === undefined || inp.aim === null ? null : Math.round(inp.aim * 100) / 100;
  if (me) me.aimA = inp.aim === undefined ? null : inp.aim;
  if (inp.slot >= 0) NET.acc.slot = inp.slot;
  const mv = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  NET.sendT -= dt;
  if (NET.sendT <= 0 || NET.acc.jumpP || NET.acc.useP || NET.acc.altP || NET.acc.offP) {
    const gap = 1 / 30 - Math.min(0, NET.sendT);
    NET.sendT = 1 / 30;
    const n = ++NET.inSeq;
    const am = { t: 'in', n, h: { l: inp.left ? 1 : 0, r: inp.right ? 1 : 0, j: inp.jump ? 1 : 0, d: inp.down ? 1 : 0, u: inp.use ? 1 : 0 }, e: NET.acc };
    if (inp.aim !== null && inp.aim !== undefined) am.a = Math.round(inp.aim * 100) / 100;
    if ((NET.acc.useP || NET.acc.altP || NET.acc.offP) && NET.lastAim !== undefined && NET.lastAim !== null) am.a = NET.lastAim;
    netSendHost(am);
    NET.hist.push({ n, mv, jump: !!NET.acc.jumpP, dt: Math.min(0.1, gap), at: G.time });
    if (NET.hist.length > 90) NET.hist.shift();
    NET.acc = {};
  }
  // others: smooth toward the host's state
  for (const p of G.players) {
    if (p.tx === undefined) continue;
    if (!p.dead) {
      let tx = p.tx, ty = p.ty;
      if (p === me) [tx, ty] = predictLocal(p);
      else { p.tx += p.vx * dt; p.ty += p.vy * dt * 0.5; }
      const d = dist(p.x, p.y, tx, ty);
      if (d > 220) { p.x = tx; p.y = ty; }
      else { const k = p === me ? 0.35 : 0.22; p.x = lerp(p.x, tx, k); p.y = lerp(p.y, ty, k); }
    }
    p.animate(dt);
  }
  for (let i = 0; i < G.objs.length; i++) { const o = G.objs[i]; if (!o.dead && o.update(dt) === false) o.dead = true; }
  G.objs = G.objs.filter(o => !o.dead);
  clientMobs(dt);
  for (const b of G.lucky) { b.born = Math.min(1, b.born + dt * 2.2); b.bob += dt * 3; }
  for (const f of G.feed) f.t -= dt;
  updateWorld(dt);
  updateParts(dt); spawnAmbient(dt);
  G.flash = Math.max(0, G.flash - dt * 2.5);
  G.tsFx = Math.max(0, G.tsFx - dt * 1.5);
  G.shake = Math.max(0, G.shake - dt * 45) * Math.pow(0.02, dt);
  updateCam(dt);
}
// show your own player where it WILL be once the host has your latest buttons (no input lag feel)
function predictLocal(p) {
  const e = p.effects || {};
  if (p.dash || p.grapple || p.knockT > 0 || e.stun || e.frozen || e.trapped || e.bubble || e.timestop || e.dance) return [p.tx, p.ty];
  let mult = 1; if (e.chicken) mult *= 0.75; if (e.slow) mult *= 0.5; if (e.speed) mult *= 1.6; if (e.slimed) mult *= 0.42;
  let dx = 0, jumpT = -1;
  for (const h of NET.hist) if (h.n > (p.aq || 0)) { dx += h.mv * 330 * mult * h.dt; if (h.jump && jumpT < 0) jumpT = G.time - h.at; }
  dx = clamp(dx, -170, 170);
  let x = p.tx;
  const step = Math.sign(dx) * 6;
  for (let k = 0; k < Math.abs(dx) / 6; k++) { if (boxSolid(x + step, p.ty, p.r * 0.8)) break; x += step; }
  let y = p.ty;
  if (jumpT >= 0 && p.onGround) { const t = Math.min(jumpT, 0.4); y = p.ty + Math.min(0, -720 * t + 0.5 * GRAV * t * t); if (boxSolid(x, y, p.r * 0.8)) y = p.ty; }
  return [x, y];
}
function applySnapshot(s) {
  // events of every snapshot (even late ones), but each snapshot only once
  if (NET.seenSnaps.includes(s.q)) return;
  NET.seenSnaps.push(s.q); if (NET.seenSnaps.length > 80) NET.seenSnaps.shift();
  for (const e of s.ev || []) applyEvent(e);
  if (s.q < NET.lastSnap) return; // an older copy arrived late: its state is out of date
  NET.lastSnap = s.q;
  G.countdown = s.cd || 0; G.matchTime = s.mt;
  G.feed = s.feed.map(f => ({ text: f[0], color: f[1], t: f[2] }));
  const old = G.lucky;
  G.lucky = s.lucky.map(([x, y, d, r]) => {
    const o = old.find(b => Math.abs(b.x - x) < 2 && Math.abs(b.y - y) < 40);
    if (o) { o.x = x; o.y = y; o.dia = !!d; o.rb = !!r; return o; }
    return { x, y, vy: 0, born: 0, bob: rand(TAU), opened: false, fullT: 0, dia: !!d, rb: !!r };
  });
  if (s.mobs) {
    const oldM = G.mobs;
    G.mobs = s.mobs.map(([id, k, x, y, hp, mhp, f, gr, hf, oc]) => {
      const kind = MOB_KINDS[k] || 'zombie';
      const m = oldM.find(o => o.id === id) || { id, kind, isMob: true, x, y, r: MOBS[kind].r, step: rand(TAU), effects: {}, hitFlash: 0 };
      m.tx = x; m.ty = y; m.hp = hp; m.maxHp = mhp; m.face = f; m.grounded = !!gr; if (hf) m.hitFlash = 0.15; m.ownerCol = oc || null;
      return m;
    });
  }
  if (s.tl) applyTilesRLE(s.tl);
  // players: join / leave / update
  const byId = new Map(G.players.map(p => [p.i, p]));
  G.players = s.p.map(q => {
    let p = byId.get(q.i);
    if (!p) { p = new Player(q.i, { name: q.n, color: q.c, hat: q.hh || '', pat: q.pt || '', ctrl: new NullCtrl(), bot: !!q.b, lives: 1 }); p.maxLives = 0; p.x = q.x; p.y = q.y; }
    p.name = q.n; p.color = q.c; p.hat = q.hh || ''; p.pat = q.pt || ''; p.isBot = !!q.b; p.aq = q.aq; p.pg = q.pg;
    const wasDead = p.dead;
    if (p.i !== NET.myPid) p.aimA = q.am === undefined ? null : q.am;
    p.tx = q.x; p.ty = q.y; p.vx = q.vx; p.vy = q.vy; p.facing = q.f; p.hp = q.hp; p.lives = 1; p.maxLives = 0;
    p.dead = !!q.d; p.invuln = q.inv; p.sel = q.sel; p.sel2 = q.s2 === undefined ? -1 : q.s2; p.onGround = !!q.og; p.knockT = q.kt; p.channel = q.ch; p.slam = !!q.sl;
    p.dash = q.ds ? { kind: q.ds } : null; p.grapple = q.gr ? { x: q.gr[0], y: q.gr[1] } : null;
    p.sqx = q.sq[0]; p.sqy = q.sq[1]; p.spin = q.sp;
    if (wasDead && !p.dead) { p.x = q.x; p.y = q.y; p.spawnFx(); if (p.i === NET.myPid) NET.hist = []; }
    q.s.forEach((sl, k) => {
      if (!sl) { p.slots[k] = null; return; }
      const def = ITEMS[sl[0]]; if (!def) { p.slots[k] = null; return; }
      let it = p.slots[k];
      if (!it || it.def !== def) { it = newInst(def); p.slots[k] = it; p.slotPop = p.slotPop || [0, 0, 0, 0, 0]; p.slotPop[k] = 1; }
      it.uses = sl[1] < 0 ? Infinity : sl[1]; it.cd = sl[2]; it.diamond = !!sl[4]; it.altCd = sl[5] || 0;
      if (def.id === 'charger') it.data.energy = sl[3]; else if (def.id === 'jetpack') it.data.fuel = sl[3]; else if (def.id === 'boomerang') it.data.out = !!sl[3];
    });
    const ef = {};
    for (const [n, t, max] of q.ef) ef[n] = { t, max, acc: 0 };
    p.effects = ef;
    const st = q.stt; p.stats = { dmg: st[0], taken: st[1], kos: st[2], deaths: st[3], lucky: st[4], used: st[5] };
    return p;
  });
  G.localId = NET.myPid; G.localIdx = Math.max(0, G.players.findIndex(p => p.i === NET.myPid));
  const me = localP(); if (me) NET.ping = me.pg || NET.ping;
  // forget inputs the host has already used
  if (me) NET.hist = NET.hist.filter(h => h.n > (me.aq || 0));
}
function applyEvent(e) {
  const p = G.players.find(q => q.i === e.i);
  switch (e.t) {
    case 'use': {
      if (!p) return;
      const def = ITEMS[e.id]; if (!def || (!def.use && !(e.al && def.alt))) return;
      p.x = e.x; p.y = e.y; p.facing = e.f; p.vx = e.vx || 0; p.vy = e.vy || 0;
      const inst = newInst(def);
      if (inst.data.energy !== undefined) inst.data.energy = e.en || 100;
      G.replay = true;
      const keepAim = p.aimA;
      p.aimA = e.a === undefined ? null : e.a;
      AIM = p.aimA === null ? null : { p, a: p.aimA };
      try { if (e.al && def.alt) def.alt.use(p, inst); else def.use(p, inst); } catch (err) { }
      AIM = null; if (p.i !== NET.myPid) p.aimA = null; else p.aimA = keepAim;
      G.replay = false;
      break;
    }
    case 'punch': if (p) { p.facing = e.f; p.swing = { t: 0, dur: 0.16, kind: 'punch' }; sfx('whoosh'); } break;
    case 'hit': if (p) hitFx(p, e.a, { dot: !!e.d, color: e.c }); break;
    case 'eff': if (p && EFFECTS[e.n]) floatText(p.x, p.y - p.r - 26, EFFECTS[e.n].name, EFFECTS[e.n].bad ? '#ff8a8a' : '#8affb0', 15, { vy: -60, life: 1.1 }); break;
    case 'ko': if (p) { p.x = e.x; p.y = e.y; koFx(p, !!e.fell); } break;
    case 'lucky': { const def = ITEMS[e.id]; if (p && def) { luckyFx(e.x, e.y, def, !!e.d, !!e.r); toast(p, def.id, (e.r ? 'MYTHIC ' : e.d ? 'DIAMOND ' : '') + def.name, e.r ? '#ff6af0' : e.d ? '#6af0ff' : RARITY[def.rarity].color); } break; }
    case 'levent': eventFx(e.k, e.x, e.y, p ? p.name : ''); break;
    case 'mobdie': if (MOBS[e.k]) { sfx('pop'); burst(e.x, e.y, 22, { speed: [100, 380], life: [0.4, 0.9], size: [3, 7], color: [MOBS[e.k].col, '#ffffff'], grav: 800 }); } break;
    case 'marrow': sfx('whip'); mobArrow({ x: e.x, y: e.y }, e.x, e.y, e.vx, e.vy); break;
    case 'lspawn': luckySpawnFx(e.x, e.y, !!e.d, !!e.r); break;
    case 'jump': if (p) { p.sqx = 0.7; p.sqy = 1.35; sfx(e.d ? 'djump' : 'jump'); } break;
    case 'flash': G.flash = e.a; G.flashColor = e.c; break;
  }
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
