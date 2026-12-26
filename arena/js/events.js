'use strict';
// ============================================================
//  LUCKY EVENTS: sometimes a normal lucky block doesn't give an item -
//  it spawns monsters, builds a structure, rains lucky blocks or sets a trap.
//  MOBS: simple monsters that fight the players (they can be hit by
//  punches, melee, projectiles, beams and explosions).
// ============================================================
const EVENT_CHANCE = 0.16;
G.mobs = [];

// ---------------- MOBS ----------------
const MOBS = {
  zombie: { name: 'Zombie', hp: 30, r: 16, speed: 115, dmg: 6, col: '#6ac85a', jump: 640 },
  slime: { name: 'Slime', hp: 22, r: 15, speed: 170, dmg: 5, col: '#4ad8b8', hop: true },
  skeleton: { name: 'Skeleton', hp: 24, r: 15, speed: 80, dmg: 5, col: '#e8e4d8', ranged: true, jump: 600 },
  bat: { name: 'Bat', hp: 12, r: 12, speed: 210, dmg: 4, col: '#6a4a8a', fly: true },
  golem: { name: 'Golem', hp: 90, r: 24, speed: 120, dmg: 11, col: '#a89a8a', jump: 700, ally: true },
};
const MOB_KINDS = Object.keys(MOBS);
let mobId = 1;
function spawnMob(kind, x, y, owner) {
  const d = MOBS[kind];
  const m = { id: mobId++, kind, isMob: true, x, y, vx: rand(-80, 80), vy: -300, r: d.r, hp: d.hp, maxHp: d.hp, face: 1, t: kind === 'golem' ? 18 : 22, atkCd: 0.8, jumpCd: 0, stunT: 0, slowT: 0, hitFlash: 0, step: rand(TAU), owner: d.ally ? owner : null, dead: false, effects: {} };
  G.mobs.push(m);
  burst(x, y, 14, { type: 'smoke', speed: [40, 160], life: [0.4, 0.8], size: [8, 14], color: ['#5a4a6a', '#8a7a9a'], shrink: false, alpha: 0.7 });
  return m;
}
// is mob m an enemy of player p? (allies never hurt their owner and are not hurt by them)
function mobHostileTo(m, p) { return !m.dead && !(m.owner && m.owner === p); }
function mobTarget(m) {
  let b = null, bd = 1e9;
  for (const p of G.players) { if (p.dead || !mobHostileTo(m, p) || hasEff(p, 'invis')) continue; const d = dist(p.x, p.y, m.x, m.y); if (d < bd) { bd = d; b = p; } }
  return b;
}
function mobHurt(m, amt, src, kx = 0, ky = 0) {
  if (!m || m.dead || G.net === 'client') return false;
  if (src && m.owner && src === m.owner) return false;
  m.hp -= amt; m.hitFlash = 0.15; m.vx += kx * 0.8; m.vy += ky * 0.8; m.knockT = 0.2;
  floatText(m.x, m.y - m.r - 10, '' + Math.max(1, Math.round(amt)), '#ffffff', 14);
  burst(m.x, m.y, 6, { type: 'spark', speed: [100, 300], color: ['#ffffff', MOBS[m.kind].col], glow: true });
  sfx('hit');
  if (m.hp <= 0) killMob(m, src);
  return true;
}
function mobEffect(m, name, dur) {
  if (['stun', 'frozen', 'trapped', 'timestop', 'bubble'].includes(name)) m.stunT = Math.max(m.stunT, Math.min(dur, 2.5));
  if (name === 'slow') m.slowT = Math.max(m.slowT, dur);
  if ((name === 'burn' || name === 'poison' || name === 'bleed') && !m.dotT) m.dotT = Math.min(dur, 3);
  return false;
}
function killMob(m, src) {
  m.dead = true;
  sfx('pop'); burst(m.x, m.y, 22, { speed: [100, 380], life: [0.4, 0.9], size: [3, 7], color: [MOBS[m.kind].col, '#ffffff'], grav: 800 });
  burst(m.x, m.y, 10, { type: 'smoke', speed: [40, 160], color: '#8a8a9a', shrink: false, alpha: 0.6 });
  netEvent({ t: 'mobdie', k: m.kind, x: Math.round(m.x), y: Math.round(m.y) });
  // a beaten monster sometimes drops a lucky block
  if (src && src.stats && Math.random() < 0.3) dropLucky(m.x, m.y - 10);
}
function dropLucky(x, y) {
  if (G.lucky.length >= 12) return;
  G.lucky.push({ x, y, vy: -300, born: 0, bob: rand(TAU), opened: false, fullT: 0 });
  netEvent({ t: 'lspawn', x: Math.round(x), y: Math.round(y), d: 0, r: 0 });
}
function mobArrow(m, x, y, vx, vy) {
  proj({ x, y, vx, vy, grav: 500, r: 5, owner: m, life: 1.8, noAim: true,
    onHit(e) { hurt(e, MOBS.skeleton.dmg, null, Math.sign(this.vx) * 280, -160); },
    draw(ctx) { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(Math.atan2(this.vy, this.vx)); ctx.fillStyle = '#d8d0b8'; ctx.fillRect(-14, -1.5, 16, 3); ctx.fillStyle = '#8a8a9a'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(0, -4); ctx.lineTo(0, 4); ctx.fill(); ctx.fillStyle = '#ff6a6a'; ctx.fillRect(-16, -3, 5, 6); ctx.restore(); } });
}
function updateMob(m, dt) {
  const d = MOBS[m.kind];
  m.t -= dt; m.atkCd -= dt; m.jumpCd -= dt; m.hitFlash -= dt; m.step += dt * 12; m.knockT = (m.knockT || 0) - dt;
  if (m.dotT > 0) { m.dotT -= dt; m.dotTick = (m.dotTick || 0) - dt; if (m.dotTick <= 0) { m.dotTick = 0.5; mobHurt(m, 2, null); if (m.dead) return; } }
  if (m.t <= 0) { m.dead = true; burst(m.x, m.y, 16, { type: 'smoke', speed: [40, 160], color: '#8a8a9a', shrink: false, alpha: 0.6 }); netEvent({ t: 'mobdie', k: m.kind, x: Math.round(m.x), y: Math.round(m.y) }); return; }
  const tgt = m.owner ? nearestFoe(m.owner) : mobTarget(m);
  const stunned = m.stunT > 0; m.stunT -= dt; m.slowT -= dt;
  const spd = d.speed * (m.slowT > 0 ? 0.5 : 1);
  if (d.fly) {
    if (!stunned && tgt) { const a = Math.atan2(tgt.y - 10 - m.y, tgt.x - m.x); m.vx = approach(m.vx, Math.cos(a) * spd, 600 * dt); m.vy = approach(m.vy, Math.sin(a) * spd + Math.sin(m.step) * 60, 600 * dt); m.face = Math.sign(m.vx) || m.face; }
    else { m.vy += 300 * dt; }
    m.x += m.vx * dt; m.y += m.vy * dt;
    if (solidPx(m.x, m.y)) { m.x -= m.vx * dt; m.y -= m.vy * dt; m.vx *= -0.5; m.vy *= -0.5; }
  } else {
    if (!stunned && tgt && m.knockT <= 0) {
      const dir = Math.sign(tgt.x - m.x) || 1; m.face = dir;
      const keep = d.ranged ? (Math.abs(tgt.x - m.x) < 260 ? -1 : Math.abs(tgt.x - m.x) > 420 ? 1 : 0) : 1;
      if (m.grounded) {
        const gap = groundBelow(m.x + dir * keep * 26, m.y, 180) === null;
        if (d.hop) { if (m.jumpCd <= 0) { m.vy = -rand(480, 640); m.vx = dir * spd * 1.6; m.jumpCd = rand(0.5, 0.9); } else m.vx = approach(m.vx, 0, 900 * dt); }
        else {
          m.vx = gap && keep ? approach(m.vx, 0, 2000 * dt) : approach(m.vx, dir * keep * spd, 1400 * dt);
          if (m.jumpCd <= 0 && (tgt.y < m.y - 70 || solidPx(m.x + dir * (m.r + 6), m.y) || (gap && Math.abs(tgt.x - m.x) < 260))) { m.vy = -d.jump; m.jumpCd = 0.7; }
        }
      }
      if (d.ranged && m.atkCd <= 0 && Math.abs(tgt.y - m.y) < 220 && Math.abs(tgt.x - m.x) < 700 && !raycast(m.x, m.y, tgt.x, tgt.y, 16)) {
        m.atkCd = rand(1.4, 2.2); sfx('whip');
        const dx = tgt.x - m.x, T = Math.abs(dx) / 700, vy = (tgt.y - m.y) / Math.max(0.2, T) - 250 * T;
        mobArrow(m, m.x + m.face * 14, m.y - 4, Math.sign(dx) * 700, clamp(vy, -700, 400));
        netEvent({ t: 'marrow', x: Math.round(m.x + m.face * 14), y: Math.round(m.y - 4), vx: Math.round(Math.sign(dx) * 700), vy: Math.round(clamp(vy, -700, 400)) });
      }
    } else if (m.grounded) m.vx = approach(m.vx, 0, 900 * dt);
    rollerStep(m, dt, false);
  }
  // touching a player hurts them
  if (!d.ranged && m.atkCd <= 0 && !stunned) for (const p of G.players) {
    if (!mobHostileTo(m, p) || p.dead || (m.owner && p === m.owner)) continue;
    if (dist(p.x, p.y, m.x, m.y) < p.r + m.r + 2) { m.atkCd = 0.9; hurt(p, d.dmg, m.owner || null, Math.sign(p.x - m.x || 1) * 520, -380); sfx('bonk'); break; }
  }
  // an ally golem fights the owner's enemy with a ground slam
  if (m.y > WORLD_H + 150 || m.x < -300 || m.x > WORLD_W + 300) m.dead = true;
}
function updateMobs(dt) {
  if (G.net === 'client') return;
  for (const m of G.mobs) if (!m.dead) updateMob(m, dt);
  G.mobs = G.mobs.filter(m => !m.dead);
}
// guest: smooth mobs toward the host's snapshot
function clientMobs(dt) {
  for (const m of G.mobs) { if (m.tx === undefined) continue; m.x = lerp(m.x, m.tx, Math.min(1, dt * 14)); m.y = lerp(m.y, m.ty, Math.min(1, dt * 14)); m.step += dt * 12; m.hitFlash -= dt; }
}
function drawMob(ctx, m) {
  const d = MOBS[m.kind], r = m.r, f = m.face || 1;
  const bob = (m.grounded || d.fly) ? Math.sin(m.step) * (d.fly ? 4 : 2) : 0;
  const x = m.x, y = m.y + bob, col = m.hitFlash > 0 ? '#ffffff' : d.col;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, m.y + r + 2, r * 0.8, 4, 0, 0, TAU); ctx.fill();
  if (m.kind === 'bat') {
    const w = Math.sin(m.step * 2.2) * 0.8;
    for (const s of [-1, 1]) { ctx.fillStyle = shade(d.col, -0.25); ctx.beginPath(); ctx.moveTo(x + s * 6, y); ctx.quadraticCurveTo(x + s * 22, y - 18 * w - 6, x + s * 28, y + 2); ctx.quadraticCurveTo(x + s * 18, y + 2, x + s * 6, y + 6); ctx.fill(); }
    ball(ctx, x, y, r * 0.75, shade(col, 0.4), shade(col, -0.3));
    for (const s of [-1, 1]) { ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(x + s * 3.5 + f * 2, y - 2, 2.2, 0, TAU); ctx.fill(); }
  } else if (m.kind === 'slime') {
    const sq = m.grounded ? 1 + Math.sin(m.step) * 0.08 : 0.9;
    ctx.translate(x, m.y + r); ctx.scale(1 / sq, sq);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 1.3, 2, 0, -r * 0.8, r * 1.3); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, shade(col, 0.3)); g.addColorStop(1, shade(col, -0.35));
    ctx.fillStyle = g; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 1.1, -r * 1.9, 0, -r * 1.9); ctx.quadraticCurveTo(r * 1.1, -r * 1.9, r, 0); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    for (const s of [-1, 1]) { ctx.fillStyle = '#1a2a2a'; ctx.beginPath(); ctx.arc(s * 5 + f * 3, -r * 1.1, 2.6, 0, TAU); ctx.fill(); }
  } else {
    // walkers: zombie, skeleton, golem
    const leg = Math.sin(m.step) * (m.grounded ? 4 : 0);
    ctx.fillStyle = shade(d.col, -0.45); ctx.fillRect(x - r * 0.5 + leg * 0.5, m.y + r * 0.55, r * 0.35, r * 0.5); ctx.fillRect(x + r * 0.15 - leg * 0.5, m.y + r * 0.55, r * 0.35, r * 0.5);
    ball(ctx, x, y, r, shade(col, 0.35), shade(col, -0.3));
    ctx.lineWidth = 2; ctx.strokeStyle = shade(d.col, -0.6); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    if (m.kind === 'zombie') {
      ctx.strokeStyle = shade(d.col, -0.2); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + f * r * 0.4, y + 2); ctx.lineTo(x + f * (r + 12), y + 2 + Math.sin(m.step) * 2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + f * 4 - 4, y - 3, 3.5, 0, TAU); ctx.arc(x + f * 4 + 5, y - 4, 2.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a81a1a'; ctx.beginPath(); ctx.arc(x + f * 5 - 4, y - 3, 1.6, 0, TAU); ctx.arc(x + f * 5 + 5, y - 4, 1.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2a3a1a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 4 + f * 3, y + 7); ctx.lineTo(x + 5 + f * 3, y + 6); ctx.stroke();
    } else if (m.kind === 'skeleton') {
      for (const s of [-1, 1]) { ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.arc(x + f * 3 + s * 5, y - 3, 3.6, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#1a1a22'; for (let k = -2; k <= 2; k++) ctx.fillRect(x + f * 3 + k * 3 - 1, y + 6, 2, 4);
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x + f * (r + 4), y, 13, -1.2, 1.2); if (f < 0) { ctx.beginPath(); ctx.arc(x - r - 4, y, 13, Math.PI - 1.2, Math.PI + 1.2); } ctx.stroke();
    } else {
      // golem: stone cracks + glowing eyes in the owner's color
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.6); ctx.lineTo(x - r * 0.1, y - r * 0.1); ctx.lineTo(x - r * 0.4, y + r * 0.4); ctx.stroke();
      const ec = m.ownerCol || '#4ad8ff';
      for (const s of [-1, 1]) { glow(ctx, x + f * 5 + s * 7, y - 4, 9, ec, 0.9); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + f * 5 + s * 7, y - 4, 3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = shade(d.col, -0.2); ctx.beginPath(); ctx.arc(x + f * (r + 4), y + 6, 9, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
  // health bar (+ ally tag)
  const k = clamp(m.hp / m.maxHp, 0, 1), bw = r * 2.2, by = m.y - r - 12 - (m.kind === 'slime' ? r : 0);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - bw / 2 - 1, by - 1, bw + 2, 6);
  ctx.fillStyle = m.ownerCol ? m.ownerCol : k > 0.5 ? '#ff5a4a' : '#ff9a3a'; ctx.fillRect(x - bw / 2, by, bw * k, 4);
  if (m.ownerCol) { ctx.font = F(11); ctx.textAlign = 'center'; ctx.fillStyle = m.ownerCol; ctx.fillText('ALLY', x, by - 4); }
}
function drawMobs(ctx) { for (const m of G.mobs) drawMob(ctx, m); }

// hit mobs from melee swings, lines (beams), dashes and explosions
function meleeMobs(p, range, hgt, fn) { let n = 0; for (const m of G.mobs) { if (!mobHostileTo(m, p)) continue; const dx = (m.x - p.x) * p.facing; if (dx > -m.r - 6 && dx < range + m.r && Math.abs(m.y - p.y) < hgt + m.r) { fn(m); n++; } } return n; }
function lineMobs(p, ox, oy, vx, vy, L, width, fn) { for (const m of G.mobs) { if (!mobHostileTo(m, p)) continue; const rx = m.x - ox, ry = m.y - oy, al = rx * vx + ry * vy, pe = Math.abs(rx * vy - ry * vx); if (al > -m.r && al < L + m.r && pe < m.r + width) fn(m); } }
function blastMobs(x, y, rad, dmg, owner) { for (const m of G.mobs.slice()) { if (m.dead || (owner && !mobHostileTo(m, owner))) continue; const d = dist(x, y, m.x, m.y); if (d < rad + m.r) { const f = clamp(1 - d / (rad + m.r), 0, 1) * 0.6 + 0.4; mobHurt(m, dmg * f, owner && owner.stats ? owner : null, Math.sign(m.x - x || 1) * 600 * f, -500 * f); } } }

// ---------------- STRUCTURES ----------------
// place tiles only in empty cells that no player / lucky block is standing in; they crumble after a while
function buildCells(cells, life) {
  const placed = [];
  for (const [tx, ty, t] of cells) {
    if (tx < 1 || tx >= COLS - 1 || ty < 1 || ty >= ROWS - 1 || tileAt(tx, ty) !== 0) continue;
    const x0 = tx * TILE, y0 = ty * TILE;
    if (G.players.some(p => !p.dead && p.x + p.r > x0 && p.x - p.r < x0 + TILE && p.y + p.r > y0 && p.y - p.r < y0 + TILE)) continue;
    if (G.lucky.some(b => Math.abs(b.x - (x0 + 16)) < 30 && Math.abs(b.y - (y0 + 16)) < 30)) continue;
    setTile(tx, ty, t); placed.push([tx, ty, t]);
    burst(x0 + 16, y0 + 16, 3, { type: 'square', speed: [40, 140], size: [3, 6], color: ['#fff6c0', '#ffd24a'], grav: 600 });
  }
  if (placed.length) addObj({ t: life, layer: 0, update(dt) {
    this.t -= dt; if (this.t > 0) return true;
    for (const [tx, ty, t] of placed) if (tileAt(tx, ty) === t) { setTile(tx, ty, 0); burst(tx * TILE + 16, ty * TILE + 16, 4, { type: 'square', speed: [60, 200], size: [3, 7], color: ['#8a8070', '#b0a890'], grav: 1200 }); }
    return false;
  }, draw() { } });
  return placed.length;
}
const tileOf = (x, y) => [Math.floor(x / TILE), Math.floor(y / TILE)];
function feetRow(p) { const g = groundBelow(p.x, p.y, 200); return g === null ? Math.floor((p.y + p.r) / TILE) + 1 : Math.floor(g / TILE); }

// ---------------- THE EVENTS ----------------
// each: { name, color, w (how often), run(p) -> true if it happened }
const LUCKY_EVENTS = {
  zombies: { name: 'ZOMBIE ATTACK!', color: '#6ac85a', w: 3, run(p) { for (let i = 0; i < 3; i++) spawnMob('zombie', p.x + (i - 1) * 90 + rand(-20, 20), p.y - 40, null); return true; } },
  slimes: { name: 'SLIME INVASION!', color: '#4ad8b8', w: 2.5, run(p) { for (let i = 0; i < 4; i++) spawnMob('slime', p.x + rand(-200, 200), p.y - 300 - i * 40, null); return true; } },
  skeletons: { name: 'SKELETON SNIPERS!', color: '#e8e4d8', w: 2, run(p) { const e = p.enemy(); for (const s of [-1, 1]) spawnMob('skeleton', (e || p).x + s * 260, (e || p).y - 120, null); return true; } },
  bats: { name: 'BAT SWARM!', color: '#a87ad8', w: 2, run(p) { for (let i = 0; i < 5; i++) spawnMob('bat', p.x + rand(-160, 160), p.y - 200 + rand(-40, 40), null); return true; } },
  golem: { name: 'A GOLEM FIGHTS FOR YOU!', color: '#ffd24a', w: 2, good: true, run(p) { const m = spawnMob('golem', p.x + p.facing * 50, p.y - 30, p); m.ownerCol = p.color; return true; } },
  fort: { name: 'INSTANT FORT!', color: '#ff9a6a', w: 2, good: true, run(p) {
    const [tx] = tileOf(p.x, p.y), gy = feetRow(p), c = [];
    for (let k = 1; k <= 3; k++) { c.push([tx - 3, gy - k, T.BRICK]); c.push([tx + 3, gy - k, T.BRICK]); }
    for (let i = -3; i <= 3; i++) c.push([tx + i, gy - 4, T.PLANK]);
    return buildCells(c, 26) > 0;
  } },
  bridge: { name: 'SKY BRIDGE!', color: '#d8a86a', w: 1.5, good: true, run(p) {
    const [tx] = tileOf(p.x, p.y), gy = feetRow(p), f = p.facing, c = [];
    for (let k = 1; k <= 18; k++) c.push([tx + f * k, gy, T.PLANK]);
    for (let k = 1; k <= 18; k++) c.push([tx - f * k, gy - 5, T.PLANK]);
    return buildCells(c, 30) > 0;
  } },
  stairs: { name: 'STAIRWAY TO LUCK!', color: '#ffe14a', w: 1.5, good: true, run(p) {
    const [tx] = tileOf(p.x, p.y), gy = feetRow(p), f = (p.x < WORLD_W / 2 ? 1 : -1), c = [];
    for (let k = 1; k <= 7; k++) { c.push([tx + f * (k + 1), gy - k, T.STONE]); c.push([tx + f * (k + 2), gy - k, T.STONE]); }
    if (!buildCells(c, 28)) return false;
    dropLucky((tx + f * 8.5) * TILE + 16, (gy - 8) * TILE);
    return true;
  } },
  wall: { name: 'GREAT WALL!', color: '#c86a4a', w: 1.5, good: true, run(p) {
    const e = p.enemy(); if (!e) return false;
    const dir = Math.sign(e.x - p.x) || p.facing, [tx] = tileOf(p.x + dir * 110, p.y), gy = feetRow(p), c = [];
    for (let k = 1; k <= 6; k++) c.push([tx, gy - k, T.BRICK]);
    return buildCells(c, 22) > 0;
  } },
  cage: { name: 'CAGED!', color: '#ff6a6a', w: 1.5, good: true, run(p) {
    const e = p.enemy(); if (!e || e.dead) return false;
    const [tx, ty] = tileOf(e.x, e.y), c = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) === 2 || Math.abs(j) === 2) c.push([tx + i, ty + j, T.BRICK]);
    if (buildCells(c, 6) < 6) return false;
    floatText(e.x, e.y - e.r - 30, 'TRAPPED IN A CAGE!', '#ff6a6a', 22);
    return true;
  } },
  luckyrain: { name: 'LUCKY RAIN!', color: '#ffd24a', w: 1.5, good: true, run(p) { for (let i = 0; i < 4; i++) dropLucky(clamp(p.x + (i - 1.5) * 120, 60, WORLD_W - 60), p.y - 260); return true; } },
  tnt: { name: 'TNT TRAP!', color: '#ff3a3a', w: 1.5, run(p) {
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.7; const b = addObj({ x: p.x, y: p.y - 10, vx: Math.cos(a) * 380, vy: Math.sin(a) * 420 - 200, r: 11, fuse: 2 + i * 0.15, layer: 1, owner: null,
      update(dt) { this.fuse -= dt; rollerStep(this, dt, true); this.vx *= Math.pow(this.grounded ? 0.05 : 0.9, dt); if (this.fuse <= 0) { explode(this.x, this.y, 105, 14, null, { destroy: true }); return false; } return this.y < WORLD_H + 100; },
      draw(ctx) { const blink = this.fuse < 0.6 && Math.floor(this.fuse * 12) % 2 === 0; ctx.save(); ctx.translate(this.x, this.y); ctx.fillStyle = '#d83a2a'; ctx.strokeStyle = '#4a0a0a'; ctx.lineWidth = 2; roundRect(ctx, -10, -11, 20, 22, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff6d8'; ctx.fillRect(-10, -3, 20, 6); ctx.fillStyle = '#1a1a1a'; ctx.font = F(7); ctx.textAlign = 'center'; ctx.fillText('TNT', 0, 2.5); ctx.restore(); if (blink) glow(ctx, this.x, this.y, 26, '#ff3030', 0.8); else glow(ctx, this.x + 4, this.y - 14, 7, '#ffcc44', 0.9); } }); }
    return true;
  } },
};
function pickEvent() {
  let tot = 0; for (const k in LUCKY_EVENTS) tot += LUCKY_EVENTS[k].w;
  let r = rand(tot); for (const k in LUCKY_EVENTS) { r -= LUCKY_EVENTS[k].w; if (r <= 0) return k; }
  return 'zombies';
}
// called when a normal lucky block opens; true = an event happened instead of an item
function tryLuckyEvent(b, p) {
  if (b.dia || b.rb || G.demo || Math.random() > EVENT_CHANCE) return false;
  if (G.mobs.length > 8) return false;
  const k = pickEvent(), ev = LUCKY_EVENTS[k];
  if (!ev.run(p)) return false;
  p.stats.lucky++;
  eventFx(k, b.x, b.y, p.name);
  netEvent({ t: 'levent', k, x: Math.round(b.x), y: Math.round(b.y), i: p.i });
  return true;
}
function eventFx(k, x, y, who) {
  const ev = LUCKY_EVENTS[k]; if (!ev) return;
  sfx('lucky'); sfx(ev.good ? 'power' : 'buzz'); shake(10);
  burst(x, y, 26, { type: 'square', speed: [100, 420], life: [0.6, 1.2], size: [4, 8], color: ['#ffd24a', ev.color, '#ffffff'], grav: 800 });
  for (let i = 0; i < 3; i++) P({ type: 'ring', x, y, size: 10 + i * 16, grow: 180, lw: 6, life: 0.5 + i * 0.1, color: ev.color, glow: true, important: true });
  floatText(x, y - 50, ev.name, ev.color, 34);
  G.feed.unshift({ text: '★ ' + who + ': ' + ev.name, color: ev.color, t: 4 }); if (G.feed.length > 4) G.feed.pop();
}
