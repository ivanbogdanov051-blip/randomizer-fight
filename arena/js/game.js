'use strict';
// ============================================================
//  GAME: flow, lucky blocks, camera, HUD, menus, main loop
// ============================================================
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let VS = 1, VX = 0, VY = 0;
function viewSize() {
  const vv = window.visualViewport;
  return [Math.round((vv && vv.width) || window.innerWidth || 1280), Math.round((vv && vv.height) || window.innerHeight || 720)];
}
function resize() {
  const [cw, ch] = viewSize();
  const dpr = Math.min(Q.dpr[Q.lvl], window.devicePixelRatio || 1);
  if (canvas.style) { canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px'; }
  canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
  VS = Math.min(canvas.width / W, canvas.height / H);
  VX = (canvas.width - W * VS) / 2; VY = (canvas.height - H * VS) / 2;
  // the game fills the whole screen: logical space just extends past 0..W / 0..H
  VL = -VX / VS; VR = W + VX / VS; VT = -VY / VS; VB = H + VY / VS;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
if (window.visualViewport && window.visualViewport.addEventListener) window.visualViewport.addEventListener('resize', resize);
resize();

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  const dpr = canvas.width / r.width;
  return { x: ((e.clientX - r.left) * dpr - VX) / VS, y: ((e.clientY - r.top) * dpr - VY) / VS };
}
canvas.addEventListener('mousemove', e => { const p = toLogical(e); if (Math.abs(p.x - mouse.x) + Math.abs(p.y - mouse.y) > 2 && G.state === 'play' && !(typeof TOUCH !== 'undefined' && TOUCH.on)) mouse.aim = true; mouse.x = p.x; mouse.y = p.y; mouse.moved = true; });
canvas.addEventListener('mousedown', e => { AudioSys.init(); const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; if (e.button === 0) { edges.Mouse0 = true; keys.Mouse0 = true; } if (e.button === 2) { edges.Mouse2 = true; } if (e.button === 1) { edges.Mouse1 = true; e.preventDefault(); } });
window.addEventListener('mouseup', e => { if (e.button === 0) keys.Mouse0 = false; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (e.deltaY < 0) edges.WheelUp = true; else edges.WheelDown = true; mouse.wheel += e.deltaY; }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());

const PCOL = ['#ff5a5f', '#3fa7ff'];
const settings = { map: -1, diff: 1, lives: 3 };

// ---------- lucky blocks ----------
function spawnLucky() {
  if (G.lucky.length >= 5 || !world.spots.length) return;
  for (let tries = 0; tries < 40; tries++) {
    const s = pick(world.spots);
    const tx = Math.floor(s.x / TILE), ty = Math.floor(s.y / TILE);
    if (tileAt(tx, ty) !== 0 || tileAt(tx, ty - 1) !== 0) continue;
    const u = tileAt(tx, ty + 1); if (!(isSolidT(u) || u === T.PLANK)) continue;
    if (G.players.some(p => !p.dead && dist(p.x, p.y, s.x, s.y) < 130)) continue;
    if (G.lucky.some(b => dist(b.x, b.y, s.x, s.y) < 140)) continue;
    const roll = Math.random();
    const rb = !G.lucky.some(b => b.rb) && roll < 0.15;
    const dia = !rb && !G.lucky.some(b => b.dia) && roll < 0.26;
    G.lucky.push({ x: s.x, y: s.y + 1, vy: 0, born: 0, bob: rand(TAU), opened: false, fullT: 0, dia, rb });
    luckySpawnFx(s.x, s.y, dia, rb);
    netEvent({ t: 'lspawn', x: s.x, y: s.y, d: dia ? 1 : 0, r: rb ? 1 : 0 });
    if ((dia || rb) && !G.demo) { G.feed.unshift({ text: rb ? 'A RAINBOW lucky block appeared!' : 'A DIAMOND lucky block appeared!', color: rb ? rbCol(G.time) : '#6af0ff', t: 3.5 }); if (G.feed.length > 4) G.feed.pop(); }
    return;
  }
}
function luckySpawnFx(x, y, dia, rb) {
  if (rb) { sfx('power'); sfx('lucky'); rbBurst(x, y, 30, [80, 360]); for (let i = 0; i < 3; i++) P({ type: 'ring', x, y, size: 10 + i * 14, grow: 140, lw: 5, life: 0.5 + i * 0.1, color: RB[i * 2], glow: true }); for (let i = 0; i < 14; i++) P({ type: 'dot', x: x + rand(-10, 10), y: y - rand(0, 320), vx: 0, vy: 320, life: 0.4, size: 3, color: pick(RB), glow: true }); return; }
  const c = dia ? '#6af0ff' : '#ffe27a';
  P({ type: 'flash', x, y, size: dia ? 150 : 90, life: 0.4, color: dia ? '#6af0ff' : '#ffd24a', glow: true });
  burst(x, y, dia ? 26 : 14, { type: 'star', speed: [60, dia ? 320 : 200], color: [c, '#ffffff'], glow: true });
  for (let i = 0; i < 12; i++) P({ type: 'dot', x: x + rand(-10, 10), y: y - rand(0, 300), vx: 0, vy: 300, life: 0.4, size: 3, color: c, glow: true });
  if (dia) { sfx('power'); for (let i = 0; i < 2; i++) P({ type: 'ring', x, y, size: 10 + i * 16, grow: 120, lw: 5, life: 0.5 + i * 0.1, color: '#6af0ff', glow: true }); }
}
function updateLucky(dt) {
  if (!G.demo || true) {
    G.luckyT -= dt;
    if (G.luckyT <= 0) { G.luckyT = rand(3.2, 6); spawnLucky(); }
  }
  for (let i = G.lucky.length - 1; i >= 0; i--) {
    const b = G.lucky[i];
    b.born = Math.min(1, b.born + dt * 2.2); b.bob += dt * 3; b.fullT -= dt;
    // gravity if support destroyed
    const gy = groundBelow(b.x, b.y + 14, 4000);
    if (gy === null || b.y + 15 < gy - 0.5) { b.vy += GRAV * dt; b.y += b.vy * dt; if (gy !== null && b.y + 15 > gy) { b.y = gy - 15; b.vy = 0; } }
    if (b.y > WORLD_H + 100) { G.lucky.splice(i, 1); continue; }
    if (Math.random() < dt * (b.rb ? 14 : b.dia ? 9 : 3)) P({ type: 'star', x: b.x + rand(-22, 22), y: b.y + rand(-22, 22), vx: 0, vy: -20, life: 0.6, size: rand(2, 4), color: b.rb ? pick(RB) : b.dia ? pick(['#bff8ff', '#6af0ff', '#ffffff', '#e0b0ff']) : '#fff3b0', glow: true });
    if (b.born < 0.6) continue;
    for (const p of G.players) {
      if (p.dead) continue;
      if (Math.abs(p.x - b.x) < p.r + 15 && Math.abs(p.y - b.y) < p.r + 15) {
        if (p.freeSlot() >= 0) { openLucky(b, p); G.lucky.splice(i, 1); break; }
        else if (b.fullT <= 0) { b.fullT = 1.2; floatText(b.x, b.y - 30, 'SLOTS FULL!', '#ff8a8a', 16); sfx('empty'); }
      }
    }
  }
}
function openLucky(b, p) {
  if (typeof tryLuckyEvent === 'function' && tryLuckyEvent(b, p)) return;
  const def = b.rb ? pick(ITEM_LIST.filter(d => d.rarity === 'M')) : b.dia ? randomDiamondItem() : randomItem();
  p.give(def, true, b.dia); p.stats.lucky++;
  toast(p, def.id, (b.rb ? 'MYTHIC ' : b.dia ? 'DIAMOND ' : '') + def.name, b.rb ? '#ff6af0' : b.dia ? '#6af0ff' : RARITY[def.rarity].color);
  luckyFx(b.x, b.y, def, b.dia, b.rb);
  netEvent({ t: 'lucky', i: p.i, id: def.id, x: Math.round(b.x), y: Math.round(b.y), d: b.dia ? 1 : 0, r: b.rb ? 1 : 0 });
  if (b.rb) { G.feed.unshift({ text: p.name + ' got the MYTHIC ' + def.name + '!', color: '#ff6af0', t: 4.5 }); if (G.feed.length > 4) G.feed.pop(); }
  else if (b.dia) { G.feed.unshift({ text: p.name + ' cracked a DIAMOND block: ' + def.name + '!', color: '#6af0ff', t: 4 }); if (G.feed.length > 4) G.feed.pop(); }
  else if (def.rarity === 'L') { G.feed.unshift({ text: `${p.name} found a LEGENDARY ${def.name}!`, color: '#ffc23a', t: 4 }); if (G.feed.length > 4) G.feed.pop(); }
}
function luckyFx(x, y, def, dia, rb) {
  const b = { x, y };
  sfx('lucky');
  if (rb) {
    sfx('power'); sfx('nuke'); shake(16); G.flash = 0.45; G.flashColor = '#ffe8ff'; G.hitstop = 0.08;
    for (let i = 0; i < 6; i++) P({ type: 'ring', x, y, size: 10 + i * 12, grow: 220, lw: 7, life: 0.6 + i * 0.08, color: RB[i], glow: true, important: true });
    rbBurst(x, y, 60, [150, 700]);
    burst(x, y, 24, { type: 'square', speed: [150, 450], life: [0.6, 1.2], size: [6, 11], color: RB, grav: 1000, bvy: -200 });
    floatText(x, y - 60, 'MYTHIC!', '#ff6af0', 40);
  }
  if (dia) {
    sfx('shield'); shake(8); G.flash = 0.3; G.flashColor = '#bff8ff';
    burst(x, y, 14, { type: 'square', speed: [150, 420], life: [0.6, 1.1], size: [6, 11], color: ['#bff8ff', '#6af0ff', '#2ab8e8', '#ffffff'], grav: 1200, bvy: -200 });
    for (let i = 0; i < 3; i++) P({ type: 'ring', x, y, size: 10 + i * 20, grow: 170, lw: 6, life: 0.6 + i * 0.1, color: '#6af0ff', glow: true });
    burst(x, y, 24, { type: 'star', speed: [100, 420], life: [0.5, 1], size: [3, 7], color: ['#6af0ff', '#ffffff', '#e0b0ff'], glow: true });
  }
  const rc = RARITY[def.rarity].color;
  burst(b.x, b.y, 6, { type: 'square', speed: [150, 350], life: [0.6, 1], size: [8, 12], color: ['#ffd24a', '#e8a21a'], grav: 1200, bvy: -200 });
  burst(b.x, b.y, 30, { type: 'square', speed: [100, 420], life: [0.6, 1.3], size: [3, 6], color: ['#ff4a6a', '#4ad8ff', '#ffe14a', '#7aff6a', '#c86bff', '#ffffff'], grav: 600, drag: 1.5 });
  burst(b.x, b.y, 16, { type: 'star', speed: [80, 300], life: [0.4, 0.8], size: [3, 7], color: [rc, '#ffffff'], glow: true });
  P({ type: 'ring', x: b.x, y: b.y, size: 10, grow: 70, lw: 6, life: 0.4, color: rc, glow: true });
  P({ type: 'flash', x: b.x, y: b.y, size: 120, life: 0.3, color: rc, glow: true });
  if (def.rarity === 'L') {
    shake(10); G.flash = 0.35; G.flashColor = '#ffe27a';
    for (let i = 0; i < 3; i++) P({ type: 'ring', x: b.x, y: b.y, size: 10 + i * 20, grow: 160, lw: 6, life: 0.6 + i * 0.1, color: '#ffc23a', glow: true });
  } else if (def.rarity === 'E') shake(4);
}
function drawDiamondBlock(ctx, b) {
  const s = Math.max(0.01, easeOutBack(b.born)) * 32;
  const x = b.x, y = b.y + Math.sin(b.bob) * 3 - 3;
  glow(ctx, x, y, s * 2.4, '#6af0ff', 0.5 + 0.2 * Math.sin(b.bob * 2));
  glow(ctx, x, y, s * 1.2, '#ffffff', 0.25);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(b.bob * 0.7) * 0.06);
  const h = s / 2;
  const gr = ctx.createLinearGradient(-h, -h, h, h);
  gr.addColorStop(0, '#e8fdff'); gr.addColorStop(0.35, '#7ae8ff'); gr.addColorStop(0.7, '#2aa8e0'); gr.addColorStop(1, '#1a5ab0');
  ctx.fillStyle = gr; roundRect(ctx, -h, -h, s, s, 5); ctx.fill();
  // crystal facets + moving shine
  ctx.save(); roundRect(ctx, -h, -h, s, s, 5); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(-h, -h); ctx.lineTo(0, -h); ctx.lineTo(-h, 0); ctx.fill();
  ctx.fillStyle = 'rgba(10,40,120,0.25)'; ctx.beginPath(); ctx.moveTo(h, h); ctx.lineTo(0, h); ctx.lineTo(h, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.moveTo(h, -h); ctx.lineTo(h, 0); ctx.lineTo(0, -h); ctx.fill();
  const sw = ((G.time * 1.1 + b.bob * 0.1) % 2.2) * 2 - 1.2;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.moveTo(sw * s - 6, -h); ctx.lineTo(sw * s + 4, -h); ctx.lineTo(sw * s - 10, h); ctx.lineTo(sw * s - 20, h); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#0e3a7a'; roundRect(ctx, -h, -h, s, s, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; roundRect(ctx, -h + 4, -h + 4, s - 8, s - 8, 3); ctx.stroke();
  // cut gem in the middle
  const g = s * 0.32;
  ctx.beginPath(); ctx.moveTo(-g, -g * 0.3); ctx.lineTo(-g * 0.55, -g * 0.85); ctx.lineTo(g * 0.55, -g * 0.85); ctx.lineTo(g, -g * 0.3); ctx.lineTo(0, g * 1.05); ctx.closePath();
  const gg = ctx.createLinearGradient(0, -g, 0, g); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.5, '#c8f8ff'); gg.addColorStop(1, '#5ad0ff');
  ctx.fillStyle = gg; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#0e3a7a'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-g, -g * 0.3); ctx.lineTo(g, -g * 0.3); ctx.moveTo(-g * 0.3, -g * 0.3); ctx.lineTo(0, g * 1.05); ctx.lineTo(g * 0.3, -g * 0.3);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(14,58,122,0.6)'; ctx.stroke();
  const tw = Math.max(0, Math.sin(G.time * 3 + b.bob));
  if (tw > 0.6) { ctx.globalAlpha = (tw - 0.6) * 2.5; drawIcon(ctx, 'sparkle', h - 3, -h + 3, 14); ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawRainbowBlock(ctx, b) {
  const s = Math.max(0.01, easeOutBack(b.born)) * 34;
  const x = b.x, y = b.y + Math.sin(b.bob) * 4 - 4, t = G.time;
  glow(ctx, x, y, s * 2.8, rbCol(t * 0.4), 0.55);
  glow(ctx, x, y, s * 1.8, rbCol(t * 0.4 + 0.5), 0.4);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(b.bob * 0.7) * 0.08);
  const h = s / 2;
  const gr = ctx.createLinearGradient(-h, -h, h, h);
  for (let i = 0; i < RB.length; i++) gr.addColorStop(i / (RB.length - 1), RB[(i + Math.floor(t * 6)) % RB.length]);
  ctx.fillStyle = gr; roundRect(ctx, -h, -h, s, s, 6); ctx.fill();
  ctx.save(); roundRect(ctx, -h, -h, s, s, 6); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(-h, -h); ctx.lineTo(h, -h); ctx.lineTo(-h, 0); ctx.fill();
  const sw = ((t * 1.3 + b.bob * 0.1) % 2.2) * 2 - 1.2;
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(sw * s - 6, -h); ctx.lineTo(sw * s + 6, -h); ctx.lineTo(sw * s - 10, h); ctx.lineTo(sw * s - 22, h); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; roundRect(ctx, -h, -h, s, s, 6); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(40,10,60,0.6)'; roundRect(ctx, -h - 1.5, -h - 1.5, s + 3, s + 3, 7); ctx.stroke();
  ctx.rotate(t * 1.5); starPath(ctx, 0, 0, s * 0.34, s * 0.15, 5); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(60,20,90,0.7)'; ctx.stroke();
  ctx.restore();
}
function drawLucky(ctx, b) {
  if (b.rb) return drawRainbowBlock(ctx, b);
  if (b.dia) return drawDiamondBlock(ctx, b);
  const s = Math.max(0.01, easeOutBack(b.born)) * 30;
  const x = b.x, y = b.y + Math.sin(b.bob) * 3 - 3;
  glow(ctx, x, y, s * 1.8, '#ffc23a', 0.4 + 0.15 * Math.sin(b.bob * 2));
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(b.bob * 0.7) * 0.06);
  const h = s / 2;
  const gr = ctx.createLinearGradient(-h, -h, h, h);
  gr.addColorStop(0, '#fff09a'); gr.addColorStop(0.5, '#ffc93a'); gr.addColorStop(1, '#d88a10');
  ctx.fillStyle = gr; roundRect(ctx, -h, -h, s, s, 5); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#7a4a05'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; roundRect(ctx, -h + 4, -h + 4, s - 8, s - 8, 3); ctx.stroke();
  // shine sweep
  ctx.save(); roundRect(ctx, -h, -h, s, s, 5); ctx.clip();
  const sw = ((G.time * 0.8 + b.bob * 0.1) % 2.2) * 2 - 1.2;
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.moveTo(sw * s - 6, -h); ctx.lineTo(sw * s + 4, -h); ctx.lineTo(sw * s - 10, h); ctx.lineTo(sw * s - 20, h); ctx.fill();
  ctx.restore();
  ctx.font = F(s * 0.72); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = '#8a4a00'; ctx.strokeText('?', 0, 2); ctx.fillStyle = '#ffffff'; ctx.fillText('?', 0, 2);
  ctx.fillStyle = '#a86a10'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => { ctx.beginPath(); ctx.arc(a * (h - 4), c * (h - 4), 1.6, 0, TAU); ctx.fill(); });
  ctx.restore();
}

// ---------- match setup ----------
function resetWorldState() {
  G.objs = []; G.lucky = []; G.feed = []; G.mobs = []; parts.length = 0;
  G.shake = 0; G.hitstop = 0; G.flash = 0; G.slowmo = 1; G.tsFx = 0; G.overT = 0; G.winner = null;
  G.time = 0; G.matchTime = 0; G.luckyT = 1.2;
}
function startMatch(mode, mapIdx) {
  G.demo = false; G.mode = mode;
  G.net = mode === 'ffa' ? 'host' : mode === 'client' ? 'client' : null;
  G.ffa = mode === 'ffa' || mode === 'client';
  G.localIdx = 0; G.localId = 0;
  const mi = mapIdx !== undefined ? mapIdx : (settings.map < 0 || G.ffa) ? randi(0, MAPS.length - 1) : settings.map;
  G.mapIdx = mi;
  loadMap(mi); resetWorldState();
  if (G.ffa) {
    NET.events = []; NET.acc = {}; NET.localCtrl = new HumanCtrl('solo');
    G.players = [];
    if (mode === 'ffa') {
      const me = addPlayer({ name: PROFILE.name || 'PLAYER', color: PROFILE.color, hat: PROFILE.hat, pat: PROFILE.pat, ctrl: NET.localCtrl });
      G.localId = me.i;
      for (let k = 0; k < FILL_TO; k++) balanceBots();
      for (const p of G.players) p.give(randomItem(), true);
    } else G.localId = NET.myPid;
    G.cam.x = WORLD_W / 2; G.cam.y = WORLD_H / 2; G.cam.z = 0.8;
    G.countdown = 0; G.lastCount = 0; G.matchTime = 1;
    G.state = 'play'; UI.sel = 0;
    return;
  }
  const lives = settings.lives;
  NET.events = []; NET.acc = {};
  if (mode === 'bot') {
    G.players = [
      new Player(0, { name: 'PLAYER', color: PCOL[0], ctrl: new HumanCtrl('solo'), lives }),
      new Player(1, { name: 'BOT', color: PCOL[1], ctrl: new BotCtrl(settings.diff), bot: true, lives }),
    ];
  } else {
    G.players = [
      new Player(0, { name: 'PLAYER 1', color: PCOL[0], ctrl: new HumanCtrl('p1'), lives }),
      new Player(1, { name: 'PLAYER 2', color: PCOL[1], ctrl: new HumanCtrl('p2'), lives }),
    ];
  }
  // custom looks: you are player 1 (or player 2 when you joined an online game)
  const me = G.players[G.localIdx], other = G.players[1 - G.localIdx];
  applyLook(me, PROFILE);
  if (other) { other.color = rivalColor(me.color); if (mode === 'pvp') { other.name = 'PLAYER 2'; if (me.name === 'PLAYER') me.name = 'PLAYER 1'; } }
  if (mode !== 'client') for (const p of G.players) p.give(randomItem(), true);
  G.cam.x = WORLD_W / 2; G.cam.y = WORLD_H / 2; G.cam.z = 0.7;
  G.countdown = 3.3; G.lastCount = 4;
  G.state = 'play';
  UI.sel = 0;
}
function startDemo() {
  G.demo = true; G.mode = 'demo'; G.net = null; G.ffa = false; G.localIdx = 0; G.localId = 0;
  loadMap(randi(0, MAPS.length - 1)); resetWorldState();
  G.players = [
    new Player(0, { name: 'RED', color: PCOL[0], ctrl: new BotCtrl(2), bot: true, lives: 99 }),
    new Player(1, { name: 'BLUE', color: PCOL[1], ctrl: new BotCtrl(2), bot: true, lives: 99 }),
  ];
  for (const p of G.players) { p.give(randomItem(), true); p.give(randomItem(), true); }
  G.countdown = 0; G.demoT = 40;
}

// ---------- simulation step ----------
function stepGame(dt, ev) {
  if (G.net === 'client') { clientStep(dt, ev); return; }
  if (G.net === 'host') hostNetTick(dt);
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  G.time += dt;
  if (G.countdown > 0) {
    G.countdown -= dt;
    const c = Math.ceil(G.countdown);
    if (c !== G.lastCount && c >= 1 && c <= 3) { G.lastCount = c; sfx('count'); }
    if (G.countdown <= 0) sfx('fight');
  } else G.matchTime += dt;
  const frozen = G.countdown > 0 || G.overT > 0 && false;
  for (const p of G.players) p.inp = frozen ? {} : p.ctrl.read(p, ev, dt);
  for (const p of G.players) p.update(dt);
  for (let i = 0; i < G.objs.length; i++) { const o = G.objs[i]; if (!o.dead && o.update(dt) === false) o.dead = true; }
  G.objs = G.objs.filter(o => !o.dead);
  if (typeof updateMobs === 'function') updateMobs(dt);
  if (G.countdown <= 0) updateLucky(dt);
  updateWorld(dt);
  updateParts(dt);
  spawnAmbient(dt);
  for (const f of G.feed) f.t -= dt;
  G.feed = G.feed.filter(f => f.t > 0);
  G.flash = Math.max(0, G.flash - dt * 2.5);
  G.tsFx = Math.max(0, G.tsFx - dt * 1.5);
  G.shake = Math.max(0, G.shake - dt * 45) * Math.pow(0.02, dt);
  updateCam(dt);
  // win check
  if (G.ffa) { G.ffaT = (G.ffaT || 0) - dt; if (G.ffaT <= 0) { G.ffaT = 3; balanceBots(); } }
  if (!G.demo && !G.ffa && (G.state === 'play' || G.state === 'pause') && G.overT <= 0) {
    const out = G.players.filter(p => p.lives <= 0 && p.dead);
    if (out.length) {
      const alive = G.players.filter(p => p.lives > 0);
      G.winner = alive.length ? alive[0] : null;
      G.overT = 2.2; G.slowmo = 0.3;
    }
  }
  if (G.overT > 0) {
    G.overT -= dt / Math.max(0.3, G.slowmo);
    if (G.overT <= 1.2) G.slowmo = Math.min(1, G.slowmo + dt * 2);
    if (G.overT <= 0) { G.state = 'over'; G.slowmo = 1; UI.sel = 0; sfx('win'); G.confetti = 4; }
  }
  if (G.demo) {
    for (const p of G.players) if (p.lives < 90) p.lives = 99;
    G.demoT -= dt;
    if (G.demoT <= 0) startDemo();
  }
}
function updateCam(dt) {
  let ps = G.players.filter(p => !p.dead);
  if (G.ffa) { const me = G.players[G.localIdx]; if (me && !me.dead) ps = ps.filter(p => p === me || dist(p.x, p.y, me.x, me.y) < 520); else if (me) ps = []; if (me && !ps.length) ps = [{ x: me.tx !== undefined ? me.tx : me.x, y: me.ty !== undefined ? me.ty : me.y }]; }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  const pts = ps.length ? ps.map(p => [p.x, p.y]) : [[WORLD_W / 2, WORLD_H / 2]];
  for (const [x, y] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  minX = Math.max(minX, -100); maxX = Math.min(maxX, WORLD_W + 100); minY = Math.max(minY, -150); maxY = Math.min(maxY, WORLD_H + 60);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  let z = Math.min((VR - VL) / (maxX - minX + 620), (VB - VT) / (maxY - minY + 420));
  // phones: zoom in a little so players and items are bigger
  z = IS_TOUCH ? clamp(z * 1.2, 0.68, 1.35) : clamp(z, 0.6, 1.15);
  const k = 1 - Math.exp(-3.2 * dt);
  G.cam.z = lerp(G.cam.z, z, k);
  const vw = (VR - VL) / G.cam.z, vh = (VB - VT) / G.cam.z;
  let tx = cx, ty = cy;
  const xmin = vw / 2 - 160, xmax = WORLD_W + 160 - vw / 2;
  tx = xmin > xmax ? WORLD_W / 2 : clamp(tx, xmin, xmax);
  const ymin = vh / 2 - 260, ymax = WORLD_H + 80 - vh / 2;
  ty = ymin > ymax ? WORLD_H / 2 : clamp(ty, ymin, ymax);
  G.cam.x = lerp(G.cam.x, tx, k * 1.4); G.cam.y = lerp(G.cam.y, ty, k * 1.4);
}

// ---------- rendering ----------
let vignette = null;
function getVignette() {
  if (vignette) return vignette;
  const [c, g] = makeCanvas(W, H);
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.0);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  vignette = c; return c;
}
function worldToScreen(x, y) { return [(x - G.cam.x) * G.cam.z + W / 2, (y - G.cam.y) * G.cam.z + H / 2]; }
function drawWorld() {
  const cam = G.cam;
  drawBackground(ctx);
  ctx.save();
  const sx = (Math.random() - 0.5) * G.shake * 1.6, sy = (Math.random() - 0.5) * G.shake * 1.6;
  ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  drawWorldFog(ctx);
  if (world.dirty) renderTiles();
  // tile drop shadow, then tiles
  ctx.globalAlpha = 0.28; ctx.drawImage(world.shadow, 7, 9); ctx.globalAlpha = 1;
  ctx.drawImage(world.canvas, 0, 0);
  for (const o of G.objs) if (o.layer === 0 && o.draw) o.draw(ctx);
  if (typeof drawMobs === 'function') drawMobs(ctx);
  for (const b of G.lucky) drawLucky(ctx, b);
  for (const p of G.players) p.draw(ctx);
  for (const o of G.objs) if (o.layer !== 0 && o.draw) o.draw(ctx);
  drawParts(ctx, false);
  drawParts(ctx, true);
  ctx.restore();
  // screen effects
  if (G.players.some(p => hasEff(p, 'timestop'))) { ctx.fillStyle = 'rgba(110,90,170,0.18)'; ctx.fillRect(VL, VT, VR - VL, VB - VT); }
  if (G.tsFx > 0) { ctx.fillStyle = `rgba(200,180,255,${G.tsFx * 0.35})`; ctx.fillRect(VL, VT, VR - VL, VB - VT); }
  ctx.drawImage(getVignette(), VL, VT, VR - VL, VB - VT);
  for (const p of G.players) {
    if (!p.isBot && !p.dead && p.hp < 30 && !G.demo && (!G.net || p === G.players[G.localIdx])) {
      const a = (0.2 + Math.sin(G.time * 8) * 0.1) * (1 - p.hp / 30);
      const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95);
      gr.addColorStop(0, 'rgba(255,0,0,0)'); gr.addColorStop(1, `rgba(255,0,0,${a})`);
      ctx.fillStyle = gr; ctx.fillRect(VL, VT, VR - VL, VB - VT);
      break;
    }
  }
  if (G.flash > 0) { ctx.fillStyle = rgba(G.flashColor, Math.min(0.85, G.flash)); ctx.fillRect(VL, VT, VR - VL, VB - VT); }
}

// ---------- HUD ----------
function drawAvatar(x, y, r, col, dead) {
  const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r);
  gr.addColorStop(0, shade(col, 0.45)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, -0.35));
  ctx.fillStyle = dead ? '#555' : gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = shade(col, -0.6); ctx.stroke();
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.36, ey = y - r * 0.1;
    if (dead) { ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - 3, ey - 3); ctx.lineTo(ex + 3, ey + 3); ctx.moveTo(ex + 3, ey - 3); ctx.lineTo(ex - 3, ey + 3); ctx.stroke(); continue; }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.22, r * 0.28, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1a2a'; ctx.beginPath(); ctx.arc(ex + r * 0.05, ey, r * 0.12, 0, TAU); ctx.fill();
  }
}
function drawCard(p, x0, y0) {
  const cw = 372, chh = 122;
  ctx.save();
  ctx.fillStyle = 'rgba(10,12,30,0.74)'; roundRect(ctx, x0, y0, cw, chh, 16); ctx.fill();
  ctx.strokeStyle = rgba(p.color, 0.9); ctx.lineWidth = 2.5; ctx.stroke();
  const hl = ctx.createLinearGradient(0, y0, 0, y0 + 40); hl.addColorStop(0, 'rgba(255,255,255,0.10)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl; roundRect(ctx, x0, y0, cw, 40, 16); ctx.fill();
  drawAvatar(x0 + 34, y0 + 34, 22, p.color, p.dead);
  ctx.font = F(20); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = p.color;
  ctx.fillText(p.name, x0 + 64, y0 + 20);
  if (G.net && p === G.players[G.localIdx]) { ctx.fillStyle = p.color; roundRect(ctx, x0 + 372 - 58, y0 + 10, 46, 20, 8); ctx.fill(); ctx.font = F(13); ctx.fillStyle = '#1a1030'; ctx.textAlign = 'center'; ctx.fillText('YOU', x0 + 372 - 35, y0 + 21); ctx.textAlign = 'left'; ctx.font = F(20); }
  // lives
  const nw = ctx.measureText(p.name).width;
  if (G.ffa) { ctx.font = F(16); ctx.fillStyle = '#ffd24a'; ctx.textAlign = 'left'; ctx.fillText('KOs ' + p.stats.kos + '   ·   deaths ' + p.stats.deaths, x0 + 76 + nw, y0 + 21); }
  else if (p.lives <= 6) for (let i = 0; i < Math.max(p.maxLives, p.lives); i++) drawIcon(ctx, i < p.lives ? 'heart' : 'heartEmpty', x0 + 80 + nw + i * 19, y0 + 20, 17);
  else { drawIcon(ctx, 'heart', x0 + 80 + nw, y0 + 20, 17); ctx.font = F(16); ctx.fillStyle = '#fff'; ctx.fillText('×' + p.lives, x0 + 92 + nw, y0 + 21); }
  ctx.globalAlpha = 1;
  // hp bar
  const bx = x0 + 64, by = y0 + 34, bw = 292, bh = 16;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; roundRect(ctx, bx, by, bw, bh, 8); ctx.fill();
  const hp = Math.max(0, p.dead ? 0 : p.hp) / 100, lag = Math.max(0, p.dead ? 0 : p.hpLag) / 100;
  if (lag > hp) { ctx.fillStyle = '#ffffff'; roundRect(ctx, bx, by, bw * lag, bh, 8); ctx.fill(); }
  const hc = hp > 0.6 ? '#4ae86a' : hp > 0.3 ? '#ffd23a' : '#ff4a4a';
  if (hp > 0) {
    const g2 = ctx.createLinearGradient(0, by, 0, by + bh); g2.addColorStop(0, shade(hc, 0.35)); g2.addColorStop(1, shade(hc, -0.2));
    ctx.fillStyle = g2; roundRect(ctx, bx, by, Math.max(bh, bw * hp), bh, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; roundRect(ctx, bx + 4, by + 2, Math.max(0, bw * hp - 8), 4, 2); ctx.fill();
  }
  ctx.font = F(13); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3;
  const ht = p.dead ? (p.lives > 0 ? 'RESPAWNING...' : 'ELIMINATED') : Math.ceil(p.hp) + ' / 100';
  ctx.strokeText(ht, bx + bw / 2, by + bh / 2 + 1); ctx.fillText(ht, bx + bw / 2, by + bh / 2 + 1);
  // slots
  for (let i = 0; i < 5; i++) {
    const s = p.slots[i], sel = i === p.sel;
    const sx = x0 + 12 + i * 70, sy = y0 + 60, sz = 52;
    const pop = p.slotPop ? p.slotPop[i] : 0;
    const lift = sel ? 3 + (p.selT > 0 ? p.selT * 12 : 0) : 0;
    ctx.save(); ctx.translate(sx + sz / 2, sy + sz / 2 - lift); ctx.scale(1 + pop * 0.25, 1 + pop * 0.25);
    ctx.fillStyle = sel ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, -sz / 2, -sz / 2, sz, sz, 10); ctx.fill();
    if (s) {
      const rc = RARITY[s.def.rarity].color;
      ctx.fillStyle = rgba(rc, 0.18); roundRect(ctx, -sz / 2, -sz / 2, sz, sz, 10); ctx.fill();
      ctx.fillStyle = rc; ctx.fillRect(-sz / 2 + 8, sz / 2 - 4, sz - 16, 2.5);
      if (s.def.rarity === 'M') {
        ctx.strokeStyle = rbCol(G.time * 0.7 + i * 0.13); ctx.lineWidth = 3; roundRect(ctx, -sz / 2 + 1.5, -sz / 2 + 1.5, sz - 3, sz - 3, 9); ctx.stroke();
      }
      if (s.def.alt) {
        drawSpecialBadge(ctx, -sz / 2 + 10, sz / 2 - 11, 10, s.altCd > 0 ? clamp(1 - s.altCd / s.def.alt.cd, 0, 1) : 1);
      }
      if (s.diamond) {
        ctx.fillStyle = 'rgba(106,240,255,0.16)'; roundRect(ctx, -sz / 2, -sz / 2, sz, sz, 10); ctx.fill();
        ctx.strokeStyle = 'rgba(106,240,255,' + (0.6 + Math.sin(G.time * 4 + i) * 0.3) + ')'; ctx.lineWidth = 2; roundRect(ctx, -sz / 2 + 1.5, -sz / 2 + 1.5, sz - 3, sz - 3, 9); ctx.stroke();
        ctx.save(); ctx.translate(sz / 2 - 7, -sz / 2 + 7); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#bff8ff'; ctx.fillRect(-4, -4, 8, 8); ctx.strokeStyle = '#0e3a7a'; ctx.lineWidth = 1.5; ctx.strokeRect(-4, -4, 8, 8); ctx.restore();
      }
      ctx.globalAlpha = (s.data && s.data.out) ? 0.35 : 1;
      drawIcon(ctx, s.def.id, 0, -1, 38);
      ctx.globalAlpha = 1;
      if (s.cd > 0 && s.def.cd > 0.2) {
        const k = clamp(s.cd / s.def.cd, 0, 1);
        ctx.save(); roundRect(ctx, -sz / 2, -sz / 2, sz, sz, 10); ctx.clip();
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 40, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      if (s.uses !== Infinity) {
        ctx.font = F(13); ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
        ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText('×' + s.uses, sz / 2 - 3, sz / 2 - 6); ctx.fillStyle = '#fff'; ctx.fillText('×' + s.uses, sz / 2 - 3, sz / 2 - 6);
      }
      if (s.def.id === 'charger' || s.def.id === 'jetpack') {
        const v = s.def.id === 'charger' ? s.data.energy / 100 : s.data.fuel;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-sz / 2 + 5, -sz / 2 + 4, sz - 10, 4);
        ctx.fillStyle = s.def.id === 'charger' ? (v >= 0.35 ? '#3ae0ff' : '#5a7a8a') : '#ffa23a';
        ctx.fillRect(-sz / 2 + 5, -sz / 2 + 4, (sz - 10) * Math.max(0, v), 4);
      }
    }
    if (sel) {
      ctx.strokeStyle = p.color; ctx.lineWidth = 3; roundRect(ctx, -sz / 2, -sz / 2, sz, sz, 10); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.lineWidth = 8; ctx.stroke(); ctx.globalAlpha = 1;
    } else { ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5; roundRect(ctx, -sz / 2, -sz / 2, sz, sz, 10); ctx.stroke(); }
    ctx.font = F(11); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = 'rgba(255,255,255,0.45)';
    if (p.ctrl instanceof HumanCtrl && p.ctrl.map.slots.length) ctx.fillText('' + (i + 1), -sz / 2 + 4, -sz / 2 + 3);
    ctx.restore();
  }
  ctx.restore();
  // selected item label
  if (p.sel2 >= 0 && p.slots[p.sel2]) {
    const sx = x0 + 12 + p.sel2 * 70, sy = y0 + 60;
    ctx.save(); ctx.strokeStyle = '#4ae0ff'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); roundRect(ctx, sx - 2, sy - 2, 56, 56, 11); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#4ae0ff'; ctx.beginPath(); ctx.arc(sx + 50, sy + 2, 9, 0, TAU); ctx.fill();
    ctx.font = F(12); ctx.fillStyle = '#0a1a2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('2', sx + 50, sy + 3);
    ctx.restore();
  }
  const it = p.item();
  let ly = y0 + chh + 16;
  ctx.font = F(15); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  let label, col;
  if (it) { label = it.def.name + (it.uses !== Infinity ? `  ·  ${it.uses} left` : '  ·  ∞'); col = RARITY[it.def.rarity].color; if (it.def.alt) label += it.altCd > 0 ? `  ·  ★ ${it.altCd.toFixed(1)}s` : `  ·  ★ ${it.def.alt.name} READY` + (it.uses !== Infinity ? ' (2 uses)' : ''); }
  else { label = 'Fists  ·  punch!'; col = '#bbbbbb'; }
  drawIcon(ctx, it ? it.def.id : 'fist', x0 + 20, ly, 20);
  ctx.font = F(15); ctx.textAlign = 'left'; ctx.strokeText(label, x0 + 34, ly); ctx.fillStyle = col; ctx.fillText(label, x0 + 34, ly);
  const off = p.sel2 >= 0 ? p.slots[p.sel2] : null;
  if (off) {
    const ox = x0 + 44 + ctx.measureText(label).width, ol = '2nd: ' + off.def.name + (off.uses !== Infinity ? ' ×' + off.uses : '');
    drawIcon(ctx, off.def.id, ox + 8, ly, 18); ctx.font = F(14); ctx.strokeText(ol, ox + 20, ly); ctx.fillStyle = '#4ae0ff'; ctx.fillText(ol, ox + 20, ly);
  }
  // effects
  let ex = x0 + 10; const ey = ly + 16;
  const effs = Object.keys(p.effects);
  if (p.invuln > 0 && !p.dead) effs.unshift('invuln');
  for (const n of effs) {
    const d = EFFECTS[n], e = n === 'invuln' ? { t: p.invuln, max: 2.2 } : p.effects[n];
    if (!d || !e) continue;
    const w = 62;
    ctx.fillStyle = d.bad ? 'rgba(90,10,20,0.78)' : 'rgba(10,60,40,0.78)'; roundRect(ctx, ex, ey, w, 26, 8); ctx.fill();
    ctx.strokeStyle = d.bad ? '#ff5a6a' : '#5aff9a'; ctx.lineWidth = 1.5; ctx.stroke();
    const k = clamp(e.t / e.max, 0, 1);
    ctx.fillStyle = rgba(d.color, 0.35); roundRect(ctx, ex + 2, ey + 22, (w - 4) * k, 2.5, 1); ctx.fill();
    drawIcon(ctx, d.icon, ex + 14, ey + 12, 18); ctx.fillStyle = '#fff';
    ctx.font = F(13); ctx.textAlign = 'left'; ctx.fillText(e.t.toFixed(1) + 's', ex + 26, ey + 13);
    ex += w + 5;
    if (ex > x0 + 372 - w) break;
  }
}
function drawCrosshair() {
  const aiming = G.state === 'play' && mouse.aim && G.mode !== 'pvp';
  if (canvas.style) canvas.style.cursor = aiming ? 'none' : 'default';
  if (!aiming) return;
  const me = G.players[G.localIdx || 0];
  const col = me ? me.color : '#ffffff';
  ctx.save(); ctx.translate(mouse.x, mouse.y);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.stroke();
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(a * 6, b * 6); ctx.lineTo(a * 17, b * 17); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, TAU); ctx.fill();
  ctx.restore();
}
function hudX(i) { return i ? VR - 14 - 372 : VL + 14; }
function drawHUD() {
  if (!G.players.length) return;
  if (G.ffa) { const me = G.players[G.localIdx]; if (me) drawCard(me, hudX(0), VT + 12); drawScoreboard(); }
  else {
    drawCard(G.players[0], hudX(0), VT + 12);
    if (G.players[1]) drawCard(G.players[1], hudX(1), VT + 12);
  }
  // center: timer
  const t = G.matchTime || 0;
  const mm = Math.floor(t / 60), ss = Math.floor(t % 60);
  ctx.fillStyle = 'rgba(10,12,30,0.7)'; roundRect(ctx, W / 2 - 70, 12, 140, 56, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = F(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.fillText(`${mm}:${ss < 10 ? '0' : ''}${ss}`, W / 2, 34);
  ctx.font = F(11); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText(world.map.name.toUpperCase(), W / 2, 56);
  // lucky block count
  ctx.font = F(13); ctx.fillStyle = '#ffd24a';
  ctx.fillText(`? × ${G.lucky.length}`, W / 2, 82);
  if (G.net) { ctx.font = F(12); ctx.fillStyle = NET.ping < 120 ? '#7aff8a' : '#ffb04a'; ctx.fillText(NET.laggy ? 'ONLINE  ·  connection hiccup...' : G.net === 'host' ? 'ONLINE  ·  YOUR ARENA' : 'ONLINE  ' + (NET.ping ? NET.ping + ' ms' : '') + (NET.direct ? '  ·  direct' : '  ·  relay'), W / 2, 98); }
  // feed
  let fy = 106;
  for (const f of G.feed) {
    ctx.globalAlpha = Math.min(1, f.t);
    ctx.font = F(17); const tw = ctx.measureText(f.text).width;
    ctx.fillStyle = 'rgba(10,12,30,0.7)'; roundRect(ctx, W / 2 - tw / 2 - 12, fy - 14, tw + 24, 28, 10); ctx.fill();
    ctx.fillStyle = f.color; ctx.fillText(f.text, W / 2, fy + 1);
    fy += 34;
  }
  ctx.globalAlpha = 1;
  // offscreen indicators
  for (const p of G.players) {
    if (p.dead) continue;
    const [sx, sy] = worldToScreen(p.x, p.y);
    const m = 30;
    if (sx > -p.r && sx < W + p.r && sy > -p.r && sy < H + p.r) continue;
    const cx = clamp(sx, m + 10, W - m - 10), cy = clamp(sy, m + 160, H - m - 10);
    const a = Math.atan2(sy - cy, sx - cx);
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(10,12,30,0.8)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
    ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.rotate(a); ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(24, -9); ctx.lineTo(24, 9); ctx.fill();
    ctx.restore();
    drawAvatar(cx, cy, 15, p.color, false);
    ctx.font = F(12); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(Math.round(dist(sx, sy, cx, cy) / G.cam.z / 10) + 'm', cx, cy + 34);
  }
  // countdown
  if (G.countdown > 0) {
    const c = Math.ceil(G.countdown);
    const fr = 1 - (G.countdown - Math.floor(G.countdown));
    const txt = c > 3 ? 'READY?' : '' + c;
    const sc = c > 3 ? 1 : 1.6 - easeOut(Math.min(1, fr * 3)) * 0.6;
    bigText(txt, W / 2, H / 2, 110 * sc, '#ffffff', 1 - Math.max(0, fr - 0.8) * 4);
  } else if (G.matchTime < 0.9 && !G.demo) {
    const k = G.matchTime / 0.9;
    bigText('FIGHT!', W / 2, H / 2, 130 * (1 + k * 0.4), '#ffd24a', 1 - k);
  }
}
function drawScoreboard() {
  const rows = G.players.slice().sort((a, b) => b.stats.kos - a.stats.kos || a.stats.deaths - b.stats.deaths);
  const x0 = VR - 14 - 300, y0 = VT + 12, rh = 26, h = 40 + rows.length * rh;
  ctx.save();
  ctx.fillStyle = 'rgba(10,12,30,0.74)'; roundRect(ctx, x0, y0, 300, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = F(15); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd24a';
  ctx.fillText('ARENA  ' + G.players.filter(p => !p.isBot).length + '/' + MAX_PLAYERS, x0 + 14, y0 + 20);
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = F(12); ctx.fillText('KOs   deaths', x0 + 286, y0 + 20);
  rows.forEach((p, k) => {
    const y = y0 + 40 + k * rh + rh / 2 - 4, me = p === G.players[G.localIdx];
    if (me) { ctx.fillStyle = rgba(p.color, 0.22); roundRect(ctx, x0 + 6, y - rh / 2 + 2, 288, rh - 2, 8); ctx.fill(); }
    drawAvatar(x0 + 22, y, 9, p.color, p.dead);
    ctx.font = F(15); ctx.textAlign = 'left'; ctx.fillStyle = me ? '#ffffff' : p.isBot ? '#a8a8c0' : p.color;
    let nm = p.name; while (ctx.measureText(nm).width > 150 && nm.length > 3) nm = nm.slice(0, -1);
    ctx.fillText(nm, x0 + 38, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.fillText('' + p.stats.kos, x0 + 228, y); ctx.fillStyle = '#c8c8d8'; ctx.fillText('' + p.stats.deaths, x0 + 280, y);
  });
  ctx.restore();
}
function bigText(t, x, y, size, col, a = 1) {
  ctx.save(); ctx.globalAlpha = Math.max(0, a);
  ctx.font = F(size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size / 7; ctx.strokeStyle = '#120a2a'; ctx.strokeText(t, x, y + size * 0.04);
  ctx.fillStyle = col; ctx.fillText(t, x, y);
  ctx.restore();
}

// ---------- UI (immediate mode) ----------
const UI = { sel: 0, count: 0, ev: {}, scroll: 0 };
function uiBegin(ev) {
  UI.ev = ev;
  const n = UI.lastCount || 1;
  if (ev.ArrowDown || ev.KeyS) { UI.sel = (UI.sel + 1) % n; sfx('select'); }
  if (ev.ArrowUp || ev.KeyW) { UI.sel = (UI.sel - 1 + n) % n; sfx('select'); }
  UI.count = 0;
}
function uiEnd() { UI.lastCount = UI.count; mouse.moved = false; }
function button(x, y, w, h, label, o = {}) {
  const idx = UI.count++;
  const hov = mouse.x > x && mouse.x < x + w && mouse.y > y && mouse.y < y + h;
  if (hov && mouse.moved) UI.sel = idx;
  const sel = UI.sel === idx;
  const ev = UI.ev;
  const res = { click: false, left: false, right: false };
  if (sel && (ev.Enter || ev.Space || ev.NumpadEnter)) res.click = true;
  if (hov && ev.Mouse0) {
    res.click = true;
    if (o.option) { if (mouse.x < x + 60) { res.left = true; res.click = false; } else if (mouse.x > x + w - 60) { res.right = true; res.click = false; } else { res.right = true; res.click = false; } }
  }
  if (sel && o.option) { if (ev.ArrowLeft || ev.KeyA) res.left = true; if (ev.ArrowRight || ev.KeyD) res.right = true; }
  if (res.click || res.left || res.right) sfx('click');
  // draw
  const pulse = sel ? Math.sin(G.time * 6) * 0.5 + 0.5 : 0;
  ctx.save();
  const sc = sel ? 1.04 : 1;
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2);
  const col = o.color || '#ffd24a';
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (sel) { g.addColorStop(0, shade(col, 0.2)); g.addColorStop(1, shade(col, -0.25)); }
  else { g.addColorStop(0, 'rgba(30,32,64,0.88)'); g.addColorStop(1, 'rgba(14,16,40,0.88)'); }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, 0, 5, w, h, 14); ctx.fill();
  ctx.fillStyle = g; roundRect(ctx, 0, 0, w, h, 14); ctx.fill();
  ctx.strokeStyle = sel ? '#ffffff' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = sel ? 3 : 2; ctx.stroke();
  if (sel) { ctx.save(); ctx.globalAlpha = 0.22 + pulse * 0.12; ctx.lineWidth = 10; ctx.stroke(); ctx.globalAlpha *= 0.5; ctx.lineWidth = 18; ctx.stroke(); ctx.restore(); }
  ctx.font = F(o.size || 22); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = sel ? '#1a1030' : '#ffffff';
  const isz = Math.min(34, h * 0.72);
  const tw = ctx.measureText(label).width;
  const tx = o.icon ? w / 2 + isz * 0.4 : w / 2;
  ctx.fillText(label, tx, h / 2 + 1);
  if (o.icon) drawIcon(ctx, o.icon, tx - tw / 2 - isz * 0.7, h / 2, isz);
  if (o.option) {
    const tri = (cx, d) => { ctx.beginPath(); ctx.moveTo(cx + d * 7, h / 2); ctx.lineTo(cx - d * 6, h / 2 - 8); ctx.lineTo(cx - d * 6, h / 2 + 8); ctx.closePath(); ctx.fill(); };
    tri(24, -1); tri(w - 24, 1);
  }
  ctx.restore();
  return res;
}
function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(10,12,32,0.86)'; roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2; ctx.stroke();
}
function drawTitle(y) {
  const t = 'RANDOMIZER FIGHT';
  ctx.save();
  ctx.font = F(76); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let total = ctx.measureText(t).width, x = W / 2 - total / 2;
  const cols = ['#ff5a5f', '#ffa23a', '#ffd24a', '#7aff6a', '#4ad8ff', '#c86bff'];
  for (let i = 0; i < t.length; i++) {
    const ch = t[i], w = ctx.measureText(ch).width;
    const yy = y + Math.sin(G.time * 3 + i * 0.4) * 6;
    ctx.save(); ctx.translate(x + w / 2, yy); ctx.rotate(Math.sin(G.time * 2 + i) * 0.04);
    ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#120a2a'; ctx.strokeText(ch, 0, 4);
    ctx.fillStyle = cols[i % cols.length]; ctx.fillText(ch, 0, 0);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -40, w, 28); ctx.clip(); ctx.fillText(ch, 0, 0); ctx.restore();
    ctx.restore();
    x += w;
  }
  ctx.restore();
  // lucky block mascot
  drawLucky(ctx, { x: W / 2 - total / 2 - 50, y: y + 4, born: 1, bob: G.time * 2 });
  drawLucky(ctx, { x: W / 2 + total / 2 + 50, y: y + 4, born: 1, bob: G.time * 2 + 2 });
}

const START_BTN = { x: W / 2 - 220, y: 186, w: 440, h: 42 }; // VS BOT, the first button of the menu
function openOnline() { G.state = 'online'; UI.sel = 0; if (!NET.role) { NET.status = ''; NET.hint = ''; netQuickPlay(); } }
function screenMenu(ev) {
  ctx.fillStyle = 'rgba(8,6,24,0.45)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  if (typeof drawInstallHelp === 'function' && APP.help) { drawInstallHelp(ev); return; }
  drawTitle(92);
  ctx.font = F(20); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`Grab lucky blocks  •  ${ITEM_LIST.length} wild items  •  5 slots  •  Knock them into the void!`, W / 2, 158);
  uiBegin(ev);
  const { x: bx, w: bw, h: bh } = START_BTN; let y = START_BTN.y; const gap = 48;
  if (button(bx, y, bw, bh, 'VS BOT', { color: '#ffd24a', size: 26, icon: 'swords' }).click) startMatch('bot'); y += gap;
  if (button(bx, y, bw, bh, 'VS PLAYER  (same keyboard)', { color: '#7affd4', icon: 'people' }).click) startMatch('pvp'); y += gap;
  if (button(bx, y, bw, bh, 'PLAY ONLINE', { color: '#4aa8ff', icon: 'globe' }).click) openOnline(); y += gap;
  const mapName = settings.map < 0 ? 'Random' : MAPS[settings.map].name;
  let r = button(bx, y, bw, bh, 'MAP:  ' + mapName, { option: true, color: '#4ad8ff' }); y += gap;
  if (r.left) settings.map = settings.map <= -1 ? MAPS.length - 1 : settings.map - 1;
  if (r.right) settings.map = settings.map >= MAPS.length - 1 ? -1 : settings.map + 1;
  r = button(bx, y, bw, bh, 'BOT:  ' + BOT_DIFF[settings.diff].name, { option: true, color: '#ff8a5a' }); y += gap;
  if (r.left) settings.diff = (settings.diff + BOT_DIFF.length - 1) % BOT_DIFF.length;
  if (r.right) settings.diff = (settings.diff + 1) % BOT_DIFF.length;
  r = button(bx, y, bw, bh, 'LIVES:  ' + settings.lives, { option: true, color: '#ff7ab8' }); y += gap;
  if (r.left) settings.lives = Math.max(1, settings.lives - 1);
  if (r.right) settings.lives = Math.min(9, settings.lives + 1);
  if (button(bx, y, bw, bh, 'CUSTOMIZE', { color: '#ff7ab8', icon: 'sparkle' }).click) { G.state = 'custom'; UI.sel = 1; } y += gap;
  if (button(bx, y, bw / 2 - 5, bh, 'ITEM BOOK', { color: '#c86bff', icon: 'book', size: 20 }).click) { G.state = 'book'; UI.sel = 0; UI.scroll = 0; }
  if (button(bx + bw / 2 + 5, y, bw / 2 - 5, bh, 'CONTROLS', { color: '#7aff6a', icon: 'gamepad', size: 20 }).click) { G.state = 'controls'; UI.sel = 0; } y += gap;
  const inst = typeof canInstall === 'function' && canInstall();
  const sw = inst ? bw / 2 - 5 : bw;
  if (button(bx, y, sw, bh, AudioSys.muted ? 'SOUND: OFF' : 'SOUND: ON', { color: '#cccccc', size: 20, icon: AudioSys.muted ? 'soundOff' : 'soundOn' }).click) { AudioSys.muted = !AudioSys.muted; AudioSys.init(); }
  if (inst && button(bx + sw + 10, y, sw, bh, 'GET THE APP', { color: '#ffd24a', size: 20, icon: 'gamepad' }).click) installApp();
  uiEnd();
  ctx.font = F(14); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.textAlign = 'center';
  ctx.fillText(IS_TOUCH ? 'Tap a button to select  •  Tap the left / right side of an option to change it' : 'Arrow keys / mouse to navigate  •  Enter to select  •  Left / Right to change options', W / 2, H - 14);
}
function wrapText(text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
function screenBook(ev) {
  ctx.fillStyle = 'rgba(8,6,24,0.82)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  bigText('ITEM BOOK', W / 2, 46, 52, '#ffd24a');
  // rarity legend
  ctx.font = F(16); ctx.textAlign = 'center';
  let lx = W / 2 - 400;
  for (const k of ['C', 'R', 'E', 'L', 'M']) {
    const n = ITEM_LIST.filter(d => d.rarity === k).length;
    ctx.fillStyle = RARITY[k].color; ctx.fillText(`${RARITY[k].name} (${n})`, lx, 92); lx += 200;
  }
  ctx.font = F(14); ctx.fillStyle = '#6af0ff'; ctx.fillText('RAINBOW blocks always give a MYTHIC item  •  DIAMOND blocks: no commons, more epics & legendaries, DOUBLE uses', W / 2, 110);
  let bookTip = null;
  const cols = 4, cw = 292, chh = 92, gx = 12, gy = 12;
  const x0 = (W - (cols * cw + (cols - 1) * gx)) / 2, top = 124, bottom = H - 70;
  const rows = Math.ceil(ITEM_LIST.length / cols);
  const maxScroll = Math.max(0, rows * (chh + gy) - (bottom - top));
  if (ev.WheelDown || ev.ArrowDown || ev.KeyS) UI.scroll += ev.WheelDown ? 120 : 104;
  if (ev.WheelUp || ev.ArrowUp || ev.KeyW) UI.scroll -= ev.WheelUp ? 120 : 104;
  if (keys.ArrowDown || keys.KeyS) UI.scroll += 6; if (keys.ArrowUp || keys.KeyW) UI.scroll -= 6;
  UI.scroll = clamp(UI.scroll, 0, maxScroll);
  UI.scrollV = lerp(UI.scrollV || 0, UI.scroll, 0.25);
  ctx.save(); ctx.beginPath(); ctx.rect(0, top - 4, W, bottom - top + 8); ctx.clip();
  ITEM_LIST.forEach((d, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const x = x0 + c * (cw + gx), y = top + r * (chh + gy) - UI.scrollV;
    if (y > bottom || y + chh < top - 10) return;
    const rc = RARITY[d.rarity].color;
    const hov = mouse.x > x && mouse.x < x + cw && mouse.y > y && mouse.y < y + chh && mouse.y > top && mouse.y < bottom;
    ctx.fillStyle = hov ? 'rgba(40,40,80,0.95)' : 'rgba(20,22,50,0.92)'; roundRect(ctx, x, y, cw, chh, 12); ctx.fill();
    ctx.strokeStyle = rgba(rc, hov ? 1 : 0.55); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = rgba(rc, 0.14); roundRect(ctx, x + 8, y + 8, 52, 52, 10); ctx.fill();
    drawIcon(ctx, d.id, x + 34, y + 34 + (hov ? Math.sin(G.time * 8) * 2 : 0), 44); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = F(10); ctx.fillStyle = rc; ctx.fillText(RARITY[d.rarity].name, x + 34, y + 75);
    ctx.textAlign = 'left'; ctx.font = F(17); ctx.fillStyle = rc; ctx.fillText(d.name, x + 70, y + 18);
    ctx.font = F(11); ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(d.uses === Infinity ? 'Unlimited uses' : d.uses === 1 ? 'Single use' : `${d.uses} uses`, x + 70, y + 36);
    if (d.alt) { const uw = ctx.measureText(d.uses === Infinity ? 'Unlimited uses' : d.uses === 1 ? 'Single use' : `${d.uses} uses`).width; ctx.fillStyle = '#ffd24a'; ctx.fillText('  ★ SPECIAL: ' + d.alt.name, x + 70 + uw, y + 36); ctx.fillStyle = 'rgba(255,255,255,0.55)'; }
    if (d.alt && hov) bookTip = { d, x, y: y + chh };
    ctx.font = '12px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#dfe4f0';
    wrapText(d.desc, x + 70, y + 54, cw - 80, 15);
  });
  ctx.restore();
  if (bookTip) {
    const { d, x } = bookTip, ty = Math.min(bookTip.y + 4, H - 80);
    ctx.fillStyle = 'rgba(40,28,6,0.96)'; roundRect(ctx, x, ty, cw, 62, 10); ctx.fill(); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = F(14); ctx.fillStyle = '#ffd24a'; ctx.textAlign = 'left'; ctx.fillText('★ ' + d.alt.name + '  (' + d.alt.cd + 's cooldown' + (d.uses !== Infinity ? ', costs 2 uses' : '') + ')', x + 10, ty + 18);
    ctx.font = '12px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#fff6d8'; wrapText(d.alt.desc, x + 10, ty + 36, cw - 20, 14);
  }
  // scrollbar
  if (maxScroll > 0) {
    const sh = (bottom - top) * (bottom - top) / (rows * (chh + gy));
    const sy = top + (UI.scrollV / maxScroll) * (bottom - top - sh);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, W - 18, top, 6, bottom - top, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; roundRect(ctx, W - 18, sy, 6, sh, 3); ctx.fill();
  }
  uiBegin({ Enter: ev.Enter, Mouse0: ev.Mouse0, Space: ev.Space });
  UI.sel = 0;
  if (button(W / 2 - 110, H - 58, 220, 44, 'BACK', { color: '#ffd24a' }).click) { G.state = 'menu'; UI.sel = 6; }
  uiEnd();
}
function keyCap(x, y, label, w) {
  ctx.font = F(14); w = w || Math.max(30, ctx.measureText(label).width + 16);
  ctx.fillStyle = '#e8ecf8'; roundRect(ctx, x, y - 13, w, 26, 6); ctx.fill();
  ctx.fillStyle = '#9aa0b8'; ctx.fillRect(x + 2, y + 9, w - 4, 3);
  ctx.fillStyle = '#1a1a30'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + w / 2, y);
  return w;
}
function controlRows(x, y, rows) {
  for (const [what, ks] of rows) {
    ctx.font = F(17); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(what, x, y);
    let kx = x + 150;
    for (const k of ks) { kx += keyCap(kx, y, k) + 6; if (kx > x + 520) break; }
    y += 34;
  }
}
function screenControls(ev) {
  ctx.fillStyle = 'rgba(8,6,24,0.8)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  bigText('CONTROLS', W / 2, 48, 52, '#7aff6a');
  panel(40, 86, 580, 312); panel(660, 86, 580, 312);
  ctx.font = F(22); ctx.textAlign = 'left'; ctx.fillStyle = PCOL[0]; ctx.fillText('VS BOT  (solo)', 62, 114);
  ctx.fillStyle = PCOL[0]; ctx.fillText('VS PLAYER: Player 1', 682, 114);
  controlRows(62, 150, [['Move', ['A', 'D', '←', '→']], ['Jump', ['W', 'SPACE', '↑']], ['Drop / fast fall', ['S', '↓']], ['Use item', ['F', 'J', 'CLICK']], ['Use 2nd hand', ['H', 'L', 'R-CLICK']], ['★ Special', ['G', 'K', 'M-CLICK']], ['Switch slot', ['Q', 'E', 'WHEEL']], ['2nd hand item', ['C', 'SHIFT+1-5']], ['Throw away item', ['R', 'X']]]);
  controlRows(682, 150, [['Move', ['A', 'D']], ['Jump', ['W']], ['Drop / fast fall', ['S']], ['Use item', ['F']], ['Use 2nd hand', ['H']], ['★ Special', ['G', 'S+F']], ['Switch slot', ['Q', 'E']], ['2nd hand item', ['T', 'SHIFT+1-5']], ['Throw away item', ['R']]]);
  panel(660, 410, 580, 236);
  ctx.font = F(22); ctx.textAlign = 'left'; ctx.fillStyle = PCOL[1]; ctx.fillText('VS PLAYER: Player 2', 682, 436);
  controlRows(682, 470, [['Move', ['←', '→']], ['Jump', ['↑']], ['Drop / fast fall', ['↓']], ['Use item', ['ENTER', '/', 'NUM0']], ['Use 2nd hand', [';', 'NUM6']], ['★ Special', ['R-SHIFT', 'NUM5']], ['Switch slot', [',', '.', 'NUM1', 'NUM2']], ['2nd hand item', [']', 'NUM9']], ['Throw away item', ['\'', 'NUM3']]]);
  panel(40, 410, 580, 236);
  ctx.font = F(22); ctx.fillStyle = '#ffd24a'; ctx.textAlign = 'left'; ctx.fillText('HOW TO PLAY', 62, 436);
  ctx.font = '15px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#e8ecf8';
  const tips = [
    '• Touch the golden ? LUCKY BLOCKS to get random items (5 slots max, throw away junk).',
    '• TWO HANDS: your next item is in your 2nd hand - use it with right-click / H (no switching!).',
    '• Knock your opponent off the map or drain their HP to take a life.',
    '• The lower your HP, the further you fly when hit!',
    '• Strong items have a ★ SPECIAL move: Down + Use (or G / middle-click). Follows your aim, costs 2 uses.',
    '• Move the mouse to AIM (computer). On phones drag USE to aim.',
    '• Explosions break EVERY kind of block (map blocks grow back).',
    '• ESC = pause    M = mute',
  ];
  tips.forEach((t, i) => ctx.fillText(t, 62, 470 + i * 23));
  uiBegin({ Enter: ev.Enter, Mouse0: ev.Mouse0, Space: ev.Space }); UI.sel = 0;
  if (button(W / 2 - 110, H - 66, 220, 44, 'BACK', { color: '#7aff6a' }).click) { G.state = 'menu'; UI.sel = 7; }
  uiEnd();
}
function screenPause(ev) {
  ctx.fillStyle = 'rgba(8,6,24,0.6)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  bigText('PAUSED', W / 2, 200, 80, '#ffffff');
  uiBegin(ev);
  const bx = W / 2 - 170, bw = 340;
  if (G.net) {
    ctx.font = F(18); ctx.textAlign = 'center'; ctx.fillStyle = '#ffd24a';
    ctx.fillText('The arena keeps going while this menu is open!', W / 2, 252);
    if (button(bx, 290, bw, 52, 'RESUME', { color: '#7aff6a' }).click) G.state = 'play';
    if (button(bx, 356, bw, 52, 'LEAVE ARENA', { color: '#ff8a5a' }).click) { netClose(); startDemo(); G.state = 'menu'; UI.sel = 0; }
    uiEnd(); return;
  }
  if (button(bx, 290, bw, 52, 'RESUME', { color: '#7aff6a' }).click) G.state = 'play';
  if (button(bx, 356, bw, 52, 'RESTART', { color: '#ffd24a' }).click) startMatch(G.mode);
  if (button(bx, 422, bw, 52, 'MAIN MENU', { color: '#ff8a5a' }).click) { G.state = 'menu'; UI.sel = 0; startDemo(); }
  uiEnd();
}
function screenOnline(ev) {
  ctx.fillStyle = 'rgba(8,6,24,0.8)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  bigText('ONLINE FREE-FOR-ALL', W / 2, 70, 56, '#4aa8ff');
  ctx.font = '17px Segoe UI, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#c8d0e8';
  ctx.fillText('Jump into an arena with anyone who is online. No codes - up to 8 players, bots fill empty spots.', W / 2, 122);
  ctx.fillText('Endless fight: respawn after every KO, but you LOSE ALL YOUR ITEMS when you die!', W / 2, 148);
  panel(W / 2 - 330, 180, 660, 250);
  const searching = netOnline() || NET.busy;
  drawIcon(ctx, 'globe', W / 2, 250, 90, searching ? G.time * 1.5 : 0);
  ctx.font = F(24); ctx.fillStyle = '#ffe9a0'; ctx.textAlign = 'center';
  const dots = searching ? '.'.repeat(1 + Math.floor(G.time * 2) % 3) : '';
  ctx.fillText((NET.status || 'Press PLAY ONLINE to find a game').replace(/\.\.\.$/, '') + (NET.status && NET.status.endsWith('...') ? dots : ''), W / 2, 340);
  if (NET.hint) { ctx.font = '15px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#c8d0e8'; ctx.fillText(NET.hint, W / 2, 372); }
  const o = netOnline() && NET.role !== 'client' ? onlineSummary() : null;
  if (o) { ctx.font = F(16); ctx.fillStyle = '#9ad8ff'; ctx.fillText(o.rooms ? o.rooms + ' open arena' + (o.rooms > 1 ? 's' : '') + ' · ' + o.players + ' player' + (o.players === 1 ? '' : 's') + ' online' : 'No open arenas yet - you will open one', W / 2, 404); }
  uiBegin(ev);
  if (button(W / 2 - 230, 456, 460, 62, searching ? 'CANCEL' : 'PLAY ONLINE', { color: searching ? '#ff8a8a' : '#7aff6a', icon: 'globe' }).click) {
    if (searching) { netClose(); NET.status = ''; NET.hint = ''; } else netQuickPlay();
  }
  if (button(W / 2 - 110, 600, 220, 48, 'BACK', { color: '#ffd24a' }).click) { netClose(); NET.status = ''; NET.hint = ''; G.state = 'menu'; UI.sel = 2; }
  uiEnd();
  ctx.font = '13px Segoe UI, Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.textAlign = 'center';
  ctx.fillText('Your name, color and hat come from CUSTOMIZE.' + NET_NOTE, W / 2, H - 14);
}
function screenOver(ev, dt) {
  ctx.fillStyle = 'rgba(8,6,24,0.62)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  if (G.confetti > 0) {
    G.confetti -= dt;
    if (Math.random() < 0.8) confettiPieces.push({ x: rand(W), y: -10, vx: rand(-60, 60), vy: rand(100, 260), r: rand(TAU), vr: rand(-8, 8), c: pick(['#ff4a6a', '#4ad8ff', '#ffe14a', '#7aff6a', '#c86bff', '#ffffff']), s: rand(6, 11) });
  }
  for (let i = confettiPieces.length - 1; i >= 0; i--) {
    const c = confettiPieces[i]; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; c.vx += Math.sin(G.time * 3 + i) * 10 * dt;
    if (c.y > H + 20) { confettiPieces.splice(i, 1); continue; }
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = c.c; ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2); ctx.restore();
  }
  const w = G.winner;
  const title = w ? `${w.name} WINS!` : 'DRAW!';
  const col = w ? w.color : '#ffffff';
  if (w) drawAvatar(W / 2, 110 + Math.sin(G.time * 4) * 6, 44, w.color, false);
  if (w) drawIcon(ctx, 'crown', W / 2, 56 + Math.sin(G.time * 4) * 6, 50);
  bigText(title, W / 2, 200, 78, col);
  panel(W / 2 - 330, 250, 660, 250);
  const rows = [['', 'name'], ['Damage dealt', 'dmg'], ['Damage taken', 'taken'], ['KOs', 'kos'], ['Lucky blocks opened', 'lucky'], ['Items used', 'used']];
  rows.forEach(([label, k], i) => {
    const y = 282 + i * 38;
    ctx.font = F(i ? 19 : 22); ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText(label, W / 2 - 300, y);
    G.players.forEach((p, j) => {
      ctx.textAlign = 'center'; ctx.fillStyle = p.color;
      const v = k === 'name' ? p.name : Math.round(p.stats[k]);
      ctx.fillText('' + v, W / 2 + 90 + j * 170, y);
    });
    if (i) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(W / 2 - 310, y + 18, 620, 1); }
  });
  uiBegin(ev);
  if (button(W / 2 - 230, 528, 220, 54, 'REMATCH', { color: '#7aff6a' }).click) startMatch(G.mode);
  if (button(W / 2 + 10, 528, 220, 54, 'MENU', { color: '#ffd24a' }).click) { G.state = 'menu'; UI.sel = 0; startDemo(); }
  uiEnd();
}
const confettiPieces = [];

// ---------- main loop ----------
let last = performance.now(), acc = 0, pending = {};
const perf = { t: 0, n: 0, bad: 0, good: 0 };
function autoQuality(rawDt) {
  if (!Q.auto || G.state === 'pause') return;
  perf.t += rawDt; perf.n++;
  if (perf.t < 2) return;
  const avg = perf.t / perf.n; perf.t = 0; perf.n = 0;
  if (avg > 0.028) { perf.bad++; perf.good = 0; } else if (avg < 0.0175) { perf.good++; perf.bad = 0; } else { perf.bad = 0; perf.good = 0; }
  if (perf.bad >= 2 && Q.lvl > 0) { Q.lvl--; perf.bad = 0; resize(); }
  else if (perf.good >= 5 && Q.lvl < 2) { Q.lvl++; perf.good = 0; resize(); }
}
function frame(now) {
  const rawDt = Math.max(0, (now - last) / 1000);
  let dt = Math.min(0.05, rawDt); last = now;
  if (rawDt < 0.5) autoQuality(rawDt);
  const fe = Object.assign({}, edges);
  for (const k in edges) delete edges[k];
  Object.assign(pending, fe);

  // global keys
  if (fe.KeyM) { AudioSys.muted = !AudioSys.muted; }
  if (fe.Escape) {
    if (G.state === 'play' && G.overT <= 0) { G.state = 'pause'; UI.sel = 0; }
    else if (G.state === 'pause') G.state = 'play';
    else if (G.state === 'book' || G.state === 'controls') { G.state = 'menu'; UI.sel = 0; }
    else if (G.state === 'custom') { saveProfile(); G.state = 'menu'; UI.sel = 0; }
    else if (G.state === 'online') { netClose(); NET.status = ''; G.state = 'menu'; UI.sel = 2; }
    else if (G.state === 'over' && !G.net) { G.state = 'menu'; startDemo(); }
  }

  const sim = G.state === 'play' || G.state === 'menu' || G.state === 'custom' || G.state === 'book' || G.state === 'controls' || G.state === 'over' || G.state === 'online' || (G.state === 'pause' && G.net);
  if (sim) {
    acc += dt * G.slowmo;
    let n = 0;
    while (acc >= DT && n < 10) { stepGame(DT, G.state === 'play' ? pending : {}); pending = {}; acc -= DT; n++; }
    if (n >= 10) acc = 0;
  } else pending = {};

  // render
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(VS, 0, 0, VS, VX, VY);
  ctx.save(); ctx.beginPath(); ctx.rect(VL, VT, VR - VL, VB - VT); ctx.clip();
  if (world.map) drawWorld();
  const menuEv = G.state === 'play' ? {} : fe;
  switch (G.state) {
    case 'play': drawHUD(); break;
    case 'pause': drawHUD(); screenPause(menuEv); break;
    case 'over': screenOver(menuEv, dt); break;
    case 'menu': screenMenu(menuEv); break;
    case 'book': screenBook(menuEv); break;
    case 'controls': screenControls(menuEv); break;
    case 'online': screenOnline(menuEv); break;
    case 'custom': screenCustom(menuEv); break;
  }
  if (typeof drawTouch === 'function') drawTouch();
  const playing = G.state === 'play' ? 'true' : 'false', root = document.documentElement;
  if (root.dataset.iuPlaying !== playing) root.dataset.iuPlaying = playing; // IU Arena counts play time from this
  drawCrosshair();
  ctx.restore();
  requestAnimationFrame(frame);
}
startDemo();
requestAnimationFrame(frame);
