'use strict';
// ============================================================
//  ONLINE PVP (PeerJS / WebRTC)
//  The host runs the real simulation. The guest sends its inputs
//  and receives snapshots + events (item uses, hits, KOs) so it can
//  replay the visuals locally.
// ============================================================
// the online library ships with the game (no CDN needed); CDNs are only a fallback
const PEERJS_URLS = ['js/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
// STUN finds a direct route between the two players. When a direct route is blocked (some routers, phones on mobile
// data, school wifi) the game needs a TURN relay. Free public relays have all shut down, so the game can use your own
// free relay: make a free account at metered.ca, create a TURN app and paste its "credentials URL" here
// (https://<your-app>.metered.live/api/v1/turn/credentials?apiKey=...). Leave it empty to play without a relay.
const TURN_CREDENTIALS_URL = '';
const ICE_SERVERS = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
];
const NET_TURN = { list: null, tried: false };
// fetch relay servers once (if a relay is set up), then go on
function loadTurn(cb) {
  const url = TURN_CREDENTIALS_URL || (typeof localStorage !== 'undefined' && localStorage.getItem('rf_turn_url')) || '';
  if (!url || NET_TURN.tried) return cb();
  NET_TURN.tried = true;
  const done = list => { if (Array.isArray(list) && list.length) NET_TURN.list = list; cb(); };
  try { fetch(url).then(r => r.json()).then(done, () => cb()); } catch (e) { cb(); }
  setTimeout(() => { if (!NET_TURN.list) NET_TURN.tried = true; }, 4000);
}
const hasRelay = () => !!(NET_TURN.list && NET_TURN.list.length);
const peerOpts = relayOnly => ({ debug: 0, config: { iceServers: ICE_SERVERS.concat(NET_TURN.list || []), iceTransportPolicy: relayOnly && hasRelay() ? 'relay' : 'all' } });
const NET = {
  role: null, peer: null, conn: null, status: '', code: '', joinCode: '',
  remote: null, localCtrl: null, acc: {}, events: [], sendT: 0, snapT: 0, tilesVer: -1, ping: 0, pingT: 0,
  busy: false, rematchAsked: false, lastRx: 0, joinTimer: null, hint: '', laggy: false,
};
function netActive() { return !!(NET.conn && NET.conn.open); }
function loadPeerJS(cb, i = 0) {
  if (window.Peer) return cb();
  if (i >= PEERJS_URLS.length) { NET.status = 'Could not load the online module. Check your internet connection.'; NET.busy = false; return; }
  NET.status = 'Loading online module...';
  const s = document.createElement('script');
  s.src = PEERJS_URLS[i];
  s.onload = () => window.Peer ? cb() : loadPeerJS(cb, i + 1);
  s.onerror = () => loadPeerJS(cb, i + 1);
  document.head.appendChild(s);
}
function makeCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
const NET_ERRORS = {
  'network': 'Could not reach the matchmaking server. Check your internet and try again.',
  'server-error': 'The matchmaking server is busy. Try again in a moment.',
  'socket-error': 'Lost the matchmaking server. Try again.',
  'socket-closed': 'Lost the matchmaking server. Try again.',
  'browser-incompatible': 'This browser cannot play online. Try Chrome, Edge, Safari or Firefox.',
  'webrtc': 'Your connections could not meet. Try again (or one of you switch network).',
};
function netClose(silent) {
  clearTimeout(NET.joinTimer); NET.joinTimer = null;
  try { if (NET.conn) { if (!silent && NET.conn.open) NET.conn.send({ t: 'bye' }); NET.conn.close(); } } catch (e) { }
  try { if (NET.peer) NET.peer.destroy(); } catch (e) { }
  NET.conn = null; NET.peer = null; NET.role = null; NET.busy = false; NET.code = ''; NET.events = []; NET.laggy = false; NET.lastRx = 0;
  G.net = null;
}
function netHost() {
  netClose(true);
  NET.role = 'host'; NET.busy = true; NET.hint = '';
  loadPeerJS(() => loadTurn(() => {
    const tryOpen = () => {
      NET.code = makeCode();
      NET.status = 'Connecting to the matchmaking server...';
      const peer = new Peer('rndfight-' + NET.code, peerOpts(false));
      NET.peer = peer;
      peer.on('open', () => { NET.status = 'Waiting for your friend to join...'; NET.busy = false; });
      peer.on('connection', c => {
        if (NET.conn && NET.conn.open) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }); return; }
        // a friend retrying (e.g. through the relay) replaces the earlier half-open attempt
        if (NET.conn && !NET.conn.open) { try { NET.conn.close(); } catch (e) { } }
        NET.status = 'Your friend is connecting...';
        setupConn(c);
      });
      peer.on('error', e => {
        if (e.type === 'unavailable-id') { peer.destroy(); tryOpen(); return; }
        if (netActive()) return; // the game itself is still fine
        if (e.type === 'peer-unavailable' || e.type === 'webrtc') return; // a friend's failed attempt: keep waiting
        NET.status = NET_ERRORS[e.type] || 'Network error: ' + e.type; NET.busy = false;
      });
      // the matchmaking server drops idle hosts: quietly reconnect so the code keeps working
      peer.on('disconnected', () => { if (NET.peer === peer && !peer.destroyed) { try { peer.reconnect(); } catch (e) { } } });
    };
    tryOpen();
  }));
}
function netJoin(code, relayOnly, attempt = 1) {
  code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 5) { NET.status = 'Type the 5-letter code from your friend.'; return; }
  netClose(true);
  NET.role = 'client'; NET.busy = true; NET.hint = '';
  NET.status = relayOnly ? 'Trying again through the relay server...' : attempt > 1 ? 'Trying again...' : 'Connecting...';
  loadPeerJS(() => loadTurn(() => {
    const peer = new Peer(peerOpts(relayOnly));
    NET.peer = peer;
    peer.on('open', () => {
      NET.status = (relayOnly ? 'Joining through the relay: ' : 'Joining game ') + code + (attempt > 1 ? ' (try ' + attempt + ')' : '') + '...';
      setupConn(peer.connect('rndfight-' + code, { reliable: true, serialization: 'json' }));
      // if the direct route never opens, retry through a relay server, then give up with a helpful message
      NET.joinTimer = setTimeout(() => {
        if (netActive() || NET.role !== 'client') return;
        if (attempt < 2) netJoin(code, hasRelay(), attempt + 1);
        else joinFailed();
      }, attempt > 1 ? 18000 : 12000);
    });
    peer.on('error', e => {
      if (netActive()) return;
      clearTimeout(NET.joinTimer);
      if (e.type === 'peer-unavailable') { NET.status = 'No game found with code ' + code + '.'; NET.hint = 'Ask your friend for the code on their HOST screen (it changes every time they press HOST).'; NET.busy = false; return; }
      if (e.type === 'webrtc') { if (attempt < 2) netJoin(code, hasRelay(), attempt + 1); else joinFailed(); return; }
      NET.status = NET_ERRORS[e.type] || 'Network error: ' + e.type; NET.busy = false;
    });
  }));
}
function joinFailed() {
  netClose(true);
  NET.status = 'Could not connect to your friend.';
  NET.hint = hasRelay() ? 'Check the code, make sure your friend is still on the HOST screen, and try again.'
    : 'Your networks block a direct link. Try: same wifi for both, a phone hotspot, or swap who hosts.';
}
function setupConn(c) {
  NET.conn = c;
  c.on('open', () => {
    if (NET.conn !== c) return;
    clearTimeout(NET.joinTimer); NET.joinTimer = null;
    NET.status = 'Connected!'; NET.busy = false; NET.hint = ''; NET.lastRx = performance.now();
    NET.remoteProf = null;
    try { c.send({ t: 'prof', p: { name: PROFILE.name, color: PROFILE.color, hat: PROFILE.hat, pat: PROFILE.pat } }); } catch (e) { }
    if (NET.role === 'host') hostStartOnline();
  });
  c.on('data', m => { if (NET.conn === c) { NET.lastRx = performance.now(); onNetData(m); } });
  c.on('close', () => { if (NET.conn === c) netLost('Your opponent left the game.'); });
  c.on('error', () => { if (NET.conn === c) netLost('Connection error.'); });
}
// nothing heard for a while = the other side is gone (closed tab, lost wifi...)
function netWatchdog() {
  if (!netActive() || !G.net) return;
  if (!NET.lastRx) NET.lastRx = performance.now();
  const quiet = performance.now() - NET.lastRx;
  NET.laggy = quiet > 1500;
  if (quiet > 12000) netLost('Lost connection to your opponent.');
}
function netLost(msg) {
  if (!NET.conn && !G.net) return;
  netClose(true);
  NET.status = msg;
  startDemo();
  G.state = 'online'; UI.sel = 0;
}
function netSend(m) { if (netActive()) { try { NET.conn.send(m); } catch (e) { } } }
function netEvent(e) { if (G.net === 'host') NET.events.push(e); }

// ---------- host side ----------
function hostStartOnline() {
  const mi = settings.map < 0 ? randi(0, MAPS.length - 1) : settings.map;
  startMatch('host', mi);
  netSend({ t: 'start', map: mi, lives: settings.lives });
  NET.tilesVer = -1; NET.rematchAsked = false;
}
class RemoteCtrl {
  constructor() { this.held = {}; this.ev = {}; }
  push(m) { this.held = m.h || {}; this.aim = m.a === undefined ? null : m.a; const e = m.e || {}; for (const k in e) { if (k === 'slot') this.ev.slot = e.slot; else if (e[k]) this.ev[k] = true; } }
  read() {
    const h = this.held, e = this.ev; this.ev = {};
    return { aim: this.aim, left: !!h.l, right: !!h.r, jump: !!h.j, down: !!h.d, use: !!h.u, jumpP: !!e.jumpP, useP: !!e.useP, altP: !!e.altP, prev: !!e.prev, next: !!e.next, drop: !!e.drop, slot: e.slot !== undefined ? e.slot : -1 };
  }
}
class NullCtrl { read() { return {}; } }
const r1 = v => Math.round(v * 10) / 10;
function snapshot(includeTiles) {
  const s = {
    t: 'snap', cd: r1(G.countdown), mt: r1(G.matchTime), st: G.state === 'over' || G.overT > 0 ? (G.state === 'over' ? 'over' : 'ending') : 'play',
    win: G.winner ? G.winner.i : -1,
    feed: G.feed.map(f => [f.text, f.color, r1(f.t)]),
    lucky: G.lucky.map(b => [Math.round(b.x), Math.round(b.y), b.dia ? 1 : 0, b.rb ? 1 : 0]),
    mobs: G.mobs.map(m => [m.id, MOB_KINDS.indexOf(m.kind), r1(m.x), r1(m.y), Math.ceil(m.hp), m.maxHp, m.face, m.grounded ? 1 : 0, m.hitFlash > 0 ? 1 : 0, m.ownerCol || 0]),
    ev: NET.events,
    p: G.players.map(p => ({
      x: r1(p.x), y: r1(p.y), vx: Math.round(p.vx), vy: Math.round(p.vy), f: p.facing, hp: r1(p.hp), lv: p.lives, ml: p.maxLives,
      am: aimOn(p) ? Math.round(p.aimA * 100) / 100 : null,
      d: p.dead ? 1 : 0, inv: r1(p.invuln), sel: p.sel, og: p.onGround ? 1 : 0, kt: r1(p.knockT), ch: r1(p.channel), sl: p.slam ? 1 : 0,
      ds: p.dash ? p.dash.kind : 0, gr: p.grapple ? [Math.round(p.grapple.x), Math.round(p.grapple.y)] : 0, sq: [r1(p.sqx), r1(p.sqy)], sp: r1(p.spin),
      s: p.slots.map(it => it ? [it.def.id, it.uses === Infinity ? -1 : it.uses, r1(it.cd), it.data.energy !== undefined ? Math.round(it.data.energy) : it.data.fuel !== undefined ? r1(it.data.fuel) : it.data.out ? 1 : 0, it.diamond ? 1 : 0, it.altCd > 0 ? r1(it.altCd) : 0] : 0),
      ef: Object.keys(p.effects).map(n => [n, r1(p.effects[n].t), r1(p.effects[n].max)]),
      stt: [Math.round(p.stats.dmg), Math.round(p.stats.taken), p.stats.kos, p.stats.deaths, p.stats.lucky, p.stats.used],
    })),
  };
  if (includeTiles) { let t = ''; for (let i = 0; i < world.tiles.length; i++) t += String.fromCharCode(48 + world.tiles[i]); s.tiles = t; }
  NET.events = [];
  return s;
}
function hostNetTick(dt) {
  netWatchdog();
  NET.snapT -= dt;
  if (NET.snapT <= 0) {
    NET.snapT = 1 / 30;
    const tilesChanged = world.navVer !== NET.tilesVer;
    if (tilesChanged) NET.tilesVer = world.navVer;
    netSend(snapshot(tilesChanged));
  }
  NET.pingT -= dt;
  if (NET.pingT <= 0) { NET.pingT = 2; netSend({ t: 'ping', at: performance.now() }); }
}

// ---------- guest side ----------
function clientStep(dt, ev) {
  netWatchdog();
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  G.time += dt;
  // read & send local input
  const lp = G.players[1];
  const inp = NET.localCtrl.read(lp, ev, dt);
  for (const k of ['jumpP', 'useP', 'altP', 'prev', 'next', 'drop']) if (inp[k]) NET.acc[k] = true;
  if (inp.useP) NET.lastAim = inp.aim === undefined ? null : inp.aim === null ? null : Math.round(inp.aim * 100) / 100;
  lp.aimA = inp.aim === undefined ? null : inp.aim;
  if (inp.slot >= 0) NET.acc.slot = inp.slot;
  NET.sendT -= dt;
  if (NET.sendT <= 0) {
    NET.sendT = 1 / 60;
    const am = { t: 'in', h: { l: inp.left ? 1 : 0, r: inp.right ? 1 : 0, j: inp.jump ? 1 : 0, d: inp.down ? 1 : 0, u: inp.use ? 1 : 0 }, e: NET.acc };
    if (inp.aim !== null && inp.aim !== undefined) am.a = Math.round(inp.aim * 100) / 100;
    if (NET.acc.useP && NET.lastAim !== undefined && NET.lastAim !== null) am.a = NET.lastAim;
    netSend(am);
    NET.acc = {};
  }
  // smooth players toward host state
  for (const p of G.players) {
    if (p.tx === undefined) continue;
    if (!p.dead) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      const d = dist(p.x, p.y, p.tx, p.ty);
      if (d > 160) { p.x = p.tx; p.y = p.ty; }
      else { p.x = lerp(p.x, p.tx, 0.2); p.y = lerp(p.y, p.ty, 0.2); }
    }
    p.animate(dt);
  }
  for (let i = 0; i < G.objs.length; i++) { const o = G.objs[i]; if (!o.dead && o.update(dt) === false) o.dead = true; }
  G.objs = G.objs.filter(o => !o.dead);
  clientMobs(dt);
  for (const b of G.lucky) { b.born = Math.min(1, b.born + dt * 2.2); b.bob += dt * 3; }
  updateParts(dt); spawnAmbient(dt);
  G.flash = Math.max(0, G.flash - dt * 2.5);
  G.tsFx = Math.max(0, G.tsFx - dt * 1.5);
  G.shake = Math.max(0, G.shake - dt * 45) * Math.pow(0.02, dt);
  updateCam(dt);
}
function applySnapshot(s) {
  // events first (they describe what happened before this state)
  for (const e of s.ev || []) applyEvent(e);
  G.countdown = s.cd; G.matchTime = s.mt;
  G.feed = s.feed.map(f => ({ text: f[0], color: f[1], t: f[2] }));
  // lucky blocks
  const old = G.lucky;
  G.lucky = s.lucky.map(([x, y, d, r]) => {
    const o = old.find(b => Math.abs(b.x - x) < 2 && Math.abs(b.y - y) < 40);
    if (o) { o.x = x; o.y = y; o.dia = !!d; o.rb = !!r; return o; }
    return { x, y, vy: 0, born: 0, bob: rand(TAU), opened: false, fullT: 0, dia: !!d, rb: !!r };
  });
  if (s.mobs) {
    const old = G.mobs;
    G.mobs = s.mobs.map(([id, k, x, y, hp, mhp, f, gr, hf, oc]) => {
      const kind = MOB_KINDS[k] || 'zombie';
      const m = old.find(o => o.id === id) || { id, kind, isMob: true, x, y, r: MOBS[kind].r, step: rand(TAU), effects: {}, hitFlash: 0 };
      m.tx = x; m.ty = y; m.hp = hp; m.maxHp = mhp; m.face = f; m.grounded = !!gr; if (hf) m.hitFlash = 0.15; m.ownerCol = oc || null;
      return m;
    });
  }
  if (s.tiles) {
    for (let i = 0; i < s.tiles.length; i++) world.tiles[i] = s.tiles.charCodeAt(i) - 48;
    world.dirty = true; world.navVer = (world.navVer || 0) + 1;
  }
  s.p.forEach((q, i) => {
    const p = G.players[i]; if (!p) return;
    const wasDead = p.dead;
    if (i !== G.localIdx) p.aimA = q.am === undefined ? null : q.am;
    p.tx = q.x; p.ty = q.y; p.vx = q.vx; p.vy = q.vy; p.facing = q.f; p.hp = q.hp; p.lives = q.lv; p.maxLives = q.ml;
    p.dead = !!q.d; p.invuln = q.inv; p.sel = q.sel; p.onGround = !!q.og; p.knockT = q.kt; p.channel = q.ch; p.slam = !!q.sl;
    p.dash = q.ds ? { kind: q.ds } : null; p.grapple = q.gr ? { x: q.gr[0], y: q.gr[1] } : null;
    p.sqx = q.sq[0]; p.sqy = q.sq[1]; p.spin = q.sp;
    if (wasDead && !p.dead) { p.x = q.x; p.y = q.y; p.spawnFx(); }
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
  });
  if ((s.st === 'over') && (G.state === 'play' || G.state === 'pause')) {
    G.winner = s.win >= 0 ? G.players[s.win] : null;
    G.state = 'over'; UI.sel = 0; sfx('win'); G.confetti = 4; NET.rematchAsked = false;
  }
}
function applyEvent(e) {
  const p = G.players[e.i];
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
      AIM = null; if (p !== G.players[G.localIdx]) p.aimA = null; else p.aimA = keepAim;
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
function onNetData(m) {
  if (!m || !m.t) return;
  switch (m.t) {
    case 'in': if (G.net === 'host' && NET.remote) NET.remote.push(m); break;
    case 'prof': {
      NET.remoteProf = cleanProfile(m.p || {});
      if (G.net && G.players.length === 2) applyLook(G.players[1 - G.localIdx], NET.remoteProf);
      break;
    }
    case 'start':
      settings.lives = m.lives;
      startMatch('client', m.map);
      break;
    case 'snap': if (G.net === 'client') applySnapshot(m); break;
    case 'rematch':
      if (NET.role === 'host') hostStartOnline();
      break;
    case 'ping': netSend({ t: 'pong', at: m.at }); break;
    case 'pong': NET.ping = Math.round(performance.now() - m.at); netSend({ t: 'pingInfo', ms: NET.ping }); break;
    case 'pingInfo': NET.ping = m.ms; break;
    case 'full': NET.status = 'That game is already full.'; break;
    case 'bye': netLost('Your opponent left the game.'); break;
  }
}
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('paste', e => {
    if (G.state !== 'online') return;
    const t = (e.clipboardData && e.clipboardData.getData('text')) || '';
    const c = t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-5);
    if (c) NET.joinCode = c;
  });
  window.addEventListener('beforeunload', () => { if (netActive()) netSend({ t: 'bye' }); });
}
