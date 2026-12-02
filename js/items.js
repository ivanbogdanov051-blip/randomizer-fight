'use strict';
// ============================================================
//  ITEMS: definitions, projectiles, gadgets, explosions
// ============================================================
const RARITY = {
  C: { name: 'COMMON', color: '#e6e9f0', w: 10 },
  R: { name: 'RARE', color: '#4aa8ff', w: 6 },
  E: { name: 'EPIC', color: '#c86bff', w: 3.2 },
  L: { name: 'LEGENDARY', color: '#ffc23a', w: 1.4 },
  M: { name: 'MYTHIC', color: '#ff6af0', w: 0 }, // only from rainbow lucky blocks
};
const ITEMS = {}, ITEM_LIST = [];
function defItem(id, o) { o.id = id; if (o.uses === undefined) o.uses = Infinity; if (o.cd === undefined) o.cd = 0.4; ITEMS[id] = o; ITEM_LIST.push(o); return o; }
function randomItem() {
  let tot = 0; for (const d of ITEM_LIST) tot += RARITY[d.rarity].w;
  let r = rand(tot);
  for (const d of ITEM_LIST) { r -= RARITY[d.rarity].w; if (r <= 0) return d; }
  return ITEM_LIST[0];
}
// diamond lucky blocks: no commons, mostly epic / legendary
const DIAMOND_W = { C: 0, R: 1.2, E: 5, L: 8, M: 0 };
function randomDiamondItem() {
  let tot = 0; for (const d of ITEM_LIST) tot += DIAMOND_W[d.rarity];
  let r = rand(tot);
  for (const d of ITEM_LIST) { r -= DIAMOND_W[d.rarity]; if (r <= 0) return d; }
  return ITEM_LIST[ITEM_LIST.length - 1];
}
// diamond items: double uses (at least +2), or 35% faster cooldown for unlimited items
function makeDiamond(inst) { inst.diamond = true; if (inst.uses !== Infinity) inst.uses = Math.max(inst.uses * 2, inst.uses + 2); return inst; }
function newInst(def) { return { def, uses: def.uses, cd: 0, data: def.init ? def.init() : {} }; }

// ---------- helpers ----------
function foes(p) { return G.players.filter(o => o !== p && !o.dead); }
// while a special is aimed, "the enemy" for sky strikes etc. is whatever you aim at
function nearestFoe(p, maxD = 1e9) { if (AIM && AIM.tgt && AIM.p === p) return AIM.tgt; let b = null, bd = maxD; for (const o of foes(p)) { const d = dist(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; b = o; } } return b; }
function meleeHit(p, range, hgt, fn) {
  let n = 0;
  for (const e of foes(p)) {
    const dx = (e.x - p.x) * p.facing;
    if (dx > -e.r - 6 && dx < range + e.r && Math.abs(e.y - p.y) < hgt + e.r) { fn(e); n++; }
  }
  // monsters from lucky events can be hit too
  if (G.mobs && G.mobs.length) n += meleeMobs(p, range, hgt, m => { const h0 = m.hp; try { fn(m); } catch (e) { } if (m.hp === h0 && !m.dead) mobHurt(m, 6, p, p.facing * 400, -300); });
  return n > 0;
}
function addObj(o) { o.dead = false; if (o.layer === undefined) o.layer = 1; G.objs.push(o); return o; }
function fallToGround(o, dt, hh = 0) {
  const gy = groundBelow(o.x, o.y + hh - 1, 4000);
  if (gy === null || o.y + hh < gy - 0.5) {
    o.vy = (o.vy || 0) + GRAV * dt; o.y += o.vy * dt;
    if (gy !== null && o.y + hh > gy) { o.y = gy - hh; o.vy = 0; }
    o.grounded = false;
  } else { o.y = gy - hh; o.vy = 0; o.grounded = true; }
  return o.y < WORLD_H + 200;
}
function boxSolid(x, y, hw) {
  const l = Math.floor((x - hw) / TILE), r = Math.floor((x + hw - 0.01) / TILE), t = Math.floor((y - hw) / TILE), b = Math.floor((y + hw - 0.01) / TILE);
  for (let ty = t; ty <= b; ty++) for (let tx = l; tx <= r; tx++) if (solidAt(tx, ty)) return true;
  return false;
}
function safePlace(p) { for (let k = 0; k < 14 && boxSolid(p.x, p.y, p.r * 0.85); k++) p.y -= 8; }
function steer(o, tx, ty, turn, speed, dt) {
  let a = Math.atan2(o.vy, o.vx);
  const ta = Math.atan2(ty - o.y, tx - o.x);
  let d = ta - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
  a += clamp(d, -turn * dt, turn * dt);
  o.vx = Math.cos(a) * speed; o.vy = Math.sin(a) * speed;
}
function onGroundNear(p) { const gy = groundBelow(p.x, p.y, 200); return p.onGround || (gy !== null && gy - (p.y + p.r) < 50); }
// ---------- aiming ----------
// p.aimA is the aim angle (radians) when the player aims with the mouse / touch, otherwise null (= straight ahead)
let AIM = null; // set while an item is being used with aim
// the point (or enemy) an aimed special targets: first enemy near the aim line, else where the line hits a wall
function aimTarget(p) {
  const a = p.aimA, vx = Math.cos(a), vy = Math.sin(a);
  let best = null, bd = 1e9;
  for (const e of foes(p)) { const rx = e.x - p.x, ry = e.y - p.y, al = rx * vx + ry * vy, pe = Math.abs(rx * vy - ry * vx); if (al > 0 && al < 1400 && pe < e.r + 70 + al * 0.08 && al < bd) { bd = al; best = e; } }
  if (best) return best;
  let x = p.x, y = p.y;
  for (let d = 16; d <= 900; d += 16) { const nx = p.x + vx * d, ny = p.y + vy * d; if (solidPx(nx, ny)) break; x = nx; y = ny; }
  return { x, y, vx: 0, vy: 0, r: 18, fake: true, dead: false };
}
function aimOn(p) { return !!p && p.aimA !== null && p.aimA !== undefined; }
function aimAng(p) { return aimOn(p) ? p.aimA : (p.facing > 0 ? 0 : Math.PI); }
function aimVec(p) { const a = aimAng(p); return { x: Math.cos(a), y: Math.sin(a) }; }
function aimOrigin(p) { if (!aimOn(p)) return p.handPos(); const v = aimVec(p); return { x: p.x + v.x * (p.r + 8), y: p.y + 2 + v.y * (p.r + 8) }; }
function aimDev(p, a) { let d = a - (p.facing > 0 ? 0 : Math.PI); while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
// march along a ray until a wall; returns end point and the first foe hit
function rayHit(p, ox, oy, vx, vy, range, step = 7, rad = 4) {
  let ex = ox, ey = oy, hit = null;
  for (let d = 0; d < range; d += step) {
    const x = ox + vx * d, y = oy + vy * d;
    if (solidPx(x, y)) break;
    ex = x; ey = y;
    for (const e of foes(p)) if (dist(e.x, e.y, x, y) < e.r + rad) { hit = e; break; }
    if (hit) break;
  }
  return { ex, ey, hit };
}
function needGround(p) { if (p.onGround) return true; floatText(p.x, p.y - p.r - 30, 'Must be on the ground!', '#ffffff', 14); sfx('empty'); return false; }

// ---------- projectiles ----------
function proj(o) {
  const pr = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, r: 6, grav: 0, life: 3, age: 0, owner: null, hitTiles: true, hitPlats: false, pierce: false, isProj: true, layer: 1, rot: 0 }, o);
  // aimed shot: rotate the projectile (and where it starts) around the shooter toward the aim
  if (AIM && pr.owner === AIM.p && !pr.noAim) {
    const p = AIM.p, dv = aimDev(p, AIM.a);
    if (Math.abs(dv) > 0.01) {
      const c = Math.cos(dv), s = Math.sin(dv), vx = pr.vx, vy = pr.vy, ox = pr.x - p.x, oy = pr.y - p.y;
      pr.vx = vx * c - vy * s; pr.vy = vx * s + vy * c;
      pr.x = p.x + ox * c - oy * s; pr.y = p.y + ox * s + oy * c;
    }
  }
  pr.update = function (dt) {
    this.age += dt; this.life -= dt;
    if (this.preUpdate) this.preUpdate(dt);
    if (!this.dead) {
      this.vy += this.grav * dt;
      const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
      if (this.hitTiles && (solidPx(nx, ny) || (this.hitPlats && (this.vy > 0 || this.hitPlatsAny) && platPx(nx, ny)))) {
        if (this.onTile) this.onTile(Math.floor(nx / TILE), Math.floor(ny / TILE), nx, ny); else this.dead = true;
      } else { this.x = nx; this.y = ny; }
    }
    if (!this.dead) {
      if (this.trail) this.trail();
      const targets = G.mobs && G.mobs.length && G.net !== 'client' && !(this.owner && this.owner.isMob) ? G.players.concat(G.mobs.filter(m => !this.owner || !this.owner.stats || mobHostileTo(m, this.owner)).filter(m => m !== this.owner)) : G.players;
      for (const e of targets) {
        if (e.dead || (e === this.owner && !this.hitOwner)) continue;
        if (this.hitList && this.hitList.includes(e)) continue;
        if (dist(this.x, this.y, e.x, e.y) < this.r + e.r) {
          if (e.isMob) {
            const h0 = e.hp; try { if (this.onHit) this.onHit(e); } catch (er) { }
            if (e.hp === h0 && !e.dead) mobHurt(e, 5, this.owner && this.owner.stats ? this.owner : null, Math.sign(this.vx || 1) * 300, -200);
            if (!this.pierce) { this.dead = true; break; }
            (this.hitList || (this.hitList = [])).push(e); continue;
          }
          if (hasEff(e, 'mirror') && e !== this.owner && this.reflect !== false) {
            this.owner = e; this.vx *= -1; this.vy = -Math.abs(this.vy) * 0.5; this.age = 0;
            burst(this.x, this.y, 10, { type: 'star', speed: [80, 220], color: '#ffffff', glow: true, life: [0.2, 0.4] }); sfx('shield');
            break;
          }
          if (this.onHit) this.onHit(e);
          if (!this.pierce) { this.dead = true; break; }
          (this.hitList || (this.hitList = [])).push(e);
        }
      }
    }
    if (!this.dead && this.life <= 0) { this.dead = true; if (this.onExpire) this.onExpire(); }
    if (this.x < -500 || this.x > WORLD_W + 500 || this.y > WORLD_H + 500 || this.y < -1500) this.dead = true;
    if (this.dead) { if (this.onDie) this.onDie(); return false; }
    return true;
  };
  return addObj(pr);
}

// ---------- explosion ----------
function explode(x, y, rad, dmg, owner, o = {}) {
  sfx(rad > 220 ? 'nuke' : 'boom'); shake(Math.min(34, rad / 6.5));
  if (rad > 220) { G.flash = 0.8; G.flashColor = '#fff2c0'; }
  P({ type: 'flash', x, y, size: rad * 1.8, life: 0.3, color: '#ffd27a', glow: true, shrink: false, important: true });
  P({ type: 'ring', x, y, size: rad * 0.2, grow: rad * 0.95, lw: 9, life: 0.35, color: '#fff2c0', glow: true, important: true });
  burst(x, y, Math.min(70, rad * 0.45), { speed: [rad * 1.2, rad * 4.5], life: [0.2, 0.6], size: [3, 8], color: ['#ffdd55', '#ff9a2a', '#ff5a1a', '#ffffff'], glow: true, drag: 3.5 });
  burst(x, y, Math.min(34, rad * 0.22), { type: 'smoke', speed: [30, rad * 1.4], life: [0.7, 1.5], size: [rad * 0.1, rad * 0.22], color: ['#55555f', '#3a3a44', '#77777f'], drag: 2.5, grav: -90, shrink: false });
  burst(x, y, 16, { type: 'spark', speed: [400, 1000], life: [0.2, 0.5], size: [2, 4], color: ['#ffffaa', '#ffcc55'], glow: true, grav: 700 });
  if (o.destroy !== false) {
    const tr = Math.ceil(rad / TILE), cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    for (let dy = -tr; dy <= tr; dy++) for (let dx = -tr; dx <= tr; dx++) {
      const px = (cx + dx + 0.5) * TILE, py = (cy + dy + 0.5) * TILE;
      if (dist(px, py, x, y) < rad * 0.72) breakTile(cx + dx, cy + dy);
    }
  }
  const force = o.force || 1000;
  for (const p of G.players) {
    if (p.dead) continue;
    const d = dist(x, y, p.x, p.y);
    if (d > rad + p.r) continue;
    const f = clamp(1 - d / (rad + p.r), 0, 1) * 0.6 + 0.4;
    let nx = (p.x - x) / (d || 1), ny = (p.y - y) / (d || 1) - 0.55;
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    if (p === owner && !o.self) {
      if (o.boost) { p.vy = -1300; p.vx += nx * 250; p.jumpsUsed = 1; p.knockT = 0.1; }
      else { p.vx += nx * force * f * 0.7; p.vy = Math.min(p.vy, ny * force * f * 0.85); p.knockT = 0.15; }
      p.onGround = false;
      continue;
    }
    hurt(p, dmg * f, owner, nx * force * f, ny * force * f);
  }
  if (G.mobs && G.mobs.length) blastMobs(x, y, rad, dmg, owner);
  for (const ob of G.objs.slice()) if (ob.onBlast && !ob.dead && ob.x !== undefined && dist(ob.x, ob.y, x, y) < rad + 20) ob.onBlast(owner);
}

// ---------- drawing helpers ----------
function ball(ctx, x, y, r, c1, c2) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function beam(ctx, x1, y1, x2, y2, col, w) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(col, 0.25); ctx.lineWidth = w * 3.2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = rgba(col, 0.8); ctx.lineWidth = w; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1, w * 0.35); ctx.stroke();
  ctx.restore();
}
function drawBomb(ctx, x, y, r, blink) {
  ball(ctx, x, y, r, '#6a6a7a', '#111118');
  ctx.fillStyle = '#444'; ctx.fillRect(x - 3, y - r - 4, 6, 5);
  ctx.strokeStyle = '#a08050'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - r - 4); ctx.quadraticCurveTo(x + 6, y - r - 10, x + 5, y - r - 13); ctx.stroke();
  glow(ctx, x + 5, y - r - 13, 9, '#ffcc44', 0.9);
  if (blink) { glow(ctx, x, y, r * 2.2, '#ff3030', 0.7); }
}
function drawEmojiAt(ctx, e, x, y, s, rot = 0, flip = 1) { drawIcon(ctx, e, x, y, s * 1.2, rot, flip); }
function snowPoof(x, y) {
  burst(x, y, 16, { speed: [60, 260], life: [0.3, 0.7], size: [2, 5], color: ['#ffffff', '#dff4ff', '#bfe4ff'], grav: 500 });
  P({ type: 'ring', x, y, size: 4, grow: 26, lw: 3, life: 0.25, color: '#ffffff' });
}
function healFx(p, amt) {
  sfx('heal');
  floatText(p.x, p.y - p.r - 20, '+' + amt, '#4aff7a', 24);
  P({ type: 'ring', x: p.x, y: p.y, size: p.r, grow: 40, lw: 5, life: 0.4, color: '#4aff7a', glow: true });
  for (let i = 0; i < 14; i++) P({ type: 'text', text: '+', x: p.x + rand(-p.r, p.r), y: p.y + rand(-p.r, p.r), vx: 0, vy: rand(-140, -60), life: rand(0.5, 0.9), size: rand(12, 20), color: '#4aff7a', grav: 0, shrink: false });
}
function buffFx(p, col, icon) {
  sfx('power');
  P({ type: 'ring', x: p.x, y: p.y, size: p.r, grow: 50, lw: 6, life: 0.4, color: col, glow: true });
  burst(p.x, p.y, 18, { type: 'star', speed: [80, 260], life: [0.3, 0.7], size: [3, 6], color: [col, '#ffffff'], glow: true });
}
function muzzle(p, col = '#ffdd88', size = 26) {
  const h = p.handPos();
  P({ type: 'flash', x: h.x + p.facing * 10, y: h.y, size, life: 0.08, color: col, glow: true, shrink: false });
  burst(h.x + p.facing * 8, h.y, 5, { type: 'spark', speed: [150, 400], angle: p.facing > 0 ? 0 : Math.PI, spread: 0.5, life: [0.08, 0.18], color: col, glow: true });
}

// ============================================================
//  ITEM DEFINITIONS
// ============================================================

// ---------- JETPACK ----------
defItem('jetpack', {
  name: 'Jetpack', rarity: 'R', desc: 'While selected, hold JUMP in the air to fly. Refuels on the ground.',
  hint: 'Hold JUMP in the air!', init: () => ({ fuel: 1 }), ai: { t: 'none' },
});

// ---------- WHIP ----------
defItem('whip', {
  name: 'Whip', rarity: 'C', cd: 0.65, desc: 'Crack a rope at close range for massive knockback.', ai: { t: 'melee', range: 160 },
  use(p) {
    const h = p.handPos();
    p.whip = { t: 0, dur: 0.32, ex: h.x + p.facing * 165, ey: h.y - 6 };
    sfx('whip');
    meleeHit(p, 170, 45, e => {
      p.whip.ex = e.x; p.whip.ey = e.y;
      hurt(e, 9, p, p.facing * 1050, -440, { melee: true });
      burst(e.x, e.y, 20, { type: 'spark', speed: [200, 650], life: [0.15, 0.4], color: ['#fff6b0', '#ffffff', '#ffb84a'], glow: true });
      P({ type: 'ring', x: e.x, y: e.y, size: 6, grow: 56, lw: 5, life: 0.3, color: '#fff0a0', glow: true });
      burst(e.x, e.y, 7, { type: 'star', speed: [60, 200], life: [0.3, 0.6], size: [4, 7], color: '#ffe080', glow: true });
    });
    P({ type: 'ring', x: p.whip.ex, y: p.whip.ey, size: 3, grow: 26, lw: 3, life: 0.22, color: '#ffffff' });
    burst(p.whip.ex, p.whip.ey, 8, { type: 'spark', speed: [100, 320], life: [0.1, 0.25], color: '#ffffff', glow: true });
    return true;
  },
});

// ---------- BOOST BOMB ----------
defItem('boostbomb', {
  name: 'Boost Bomb', rarity: 'C', uses: 1, cd: 0.3, desc: 'Drop a bomb that rockets YOU upward and blasts enemies. Destroys blocks.', ai: { t: 'auto', range: 170 },
  use(p) {
    sfx('throw');
    addObj({
      x: p.x, y: p.y + p.r - 10, vy: 0, fuse: 0.5, owner: p, layer: 0,
      update(dt) {
        this.fuse -= dt;
        if (!fallToGround(this, dt, 10)) return false;
        if (Math.random() < 0.6) P({ type: 'spark', x: this.x + 5, y: this.y - 23, vx: rand(-60, 60), vy: rand(-140, -40), life: 0.2, size: 2, color: '#ffcc44', glow: true });
        if (this.fuse <= 0) { explode(this.x, this.y, 130, 22, this.owner, { boost: true }); return false; }
        return true;
      },
      onBlast() { this.fuse = Math.min(this.fuse, 0.05); },
      draw(ctx) { drawBomb(ctx, this.x, this.y, 10, Math.floor(this.fuse * 16) % 2 === 0); },
    });
    return true;
  },
});

// ---------- BEAR TRAP ----------
defItem('beartrap', {
  name: 'Bear Trap', rarity: 'R', uses: 1, desc: 'Place a nearly invisible trap. Victims are locked in place, stunned and bleed.', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('click');
    addObj({
      x: p.x, y: p.y + p.r, owner: p, arm: 0.6, closed: 0, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.arm -= dt;
        if (this.closed > 0) { this.closed -= dt; return this.closed > 0; }
        if (this.arm <= 0) for (const e of foes(this.owner)) {
          if (Math.abs(e.x - this.x) < e.r + 8 && Math.abs((e.y + e.r) - this.y) < 16) {
            this.closed = 2.4;
            addEffect(e, 'trapped', 2.2, { x: this.x });
            addEffect(e, 'bleed', 5, { src: this.owner });
            hurt(e, 10, this.owner, 0, 0);
            sfx('snap'); shake(9);
            burst(this.x, this.y - 6, 16, { type: 'spark', speed: [150, 420], color: ['#ffffff', '#cccccc', '#ff4a4a'], glow: true });
            floatText(this.x, this.y - 50, 'SNAP!', '#ff5a5a', 26);
            break;
          }
        }
        return true;
      },
      draw(ctx) {
        const x = this.x, y = this.y;
        const hidden = this.closed <= 0 && this.arm <= 0;
        ctx.save();
        ctx.globalAlpha = hidden ? 0.1 + (Math.sin(G.time * 2 + x) > 0.97 ? 0.4 : 0) : 1;
        ctx.fillStyle = '#5a5a62'; ctx.fillRect(x - 18, y - 3, 36, 3);
        ctx.strokeStyle = '#8a8a96'; ctx.lineWidth = 2.5;
        const c = this.closed > 0;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          if (c) { ctx.moveTo(x + s * 16, y - 3); ctx.quadraticCurveTo(x + s * 10, y - 22, x, y - 20); }
          else { ctx.moveTo(x, y - 3); ctx.quadraticCurveTo(x + s * 12, y - 2, x + s * 20, y - 10); }
          ctx.stroke();
          ctx.fillStyle = '#d8d8e0';
          for (let k = 0; k < 3; k++) {
            const tx = c ? x + s * (4 + k * 4) : x + s * (8 + k * 4), ty = c ? y - 19 + k * 2 : y - 6 - k * 1.5;
            ctx.beginPath(); ctx.moveTo(tx - 2, ty); ctx.lineTo(tx, ty - (c ? -5 : 5)); ctx.lineTo(tx + 2, ty); ctx.fill();
          }
        }
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- SNOWBALLS ----------
defItem('snowball', {
  name: 'Snowballs', rarity: 'C', uses: 3, cd: 0.3, desc: '3 throws. No damage, but slows enemies and knocks them back.', ai: { t: 'lob', range: 650, dy: 90 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 4, vx: f * 820 + p.vx * 0.3, vy: -280, grav: 1000, r: 7, owner: p, life: 3,
      onHit(e) { hurt(e, 0, this.owner, Math.sign(this.vx) * 580, -320); addEffect(e, 'slow', 3); snowPoof(this.x, this.y); sfx('pop'); },
      onTile() { this.dead = true; snowPoof(this.x, this.y); },
      trail() { if (Math.random() < 0.35) P({ type: 'dot', x: this.x, y: this.y, life: 0.3, size: 2, color: '#ffffff' }); },
      draw(ctx) { ball(ctx, this.x, this.y, 7, '#ffffff', '#a8cce8'); },
    });
    return true;
  },
});

// ---------- EXPLOSIVE BOW ----------
defItem('bow', {
  name: 'Explosive Bow', rarity: 'R', uses: 5, cd: 0.55, desc: '5 explosive arrows that blow up blocks and enemies.', ai: { t: 'shoot', range: 900, dy: 70 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 2, vx: f * 1150, vy: -110, grav: 520, r: 5, owner: p, life: 3,
      onHit() { explode(this.x, this.y, 95, 16, this.owner); },
      onTile() { this.dead = true; explode(this.x, this.y, 95, 16, this.owner); },
      onExpire() { explode(this.x, this.y, 95, 16, this.owner); },
      trail() { P({ x: this.x, y: this.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.25, size: 3, color: pick(['#ff9a2a', '#ffdd55']), glow: true }); },
      draw(ctx) {
        const a = Math.atan2(this.vy, this.vx);
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a);
        ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(0, 0); ctx.stroke();
        ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-32, -5); ctx.lineTo(-22, 0); ctx.lineTo(-32, 5); ctx.fill();
        ctx.fillStyle = '#ff4a2a'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-2, -5); ctx.lineTo(-2, 5); ctx.fill();
        ctx.restore();
        glow(ctx, this.x, this.y, 16, '#ff6a2a', 0.8);
      },
    });
    return true;
  },
});

// ---------- CHARGER ----------
defItem('charger', {
  name: 'Charger', rarity: 'R', cd: 0.3, desc: 'Stand still to charge energy (even when not selected). Use it to unleash a lightning-fast dash.',
  init: () => ({ energy: 0 }), ai: { t: 'move', range: 550 },
  use(p, inst) {
    const en = inst.data.energy;
    if (en < 35) { floatText(p.x, p.y - p.r - 30, 'Need more energy!', '#8af0ff', 14); sfx('empty'); return false; }
    p.dash = { t: 0.18 + en / 100 * 0.5, speed: 1300, dmg: 8 + en * 0.12, kb: 950, kind: 'charger', hits: [] };
    inst.data.energy = 0; sfx('power'); sfx('zap'); shake(7);
    P({ type: 'ring', x: p.x, y: p.y, size: p.r, grow: 70, lw: 6, life: 0.3, color: '#3ae0ff', glow: true });
    return true;
  },
});

// ---------- GRAPPLING HOOK ----------
defItem('grapple', {
  name: 'Grappling Hook', rarity: 'R', uses: 5, cd: 0.35, desc: 'Fire a hook diagonally up. Zip to the surface it hits, or yank enemies toward you.', ai: { t: 'none' },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x, y: p.y, vx: f * Math.cos(0.85) * 1450, vy: -Math.sin(0.85) * 1450, r: 6, owner: p, life: 0.42, hitPlats: true, hitPlatsAny: true,
      onTile() {
        this.dead = true;
        const o = this.owner;
        if (!o.dead) { o.grapple = { x: this.x, y: this.y, t: 0.9 }; o.dash = null; }
        sfx('click'); burst(this.x, this.y, 8, { type: 'spark', speed: [80, 220], color: '#ffffff', glow: true });
      },
      onHit(e) { const o = this.owner; hurt(e, 4, o, 0, 0); e.vx = (o.x - e.x) * 2.4; e.vy = (o.y - e.y) * 2.4 - 380; e.knockT = 0.45; },
      draw(ctx) {
        const o = this.owner, h = o.handPos();
        ctx.strokeStyle = '#c8b090'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(this.x, this.y); ctx.stroke();
        drawEmojiAt(ctx, 'grapple', this.x, this.y, 16, Math.atan2(this.vy, this.vx));
      },
    });
    return true;
  },
});

// ---------- LASER GUN ----------
defItem('laser', {
  name: 'Laser Gun', rarity: 'R', uses: 6, cd: 0.4, desc: 'Instant laser beam that hits anything in a straight line. 6 shots.', ai: { t: 'shoot', range: 1000, dy: 28 },
  use(p) {
    const h = aimOrigin(p), f = p.facing, v = aimVec(p);
    const { ex, ey, hit } = rayHit(p, h.x, h.y, v.x, v.y, 1250, 8, 4);
    if (hit) {
      if (hasEff(hit, 'mirror')) { hurt(p, 12, hit, -v.x * 420, -180); sfx('shield'); }
      else hurt(hit, 12, p, v.x * 440 || f * 440, -190 + v.y * 200);
      burst(ex, ey, 12, { type: 'spark', speed: [150, 450], color: ['#ff6a8a', '#ffffff'], glow: true });
    } else burst(ex, ey, 8, { type: 'spark', speed: [100, 300], color: ['#ff6a8a', '#ffffff'], glow: true, angle: Math.atan2(-v.y, -v.x), spread: 1 });
    addObj({ t: 0.2, layer: 1, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { beam(ctx, h.x, h.y, ex, ey, '#ff2a6a', 7 * this.t / 0.2 + 1); } });
    p.vx -= v.x * 90; sfx('laser'); muzzle(p, '#ff6a8a', 30);
    return true;
  },
});

// ---------- SHOTGUN ----------
defItem('shotgun', {
  name: 'Shotgun', rarity: 'C', uses: 4, cd: 0.75, desc: 'Blast 7 pellets in a spread. Strong recoil pushes you back.', ai: { t: 'shoot', range: 330, dy: 60 },
  use(p) {
    const f = p.facing, h = p.handPos();
    for (let i = 0; i < 7; i++) {
      const a = rand(-0.22, 0.22), sp = rand(1300, 1600);
      proj({
        x: h.x, y: h.y, vx: Math.cos(a) * sp * f, vy: Math.sin(a) * sp, r: 3, owner: p, life: 0.28 + rand(0.1),
        onHit(e) { hurt(e, 4.5, this.owner, Math.sign(this.vx) * 330, -170); },
        onTile() { this.dead = true; burst(this.x, this.y, 3, { type: 'spark', speed: [60, 200], color: '#ffdd88', glow: true, life: [0.1, 0.2] }); },
        draw(ctx) { ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 0.015, this.y - this.vy * 0.015); ctx.stroke(); },
      });
    }
    p.vx -= f * 500; p.vy -= 100; p.knockT = 0.18;
    muzzle(p, '#ffcc66', 46); sfx('shoot'); shake(6);
    burst(h.x, h.y, 6, { type: 'smoke', speed: [30, 90], life: [0.4, 0.7], size: [5, 9], color: '#aaaaaa', shrink: false });
    return true;
  },
});

// ---------- FREEZE RAY ----------
defItem('freezeray', {
  name: 'Freeze Ray', rarity: 'R', uses: 3, cd: 0.6, desc: 'Fires an ice bolt that freezes enemies solid for 2 seconds.', ai: { t: 'shoot', range: 900, dy: 40 },
  use(p) {
    sfx('freeze'); muzzle(p, '#9ae8ff', 26);
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y, vx: f * 1000, vy: 0, r: 8, owner: p, life: 1.5,
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx) * 150, -120); addEffect(e, 'frozen', 2.2); sfx('freeze'); burst(this.x, this.y, 18, { type: 'square', speed: [100, 300], size: [3, 6], color: ['#dff6ff', '#9ae8ff'], grav: 600 }); },
      onTile() { this.dead = true; burst(this.x, this.y, 10, { type: 'square', speed: [80, 220], size: [2, 5], color: ['#dff6ff', '#9ae8ff'], grav: 600 }); },
      trail() { P({ type: 'star', x: this.x + rand(-4, 4), y: this.y + rand(-4, 4), vx: 0, vy: 0, life: 0.35, size: 3, color: '#bff0ff', glow: true }); },
      draw(ctx) {
        glow(ctx, this.x, this.y, 24, '#6ad8ff', 0.9);
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(G.time * 10);
        ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0); ctx.fill(); ctx.restore();
      },
    });
    return true;
  },
});

// ---------- LIGHTNING STAFF ----------
defItem('lightning', {
  name: 'Lightning Staff', rarity: 'E', uses: 3, cd: 1.1, desc: 'Call a lightning bolt down on the enemy. Dodge-able if they move fast!', ai: { t: 'auto', range: 1000 },
  use(p) {
    const e = nearestFoe(p, 1200);
    if (!e) { floatText(p.x, p.y - p.r - 30, 'No target!', '#ffffff', 14); return false; }
    sfx('buzz');
    addObj({
      target: e, owner: p, x: e.x, y: e.y, t: 0.55, lock: 0.2, bolt: null, fade: 0.3, layer: 1,
      update(dt) {
        if (this.bolt) { this.fade -= dt; return this.fade > 0; }
        this.t -= dt;
        if (this.t > this.lock && !this.target.dead) { this.x = lerp(this.x, this.target.x, 0.2); this.y = this.target.y; }
        if (Math.random() < 0.5) P({ type: 'spark', x: this.x + rand(-30, 30), y: this.y - 260 + rand(-10, 10), vx: rand(-100, 100), vy: rand(50, 200), life: 0.15, size: 2, color: '#fff27a', glow: true });
        if (this.t <= 0) {
          const top = this.y - 700;
          const gy = groundBelow(this.x, this.y - 30, 600);
          const bottom = gy !== null ? gy : this.y + 200;
          const pts = []; let x = this.x;
          for (let y = top; y < bottom; y += 28) { pts.push([x, y]); x = this.x + rand(-22, 22); }
          pts.push([this.x, bottom]);
          this.bolt = pts;
          sfx('zap'); shake(14); G.flash = 0.25; G.flashColor = '#e8f0ff';
          for (const o of foes(this.owner)) {
            if (Math.abs(o.x - this.x) < 46 + o.r * 0.5 && o.y > top && o.y < bottom + 40) { hurt(o, 16, this.owner, rand(-150, 150), -400); addEffect(o, 'stun', 0.8); }
          }
          burst(this.x, bottom, 24, { type: 'spark', speed: [200, 600], angle: -Math.PI / 2, spread: 1.3, color: ['#ffffff', '#fff27a', '#9ac8ff'], glow: true, grav: 800 });
          P({ type: 'flash', x: this.x, y: bottom, size: 160, life: 0.3, color: '#bcd8ff', glow: true });
          const tx = Math.floor(this.x / TILE), ty = Math.floor((bottom + 4) / TILE); breakTile(tx, ty);
        }
        return true;
      },
      draw(ctx) {
        if (!this.bolt) {
          const k = 1 - this.t / 0.55;
          ctx.fillStyle = `rgba(40,40,60,${0.5 + k * 0.4})`;
          for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(this.x - 40 + i * 20, this.y - 260 + Math.sin(i * 2 + G.time * 3) * 5, 22, 0, TAU); ctx.fill(); }
          ctx.strokeStyle = `rgba(255,240,120,${0.3 + k * 0.6})`; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(this.x, this.y - 240); ctx.lineTo(this.x, this.y + 30); ctx.stroke(); ctx.setLineDash([]);
          ctx.beginPath(); ctx.arc(this.x, this.y + 20, 26 * (1 - k * 0.5), 0, TAU); ctx.stroke();
          return;
        }
        const a = this.fade / 0.3;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
        for (const [w, c] of [[16, `rgba(120,160,255,${0.35 * a})`], [7, `rgba(200,220,255,${0.8 * a})`], [3, `rgba(255,255,255,${a})`]]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); this.bolt.forEach((pt, i) => i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])); ctx.stroke();
        }
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- BLACK HOLE ----------
function spawnBlackHole(x, y, owner) {
  sfx('zap'); shake(8);
  addObj({
    x, y, owner, t: 3.2, acc: 0, layer: 1, born: 0,
    update(dt) {
      this.t -= dt; this.acc += dt; this.born = Math.min(1, this.born + dt * 3);
      const tick = this.acc >= 0.25; if (tick) this.acc = 0;
      for (const e of foes(this.owner)) {
        const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (d < 420) {
          const f = (1 - d / 420) * 3400 + 700;
          e.vx = clamp(e.vx + dx / d * f * dt, -900, 900);
          e.vy = clamp(e.vy + dy / d * f * dt - GRAV * 0.55 * dt, -900, 900);
          e.knockT = Math.max(e.knockT, 0.1); e.onGround = false;
          if (d < 50 && tick) hurt(e, 3, this.owner, 0, 0, { dot: true, color: '#c86bff' });
        }
      }
      for (let k = 0; k < 2; k++) {
        const a = rand(TAU), rr = rand(120, 260);
        P({ x: this.x + Math.cos(a) * rr, y: this.y + Math.sin(a) * rr, vx: -Math.cos(a) * rr * 2.2 - Math.sin(a) * 220, vy: -Math.sin(a) * rr * 2.2 + Math.cos(a) * 220, life: 0.42, size: rand(1.5, 3), color: pick(['#c86bff', '#7a5aff', '#ffffff']), glow: true });
      }
      if (this.t <= 0) { explode(this.x, this.y, 150, 20, this.owner); return false; }
      return true;
    },
    draw(ctx) {
      const s = this.born * (1 + Math.sin(G.time * 12) * 0.04);
      glow(ctx, this.x, this.y, 140 * s, '#7a3aff', 0.6);
      ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(G.time * 4);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = ['rgba(200,120,255,0.8)', 'rgba(140,100,255,0.6)', 'rgba(255,255,255,0.5)'][i]; ctx.lineWidth = 4 - i;
        ctx.beginPath(); ctx.ellipse(0, 0, (46 + i * 12) * s, (16 + i * 4) * s, i * 1.1, 0, TAU * 0.7); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(this.x, this.y, 24 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
    },
  });
}
defItem('blackhole', {
  name: 'Black Hole', rarity: 'E', uses: 2, cd: 1, desc: 'Throw a singularity that sucks enemies in, then implodes.', ai: { t: 'auto', range: 520 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 6, vx: f * 650, vy: -220, grav: 700, r: 8, owner: p, life: 0.55,
      onHit() { spawnBlackHole(this.x, this.y, this.owner); },
      onTile() { this.dead = true; spawnBlackHole(this.x, this.y - 30, this.owner); },
      onExpire() { spawnBlackHole(this.x, this.y, this.owner); },
      draw(ctx) { glow(ctx, this.x, this.y, 26, '#9a5aff', 0.9); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(this.x, this.y, 7, 0, TAU); ctx.fill(); },
    });
    return true;
  },
});

// ---------- BOOMERANG ----------
defItem('boomerang', {
  name: 'Boomerang', rarity: 'C', cd: 0.3, desc: 'Infinite throws! Hits on the way out AND on the way back. Catch it to throw again.', ai: { t: 'shoot', range: 450, dy: 50 },
  init: () => ({ out: false }),
  use(p, inst) {
    if (inst.data.out) { sfx('empty'); return false; }
    inst.data.out = true; sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 2, vx: f * 980, vy: 0, r: 11, owner: p, life: 3.5, hitTiles: false, pierce: true, reflect: false, back: false,
      preUpdate(dt) {
        const o = this.owner;
        this.rot += dt * 25;
        if (this.age < 0.42) { this.vx *= Math.pow(0.2, dt); return; }
        if (!this.back) { this.back = true; this.hitList = []; }
        if (o.dead) { this.dead = true; return; }
        const dx = o.x - this.x, dy = o.y - this.y, d = Math.hypot(dx, dy) || 1;
        this.vx = lerp(this.vx, dx / d * 1050, 0.12); this.vy = lerp(this.vy, dy / d * 1050, 0.12);
        if (d < o.r + 16) { this.dead = true; sfx('pickup'); }
        if (Math.random() < 0.5) P({ type: 'dot', x: this.x, y: this.y, life: 0.2, size: 4, color: '#ffb35a', alpha: 0.5 });
      },
      onHit(e) { hurt(e, 10, this.owner, Math.sign(this.vx || 1) * 520, -280); },
      onDie() { inst.data.out = false; },
      draw(ctx) { drawEmojiAt(ctx, 'boomerang', this.x, this.y, 24, this.rot); },
    });
    return true;
  },
});

// ---------- SWORD ----------
defItem('sword', {
  name: 'Sword', rarity: 'C', cd: 0.38, desc: 'Fast, reliable slashes. Never breaks.', ai: { t: 'melee', range: 80 },
  use(p) {
    p.swing = { t: 0, dur: 0.22, kind: 'sword' }; sfx('slash');
    meleeHit(p, 84, 40, e => {
      hurt(e, 11, p, p.facing * 560, -320, { melee: true });
      burst(e.x, e.y, 12, { type: 'spark', speed: [200, 500], angle: p.facing > 0 ? -0.3 : Math.PI + 0.3, spread: 0.8, color: ['#ffffff', '#cfefff'], glow: true });
    });
    return true;
  },
});

// ---------- HAMMER ----------
defItem('hammer', {
  name: 'Mega Hammer', rarity: 'R', cd: 0.9, desc: 'Slow but devastating smash. Use in the air for a GROUND POUND shockwave that breaks blocks.', ai: { t: 'melee', range: 90 },
  use(p) {
    p.swing = { t: 0, dur: 0.3, kind: 'hammer' }; sfx('whoosh');
    if (!p.onGround && !p.slam) { p.slam = true; p.vy = 1500; p.knockT = 0; return true; }
    shake(5);
    meleeHit(p, 95, 45, e => {
      hurt(e, 18, p, p.facing * 980, -560, { melee: true }); sfx('bonk');
      burst(e.x, e.y, 8, { type: 'star', speed: [100, 260], size: [4, 7], color: '#ffe080', glow: true });
    });
    return true;
  },
});

// ---------- SHIELD ----------
defItem('shield', {
  name: 'Energy Shield', rarity: 'C', uses: 2, cd: 1, desc: 'A bubble that blocks ALL damage and debuffs for 4.5s. 2 uses.', ai: { t: 'buff', eff: 'shield', range: 260 },
  use(p) { if (hasEff(p, 'shield')) return false; addEffect(p, 'shield', 4.5); buffFx(p, '#4ad8ff'); sfx('shield'); return true; },
});

// ---------- POTIONS / CONSUMABLES ----------
defItem('healpotion', {
  name: 'Health Potion', rarity: 'C', uses: 1, desc: 'Instantly restore 40 HP.', ai: { t: 'heal', hp: 55 },
  use(p) { if (p.hp >= 100) { floatText(p.x, p.y - p.r - 30, 'Already full!', '#ffffff', 14); return false; } p.hp = Math.min(100, p.hp + 40); healFx(p, 40); return true; },
});
defItem('speedpotion', {
  name: 'Speed Soda', rarity: 'C', uses: 1, desc: 'Move 60% faster for 7 seconds.', ai: { t: 'buff', eff: 'speed', range: 700 },
  use(p) { addEffect(p, 'speed', 7); buffFx(p, '#7affd4'); return true; },
});
defItem('cloak', {
  name: 'Invisibility Cloak', rarity: 'R', uses: 1, desc: 'Turn almost invisible for 6 seconds. Bots lose track of you!', ai: { t: 'buff', eff: 'invis', range: 600 },
  use(p) { addEffect(p, 'invis', 6); burst(p.x, p.y, 20, { type: 'smoke', speed: [40, 150], life: [0.5, 0.9], size: [8, 14], color: '#b8b8d8', shrink: false }); sfx('tele'); return true; },
});
defItem('mushroom', {
  name: 'Mega Mushroom', rarity: 'E', uses: 1, desc: 'Become GIANT for 9s: more damage, take half knockback.', ai: { t: 'buff', eff: 'giant', range: 600 },
  use(p) { addEffect(p, 'giant', 9); buffFx(p, '#ff5a5a'); sfx('power'); shake(6); return true; },
});
defItem('feather', {
  name: 'Feather', rarity: 'C', uses: 1, desc: 'Low gravity and 4 jumps for 10 seconds.', ai: { t: 'buff', eff: 'lowgrav', range: 600 },
  use(p) { addEffect(p, 'lowgrav', 10); buffFx(p, '#ffffff'); return true; },
});
defItem('rage', {
  name: 'Rage Pepper', rarity: 'R', uses: 1, desc: 'Deal 70% more damage for 8 seconds.', ai: { t: 'buff', eff: 'rage', range: 400 },
  use(p) { addEffect(p, 'rage', 8); buffFx(p, '#ff3030'); shake(5); floatText(p.x, p.y - p.r - 30, 'RAAAGE!', '#ff3a3a', 24); return true; },
});
defItem('apple', {
  name: 'Golden Apple', rarity: 'R', uses: 1, desc: 'Heal 15 HP now, then regenerate 5 HP/s for 8 seconds.', ai: { t: 'heal', hp: 70 },
  use(p) { p.hp = Math.min(100, p.hp + 15); healFx(p, 15); addEffect(p, 'regen', 8); return true; },
});
defItem('spikes', {
  name: 'Spike Armor', rarity: 'R', uses: 1, desc: 'For 9s, touching you hurts, and melee attackers take damage back.', ai: { t: 'buff', eff: 'spikes', range: 300 },
  use(p) { addEffect(p, 'spikes', 9); buffFx(p, '#6ccf4a'); return true; },
});
defItem('vampire', {
  name: 'Vampire Fang', rarity: 'R', uses: 1, desc: 'For 10s, heal 50% of all damage you deal.', ai: { t: 'buff', eff: 'vamp', range: 400 },
  use(p) { addEffect(p, 'vamp', 10); buffFx(p, '#ff2a55'); return true; },
});
defItem('mirror', {
  name: 'Magic Mirror', rarity: 'R', uses: 1, desc: 'For 6s, projectiles that hit you bounce back at the shooter.', ai: { t: 'buff', eff: 'mirror', range: 700 },
  use(p) { addEffect(p, 'mirror', 6); buffFx(p, '#e0f4ff'); return true; },
});

// ---------- SHRINK RAY ----------
defItem('shrinkray', {
  name: 'Shrink Ray', rarity: 'R', uses: 2, cd: 0.6, desc: 'Shrink the enemy for 8s: they deal less damage and fly further when hit.', ai: { t: 'shoot', range: 900, dy: 40 },
  use(p) {
    sfx('laser'); muzzle(p, '#ff9de2', 24);
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y, vx: f * 950, vy: 0, r: 9, owner: p, life: 1.4,
      onHit(e) { addEffect(e, 'tiny', 8); hurt(e, 3, this.owner, Math.sign(this.vx) * 200, -150); burst(this.x, this.y, 14, { type: 'star', speed: [80, 260], color: ['#ff9de2', '#ffffff'], glow: true }); },
      onTile() { this.dead = true; },
      draw(ctx) {
        glow(ctx, this.x, this.y, 22, '#ff6ad0', 0.8);
        ctx.strokeStyle = '#ffd0f0'; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(this.x - Math.sign(this.vx) * i * 9, this.y, 3 + i * 2, 6 + i * 3, 0, 0, TAU); ctx.stroke(); }
      },
    });
    return true;
  },
});

// ---------- FIRE WAND ----------
defItem('firewand', {
  name: 'Fire Wand', rarity: 'C', uses: 6, cd: 0.32, desc: 'Shoot fireballs that set enemies on fire. 6 casts.', ai: { t: 'shoot', range: 800, dy: 60 },
  use(p) {
    sfx('throw'); muzzle(p, '#ff9a2a', 20);
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 2, vx: f * 860, vy: -70, grav: 280, r: 8, owner: p, life: 2,
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx) * 320, -220); addEffect(e, 'burn', 4, { src: this.owner }); fireBurst(this.x, this.y); },
      onTile() { this.dead = true; fireBurst(this.x, this.y); },
      trail() { P({ x: this.x + rand(-3, 3), y: this.y + rand(-3, 3), vx: rand(-30, 30), vy: rand(-60, 0), life: rand(0.2, 0.4), size: rand(3, 6), color: pick(['#ffdd55', '#ff8a2a', '#ff4a1a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 30, '#ff7a1a', 0.9); ball(ctx, this.x, this.y, 6, '#fff6c0', '#ffaa33'); },
    });
    return true;
  },
});
function fireBurst(x, y) { burst(x, y, 14, { speed: [80, 260], life: [0.2, 0.5], size: [3, 6], color: ['#ffdd55', '#ff8a2a', '#ff4a1a'], glow: true, grav: -200 }); sfx('pop'); }

// ---------- POISON DART ----------
defItem('dart', {
  name: 'Poison Darts', rarity: 'C', uses: 4, cd: 0.4, desc: 'Fast darts that poison enemies for 6 seconds.', ai: { t: 'shoot', range: 900, dy: 45 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 2, vx: f * 1350, vy: -40, grav: 200, r: 4, owner: p, life: 2,
      onHit(e) { hurt(e, 4, this.owner, Math.sign(this.vx) * 200, -100); addEffect(e, 'poison', 6, { src: this.owner }); burst(this.x, this.y, 10, { speed: [60, 180], color: '#8be04a', glow: true }); },
      onTile() { this.dead = true; },
      draw(ctx) {
        const a = Math.atan2(this.vy, this.vx);
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a);
        ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(4, 0); ctx.stroke();
        ctx.fillStyle = '#8be04a'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-19, -4); ctx.lineTo(-19, 4); ctx.fill();
        ctx.restore(); glow(ctx, this.x, this.y, 10, '#8be04a', 0.6);
      },
    });
    return true;
  },
});

// ---------- LAND MINE ----------
defItem('mine', {
  name: 'Land Mine', rarity: 'R', uses: 2, cd: 0.5, desc: 'Place a proximity mine that explodes when an enemy steps near. 2 mines.', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('click');
    addObj({
      x: p.x, y: p.y + p.r, owner: p, arm: 1, fuse: -1, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.arm -= dt;
        if (this.fuse > 0) { this.fuse -= dt; if (this.fuse <= 0) { explode(this.x, this.y - 8, 105, 24, this.owner); return false; } return true; }
        if (this.arm <= 0) for (const e of foes(this.owner)) if (dist(e.x, e.y, this.x, this.y - 8) < e.r + 30) { this.fuse = 0.18; sfx('beep'); }
        return true;
      },
      onBlast() { if (this.fuse < 0) this.fuse = 0.1; },
      draw(ctx) {
        const x = this.x, y = this.y;
        ctx.fillStyle = '#3a3a42'; ctx.beginPath(); ctx.ellipse(x, y - 4, 14, 6, 0, Math.PI, TAU); ctx.fill();
        ctx.fillStyle = '#5a5a66'; ctx.fillRect(x - 14, y - 4, 28, 4);
        const on = this.arm <= 0 && (Math.floor(G.time * 3) % 2 === 0 || this.fuse > 0);
        ctx.fillStyle = on ? '#ff2a2a' : '#661010'; ctx.beginPath(); ctx.arc(x, y - 9, 3, 0, TAU); ctx.fill();
        if (on) glow(ctx, x, y - 9, 16, '#ff2a2a', 0.8);
      },
    });
    return true;
  },
});

// ---------- WARP ORB ----------
defItem('warporb', {
  name: 'Warp Orb', rarity: 'R', uses: 2, cd: 0.5, desc: 'Throw an orb and teleport to wherever it lands. Great for recovery!', ai: { t: 'none' },
  use(p) {
    sfx('throw');
    const f = p.facing;
    const warp = o => {
      const q = o.owner; if (q.dead) return;
      burst(q.x, q.y, 20, { speed: [60, 240], color: ['#c86bff', '#ffffff'], glow: true });
      q.x = o.x; q.y = o.y - 6; q.vx = 0; q.vy = 0; q.jumpsUsed = 1; safePlace(q);
      burst(q.x, q.y, 24, { type: 'star', speed: [60, 260], color: ['#c86bff', '#ffffff'], glow: true });
      P({ type: 'ring', x: q.x, y: q.y, size: 4, grow: 60, lw: 5, life: 0.35, color: '#c86bff', glow: true });
      sfx('tele');
    };
    proj({
      x: p.x + f * p.r, y: p.y - 6, vx: f * 820, vy: -380, grav: 1100, r: 7, owner: p, life: 2, hitPlats: true, reflect: false,
      onTile() { this.dead = true; warp(this); },
      onHit() { warp(this); },
      onExpire() { warp(this); },
      trail() { P({ x: this.x, y: this.y, vx: 0, vy: 0, life: 0.3, size: 3, color: '#c86bff', glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 22, '#b04aff', 0.9); ball(ctx, this.x, this.y, 7, '#f0d0ff', '#7a2ad0'); },
    });
    return true;
  },
});

// ---------- BANANA PEEL ----------
defItem('banana', {
  name: 'Banana Peel', rarity: 'C', uses: 2, cd: 0.4, desc: 'Drop a peel. Enemies who step on it slip and spin out.', ai: { t: 'trap' },
  use(p) {
    sfx('click');
    addObj({
      x: p.x - p.facing * 10, y: p.y + p.r, owner: p, arm: 0.4, layer: 0, t: 25,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.arm -= dt; this.t -= dt;
        if (this.arm <= 0) for (const e of foes(this.owner)) {
          if (Math.abs(e.x - this.x) < e.r + 8 && Math.abs((e.y + e.r) - this.y) < 14) {
            addEffect(e, 'stun', 1.2); hurt(e, 5, this.owner, (e.vx >= 0 ? 1 : -1) * 750, -380); e.spin = 1; e.knockT = 0.6;
            sfx('slip'); floatText(this.x, this.y - 40, 'WHOOPS!', '#ffe14a', 22);
            return false;
          }
        }
        return this.t > 0;
      },
      draw(ctx) { drawEmojiAt(ctx, 'banana', this.x, this.y - 8, 20, 0.3); },
    });
    return true;
  },
});

// ---------- SPRING PAD ----------
defItem('spring', {
  name: 'Spring Pad', rarity: 'C', uses: 2, cd: 0.4, desc: 'Place a bouncy spring that launches anyone sky-high.', ai: { t: 'none' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('click');
    addObj({
      x: p.x + p.facing * 30, y: p.y + p.r, owner: p, t: 20, comp: 0, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.comp = Math.max(0, this.comp - dt * 4);
        for (const e of G.players) {
          if (e.dead) continue;
          if (Math.abs(e.x - this.x) < 22 + e.r * 0.5 && e.y + e.r > this.y - 22 && e.y + e.r < this.y + 2 && e.vy >= 0) {
            e.vy = -1400; e.jumpsUsed = 1; e.onGround = false; e.sqx = 0.6; e.sqy = 1.5; this.comp = 1; sfx('spring');
            burst(this.x, this.y - 16, 10, { type: 'star', speed: [80, 200], angle: -Math.PI / 2, spread: 1, color: '#ffffff', glow: true });
          }
        }
        return this.t > 0;
      },
      draw(ctx) {
        const x = this.x, y = this.y, h = 18 - this.comp * 10;
        ctx.fillStyle = '#555c6a'; ctx.fillRect(x - 18, y - 4, 36, 4);
        ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 10, y - 4);
        for (let i = 1; i <= 5; i++) ctx.lineTo(x + (i % 2 ? 10 : -10), y - 4 - h * i / 5);
        ctx.stroke();
        ctx.fillStyle = '#ff4a6a'; roundRect(ctx, x - 18, y - 8 - h, 36, 6, 3); ctx.fill();
      },
    });
    return true;
  },
});

// ---------- ROCKET LAUNCHER ----------
defItem('rocket', {
  name: 'Homing Rockets', rarity: 'E', uses: 3, cd: 0.9, desc: '3 heat-seeking rockets with big explosions. Destroys blocks.', ai: { t: 'auto', range: 1100 },
  use(p) {
    sfx('shoot'); muzzle(p, '#ffaa44', 36); shake(4);
    const f = p.facing;
    p.vx -= f * 200;
    proj({
      x: p.x + f * p.r, y: p.y - 4, vx: f * 500, vy: -60, r: 7, owner: p, life: 3.2, speed: 500,
      preUpdate(dt) {
        this.speed = Math.min(820, this.speed + dt * 500);
        const t = nearestFoe(this.owner);
        if (t && this.age > 0.12 && !hasEff(t, 'invis')) steer(this, t.x, t.y, 2.8, this.speed, dt);
        else { const a = Math.atan2(this.vy, this.vx); this.vx = Math.cos(a) * this.speed; this.vy = Math.sin(a) * this.speed; }
      },
      trail() {
        P({ type: 'smoke', x: this.x, y: this.y, vx: rand(-20, 20), vy: rand(-20, 20), life: rand(0.5, 0.9), size: rand(4, 7), color: '#9a9aa4', shrink: false });
        P({ x: this.x - this.vx * 0.02, y: this.y - this.vy * 0.02, vx: -this.vx * 0.3, vy: -this.vy * 0.3, life: 0.15, size: 5, color: pick(['#ffdd55', '#ff8a2a']), glow: true });
      },
      onHit() { explode(this.x, this.y, 110, 20, this.owner); },
      onTile() { this.dead = true; explode(this.x, this.y, 110, 20, this.owner); },
      onExpire() { explode(this.x, this.y, 110, 20, this.owner); },
      onBlast() { },
      draw(ctx) {
        const a = Math.atan2(this.vy, this.vx);
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a);
        ctx.fillStyle = '#e8e8f0'; roundRect(ctx, -12, -4.5, 20, 9, 4); ctx.fill();
        ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.moveTo(8, -4.5); ctx.lineTo(15, 0); ctx.lineTo(8, 4.5); ctx.fill();
        ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-16, -9); ctx.lineTo(-6, -4); ctx.moveTo(-12, 4); ctx.lineTo(-16, 9); ctx.lineTo(-6, 4); ctx.fill();
        ctx.restore();
        glow(ctx, this.x - Math.cos(a) * 14, this.y - Math.sin(a) * 14, 16, '#ff9a2a', 0.9);
      },
    });
    return true;
  },
});

// ---------- FIREWORKS ----------
function fwBurst(x, y, col) {
  sfx('pop');
  burst(x, y, 26, { type: 'spark', speed: [150, 420], life: [0.4, 0.8], size: [2, 3], color: [col, '#ffffff'], glow: true, grav: 300, drag: 1.5 });
  P({ type: 'flash', x, y, size: 70, life: 0.2, color: col, glow: true });
}
defItem('fireworks', {
  name: 'Fireworks', rarity: 'R', uses: 1, desc: 'Launch 5 colorful seeking fireworks into the sky.', ai: { t: 'auto', range: 800 },
  use(p) {
    sfx('throw');
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.32;
      const col = ['#ff4a6a', '#4ad8ff', '#ffe14a', '#7aff6a', '#c86bff'][i];
      proj({
        x: p.x, y: p.y - p.r, vx: Math.cos(a) * 650, vy: Math.sin(a) * 650, r: 5, owner: p, life: 2.6, col,
        preUpdate(dt) { if (this.age > 0.4) { const t = nearestFoe(this.owner); if (t) steer(this, t.x, t.y, 3.5, 620, dt); } },
        trail() { P({ type: 'spark', x: this.x, y: this.y, vx: -this.vx * 0.2 + rand(-40, 40), vy: -this.vy * 0.2 + rand(-40, 40), life: 0.25, size: 2, color: this.col, glow: true }); },
        onHit(e) { fwBurst(this.x, this.y, this.col); hurt(e, 7, this.owner, Math.sign(this.vx || 1) * 300, -260); },
        onTile() { this.dead = true; fwBurst(this.x, this.y, this.col); },
        onExpire() { fwBurst(this.x, this.y, this.col); },
        draw(ctx) { glow(ctx, this.x, this.y, 16, this.col, 1); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.x, this.y, 3, 0, TAU); ctx.fill(); },
      });
    }
    return true;
  },
});

// ---------- TORNADO ----------
defItem('tornado', {
  name: 'Tornado', rarity: 'E', uses: 2, cd: 1, desc: 'Summon a tornado that travels forward and launches enemies upward.', ai: { t: 'shoot', range: 900, dy: 120 },
  use(p) {
    sfx('whoosh');
    const f = p.facing;
    addObj({
      x: p.x + f * 40, y: p.y + p.r, vx: f * 300, owner: p, t: 4.5, acc: 0, layer: 1,
      update(dt) {
        this.t -= dt; this.acc += dt;
        this.x += this.vx * dt;
        if (solidPx(this.x + Math.sign(this.vx) * 30, this.y - 30) || this.x < 40 || this.x > WORLD_W - 40) this.vx *= -1;
        const gy = groundBelow(this.x, this.y - 60, 260);
        if (gy !== null) this.y = lerp(this.y, gy, 0.2);
        const tick = this.acc >= 0.25; if (tick) this.acc = 0;
        for (const e of foes(this.owner)) {
          if (Math.abs(e.x - this.x) < 46 + e.r * 0.5 && e.y < this.y + 10 && e.y > this.y - 170) {
            e.vy = Math.min(e.vy, -650); e.vx = this.vx * 1.3 + Math.sin(G.time * 10) * 200; e.knockT = 0.3; e.onGround = false; e.spin = 1;
            if (tick) hurt(e, 2.5, this.owner, 0, 0, { dot: true, color: '#cccccc' });
          }
        }
        if (Math.random() < 0.7) P({ type: 'square', x: this.x + rand(-40, 40), y: this.y - rand(0, 150), vx: rand(-200, 200), vy: rand(-200, -50), life: 0.5, size: rand(2, 5), color: pick(['#9a8a7a', '#6a5a4a', '#5fd35a']) });
        return this.t > 0;
      },
      draw(ctx) {
        const a = Math.min(1, this.t * 2);
        ctx.save(); ctx.globalAlpha = a * 0.75;
        for (let i = 0; i < 9; i++) {
          const yy = this.y - i * 18, w = 14 + i * 7, off = Math.sin(G.time * 9 + i * 0.8) * (6 + i * 1.5);
          ctx.strokeStyle = i % 2 ? '#c8ccd8' : '#9aa0b0'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.ellipse(this.x + off, yy, w, 6, 0, G.time * 8 + i, G.time * 8 + i + 4.5); ctx.stroke();
        }
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- DECOY ----------
defItem('decoy', {
  name: 'Decoy', rarity: 'R', uses: 1, desc: 'Drop an exploding clone of yourself and turn invisible briefly. Bots will chase the decoy!', ai: { t: 'auto', range: 500 },
  use(p) {
    sfx('tele');
    burst(p.x, p.y, 16, { type: 'smoke', speed: [40, 140], life: [0.4, 0.8], size: [8, 12], color: '#d8d8e8', shrink: false });
    addEffect(p, 'invis', 2);
    addObj({
      x: p.x, y: p.y, vy: 0, owner: p, t: 8, isDecoy: true, layer: 0, r: 20, color: p.color, facing: p.facing,
      update(dt) {
        if (!fallToGround(this, dt, 20)) return false;
        this.t -= dt;
        for (const e of foes(this.owner)) if (dist(e.x, e.y, this.x, this.y) < e.r + 22) { explode(this.x, this.y, 100, 18, this.owner); floatText(this.x, this.y - 40, 'SURPRISE!', '#ffe14a', 24); return false; }
        if (this.t <= 0) { burst(this.x, this.y, 16, { type: 'smoke', speed: [40, 140], size: [8, 12], color: '#d8d8e8', shrink: false }); return false; }
        return true;
      },
      onBlast() { this.t = 0; },
      draw(ctx) {
        const x = this.x, y = this.y, r = 20;
        const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.05);
        gr.addColorStop(0, shade(this.color, 0.45)); gr.addColorStop(0.55, this.color); gr.addColorStop(1, shade(this.color, -0.35));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = shade(this.color, -0.6); ctx.stroke();
        for (const s of [-1, 1]) {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x + this.facing * 5 + s * 7, y - 2, 4.4, 5.6, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#1a1a2a'; ctx.beginPath(); ctx.arc(x + this.facing * 6.5 + s * 7, y - 2, 2.4, 0, TAU); ctx.fill();
        }
        ctx.font = F(13); ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.strokeText(this.owner.tag, x, y - r - 18); ctx.fillStyle = this.color; ctx.fillText(this.owner.tag, x, y - r - 18);
      },
    });
    return true;
  },
});

// ---------- TURRET ----------
defItem('turret', {
  name: 'Auto Turret', rarity: 'E', uses: 1, desc: 'Deploy a turret that shoots at enemies for 10 seconds.', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('click');
    addObj({
      x: p.x, y: p.y + p.r, owner: p, t: 10, cd: 0.8, ang: p.facing > 0 ? 0 : Math.PI, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.cd -= dt;
        const e = nearestFoe(this.owner, 800);
        const cy = this.y - 18;
        if (e && !hasEff(e, 'invis')) {
          const a = Math.atan2(e.y - cy, e.x - this.x);
          let d = a - this.ang; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
          this.ang += d * 0.15;
          if (this.cd <= 0 && Math.abs(d) < 0.3 && !raycast(this.x, cy, e.x, e.y, 10)) {
            this.cd = 0.5; sfx('shoot');
            const bx = this.x + Math.cos(this.ang) * 20, by = cy + Math.sin(this.ang) * 20;
            P({ type: 'flash', x: bx, y: by, size: 20, life: 0.08, color: '#ffdd88', glow: true });
            proj({
              x: bx, y: by, vx: Math.cos(this.ang) * 950, vy: Math.sin(this.ang) * 950, r: 4, owner: this.owner, life: 1.2,
              onHit(o) { hurt(o, 4, this.owner, Math.sign(this.vx) * 240, -120); },
              onTile() { this.dead = true; burst(this.x, this.y, 3, { type: 'spark', speed: [60, 160], color: '#ffdd88', glow: true }); },
              draw(ctx) { glow(ctx, this.x, this.y, 10, '#ffcc44', 0.9); ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(this.x, this.y, 3, 0, TAU); ctx.fill(); },
            });
          }
        }
        if (this.t <= 0) { burst(this.x, this.y - 10, 12, { type: 'square', speed: [80, 260], size: [3, 6], color: ['#6a7080', '#9aa0b0'], grav: 900 }); sfx('pop'); return false; }
        return true;
      },
      onBlast() { this.t = Math.min(this.t, 0.01); },
      draw(ctx) {
        const x = this.x, y = this.y, cy = y - 18;
        ctx.fillStyle = '#4a5060'; ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x - 10, y - 14); ctx.lineTo(x + 10, y - 14); ctx.lineTo(x + 16, y); ctx.fill();
        ctx.save(); ctx.translate(x, cy); ctx.rotate(this.ang);
        ctx.fillStyle = '#7a8090'; ctx.fillRect(0, -3.5, 22, 7); ctx.restore();
        ball(ctx, x, cy, 10, '#c0c8d8', '#4a5060');
        ctx.fillStyle = this.owner.color; ctx.beginPath(); ctx.arc(x, cy, 4, 0, TAU); ctx.fill();
        glow(ctx, x, cy, 14, this.owner.color, 0.5 + Math.sin(G.time * 8) * 0.2);
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 14, y + 3, 28, 3);
        ctx.fillStyle = '#7aff8a'; ctx.fillRect(x - 14, y + 3, 28 * Math.max(0, this.t / 10), 3);
      },
    });
    return true;
  },
});

// ---------- METEOR SHOWER ----------
defItem('meteor', {
  name: 'Meteor Shower', rarity: 'L', uses: 2, cd: 1, desc: 'Rain flaming meteors down around the enemy for 4.5s. Destroys blocks.', ai: { t: 'auto', range: 1500 },
  use(p) {
    sfx('boom'); shake(8); G.flash = 0.2; G.flashColor = '#ff8a3a';
    floatText(p.x, p.y - p.r - 30, 'METEOR SHOWER!', '#ff9a3a', 24);
    addObj({
      owner: p, t: 4.5, cd: 0, layer: 1,
      update(dt) {
        this.t -= dt; this.cd -= dt;
        if (this.cd <= 0) {
          this.cd = 0.2;
          const e = nearestFoe(this.owner);
          const cx = e ? e.x : G.cam.x;
          const x = cx + rand(-420, 420);
          const topY = Math.min(G.cam.y - H / 2 / G.cam.z, e ? e.y - 650 : 0) - 60;
          proj({
            x, y: topY, vx: rand(80, 220) * pick([-1, 1]), vy: 650, grav: 500, r: 11, owner: this.owner, life: 4, hitPlats: true, reflect: false,
            trail() {
              P({ x: this.x + rand(-5, 5), y: this.y + rand(-5, 5), vx: rand(-30, 30), vy: rand(-80, -20), life: rand(0.2, 0.45), size: rand(4, 8), color: pick(['#ffdd55', '#ff8a2a', '#ff4a1a']), glow: true });
              if (Math.random() < 0.3) P({ type: 'smoke', x: this.x, y: this.y, vx: 0, vy: -30, life: 0.8, size: 7, color: '#5a5a60', shrink: false });
            },
            onHit() { explode(this.x, this.y, 80, 13, this.owner); },
            onTile() { this.dead = true; explode(this.x, this.y, 80, 13, this.owner); },
            draw(ctx) { glow(ctx, this.x, this.y, 40, '#ff6a1a', 0.9); ball(ctx, this.x, this.y, 11, '#a08070', '#3a2a22'); },
          });
        }
        return this.t > 0;
      },
      draw() { },
    });
    return true;
  },
});

// ---------- GRAVITY FLIP ----------
defItem('gravflip', {
  name: 'Gravity Flipper', rarity: 'E', uses: 2, cd: 0.7, desc: "Fire a slow gravity orb. Whoever it hits falls UP for 1.3 seconds. Dodge it!", ai: { t: 'shoot', range: 700, dy: 60 },
  use(p) {
    sfx('tele');
    const f = p.facing, h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: f * 560, vy: 0, r: 12, owner: p, life: 2,
      onHit(e) {
        if (addEffect(e, 'gravflip', 1.3)) { e.onGround = false; e.vy = Math.min(e.vy, -150); floatText(e.x, e.y - e.r - 26, 'FLIPPED!', '#c86bff', 22); }
        burst(this.x, this.y, 24, { type: 'star', speed: [60, 260], color: ['#c86bff', '#ffffff'], glow: true });
      },
      onTile() { this.dead = true; burst(this.x, this.y, 12, { type: 'star', speed: [60, 200], color: '#c86bff', glow: true }); },
      trail() { P({ x: this.x + rand(-6, 6), y: this.y + rand(-6, 6), vx: rand(-20, 20), vy: rand(-80, 80), life: 0.35, size: 3, color: pick(['#c86bff', '#ffffff']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 34, '#c86bff', 0.9); drawIcon(ctx, 'gravflip', this.x, this.y, 26, this.age * 6); },
    });
    return true;
  },
});

// ---------- TIME STOP ----------
defItem('timestop', {
  name: 'Time Stopper', rarity: 'L', uses: 1, desc: 'Freeze your enemy in time for 3s. Hits during the freeze all land at once when time resumes!', ai: { t: 'auto', range: 500 },
  use(p) {
    let any = false;
    for (const e of foes(p)) { if (addEffect(e, 'timestop', 3)) any = true; }
    if (!any) return false;
    G.tsFx = 1; sfx('tele'); sfx('power');
    P({ type: 'ring', x: p.x, y: p.y, size: 10, grow: 900, lw: 8, life: 0.6, color: '#c9b6ff', glow: true, important: true });
    floatText(p.x, p.y - p.r - 30, 'ZA WARUDO!', '#c9b6ff', 22);
    return true;
  },
});

// ---------- BUBBLE GUN ----------
defItem('bubblegun', {
  name: 'Bubble Gun', rarity: 'C', uses: 5, cd: 0.45, desc: 'Trap enemies in a floating bubble for 2 seconds.', ai: { t: 'shoot', range: 600, dy: 60 },
  use(p) {
    sfx('pop');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y, vx: f * 520, vy: -30, grav: -60, r: 11, owner: p, life: 1.6,
      preUpdate(dt) { this.vx *= Math.pow(0.6, dt); this.y += Math.sin(this.age * 10) * 0.6; },
      onHit(e) { addEffect(e, 'bubble', 2, { src: this.owner }); sfx('pop'); },
      onTile() { this.dead = true; sfx('pop'); burst(this.x, this.y, 8, { speed: [60, 160], color: '#d8f6ff', size: [1, 3] }); },
      onExpire() { burst(this.x, this.y, 8, { speed: [60, 160], color: '#d8f6ff', size: [1, 3] }); },
      draw(ctx) {
        ctx.strokeStyle = 'rgba(200,240,255,0.9)'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(160,220,255,0.2)';
        ctx.beginPath(); ctx.arc(this.x, this.y, 11, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(this.x - 4, this.y - 5, 3.5, 2, -0.7, 0, TAU); ctx.fill();
      },
    });
    return true;
  },
});

// ---------- EARTHQUAKE ----------
defItem('earthquake', {
  name: 'Earthquake', rarity: 'E', uses: 2, cd: 1, desc: 'Shake the whole arena! Grounded enemies are launched, stunned and blocks crumble.', ai: { t: 'special' },
  use(p) {
    sfx('boom'); sfx('nuke'); shake(28); G.flash = 0.15; G.flashColor = '#ffb070';
    floatText(p.x, p.y - p.r - 30, 'EARTHQUAKE!', '#ffb070', 24);
    for (const e of foes(p)) {
      if (onGroundNear(e) && dist(p.x, p.y, e.x, e.y) < 1100) { hurt(e, 15, p, Math.sign(e.x - p.x || 1) * 300, -820); addEffect(e, 'stun', 0.7); }
      for (let k = 0; k < 10; k++) breakTile(Math.floor((e.x + rand(-220, 220)) / TILE), Math.floor((e.y + rand(-40, 140)) / TILE));
    }
    for (let k = 0; k < 60; k++) {
      const s = pick(world.spots);
      if (s && dist(s.x, s.y, G.cam.x, G.cam.y) < 1100) burst(s.x, s.y + 16, 1, { type: 'square', speed: [200, 520], angle: -Math.PI / 2, spread: 0.5, size: [4, 9], color: TILE_COLORS(T.STONE), grav: 1400, life: [0.6, 1] });
    }
    return true;
  },
});

// ---------- DASH BOOTS ----------
defItem('dashboots', {
  name: 'Dash Boots', rarity: 'C', cd: 0.85, desc: 'Infinite quick dashes that bump into enemies.', ai: { t: 'move', range: 260 },
  use(p) {
    p.dash = { t: 0.17, speed: 1350, dmg: 6, kb: 550, kind: 'boots', hits: [] }; sfx('whoosh');
    burst(p.x, p.y + p.r, 8, { type: 'smoke', speed: [40, 120], angle: p.facing > 0 ? Math.PI : 0, spread: 0.6, life: [0.3, 0.5], size: [5, 8], color: '#e0e0e0', shrink: false });
    return true;
  },
});

// ---------- SAW BLADE ----------
defItem('saw', {
  name: 'Saw Blade', rarity: 'R', uses: 2, cd: 0.5, desc: 'Throw a spinning saw that rolls along the ground and bounces off walls.', ai: { t: 'shoot', range: 700, dy: 80 },
  use(p) {
    sfx('slash');
    const f = p.facing;
    addObj({
      x: p.x + f * (p.r + 6), y: p.y, vx: f * 640, vy: -150, owner: p, t: 5, rot: 0, r: 13, hits: new Map(), layer: 1,
      update(dt) {
        this.t -= dt; this.rot += this.vx * dt * 0.08;
        const nx = this.x + this.vx * dt;
        if (solidPx(nx + Math.sign(this.vx) * this.r, this.y)) { this.vx *= -1; sfx('hit'); burst(this.x + Math.sign(-this.vx) * this.r, this.y, 6, { type: 'spark', speed: [100, 300], color: '#ffe08a', glow: true }); }
        else this.x = nx;
        this.vy += GRAV * dt;
        const ny = this.y + this.vy * dt;
        if (this.vy > 0 && (solidPx(this.x, ny + this.r) || platPx(this.x, ny + this.r))) {
          this.y = Math.floor((ny + this.r) / TILE) * TILE - this.r; this.vy = 0;
          if (Math.random() < 0.6) P({ type: 'spark', x: this.x, y: this.y + this.r, vx: -this.vx * rand(0.3, 0.8), vy: rand(-200, -60), life: 0.25, size: 2, color: '#ffe08a', glow: true });
        } else if (this.vy < 0 && solidPx(this.x, ny - this.r)) this.vy = 0;
        else this.y = ny;
        for (const [k, v] of this.hits) { if (v - dt <= 0) this.hits.delete(k); else this.hits.set(k, v - dt); }
        for (const e of foes(this.owner)) {
          if (!this.hits.has(e) && dist(e.x, e.y, this.x, this.y) < e.r + this.r) {
            this.hits.set(e, 0.45); hurt(e, 10, this.owner, Math.sign(this.vx) * 450, -300);
            burst(this.x, this.y, 10, { type: 'spark', speed: [150, 400], color: ['#ffffff', '#ff6a6a'], glow: true });
          }
        }
        if (this.y > WORLD_H + 200) return false;
        if (this.t <= 0) { burst(this.x, this.y, 10, { type: 'square', speed: [80, 260], size: [3, 5], color: '#b8bcc8', grav: 900 }); return false; }
        return true;
      },
      draw(ctx) {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
        ctx.fillStyle = '#c8ccd6'; ctx.beginPath();
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, rr = i % 2 ? this.r : this.r - 4; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5a5e6a'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#5a5e6a'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- BEE HIVE ----------
defItem('bees', {
  name: 'Bee Hive', rarity: 'E', uses: 2, cd: 1, desc: 'Release an angry swarm that chases the enemy and stings them for 6s.', ai: { t: 'auto', range: 900 },
  use(p) {
    sfx('buzz');
    proj({
      x: p.x, y: p.y - p.r, vx: p.facing * 300, vy: -200, r: 14, owner: p, life: 4, hitTiles: false,
      preUpdate(dt) { const t = nearestFoe(this.owner); if (t) steer(this, t.x, t.y, 4, 430, dt); if (Math.random() < dt * 8) sfx('buzz'); },
      onHit(e) { addEffect(e, 'bees', 6, { src: this.owner }); },
      draw(ctx) {
        for (let k = 0; k < 7; k++) {
          const a = G.time * (6 + k) + k * 1.7;
          const bx = this.x + Math.cos(a) * (6 + k * 1.5), by = this.y + Math.sin(a * 1.3) * 8;
          ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.ellipse(bx, by, 4, 3, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#222'; ctx.fillRect(bx - 1, by - 3, 1.5, 6);
          ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(bx, by - 4, 2.5, 1.5, 0, 0, TAU); ctx.fill();
        }
      },
    });
    return true;
  },
});

// ---------- SLIME BOMB ----------
function slimePuddle(x, y, owner) {
  sfx('pop');
  burst(x, y, 16, { speed: [80, 260], angle: -Math.PI / 2, spread: 1.2, color: ['#5fe05f', '#3ab83a'], grav: 900, size: [3, 6] });
  addObj({
    x, y, owner, t: 6, layer: 0, vy: 0,
    update(dt) {
      if (!fallToGround(this, dt, 0)) return false;
      this.t -= dt;
      for (const e of foes(this.owner)) if (Math.abs(e.x - this.x) < 85 && Math.abs(e.y + e.r - this.y) < 36) addEffect(e, 'slimed', 0.6);
      if (Math.random() < 0.15) P({ x: this.x + rand(-70, 70), y: this.y - 2, vx: 0, vy: rand(-40, -15), life: 0.6, size: rand(2, 4), color: '#8aff8a' });
      return this.t > 0;
    },
    draw(ctx) {
      const a = Math.min(1, this.t);
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(70,200,70,0.75)'; ctx.beginPath(); ctx.ellipse(this.x, this.y - 2, 88, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(150,255,150,0.6)'; ctx.beginPath(); ctx.ellipse(this.x - 20, this.y - 4, 30, 3, 0, 0, TAU); ctx.fill();
      ctx.restore();
    },
  });
}
defItem('slime', {
  name: 'Slime Bomb', rarity: 'C', uses: 2, cd: 0.5, desc: 'Lob a goo grenade that leaves a sticky puddle. Slimed enemies move slow and jump low.', ai: { t: 'lob', range: 600, dy: 120 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 6, vx: f * 620, vy: -420, grav: 1200, r: 8, owner: p, life: 3, hitPlats: true,
      onHit(e) { slimePuddle(e.x, e.y + e.r, this.owner); addEffect(e, 'slimed', 1.5); },
      onTile() { this.dead = true; slimePuddle(this.x, this.y, this.owner); },
      draw(ctx) { ball(ctx, this.x, this.y, 8, '#aaffaa', '#2a9a2a'); },
    });
    return true;
  },
});

// ---------- BOULDER DROP ----------
defItem('boulder', {
  name: 'Boulder Drop', rarity: 'R', uses: 2, cd: 1, desc: 'Drop a huge boulder from the sky onto the enemy. BONK! Smashes blocks.', ai: { t: 'auto', range: 1100 },
  use(p) {
    const e = nearestFoe(p, 1400);
    if (!e) { floatText(p.x, p.y - p.r - 30, 'No target!', '#ffffff', 14); return false; }
    sfx('whoosh');
    addObj({
      x: e.x + e.vx * 0.25, y: e.y - 460, vy: 0, owner: p, warn: 0.5, r: 22, landed: 0, hit: false, rot: 0, layer: 1,
      update(dt) {
        if (this.landed > 0) { this.landed -= dt; return this.landed > 0; }
        if (this.warn > 0) { this.warn -= dt; return true; }
        this.vy += 2600 * dt; this.rot += dt * 2;
        const ny = this.y + this.vy * dt;
        const tx = Math.floor(this.x / TILE), ty = Math.floor((ny + this.r) / TILE), t = tileAt(tx, ty);
        if (isSolidT(t) || (t === T.PLANK && this.y + this.r <= ty * TILE + 2)) {
          if (isBreakT(t) && this.vy > 500) { breakTile(tx, ty); this.vy *= 0.55; this.y = ny; }
          else {
            this.y = ty * TILE - this.r; this.landed = 1; shake(10); sfx('land'); sfx('bonk');
            burst(this.x, this.y + this.r, 14, { type: 'smoke', speed: [60, 220], angle: -Math.PI / 2, spread: 1.5, size: [6, 10], color: '#bbb0a0', shrink: false });
          }
        } else this.y = ny;
        if (!this.hit) for (const o of foes(this.owner)) {
          if (dist(o.x, o.y, this.x, this.y) < o.r + this.r) {
            this.hit = true; hurt(o, 24, this.owner, Math.sign(o.x - this.x || 1) * 200, 450); addEffect(o, 'stun', 1);
            floatText(o.x, o.y - 50, 'BONK!', '#ffe14a', 30); sfx('bonk'); this.vy = -350;
          }
        }
        return this.y < WORLD_H + 300;
      },
      draw(ctx) {
        if (this.warn > 0) {
          const gy = groundBelow(this.x, this.y + 100, 1500);
          const k = 1 - this.warn / 0.5;
          if (gy !== null) { ctx.fillStyle = `rgba(0,0,0,${0.2 + k * 0.3})`; ctx.beginPath(); ctx.ellipse(this.x, gy, 24 * (0.5 + k * 0.5), 6, 0, 0, TAU); ctx.fill(); }
          ctx.strokeStyle = `rgba(255,60,60,${0.5 + k * 0.5})`; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(this.x - 10, this.y + 30); ctx.lineTo(this.x, this.y + 44); ctx.lineTo(this.x + 10, this.y + 30); ctx.stroke();
        }
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
        if (this.landed > 0) ctx.globalAlpha = Math.min(1, this.landed * 2);
        ball(ctx, 0, 0, this.r, '#b8aa98', '#4a4038');
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.arc(-6, 6, 5, 0, TAU); ctx.arc(8, -4, 4, 0, TAU); ctx.fill();
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- WALL BUILDER ----------
defItem('wall', {
  name: 'Brick Wall', rarity: 'C', uses: 3, cd: 0.3, desc: 'Instantly build a 3-block brick wall in front of you. Blocks projectiles!', ai: { t: 'none' },
  use(p) {
    const tx = Math.floor((p.x + p.facing * (p.r + 20)) / TILE);
    const fr = Math.floor((p.y + p.r - 1) / TILE);
    let placed = 0;
    for (let k = 0; k < 3; k++) {
      const ty = fr - k;
      if (tileAt(tx, ty) !== 0 || ty < 0 || tx < 0 || tx >= COLS) continue;
      const x0 = tx * TILE, y0 = ty * TILE;
      if (G.players.some(o => !o.dead && o.x + o.r > x0 && o.x - o.r < x0 + TILE && o.y + o.r > y0 && o.y - o.r < y0 + TILE)) continue;
      setTile(tx, ty, T.BRICK); placed++;
      burst(x0 + 16, y0 + 16, 6, { type: 'smoke', speed: [20, 80], size: [6, 10], color: '#d8c8b8', shrink: false });
    }
    if (!placed) { sfx('empty'); return false; }
    sfx('land'); shake(3);
    return true;
  },
});

// ---------- LUCKY DICE ----------
defItem('dice', {
  name: 'Lucky Dice', rarity: 'R', uses: 1, desc: 'Roll the dice: get 2 brand new random items!', ai: { t: 'now' },
  use(p) {
    p.pendingGifts = 2; sfx('lucky');
    burst(p.x, p.y, 20, { type: 'star', speed: [80, 260], color: ['#ffffff', '#ffe14a', '#ff7ab8'], glow: true });
    return true;
  },
});

// ---------- EXTRA LIFE ----------
defItem('extralife', {
  name: 'Extra Life', rarity: 'L', uses: 1, desc: 'Gain +1 life. Simple as that.', ai: { t: 'now' },
  use(p) {
    p.lives++; sfx('win');
    floatText(p.x, p.y - p.r - 30, '+1 LIFE!', '#ff7ab8', 30);
    burst(p.x, p.y, 40, { type: 'star', speed: [100, 400], color: ['#ff7ab8', '#ffffff', '#ffe14a'], glow: true });
    P({ type: 'ring', x: p.x, y: p.y, size: 10, grow: 100, lw: 8, life: 0.5, color: '#ff7ab8', glow: true });
    return true;
  },
});

// ---------- MAGNET ----------
defItem('magnet', {
  name: 'Super Magnet', rarity: 'R', uses: 2, cd: 1, desc: 'Magnetize the enemy and drag them toward you for 2.5s.', ai: { t: 'auto', range: 700 },
  use(p) {
    const e = nearestFoe(p, 1000);
    if (!e) { floatText(p.x, p.y - p.r - 30, 'No target!', '#ffffff', 14); return false; }
    addEffect(e, 'magnet', 2.5, { src: p }); sfx('power');
    const sx = p.x, sy = p.y, ex = e.x, ey = e.y;
    addObj({ t: 0.3, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { beam(ctx, sx, sy, ex, ey, '#ff4a4a', 5 * this.t / 0.3); } });
    return true;
  },
});

// ---------- NUKE ----------
defItem('nuke', {
  name: 'Tactical Nuke', rarity: 'L', uses: 1, desc: 'Place a nuke. 3 seconds later: a GIANT explosion that hurts EVERYONE, including you. RUN!', ai: { t: 'special' },
  use(p) {
    sfx('beep');
    floatText(p.x, p.y - p.r - 30, 'RUN!!!', '#ff3a3a', 30);
    addObj({
      x: p.x, y: p.y + p.r - 14, vy: 0, owner: p, t: 3.2, beep: 0, isNuke: true, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 14)) return false;
        this.t -= dt; this.beep -= dt;
        if (this.beep <= 0) { this.beep = Math.max(0.08, this.t * 0.18); sfx('beep'); }
        if (this.t <= 0) {
          explode(this.x, this.y, 330, 55, this.owner, { self: true, force: 1700 });
          for (let i = 0; i < 4; i++) P({ type: 'ring', x: this.x, y: this.y, size: 20 + i * 30, grow: 400, lw: 14, life: 0.7 + i * 0.15, color: '#ffe8a0', glow: true, important: true });
          burst(this.x, this.y, 60, { type: 'smoke', speed: [60, 500], life: [1, 2], size: [20, 40], color: ['#6a6060', '#4a4040', '#8a7a70'], drag: 1.5, grav: -150, shrink: false });
          return false;
        }
        return true;
      },
      onBlast() { },
      draw(ctx) {
        const k = 1 - this.t / 3.2;
        const pul = (Math.sin(G.time * (6 + k * 20)) + 1) / 2;
        ctx.strokeStyle = `rgba(255,40,40,${0.25 + pul * 0.4})`; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.arc(this.x, this.y, 330, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,40,40,${0.05 + pul * 0.06})`; ctx.fill();
        ball(ctx, this.x, this.y, 14, '#e8e070', '#6a6a20');
        drawEmojiAt(ctx, 'nuke', this.x, this.y, 16);
        glow(ctx, this.x, this.y, 40, '#ff3030', 0.4 + pul * 0.5);
        ctx.font = F(18); ctx.textAlign = 'center'; ctx.fillStyle = '#ff4a4a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
        const s = Math.max(0, this.t).toFixed(1);
        ctx.strokeText(s, this.x, this.y - 26); ctx.fillText(s, this.x, this.y - 26);
      },
    });
    return true;
  },
});

// ---------- MEGA LASER ----------
defItem('megalaser', {
  name: 'Rainbow Mega Laser', rarity: 'L', uses: 2, cd: 1, desc: 'Channel a colossal rainbow beam for 1.6s that melts through blocks and enemies.', ai: { t: 'shoot', range: 1300, dy: 34 },
  use(p) {
    p.channel = 1.6; sfx('laser'); sfx('power'); shake(8);
    addObj({
      owner: p, t: 1.6, acc: 0, layer: 1, x1: p.x, y1: p.y, x2: p.x,
      update(dt) {
        const o = this.owner;
        if (o.dead) return false;
        this.t -= dt; this.acc += dt;
        const h = aimOrigin(o), v = aimVec(o);
        this.x1 = h.x; this.y1 = h.y; this.a = Math.atan2(v.y, v.x);
        let ex = h.x, ey = h.y;
        for (let d = 0; d < 1500; d += 8) {
          ex = h.x + v.x * d; ey = h.y + v.y * d;
          for (const k of [-12, 12]) {
            const tx = Math.floor((ex - v.y * k) / TILE), ty = Math.floor((ey + v.x * k) / TILE);
            if (isBreakT(tileAt(tx, ty))) breakTile(tx, ty);
          }
          if (solidPx(ex, ey)) break;
        }
        this.x2 = ex; this.y2 = ey;
        if (this.acc >= 0.1) {
          this.acc = 0;
          const L = Math.hypot(ex - h.x, ey - h.y);
          for (const e of foes(o)) {
            const rx = e.x - h.x, ry = e.y - h.y, along = rx * v.x + ry * v.y, perp = Math.abs(rx * v.y - ry * v.x);
            if (along > -e.r && along < L + e.r && perp < e.r + 24) hurt(e, 5, o, v.x * 560, -150 + v.y * 300);
          }
        }
        shake(5);
        for (let k = 0; k < 3; k++) { const u = Math.random(); P({ x: lerp(h.x, ex, u) + rand(-20, 20) * v.y, y: lerp(h.y, ey, u) + rand(-20, 20) * v.x, vx: rand(-60, 60), vy: rand(-120, 120), life: 0.35, size: rand(2, 4), color: pick(['#ff4a4a', '#ffa23a', '#ffe14a', '#4aff7a', '#4ad8ff', '#c86bff']), glow: true }); }
        burst(ex, ey, 2, { type: 'spark', speed: [200, 500], color: ['#ffffff', '#ffe14a'], glow: true, life: [0.1, 0.3] });
        o.channel = Math.max(o.channel, 0.02);
        return this.t > 0;
      },
      draw(ctx) {
        const k = Math.min(1, this.t * 4, (1.6 - this.t) * 8);
        const w = 26 * k * (1 + Math.sin(G.time * 40) * 0.08);
        const cols = ['#ff4a4a', '#ffa23a', '#ffe14a', '#4aff7a', '#4ad8ff', '#c86bff'];
        const L = Math.hypot(this.x2 - this.x1, (this.y2 || this.y1) - this.y1);
        ctx.save(); ctx.translate(this.x1, this.y1); ctx.rotate(this.a || 0); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        cols.forEach((c, i) => {
          const off = (i - 2.5) * w * 0.28;
          ctx.strokeStyle = rgba(c, 0.55); ctx.lineWidth = w * 0.4;
          ctx.beginPath(); ctx.moveTo(0, off); ctx.lineTo(L, off); ctx.stroke();
        });
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = w * 0.45; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke();
        ctx.restore();
        glow(ctx, this.x1, this.y1, 60 * k, '#ffffff', 0.8);
        glow(ctx, this.x2, this.y2 === undefined ? this.y1 : this.y2, 70 * k, '#ffe14a', 0.8);
      },
    });
    return true;
  },
});
