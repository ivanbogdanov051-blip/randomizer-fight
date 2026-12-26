'use strict';
// ============================================================
//  ONLINE LINK FOR IU ARENA
//  Same game protocol as the website (net.js), but players meet in an IU Arena room:
//  iu.join finds the room, iu.sendTo carries messages between a guest and the host,
//  iu.send carries the host's snapshots to everybody.
//  The room's host runs the match. If the host leaves, IU names a new one and that
//  player's browser carries on with the same map, fighters and scores.
// ============================================================
const NET_NOTE = ' Needs internet.';
const IU_ROOM = { mode: 'fight', limit: MAX_PLAYERS };
const IU_SEND_MAX = 7400, IU_PART = 5000; // iu.send allows 8192 characters with its wrapper
const IU_NET = { on: false, hooked: false, host: null, members: new Set(), ids: {}, parts: new Map(), partId: 0, tries: 0, offTimer: null, hideTimer: null, comeBack: false, gap: 1 / 15 };
NET.inRate = 15; // button messages per second (plus one right away for each press)
const netOnline = () => IU_NET.on;
const iuRooms = () => { const iu = globalThis.IUArena; return iu && typeof iu.join === 'function' ? iu : null; };

function netQuickPlay() {
  netClose(true);
  NET.hint = '';
  const iu = iuRooms();
  if (!iu) { NET.status = 'Online play is not available in this preview.'; NET.hint = 'VS BOT and VS PLAYER work here. Online opens in the published game.'; return; }
  if (!IU_NET.hooked) {
    IU_NET.hooked = true;
    iu.on('room', r => { if (IU_NET.on) onIuRoom(r); });
    iu.on('message', m => { if (IU_NET.on) onIuMessage(m); });
    iu.on('offline', () => { if (IU_NET.on) onIuOffline(); });
    iu.on('roomError', () => { if (IU_NET.on) netLost('Could not join an arena. Press PLAY ONLINE to try again.'); });
  }
  IU_NET.on = true; NET.busy = true; NET.status = 'Looking for players online...';
  NET.searchTimer = setTimeout(() => { if (IU_NET.on && !NET.role) netLost('Could not reach the online servers. Press PLAY ONLINE to try again.'); }, 20000);
  iu.join(Object.assign({}, IU_ROOM));
}
function linkClose(silent) {
  clearTimeout(IU_NET.offTimer); clearTimeout(IU_NET.hideTimer);
  if (IU_NET.on) {
    if (NET.role === 'client' && !silent && !NET.paused) netSendHost({ t: 'bye' });
    IU_NET.on = false;
    try { iuRooms().leave(); } catch (e) { }
  }
  IU_NET.host = null; IU_NET.members = new Set(); IU_NET.ids = {}; IU_NET.parts.clear(); IU_NET.tries = 0; IU_NET.comeBack = false;
}

// ---------------- room: who is here and who runs the match ----------------
function onIuRoom(r) {
  if (!r || !r.self || !r.host || !Array.isArray(r.players)) return;
  clearTimeout(NET.searchTimer); clearTimeout(IU_NET.offTimer);
  const back = NET.paused, newHost = r.host !== IU_NET.host;
  NET.paused = false; NET.myId = r.self; NET.lastRx = performance.now();
  IU_NET.host = r.host; IU_NET.members = new Set(r.players.map(p => p.id));
  if (r.host === r.self) {
    if (NET.role === 'host') {
      for (const g of [...NET.guests.values()]) {
        if (!IU_NET.members.has(g.id)) dropGuest(g, ' left the arena');
        else if (back) g.lastRx = performance.now();
      }
      NET.forceTiles = true;
    } else if (G.net === 'client' && G.players.some(p => p.i === NET.myPid)) takeOverArena();
    else { clearTimeout(NET.joinTimer); hostRoom(); }
    watchHidden();
  } else if (NET.role !== 'client' || newHost || back) askToJoin();
}
function askToJoin() {
  clearTimeout(NET.joinTimer);
  if (NET.role === 'host') { NET.guests = new Map(); NET.myPid = G.localId; G.net = 'client'; G.mode = 'client'; } // somebody else runs the match now
  if (NET.role !== 'joining') { NET.role = 'joining'; NET.status = 'Joining an arena...'; IU_NET.tries = 0; }
  const ask = () => {
    if (NET.role !== 'joining' || !IU_NET.on) return;
    if (!NET.paused) {
      if (++IU_NET.tries > 12) { netLost('The arena did not answer. Press PLAY ONLINE to try again.'); return; }
      netSendHost({ t: 'join', v: NET_VER, prof: myProf() });
    }
    NET.joinTimer = setTimeout(ask, 1000);
  };
  ask();
}
// the host left and IU picked this player: go on with the arena exactly as it was on screen
function takeOverArena() {
  clearTimeout(NET.joinTimer);
  const now = performance.now(), idOf = {}, oldMobs = G.mobs;
  for (const id in IU_NET.ids) idOf[IU_NET.ids[id]] = id;
  NET.role = 'host'; NET.room = NET.myId; NET.busy = false; NET.status = ''; NET.laggy = false;
  NET.guests = new Map(); NET.events = []; NET.acc = {}; NET.hist = []; NET.snapSeq = Math.max(0, NET.lastSnap) + 100;
  G.net = 'host'; G.mode = 'ffa'; G.objs = []; G.countdown = 0; G.luckyT = rand(1, 3); G.ffaT = 1;
  const gone = [];
  G.players = G.players.filter(p => {
    if (p.isBot || p.i === NET.myPid || IU_NET.members.has(idOf[p.i])) return true;
    gone.push(p); return false;
  });
  for (const p of G.players) {
    delete p.tx; delete p.ty;
    Object.assign(p, { dash: null, grapple: null, slam: false, channel: 0, effects: {}, lives: 1, maxLives: 0, lastHitBy: null });
    if (p.dead) p.respawnT = 2;
    if (p.i === NET.myPid) p.ctrl = NET.localCtrl;
    else if (p.isBot) p.ctrl = new BotCtrl(1 + randi(0, 1));
    else { p.ctrl = new RemoteCtrl(); NET.guests.set(idOf[p.i], { id: idOf[p.i], pid: p.i, ctrl: p.ctrl, lastRx: now, ping: 0 }); }
  }
  G.mobs = [];
  for (const m of oldMobs) { const o = m.ownerCol && G.players.find(p => p.color === m.ownerCol); const n = spawnMob(m.kind, m.x, m.y, o || null); n.hp = m.hp; n.t = 10; if (o) { n.owner = o; n.ownerCol = o.color; } }
  // blocks that are missing right now still grow back
  world.regen = [];
  for (let i = 0; i < world.base.length; i++) if (world.base[i] && !world.tiles[i]) world.regen.push({ tx: i % COLS, ty: Math.floor(i / COLS), t: world.base[i], time: rand(8, 28) });
  NET.nextPid = Math.max(...G.players.map(p => p.i), ...gone.map(p => p.i)) + 1;
  G.localId = NET.myPid; G.localIdx = G.players.findIndex(p => p.i === NET.myPid);
  for (const p of gone) feedMsg(p.name + ' left the arena', '#bbbbbb');
  NET.forceTiles = true; balanceBots();
}
function onIuOffline() {
  if (NET.paused) return;
  NET.paused = true; NET.laggy = true; // IU reconnects by itself and then sends 'room' again
  if (G.state === 'online') NET.status = 'Connection lost. Reconnecting...';
  clearTimeout(NET.searchTimer); clearTimeout(IU_NET.offTimer);
  IU_NET.offTimer = setTimeout(() => netLost('Connection lost. Press PLAY ONLINE to try again.'), 30000);
}
// a browser stops the game in a hidden tab: hand the arena to somebody who is still playing
function watchHidden() {
  clearTimeout(IU_NET.hideTimer);
  if (!document.hidden || NET.role !== 'host' || IU_NET.members.size < 2) return;
  IU_NET.hideTimer = setTimeout(() => {
    if (!document.hidden || NET.role !== 'host' || IU_NET.members.size < 2) return;
    netLost('You left the arena while the game was hidden.'); IU_NET.comeBack = true;
  }, 2500);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) watchHidden();
  else { clearTimeout(IU_NET.hideTimer); if (IU_NET.comeBack && G.state === 'online') netQuickPlay(); IU_NET.comeBack = false; }
});

// ---------------- messages ----------------
const FROM_GUEST = ['join', 'in', 'bye', 'pong'], FROM_HOST = ['welcome', 'full', 'snap', 'ping'];
function onIuMessage(ev) {
  if (!ev || NET.paused || ev.from === NET.myId) return;
  let m = ev.data;
  if (m && m.t === 'part') m = joinParts(ev.from, m);
  if (!m || typeof m !== 'object') return;
  if (NET.role === 'host') { if (FROM_GUEST.includes(m.t)) { m.id = ev.from; hostMsg(m); } return; } // the sender is whoever IU says it is
  if (ev.from !== IU_NET.host || !FROM_HOST.includes(m.t)) return;
  if (m.t === 'snap') { if (!goodSnap(m)) return; if (m.ids) IU_NET.ids = m.ids; }
  if (m.t === 'welcome' && !(Number.isInteger(m.pid) && MAPS[m.map])) return;
  clientMsg(m);
  // the host stopped hearing from this player for a while and gave the place away: ask for a new one
  if (m.t === 'snap' && NET.role === 'client' && !m.p.some(p => p.i === NET.myPid)) askToJoin();
}
function goodSnap(s) {
  const text = (v, n) => typeof v === 'string' && v.length <= n;
  return Number.isFinite(s.q) && Array.isArray(s.p) && s.p.length <= 16 && Array.isArray(s.feed) && s.feed.length <= 6 && Array.isArray(s.lucky) && s.lucky.length <= 40
    && s.feed.every(f => Array.isArray(f) && text(f[0], 90)) && (!s.mobs || (Array.isArray(s.mobs) && s.mobs.length <= 1000)) && (!s.ev || (Array.isArray(s.ev) && s.ev.every(e => e && typeof e === 'object')))
    && s.p.every(p => p && Number.isInteger(p.i) && text(p.n, 16) && /^#[0-9a-f]{6}$/i.test(p.c) && Number.isFinite(p.x) && Number.isFinite(p.y)
      && [p.s, p.ef, p.stt, p.sq].every(Array.isArray) && p.s.length === 5);
}
// a snapshot too big for one message travels in numbered parts
function joinParts(from, m) {
  if (!(Number.isInteger(m.n) && m.n > 1 && m.n <= 20 && Number.isInteger(m.i) && m.i >= 0 && m.i < m.n && typeof m.s === 'string')) return null;
  let b = IU_NET.parts.get(from);
  if (!b || b.k !== m.k) { b = { k: m.k, got: new Array(m.n).fill(null) }; IU_NET.parts.set(from, b); }
  b.got[m.i] = m.s;
  if (b.got.some(x => x === null)) return null;
  IU_NET.parts.delete(from);
  try { return JSON.parse(b.got.join('')); } catch (e) { return null; }
}
function iuSend(fn) { if (!IU_NET.on || NET.paused) return; try { fn(iuRooms()); } catch (e) { } }
function sendGuest(g, m) { iuSend(iu => iu.sendTo(g.id, m)); }
function linkRefuse(id, m) { iuSend(iu => iu.sendTo(id, m)); }
function netSendHost(m) { iuSend(iu => iu.sendTo(IU_NET.host, m)); }
function linkPing(m) { if (NET.guests.size) iuSend(iu => iu.send(m)); }
function linkGap() { return IU_NET.gap; }
function linkSnap(s) {
  if (s.tl) { s.ids = { [NET.myId]: G.localId }; for (const g of NET.guests.values()) s.ids[g.id] = g.pid; }
  const json = JSON.stringify(s);
  IU_NET.gap = Math.max(1, json.length / 4096) / 15; // 15 snapshots a second, fewer when they are big
  if (json.length <= IU_SEND_MAX) { iuSend(iu => iu.send(s)); return; }
  const k = ++IU_NET.partId, n = Math.ceil(json.length / IU_PART);
  for (let i = 0; i < n; i++) iuSend(iu => iu.send({ t: 'part', k, i, n, s: json.slice(i * IU_PART, (i + 1) * IU_PART) }));
}

// IU fills the rooms, so there is no arena list to publish, compare or merge
function linkHostOpen() { }
function linkWelcome() { }
function linkFull() { netLost('That arena is full. Press PLAY ONLINE to try again.'); }
function advertise() { }
function mergeArenas() { return false; }
function onlineSummary() { return null; }
