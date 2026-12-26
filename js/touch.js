'use strict';
// ============================================================
//  TOUCH CONTROLS (phones / tablets)
//  In menus a tap acts like a mouse click; during a match an on-screen
//  joystick + buttons write virtual keys (TLeft, TJump, ...) into `keys`.
// ============================================================
const TOUCH = { on: false, pts: new Map(), stick: null };
const TBTN = [
  { id: 'TJump', label: 'JUMP', x: 1172, y: 612, r: 64, col: '#7aff6a' },
  { id: 'TUse', label: 'USE', x: 1030, y: 640, r: 54, col: '#ff8a5a' },
  { id: 'TNext', label: 'SWAP', x: 1188, y: 470, r: 38, col: '#4aa8ff' },
  { id: 'TDrop', label: 'DROP', x: 1066, y: 520, r: 30, col: '#bbbbbb' },
  { id: 'TOff', label: '2ND', x: 948, y: 548, r: 40, col: '#4ae0ff', off: true },
  { id: 'TAlt', label: '★', x: 900, y: 656, r: 44, col: '#ffd24a', special: true },
];
const TPAUSE = { x: 760, y: 40, r: 24 };
// buttons are laid out for a 1280x720 screen and pinned to the real right/bottom edges
const bpos = b => ({ x: VR - (W - b.x), y: VB - (H - b.y), r: b.r });
const ppos = () => ({ x: TPAUSE.x, y: VT + TPAUSE.y, r: TPAUSE.r });
for (const m of [KEYMAPS.solo, KEYMAPS.p1]) {
  m.left.push('TLeft'); m.right.push('TRight'); m.down.push('TDown'); m.jump.push('TJump');
  m.use.push('TUse'); m.next.push('TNext'); m.drop.push('TDrop'); (m.alt = m.alt || []).push('TAlt'); (m.off = m.off || []).push('TOff'); m.touch = true;
}
function touchSlotRects() {
  const x0 = hudX(!G.ffa && (G.localIdx || 0) === 1 && G.players.length > 1 ? 1 : 0) + 12;
  const out = []; for (let i = 0; i < 5; i++) out.push({ x: x0 + i * 70, y: VT + 72, w: 52, h: 52 }); return out;
}
function touchRole(p) {
  const pp = ppos(); if (dist(p.x, p.y, pp.x, pp.y) < pp.r + 14) return 'pause';
  for (const b of TBTN) { if (b.special && !touchHasSpecial()) continue; const q = bpos(b); if (dist(p.x, p.y, q.x, q.y) < q.r + 14) return b.id; }
  const rs = touchSlotRects();
  for (let i = 0; i < 5; i++) { const r = rs[i]; if (p.x > r.x - 6 && p.x < r.x + r.w + 6 && p.y > r.y - 6 && p.y < r.y + r.h + 6) return 'TSlot' + (i + 1); }
  if (p.x < (VL + VR) * 0.5 && p.y > VT + 150) return 'stick';
  return null;
}
function touchHasSpecial() { const me = G.players[G.localIdx || 0]; const it = me && me.item(); return !!(it && it.def.alt); }
function touchRecompute() {
  for (const k of ['TLeft', 'TRight', 'TDown', 'TJump', 'TUse', 'TNext', 'TDrop', 'TAlt', 'TOff']) keys[k] = false;
  for (const t of TOUCH.pts.values()) {
    if (t.role === 'stick') {
      const dx = t.x - t.sx, dy = t.y - t.sy;
      if (dx < -22) keys.TLeft = true; if (dx > 22) keys.TRight = true;
      if (dy > 46) keys.TDown = true;
      if (dy < -56 && !t.flicked) { t.flicked = true; edges.TJump = true; keys.TJump = true; }
      if (dy > -30) t.flicked = false;
      if (t.flicked) keys.TJump = true;
    } else if (t.role && t.role.startsWith('T') && !t.role.startsWith('TSlot')) keys[t.role] = true;
  }
}
function onTouch(e) {
  e.preventDefault();
  TOUCH.on = true; AudioSys.init();
  const playing = G.state === 'play';
  for (const ct of e.changedTouches) {
    const p = toLogical(ct);
    if (e.type === 'touchstart') {
      if (!playing) {
        mouse.x = p.x; mouse.y = p.y; mouse.moved = true; edges.Mouse0 = true;
        TOUCH.pts.set(ct.identifier, { role: 'menu', x: p.x, y: p.y, sx: p.x, sy: p.y, ly: p.y });
        // landscape + fullscreen on phones (where supported)
        const de = document.documentElement;
        if (!document.fullscreenElement && de.requestFullscreen && window.innerWidth < 1100) de.requestFullscreen().then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }).catch(() => { });
        continue;
      }
      const role = touchRole(p);
      TOUCH.pts.set(ct.identifier, { role, x: p.x, y: p.y, sx: p.x, sy: p.y });
      if (role === 'pause') edges.Escape = true;
      else if (role === 'TUse') { TOUCH.shot = null; } // USE fires when released (drag first to aim)
      else if (role && role.startsWith('T')) edges[role] = true;
    } else if (e.type === 'touchmove') {
      const t = TOUCH.pts.get(ct.identifier); if (!t) continue;
      t.x = p.x; t.y = p.y;
      if (t.role === 'menu') {
        mouse.x = p.x; mouse.y = p.y;
        if (G.state === 'book') { UI.scroll -= (p.y - t.ly) * 1.4; }
        t.ly = p.y;
      }
      if (t.role === 'stick') { const dx = t.x - t.sx, dy = t.y - t.sy, d = Math.hypot(dx, dy); if (d > 70) { t.sx = t.x - dx / d * 70; t.sy = t.y - dy / d * 70; } }
    } else {
      const t = TOUCH.pts.get(ct.identifier);
      if (t && t.role === 'TUse' && e.type === 'touchend') {
        const dx = t.x - t.sx, dy = t.y - t.sy;
        TOUCH.shot = Math.hypot(dx, dy) > 24 ? { a: Math.atan2(dy, dx), t: performance.now() } : null;
        edges.TUse = true;
      }
      TOUCH.pts.delete(ct.identifier);
    }
  }
  touchRecompute();
}
for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) canvas.addEventListener(ev, onTouch, { passive: false });

// the gold ★ SPECIAL button: shows the charge and the special's name
function drawSpecialButton(b0) {
  const me = G.players[G.localIdx || 0], it = me && me.item(); if (!it || !it.def.alt) return;
  const q = bpos(b0), down = keys[b0.id], cd = it.altCd > 0 ? it.altCd : 0, k = cd > 0 ? clamp(1 - cd / it.def.alt.cd, 0, 1) : 1;
  ctx.save(); ctx.globalAlpha = k >= 1 ? 0.95 : 0.75;
  drawSpecialBadge(ctx, q.x, q.y, q.r * (down ? 0.92 : 1), k, { secs: cd });
  ctx.globalAlpha = 0.95; ctx.font = F(14); ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  const nm = it.def.alt.name.toUpperCase(); ctx.strokeText(nm, q.x, q.y - q.r - 10); ctx.fillStyle = k >= 1 ? '#ffe680' : '#bbbbcc'; ctx.fillText(nm, q.x, q.y - q.r - 10);
  ctx.restore();
}
// aim on touch screens: dragging the USE button aims; otherwise pushing the joystick aims
function touchAim() {
  if (TOUCH.shot && performance.now() - TOUCH.shot.t < 400) return TOUCH.shot.a;
  for (const t of TOUCH.pts.values()) if (t.role === 'TUse') { const dx = t.x - t.sx, dy = t.y - t.sy; if (Math.hypot(dx, dy) > 24) return Math.atan2(dy, dx); }
  for (const t of TOUCH.pts.values()) if (t.role === 'stick') {
    const dx = t.x - t.sx, dy = t.y - t.sy;
    if (Math.hypot(dx, dy) > 34) return Math.abs(dy) < 22 ? (dx > 0 ? 0 : Math.PI) : Math.atan2(dy, dx);
  }
  return null;
}
function drawTouch() {
  placeNameInput();
  if (!TOUCH.on) return;
  if (window.innerHeight > window.innerWidth) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(VL, H / 2 - 60, VR - VL, 120);
    ctx.font = F(44); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd24a';
    ctx.fillText('Turn your phone sideways!', W / 2, H / 2); ctx.textBaseline = 'alphabetic';
  }
  if (G.state !== 'play') return;
  ctx.save();
  // pause
  const pp = ppos();
  ctx.globalAlpha = 0.7; ctx.fillStyle = 'rgba(20,20,40,0.6)'; ctx.beginPath(); ctx.arc(pp.x, pp.y, pp.r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(pp.x - 8, pp.y - 9, 5, 18); ctx.fillRect(pp.x + 3, pp.y - 9, 5, 18);
  // stick
  let st = null; for (const t of TOUCH.pts.values()) if (t.role === 'stick') st = t;
  const bx = st ? st.sx : VL + 170, by = st ? st.sy : VB - 130;
  ctx.globalAlpha = st ? 0.55 : 0.3;
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(bx, by, 74, 0, TAU); ctx.fill(); ctx.stroke();
  const kx = st ? st.x : bx, ky = st ? st.y : by;
  ctx.globalAlpha = st ? 0.85 : 0.45; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(kx, ky, 34, 0, TAU); ctx.fill();
  if (!st) { ctx.font = F(16); ctx.textAlign = 'center'; ctx.fillStyle = '#1a1030'; ctx.fillText('MOVE', bx, by + 6); }
  // buttons
  for (const b0 of TBTN) {
    if (b0.special) { if (touchHasSpecial()) drawSpecialButton(b0); continue; }
    const b = Object.assign({}, b0, bpos(b0));
    const down = keys[b.id];
    ctx.globalAlpha = down ? 0.85 : 0.5;
    ctx.fillStyle = rgba(b.col, down ? 0.6 : 0.3); ctx.strokeStyle = b.col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (down ? 0.94 : 1), 0, TAU); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.9; ctx.font = F(b.r > 40 ? 22 : 15); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText(b.label, b.x, b.y + (b.r > 40 ? 8 : 5));
  }
  // aim guide while dragging USE
  for (const t of TOUCH.pts.values()) if (t.role === 'TUse') {
    const dx = t.x - t.sx, dy = t.y - t.sy;
    if (Math.hypot(dx, dy) > 24) {
      const me = G.players[G.localIdx || 0];
      if (me && !me.dead) {
        const [px, py] = worldToScreen(me.x, me.y), a = Math.atan2(dy, dx);
        ctx.globalAlpha = 0.8; ctx.strokeStyle = me.color; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * 30, py + Math.sin(a) * 30); ctx.lineTo(px + Math.cos(a) * 220, py + Math.sin(a) * 220); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = me.color; ctx.beginPath(); ctx.arc(px + Math.cos(a) * 228, py + Math.sin(a) * 228, 7, 0, TAU); ctx.fill();
      }
      const q = bpos(TBTN[1]); ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q.x + clamp(dx, -60, 60), q.y + clamp(dy, -60, 60), 16, 0, TAU); ctx.fill();
    }
  }
  // show what USE and 2ND will do
  const me = G.players[G.localIdx || 0];
  if (me && !me.dead) { const off = me.sel2 >= 0 ? me.slots[me.sel2] : null; const q2 = bpos(TBTN.find(b => b.off)); ctx.globalAlpha = 0.9; drawIcon(ctx, off ? off.def.id : 'fist', q2.x, q2.y - q2.r - 16, 24); }
  if (me && !me.dead) { const it = me.item(); if (it) { ctx.globalAlpha = 0.9; { const q = bpos(TBTN[1]); drawIcon(ctx, it.def.id, q.x, q.y - 56, 30); } } }
  ctx.restore();
}
