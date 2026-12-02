'use strict';
// ============================================================
//  ARSENAL: 20 more weapons + ★ SPECIAL moves for many more items
//  (epics and the strongest rares), longer special cooldowns
// ============================================================

// ---------- shared helpers ----------
// a shot along the live aim (works inside burstFire, after the use() call returned)
function aimShot(p, speed, spread, o) {
  const h = aimOrigin(p), a = aimAng(p) + rand(-spread, spread);
  return proj(Object.assign({ x: h.x + Math.cos(a) * 14, y: h.y + Math.sin(a) * 14, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, owner: p, noAim: true }, o));
}
// returning blade (chakram, moon blade, saber throw)
function boomer(p, o) {
  const h = p.handPos(), sp = o.speed || 900;
  return proj({
    x: h.x, y: h.y, vx: p.facing * sp, vy: o.vy || 0, r: o.r || 12, owner: p, life: o.life || 2.4, pierce: true, hitTiles: false, back: false, out: o.out || 0.42,
    preUpdate(dt) {
      const ow = this.owner;
      if (this.age > this.out) {
        if (!this.back) { this.back = true; this.hitList = []; }
        if (ow.dead) { this.dead = true; return; }
        steer(this, ow.x, ow.y, 14, sp * 1.15, dt);
        if (dist(this.x, this.y, ow.x, ow.y) < ow.r + 12) this.dead = true;
      }
      if (o.trail && Math.random() < 0.6) P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.3, size: 3, color: pick(o.trail), glow: true });
    },
    onHit(e) { hurt(e, o.dmg, this.owner, Math.sign(this.vx || 1) * (o.kb || 380), -220); if (o.hit) o.hit(e); },
    draw(ctx) { if (o.glow) glow(ctx, this.x, this.y, this.r * 2.4, o.glow, 0.7); drawIcon(ctx, o.icon, this.x, this.y, o.size || this.r * 2.8, this.age * 20); },
  });
}
// n shots in a ring around the player
function ringShot(p, n, speed, o) {
  const ox = o.x !== undefined ? o.x : p.x, oy = o.y !== undefined ? o.y : p.y;
  for (let k = 0; k < n; k++) {
    const a = k * TAU / n + (o.off || 0);
    proj({
      x: ox + Math.cos(a) * 22, y: oy + Math.sin(a) * 22, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: o.r || 8, owner: p, life: o.life || 0.8, noAim: true, pierce: !!o.pierce, hitTiles: o.tiles !== false, ang: a,
      onHit(e) { hurt(e, o.dmg, this.owner, Math.cos(a) * 420, Math.sin(a) * 300 - 200); if (o.hit) o.hit(e); },
      draw(ctx) { if (o.icon) { glow(ctx, this.x, this.y, this.r * 2.2, o.col || '#ffffff', 0.6); drawIcon(ctx, o.icon, this.x, this.y, o.size || this.r * 3, o.spin ? this.age * 16 : this.ang + Math.PI / 4); } else { glow(ctx, this.x, this.y, this.r * 2.6, o.col, 0.9); ball(ctx, this.x, this.y, this.r * 0.7, '#ffffff', o.col); } },
    });
  }
}
// lightning to every enemy in range
function chainZap(p, rad, dmg, stun, cols) {
  const bolts = [];
  for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < rad) { bolts.push(boltPts(p.x, p.y, e.x, e.y, 12, 22)); hurt(e, dmg, p, Math.sign(e.x - p.x || 1) * 420, -320); if (stun) addEffect(e, 'stun', stun); burst(e.x, e.y, 10, { type: 'spark', speed: [100, 320], color: ['#9ae8ff', '#ffffff'], glow: true }); }
  if (!bolts.length) return false;
  sfx('zap'); shake(6);
  fxObj(0.3, function (ctx) { for (const b of bolts) drawBolt(ctx, b, this.t / this.t0, cols && cols[0], cols && cols[1]); });
  return true;
}
// a lightning bolt from the sky onto x
function skyBolt(p, x, dmg, stun) {
  const gy0 = groundBelow(x, -200, 3000), gy = gy0 === null ? p.y + 200 : gy0;
  const b = boltPts(x + rand(-30, 30), gy - 620, x, gy, 12, 26);
  sfx('zap'); shake(8); G.flash = Math.max(G.flash || 0, 0.1); G.flashColor = '#d8ecff';
  for (const e of foes(p)) if (Math.abs(e.x - x) < 48 + e.r && e.y < gy + 20 && e.y > gy - 640) { hurt(e, dmg, p, Math.sign(e.x - x || 1) * 300, -600); if (stun) addEffect(e, 'stun', stun); }
  P({ type: 'ring', x, y: gy, size: 8, grow: 90, lw: 6, life: 0.3, color: '#9ad8ff', glow: true });
  burst(x, gy, 14, { type: 'spark', speed: [100, 400], angle: -Math.PI / 2, spread: 1.4, color: ['#ffffff', '#9ae8ff'], glow: true });
  fxObj(0.3, function (ctx) { drawBolt(ctx, b, this.t / this.t0); });
}
// orbital beam straight down onto x after a warning
function beamDown(owner, x, warn, dmg, o = {}) {
  const col = o.col || '#ff3a5a', w = o.w || 34;
  const gy0 = groundBelow(x, -200, 3000), gy = gy0 === null ? WORLD_H + 200 : gy0;
  addObj({
    x, t: warn, fire: 0.4, done: false, layer: 2, owner,
    update(dt) {
      if (this.t > 0) { this.t -= dt; return true; }
      if (!this.done) {
        this.done = true; sfx('laser'); sfx('boom'); shake(12);
        for (const e of foes(this.owner)) if (Math.abs(e.x - this.x) < w + e.r && e.y < gy + 30) { hurt(e, dmg, this.owner, Math.sign(e.x - this.x || 1) * 320, -850); if (o.onHit) o.onHit(e); }
        burst(this.x, gy, 26, { speed: [150, 520], angle: -Math.PI / 2, spread: 1.3, life: [0.3, 0.7], size: [4, 9], color: [col, '#ffffff', '#ffd27a'], glow: true });
        P({ type: 'ring', x: this.x, y: gy, size: 10, grow: w * 4, lw: 8, life: 0.4, color: col, glow: true, important: true });
      }
      this.fire -= dt; return this.fire > 0;
    },
    draw(ctx) {
      if (this.t > 0) {
        const k = 1 - this.t / warn, a = 0.35 + 0.5 * Math.abs(Math.sin(G.time * 16));
        ctx.save(); ctx.strokeStyle = rgba(col, a); ctx.lineWidth = 2 + k * 3; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -G.time * 120;
        ctx.beginPath(); ctx.moveTo(this.x, gy - 1400); ctx.lineTo(this.x, gy); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.ellipse(this.x, gy - 2, w * (0.6 + k * 0.6), 8, 0, 0, TAU); ctx.stroke(); ctx.restore();
        return;
      }
      const k = this.fire / 0.4;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createLinearGradient(this.x - w, 0, this.x + w, 0);
      gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.3, rgba(col, 0.8 * k)); gr.addColorStop(0.5, `rgba(255,255,255,${k})`); gr.addColorStop(0.7, rgba(col, 0.8 * k)); gr.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = gr; ctx.fillRect(this.x - w * 1.2, gy - 1600, w * 2.4, 1600);
      ctx.restore(); glow(ctx, this.x, gy, w * 3 * k, col, 0.9);
    },
  });
}
// pulls enemies toward a point for a while
function pullField(owner, x, y, rad, t, str, col, end) {
  addObj({
    x, y, t, t0: t, owner, layer: 0,
    update(dt) {
      this.t -= dt;
      for (const e of foes(this.owner)) { const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy); if (d < rad && d > 12) { e.vx += dx / d * str * dt; e.vy += dy / d * str * dt * 0.7; } }
      if (Math.random() < 0.8) { const a = rand(TAU), r = rand(rad * 0.4, rad); P({ x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2, vy: -Math.sin(a) * r * 2, life: 0.45, size: rand(2, 4), color: col, glow: true }); }
      if (this.t <= 0) { if (end) end(this); return false; }
      return true;
    },
    draw(ctx) { const k = Math.min(1, this.t * 3); ctx.save(); ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([14, 12]); ctx.lineDashOffset = G.time * 80; ctx.beginPath(); ctx.arc(this.x, this.y, rad * (0.6 + 0.4 * (this.t / this.t0)), 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); glow(ctx, this.x, this.y, 60, col, 0.6 * k); },
  });
}
// spikes / pillars erupting along the ground in front of the player
function groundSpikes(p, n, step, dmg, cols, onHit) {
  const f = p.facing, sx = p.x, sy = p.y, hit = new Set(); let k = 0;
  burstFire(p, n, 0.07, () => {
    k++;
    const x = sx + f * (20 + k * step), gy = groundBelow(x, sy - 120, 420); if (gy === null) return;
    sfx('bonk');
    for (const e of foes(p)) if (!hit.has(e) && Math.abs(e.x - x) < 30 + e.r && e.y > gy - 150 && e.y < gy + 10) { hit.add(e); hurt(e, dmg, p, f * 220, -760); if (onHit) onHit(e); }
    burst(x, gy, 10, { type: 'square', speed: [150, 420], angle: -Math.PI / 2, spread: 0.8, size: [3, 7], color: cols, grav: 1400 });
    fxObj(0.45, function (ctx) {
      const kk = this.t / this.t0, h = 80 * Math.min(1, (1 - kk) * 6) * (0.4 + 0.6 * kk);
      ctx.save(); ctx.globalAlpha = Math.min(1, kk * 2.5);
      const gr = ctx.createLinearGradient(0, gy - h, 0, gy); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[cols.length - 1]);
      ctx.fillStyle = gr; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
      for (const [dx, s] of [[-14, 0.7], [0, 1], [14, 0.75]]) { ctx.beginPath(); ctx.moveTo(x + dx - 11, gy); ctx.lineTo(x + dx, gy - h * s); ctx.lineTo(x + dx + 11, gy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    });
  });
}
// a homing missile
function homer(p, x, y, vx, vy, dmg, o = {}) {
  return proj({
    x, y, vx, vy, r: o.r || 7, owner: p, life: o.life || 2.4, noAim: true, hitPlats: false,
    preUpdate(dt) { if (this.age > (o.delay || 0.18)) { const e = nearestFoe(this.owner, 1200); if (e) steer(this, e.x, e.y, o.turn || 6, o.speed || 820, dt); } },
    onHit() { explode(this.x, this.y, o.rad || 60, dmg, this.owner, { destroy: false, force: 600 }); },
    onTile() { this.dead = true; explode(this.x, this.y, o.rad || 60, dmg, this.owner, { destroy: false, force: 600 }); },
    trail() { if (Math.random() < 0.8) P({ type: 'smoke', x: this.x, y: this.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.4, size: 5, color: o.smoke || '#bbbbbb', shrink: false, alpha: 0.6 }); P({ x: this.x, y: this.y, vx: -this.vx * 0.1, vy: -this.vy * 0.1, life: 0.12, size: 4, color: o.fire || '#ffb02a', glow: true }); },
    draw(ctx) { drawIcon(ctx, o.icon || 'missiles', this.x, this.y, o.size || 22, Math.atan2(this.vy, this.vx) + (o.rotOff || 0)); },
  });
}
// a lingering cloud that poisons / slows enemies inside
function gasCloud(owner, x, y, rad, t, eff, col) {
  addObj({
    x, y, t, t0: t, owner, layer: 2, tick: 0,
    update(dt) {
      this.t -= dt; this.tick -= dt;
      if (this.tick <= 0) { this.tick = 0.3; for (const e of foes(this.owner)) if (dist(e.x, e.y, this.x, this.y) < rad + e.r) addEffect(e, eff, 1.2, { src: this.owner }); }
      if (Math.random() < 0.6) P({ type: 'smoke', x: this.x + rand(-rad, rad) * 0.8, y: this.y + rand(-rad, rad) * 0.5, vx: rand(-15, 15), vy: rand(-25, -5), life: rand(0.8, 1.4), size: rand(14, 26), color: col, alpha: 0.5, shrink: false });
      return this.t > 0;
    },
    draw(ctx) { glow(ctx, this.x, this.y, rad * 1.2, col, 0.35 * Math.min(1, this.t)); },
  });
}

// ======================= SPECIALS for epics =======================
defSpecial('handcannon', {
  name: 'Grapeshot', cd: 5, desc: 'Blast 6 cannonballs in a wide spread (6 each).', ai: { t: 'shoot', range: 420, dy: 80 },
  use(p) {
    sfx('boom'); shake(9); muzzle(p, '#ffd27a', 56); p.vx -= p.facing * 380; const h = p.handPos();
    for (const a of [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3]) proj({ x: h.x, y: h.y, vx: Math.cos(a) * 950 * p.facing, vy: Math.sin(a) * 950, grav: 500, r: 7, owner: p, life: 1.2,
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx) * 420, -220); }, draw(ctx) { ball(ctx, this.x, this.y, 7, '#6a6a7a', '#0a0a12'); } });
    return true;
  },
});
defSpecial('pepper', { name: 'Fire Breath', cd: 5, desc: 'Breathe a roaring cone of fire for 1.4s.', ai: { t: 'shoot', range: 260, dy: 70 }, use(p) { return ITEMS.dragon.use(p); } });
defSpecial('electronet', {
  name: 'Shock Pulse', cd: 5, desc: 'An electric ring: enemies near you are shocked (8) and stuck for 1s.', ai: { t: 'auto', range: 220 },
  use(p) {
    sfx('zap'); P({ type: 'ring', x: p.x, y: p.y, size: 20, grow: 220, lw: 8, life: 0.35, color: '#9ae8ff', glow: true, important: true });
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 230) { hurt(e, 8, p, Math.sign(e.x - p.x || 1) * 200, -200); addEffect(e, 'trapped', 1, { x: e.x }); }
    burst(p.x, p.y, 24, { type: 'spark', speed: [200, 500], color: ['#9ae8ff', '#ffffff'], glow: true });
    return true;
  },
});
defSpecial('ghost', {
  name: 'Spook', cd: 5, desc: 'BOO! Enemies nearby are scared: 8 damage, stunned and slowed.', ai: { t: 'auto', range: 300 },
  use(p) {
    sfx('whoosh'); floatText(p.x, p.y - p.r - 40, 'BOO!', '#e8e8ff', 34);
    burst(p.x, p.y, 26, { type: 'smoke', speed: [120, 360], life: [0.5, 0.9], size: [10, 18], color: ['#e8e8ff', '#b8b8e8'], shrink: false, alpha: 0.6 });
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 320) { hurt(e, 8, p, Math.sign(e.x - p.x || 1) * 500, -300); addEffect(e, 'stun', 0.5); addEffect(e, 'slow', 2.5); }
    return true;
  },
});
defSpecial('raincloud', {
  name: 'Thunderclap', cd: 5, desc: 'A lightning bolt strikes the enemy from the sky (15 + stun).', ai: { t: 'auto', range: 900 },
  use(p) { const e = nearestFoe(p, 1100); if (!e) return false; skyBolt(p, e.x + e.vx * 0.1, 15, 0.7); return true; },
});
defSpecial('missiles', {
  name: 'Missile Barrage', cd: 6, desc: 'Fire 6 mini homing missiles in a row.', ai: { t: 'auto', range: 900 },
  use(p) {
    burstFire(p, 6, 0.09, k => { sfx('jet'); const h = p.handPos(); homer(p, h.x, h.y - 6, p.facing * 300, -500 + k * 60, 6, { rad: 55, size: 18 }); });
    return true;
  },
});
defSpecial('minigun', {
  name: 'Bullet Storm', cd: 5, desc: '30 bullets in one second, follows your aim.', ai: { t: 'shoot', range: 650, dy: 60 },
  use(p) {
    p.channel = 1; sfx('buzz');
    burstFire(p, 30, 0.033, () => {
      p.channel = Math.max(p.channel, 0.05); p.recoil = 0.05; sfx('shoot');
      aimShot(p, 1600, 0.14, { r: 4, life: 0.7, onHit(e) { hurt(e, 1.6, this.owner, Math.sign(this.vx) * 160, -60); }, onTile() { this.dead = true; }, draw(ctx) { ctx.strokeStyle = '#ff8a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 0.012, this.y - this.vy * 0.012); ctx.stroke(); } });
    });
    return true;
  },
});
defSpecial('ufo', {
  name: 'Mothership Ray', cd: 6, desc: 'A UFO beam fires down on the enemy after a short warning (20).', ai: { t: 'auto', range: 1000 },
  use(p) { const e = nearestFoe(p, 1300); if (!e) return false; sfx('beep'); beamDown(p, e.x + e.vx * 0.4, 0.55, 20, { col: '#6aff9a', w: 32 }); return true; },
});
defSpecial('volcano', {
  name: 'Eruption', cd: 6, desc: '8 lava rocks burst out of the ground around you.', ai: { t: 'auto', range: 280 },
  use(p) {
    sfx('boom'); shake(10);
    for (let k = 0; k < 8; k++) proj({ x: p.x, y: p.y, vx: rand(-520, 520), vy: rand(-1000, -650), grav: 1500, r: 9, owner: p, life: 2.5, hitPlats: true, noAim: true,
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx || 1) * 300, -300); addEffect(e, 'burn', 2, { src: this.owner }); },
      onTile() { this.dead = true; burst(this.x, this.y, 8, { speed: [60, 200], angle: -Math.PI / 2, spread: 1.2, color: ['#ffdd55', '#ff6a1a'], glow: true }); },
      trail() { P({ x: this.x, y: this.y, vx: 0, vy: 0, life: 0.25, size: 5, color: pick(['#ffdd55', '#ff6a1a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 22, '#ff6a1a', 0.8); ball(ctx, this.x, this.y, 9, '#ff9a3a', '#5a1a0a'); } });
    return true;
  },
});
defSpecial('katana', {
  name: 'Thousand Cuts', cd: 5, desc: 'Dash through the enemy, then 4 extra slashes cut them.', ai: { t: 'move', range: 320 },
  use(p) {
    sfx('slash'); sfx('whoosh');
    p.dash = { t: 0.3, speed: 1250, dmg: 9, kb: 300, kind: 'katana', hits: [], onHit(o) {
      let n = 0; addObj({ t: 0.08, layer: 2, update(dt) { this.t -= dt; if (this.t <= 0) { this.t = 0.09; n++; if (!o.dead) { hurt(o, 4, p, rand(-200, 200), -150); sfx('slash'); burst(o.x, o.y, 8, { type: 'spark', speed: [200, 500], color: ['#ffffff', '#ff4a6a'], glow: true }); } } return n < 4; }, draw() { } });
    } };
    return true;
  },
});
defSpecial('rocketfist', {
  name: 'Mega Punch', cd: 5, desc: 'A GIANT rocket fist that plows through enemies (16 + huge knockback).', ai: { t: 'shoot', range: 700, dy: 60 },
  use(p) {
    sfx('jet'); sfx('boom'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 1000, vy: 0, r: 26, owner: p, life: 1.2, pierce: true, hitTiles: false,
      onHit(e) { hurt(e, 16, this.owner, Math.sign(this.vx) * 1150, -500); shake(10); burst(e.x, e.y, 20, { type: 'spark', speed: [200, 600], color: ['#ffffff', '#ffd27a'], glow: true }); },
      trail() { P({ type: 'smoke', x: this.x - Math.sign(this.vx) * 26, y: this.y, vx: 0, vy: -10, life: 0.5, size: 12, color: '#aaaaaa', shrink: false, alpha: 0.6 }); },
      draw(ctx) { drawIcon(ctx, 'rocketfist', this.x, this.y, 76, Math.atan2(this.vy, this.vx) + (this.vx < 0 ? Math.PI : 0), this.vx < 0 ? -1 : 1); } });
    return true;
  },
});
defSpecial('cluster', {
  name: 'Carpet Bomb', cd: 6, desc: '7 bombs drop in a line across the enemy.', ai: { t: 'auto', range: 1000 },
  use(p) {
    const e = nearestFoe(p, 1300); if (!e) return false; sfx('buzz');
    for (let k = 0; k < 7; k++) skyStrike(p, e.x + (k - 3) * 70, 0.35 + k * 0.08, 70, 7, { r: 12, trail: ['#bbbbbb', '#888888'], draw: (ctx, o) => drawIcon(ctx, 'cluster', o.x, o.y, 26) });
    return true;
  },
});
defSpecial('gravhammer', {
  name: 'Gravity Well', cd: 6, desc: 'Pull every enemy close to you for 1s, then SLAM (16).', ai: { t: 'auto', range: 380 },
  use(p) {
    sfx('tele');
    pullField(p, p.x, p.y, 420, 1, 2600, '#7a6aff', f => {
      const o = f.owner; if (o.dead) return; sfx('boom'); shake(14); p.swing = { t: 0, dur: 0.25, kind: 'hammer' };
      P({ type: 'ring', x: o.x, y: o.y, size: 10, grow: 160, lw: 10, life: 0.35, color: '#c8a8ff', glow: true, important: true });
      for (const e of foes(o)) if (dist(e.x, e.y, o.x, o.y) < 170) hurt(e, 16, o, Math.sign(e.x - o.x || 1) * 700, -650);
    });
    return true;
  },
});
defSpecial('sniper', {
  name: 'Piercing Rail', cd: 6, desc: 'A rail shot that goes through everyone in the line (28).', ai: { t: 'shoot', range: 1300, dy: 40 },
  use(p) {
    const h = aimOrigin(p), v = aimVec(p); sfx('laser'); sfx('boom'); shake(8); muzzle(p, '#9ae8ff', 40);
    const L = hitLine(p, h.x, h.y, v.x, v.y, 1600, 14, e => { hurt(e, 28, p, v.x * 900, -350 + v.y * 300); burst(e.x, e.y, 16, { type: 'spark', speed: [200, 600], color: ['#ffffff', '#9ae8ff'], glow: true }); });
    fxObj(0.4, function (ctx) { const k = this.t / this.t0; beam(ctx, h.x, h.y, h.x + v.x * L, h.y + v.y * L, '#6ad8ff', 10 * k); });
    return true;
  },
});
defSpecial('portal', { name: 'Blink', cd: 3, desc: 'Short-range teleport where you aim.', ai: { t: 'move', range: 300 }, use(p) { return ITEMS.rewind.alt.use(p); } });
defSpecial('minions', {
  name: 'Battle Cry', cd: 6, desc: 'Get Rage and Speed for 4 seconds.', ai: { t: 'buff', eff: 'rage', range: 500 },
  use(p) { addEffect(p, 'rage', 4); addEffect(p, 'speed', 4); sfx('power'); floatText(p.x, p.y - p.r - 40, 'CHARGE!', '#ff5a3a', 28); P({ type: 'ring', x: p.x, y: p.y, size: 10, grow: 120, lw: 6, life: 0.4, color: '#ff5a3a', glow: true }); return true; },
});
defSpecial('frostnova', {
  name: 'Ice Spikes', cd: 5, desc: 'A row of ice spikes erupts in front of you (12 + freeze).', ai: { t: 'shoot', range: 380, dy: 60 },
  use(p) { sfx('freeze'); groundSpikes(p, 6, 55, 12, ['#ffffff', '#bff0ff', '#6ad8ff'], e => addEffect(e, 'frozen', 1.2)); return true; },
});
defSpecial('tesla', {
  name: 'Overcharge', cd: 5, desc: 'Lightning jumps to every enemy within range (12 + stun).', ai: { t: 'auto', range: 450 },
  use(p) { return chainZap(p, 480, 12, 0.5); },
});
defSpecial('saber', {
  name: 'Saber Throw', cd: 4, desc: 'Throw the saber: it cuts on the way out AND back (10 each).', ai: { t: 'shoot', range: 500, dy: 60 },
  use(p) { sfx('whoosh'); boomer(p, { dmg: 10, r: 18, speed: 950, icon: 'saber', size: 60, glow: '#6ad8ff' }); return true; },
});
defSpecial('chicken', {
  name: 'Egg Bombs', cd: 5, desc: 'Lob 3 exploding eggs.', ai: { t: 'lob', range: 520, dy: 140 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    for (const [vx, vy] of [[420, -600], [600, -520], [780, -440]]) proj({ x: h.x, y: h.y - 6, vx: p.facing * vx, vy, grav: 1300, r: 8, owner: p, life: 2.5, hitPlats: true,
      onHit() { explode(this.x, this.y, 70, 8, this.owner, { destroy: false }); }, onTile() { this.dead = true; explode(this.x, this.y, 70, 8, this.owner, { destroy: false }); },
      draw(ctx) { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.age * 8); ctx.fillStyle = '#fff8e8'; ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 7, 9, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); } });
    return true;
  },
});
defSpecial('lightning', {
  name: 'Storm Call', cd: 6, desc: '3 lightning bolts strike where the enemy is.', ai: { t: 'auto', range: 900 },
  use(p) { const e0 = nearestFoe(p, 1100); if (!e0) return false; burstFire(p, 3, 0.28, () => { const e = nearestFoe(p, 1300); if (e) skyBolt(p, e.x + e.vx * 0.1, 10, 0.3); }); return true; },
});
defSpecial('blackhole', {
  name: 'White Hole', cd: 6, desc: 'The opposite of a black hole: blasts every enemy away from you (10).', ai: { t: 'auto', range: 300 },
  use(p) {
    sfx('tele'); sfx('boom'); shake(12); G.flash = 0.15; G.flashColor = '#ffffff';
    P({ type: 'ring', x: p.x, y: p.y, size: 20, grow: 340, lw: 12, life: 0.45, color: '#ffffff', glow: true, important: true });
    for (const e of foes(p)) { const d = dist(e.x, e.y, p.x, p.y); if (d < 360) hurt(e, 10, p, Math.sign(e.x - p.x || 1) * (1300 - d), -600); }
    return true;
  },
});
defSpecial('mushroom', {
  name: 'Spore Cloud', cd: 6, desc: 'A poison cloud forms around you for 4 seconds.', ai: { t: 'auto', range: 160 },
  use(p) { sfx('pop'); gasCloud(p, p.x, p.y, 150, 4, 'poison', '#a86aff'); return true; },
});
defSpecial('rocket', {
  name: 'Rocket Jump', cd: 5, desc: 'An explosion under your feet launches you up and hurts enemies (12).', ai: { t: 'auto', range: 160 },
  use(p) {
    sfx('boom'); shake(8); p.vy = -1150; p.onGround = false;
    P({ type: 'flash', x: p.x, y: p.y + p.r, size: 160, life: 0.25, color: '#ffd27a', glow: true });
    burst(p.x, p.y + p.r, 24, { speed: [150, 450], angle: Math.PI / 2, spread: 1.4, color: ['#fff07a', '#ff8a1a', '#888888'], glow: true });
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 150) hurt(e, 12, p, Math.sign(e.x - p.x || 1) * 700, -500);
    return true;
  },
});
defSpecial('tornado', {
  name: 'Twister Dash', cd: 5, desc: 'Spin forward like a tornado, launching enemies UP (10).', ai: { t: 'move', range: 320 },
  use(p) {
    p.spin = 1; sfx('whoosh');
    p.dash = { t: 0.4, speed: 1000, dmg: 10, kb: 200, kind: 'tornado', hits: [], onHit(o) { o.vy = -1100; o.onGround = false; } };
    burst(p.x, p.y, 20, { type: 'smoke', speed: [100, 300], color: '#c8d0d8', size: [8, 14], shrink: false, alpha: 0.6 });
    return true;
  },
});
defSpecial('turret', {
  name: 'Bullet Ring', cd: 5, desc: '12 bullets fly out in every direction (5 each).', ai: { t: 'auto', range: 300 },
  use(p) { sfx('shoot'); sfx('buzz'); ringShot(p, 12, 1000, { dmg: 5, r: 5, col: '#ffe08a', life: 0.6 }); return true; },
});
defSpecial('gravflip', {
  name: 'Anti-Gravity Field', cd: 6, desc: 'Enemies near you float and slow down for 3 seconds.', ai: { t: 'auto', range: 260 },
  use(p) {
    sfx('tele'); P({ type: 'ring', x: p.x, y: p.y, size: 20, grow: 260, lw: 8, life: 0.5, color: '#c86bff', glow: true, important: true });
    let n = 0; for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 280) { n++; addEffect(e, 'lowgrav', 3); addEffect(e, 'slow', 3); e.vy = Math.min(e.vy, -350); e.onGround = false; }
    return true;
  },
});
defSpecial('earthquake', {
  name: 'Fissure', cd: 6, desc: 'Rock spikes rip up out of the ground in front of you (14).', ai: { t: 'shoot', range: 420, dy: 60 },
  use(p) { if (!needGround(p)) return false; shake(10); groundSpikes(p, 7, 58, 14, ['#c8b08a', '#8a6a4a', '#5a4030']); return true; },
});
defSpecial('bees', {
  name: 'Killer Swarm', cd: 6, desc: '8 angry bees chase the enemy (3 + poison each).', ai: { t: 'auto', range: 800 },
  use(p) {
    sfx('buzz');
    for (let k = 0; k < 8; k++) proj({ x: p.x, y: p.y - 10, vx: rand(-400, 400), vy: rand(-500, -200), r: 6, owner: p, life: 3, noAim: true, hitTiles: false,
      preUpdate(dt) { const e = nearestFoe(this.owner, 1200); if (e) steer(this, e.x + Math.sin(this.age * 9 + k) * 30, e.y, 7, 560, dt); },
      onHit(e) { hurt(e, 3, this.owner, rand(-120, 120), -80); addEffect(e, 'poison', 2, { src: this.owner }); },
      draw(ctx) { ctx.save(); ctx.translate(this.x, this.y); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 6, 4.5, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-1, -5, 3, 2, Math.sin(G.time * 60), 0, TAU); ctx.fill(); ctx.restore(); } });
    return true;
  },
});

// ======================= SPECIALS for strong rares =======================
defSpecial('laser', {
  name: 'Overload Beam', cd: 5, desc: 'A thick beam that hits everyone in the line (16).', ai: { t: 'shoot', range: 1000, dy: 40 },
  use(p) {
    const h = aimOrigin(p), v = aimVec(p); sfx('laser'); shake(5);
    const L = hitLine(p, h.x, h.y, v.x, v.y, 1200, 20, e => hurt(e, 16, p, v.x * 600, -250));
    fxObj(0.35, function (ctx) { const k = this.t / this.t0; beam(ctx, h.x, h.y, h.x + v.x * L, h.y + v.y * L, '#ff3a5a', 16 * k); });
    return true;
  },
});
defSpecial('hammer', {
  name: 'Ground Pound', cd: 5, desc: 'Smash the ground: a shockwave hits enemies near you (12 + stun).', ai: { t: 'auto', range: 180 },
  use(p) {
    if (!needGround(p)) return false; p.swing = { t: 0, dur: 0.25, kind: 'hammer' }; sfx('boom'); shake(12);
    P({ type: 'ring', x: p.x, y: p.y + p.r, size: 10, grow: 180, lw: 10, life: 0.35, color: '#e8d8b0', glow: true, important: true });
    burst(p.x, p.y + p.r, 22, { type: 'square', speed: [150, 420], angle: -Math.PI / 2, spread: 1.4, size: [3, 7], color: ['#c8b08a', '#8a6a4a'], grav: 1400 });
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 190 && onGroundNear(e)) { hurt(e, 12, p, Math.sign(e.x - p.x || 1) * 450, -700); addEffect(e, 'stun', 0.8); }
    return true;
  },
});
defSpecial('bow', {
  name: 'Arrow Rain', cd: 6, desc: '10 arrows rain down on the enemy (4 each).', ai: { t: 'auto', range: 1000 },
  use(p) {
    const e = nearestFoe(p, 1300); if (!e) return false; sfx('whip'); const cx = e.x;
    burstFire(p, 10, 0.06, () => proj({ x: cx + rand(-130, 130), y: e.y - 560, vx: rand(-40, 40), vy: 1200, r: 5, owner: p, life: 1.2, hitPlats: true, noAim: true,
      onHit(o) { hurt(o, 4, this.owner, rand(-150, 150), -100); }, onTile() { this.dead = true; burst(this.x, this.y, 4, { type: 'square', speed: [60, 160], size: [2, 3], color: '#a8743d', grav: 900 }); },
      draw(ctx) { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(Math.atan2(this.vy, this.vx)); ctx.fillStyle = '#c8ccd6'; ctx.fillRect(-16, -1.5, 18, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(-20, -3, 6, 6); ctx.restore(); } }));
    return true;
  },
});
defSpecial('saw', {
  name: 'Saw Storm', cd: 5, desc: '3 bouncing saw blades in a fan (7 each).', ai: { t: 'shoot', range: 600, dy: 80 },
  use(p) {
    sfx('whoosh'); const h = p.handPos();
    for (const a of [-0.25, 0, 0.25]) proj({ x: h.x, y: h.y, vx: Math.cos(a) * 750 * p.facing, vy: Math.sin(a) * 750, r: 14, owner: p, life: 1.8, pierce: true, bounces: 0,
      onHit(e) { hurt(e, 7, this.owner, Math.sign(this.vx) * 300, -200); addEffect(e, 'bleed', 1.5, { src: this.owner }); },
      onTile(tx, ty, nx) { if (++this.bounces > 3) { this.dead = true; return; } if (solidPx(nx, this.y)) this.vx = -this.vx; else this.vy = -this.vy; sfx('click'); },
      draw(ctx) { drawIcon(ctx, 'saw', this.x, this.y, 34, this.age * 20); } });
    return true;
  },
});
defSpecial('flail', {
  name: 'Spin Cycle', cd: 5, desc: 'Spin the flail around you, hitting 3 times (6 each).', ai: { t: 'auto', range: 150 },
  use(p) {
    p.spin = 1; sfx('whoosh');
    burstFire(p, 3, 0.15, () => { sfx('whip'); P({ type: 'ring', x: p.x, y: p.y, size: 40, grow: 110, lw: 6, life: 0.2, color: '#c8ccd6', glow: true }); for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 150) hurt(e, 6, p, Math.sign(e.x - p.x || 1) * 450, -300, { melee: true }); });
    return true;
  },
});
defSpecial('dragon', {
  name: 'Fireball Volley', cd: 5, desc: '3 exploding fireballs in a row.', ai: { t: 'shoot', range: 700, dy: 80 },
  use(p) {
    burstFire(p, 3, 0.15, () => { sfx('shoot'); aimShot(p, 820, 0.05, { r: 10, life: 1.4, onHit() { explode(this.x, this.y, 60, 7, this.owner, { destroy: false }); }, onTile() { this.dead = true; explode(this.x, this.y, 60, 7, this.owner, { destroy: false }); }, trail() { P({ x: this.x, y: this.y, vx: 0, vy: 0, life: 0.25, size: 6, color: pick(['#ffdd55', '#ff6a1a']), glow: true }); }, draw(ctx) { glow(ctx, this.x, this.y, 24, '#ff6a1a', 0.9); ball(ctx, this.x, this.y, 9, '#ffdd55', '#ff4a1a'); } }); });
    return true;
  },
});
defSpecial('sonic', {
  name: 'Sonic Boom', cd: 5, desc: 'A huge sound ring that blasts everyone away from you (8).', ai: { t: 'auto', range: 260 },
  use(p) {
    sfx('boom'); sfx('whoosh'); shake(8);
    for (let k = 0; k < 3; k++) P({ type: 'ring', x: p.x, y: p.y, size: 10 + k * 20, grow: 260, lw: 6, life: 0.4 + k * 0.08, color: '#c8e8ff', glow: true });
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 280) hurt(e, 8, p, Math.sign(e.x - p.x || 1) * 1050, -500);
    return true;
  },
});
defSpecial('plasma', {
  name: 'Plasma Nova', cd: 5, desc: '8 plasma balls burst out around you (6 each).', ai: { t: 'auto', range: 300 },
  use(p) { sfx('laser'); ringShot(p, 8, 700, { dmg: 6, r: 9, col: '#c86bff', life: 0.7 }); return true; },
});

// ======================= 20 MORE WEAPONS =======================
defItem('waterpistol', {
  name: 'Water Pistol', rarity: 'C', uses: 10, cd: 0.16, desc: 'Squirt water! Little damage but a lot of push.', ai: { t: 'shoot', range: 500, dy: 50 },
  use(p) {
    sfx('pop'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 950, vy: -60, grav: 500, r: 6, owner: p, life: 0.8,
      onHit(e) { hurt(e, 2, this.owner, Math.sign(this.vx) * 420, -140); burst(this.x, this.y, 6, { speed: [60, 200], size: [2, 4], color: ['#9ad8ff', '#ffffff'], grav: 800 }); },
      onTile() { this.dead = true; burst(this.x, this.y, 5, { speed: [40, 160], size: [2, 3], color: '#9ad8ff', grav: 800 }); },
      draw(ctx) { ctx.fillStyle = 'rgba(120,200,255,0.9)'; ctx.beginPath(); ctx.arc(this.x, this.y, 5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(this.x - 1.5, this.y - 1.5, 1.8, 0, TAU); ctx.fill(); } });
    return true;
  },
});
defItem('rubberduck', {
  name: 'Rubber Duck', rarity: 'C', uses: 3, cd: 0.5, desc: 'A squeaky duck that bounces around (7). QUACK!', ai: { t: 'lob', range: 520, dy: 120 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 620, vy: -420, grav: 1400, r: 11, owner: p, life: 3, hitPlats: true, bounces: 0,
      onHit(e) { hurt(e, 7, this.owner, Math.sign(this.vx || 1) * 450, -380); floatText(e.x, e.y - e.r - 24, 'QUACK!', '#ffe14a', 20); sfx('pop'); },
      onTile(tx, ty, nx) { if (++this.bounces > 4) { this.dead = true; return; } sfx('spring'); if (solidPx(nx, this.y)) this.vx = -this.vx * 0.8; else this.vy = -Math.abs(this.vy) * 0.72; },
      draw(ctx) { drawIcon(ctx, 'rubberduck', this.x, this.y, 30, Math.sin(this.age * 10) * 0.4, this.vx < 0 ? -1 : 1); } });
    return true;
  },
});
defItem('bat', {
  name: 'Baseball Bat', rarity: 'C', cd: 0.6, desc: 'Infinite. A big swing with big knockback (8). Sometimes a HOME RUN!', ai: { t: 'melee', range: 80 },
  use(p) {
    p.swing = { t: 0, dur: 0.2, kind: 'hammer' }; sfx('whoosh');
    meleeHit(p, 80, 40, e => { const hr = Math.random() < 0.15; hurt(e, hr ? 12 : 8, p, p.facing * (hr ? 1500 : 850), hr ? -800 : -480, { melee: true }); sfx('bonk'); if (hr) { floatText(e.x, e.y - e.r - 28, 'HOME RUN!', '#ffd24a', 28); shake(10); } });
    return true;
  },
});
defItem('kunai', {
  name: 'Kunai', rarity: 'C', uses: 4, cd: 0.3, desc: 'Fast ninja knives (6) that make the enemy bleed.', ai: { t: 'shoot', range: 700, dy: 50 },
  use(p) {
    sfx('whip'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 1300, vy: 0, r: 5, owner: p, life: 0.9,
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx) * 260, -140); addEffect(e, 'bleed', 2, { src: this.owner }); },
      draw(ctx) { drawIcon(ctx, 'kunai', this.x, this.y, 30, Math.atan2(this.vy, this.vx) + Math.PI / 4); } });
    return true;
  },
});
defItem('stinkbomb', {
  name: 'Stink Bomb', rarity: 'C', uses: 2, cd: 0.6, desc: 'Breaks into a smelly cloud that poisons for 4 seconds.', ai: { t: 'lob', range: 480, dy: 140 },
  use(p) {
    sfx('throw'); const h = p.handPos(); const pop = (x, y, o) => { sfx('pop'); gasCloud(o, x, y - 30, 110, 4, 'poison', '#8be04a'); };
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 560, vy: -420, grav: 1200, r: 8, owner: p, life: 2.5, hitPlats: true,
      onHit(e) { pop(e.x, e.y + e.r, this.owner); }, onTile() { this.dead = true; pop(this.x, this.y, this.owner); },
      draw(ctx) { drawIcon(ctx, 'stinkbomb', this.x, this.y, 24, this.age * 6); } });
    return true;
  },
});
defItem('plunger', {
  name: 'Plunger Gun', rarity: 'C', uses: 3, cd: 0.6, desc: 'Shoots a sticky plunger that YANKS the enemy toward you.', ai: { t: 'shoot', range: 600, dy: 50 },
  use(p) {
    sfx('pop'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 1000, vy: 0, r: 8, owner: p, life: 0.8,
      onHit(e) { const o = this.owner; hurt(e, 4, o, Math.sign(o.x - e.x || 1) * 750, -320); floatText(e.x, e.y - e.r - 24, 'YANK!', '#ff5a5a', 18); },
      draw(ctx) { const o = this.owner; ctx.strokeStyle = 'rgba(80,60,40,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(this.x, this.y); ctx.stroke(); drawIcon(ctx, 'plunger', this.x, this.y, 26, Math.atan2(this.vy, this.vx) + Math.PI / 2); } });
    return true;
  },
});
defItem('chakram', {
  name: 'Chakram', rarity: 'R', uses: 3, cd: 0.5, desc: 'A spinning ring blade that flies out and comes back (8 each way).', ai: { t: 'shoot', range: 450, dy: 60 },
  use(p) { sfx('whoosh'); boomer(p, { dmg: 8, r: 13, speed: 900, icon: 'chakram', size: 34, trail: ['#ffd24a', '#ffffff'] }); return true; },
});
defItem('harpoon', {
  name: 'Harpoon Gun', rarity: 'R', uses: 3, cd: 0.7, desc: 'Spear the enemy (10) and reel them in close.', ai: { t: 'shoot', range: 750, dy: 50 },
  use(p) {
    sfx('shoot'); const h = p.handPos(); p.vx -= p.facing * 120;
    proj({ x: h.x, y: h.y, vx: p.facing * 1250, vy: 0, r: 7, owner: p, life: 0.9,
      onHit(e) { const o = this.owner; hurt(e, 10, o, Math.sign(o.x - e.x || 1) * 950, -380); sfx('snap'); },
      draw(ctx) { const o = this.owner; ctx.strokeStyle = 'rgba(200,200,210,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(this.x, this.y); ctx.stroke(); ctx.setLineDash([]); drawIcon(ctx, 'harpoon', this.x, this.y, 40, Math.atan2(this.vy, this.vx) + Math.PI / 4); } });
    return true;
  },
});
defItem('cactus', {
  name: 'Cactus Bomb', rarity: 'R', uses: 2, cd: 0.6, desc: 'Lands and bursts into 12 flying needles (4 each).', ai: { t: 'lob', range: 480, dy: 140 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    const pop = (x, y, o) => { sfx('pop'); burst(x, y, 12, { speed: [80, 260], color: ['#4ac84a', '#2a8a3a'], size: [3, 6], grav: 700 }); ringShot(o, 12, 760, { x, y: y - 14, dmg: 4, r: 4, col: '#9ae05a', life: 0.45 }); };
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 560, vy: -420, grav: 1200, r: 10, owner: p, life: 2.5, hitPlats: true,
      onHit(e) { pop(this.x, this.y, this.owner); }, onTile() { this.dead = true; pop(this.x, this.y, this.owner); },
      draw(ctx) { drawIcon(ctx, 'cactus', this.x, this.y, 30, this.age * 6); } });
    return true;
  },
});
defItem('icelance', {
  name: 'Ice Lance', rarity: 'R', uses: 3, cd: 0.5, desc: 'A piercing icicle (9) that slows everything it hits.', ai: { t: 'shoot', range: 800, dy: 50 },
  use(p) {
    sfx('freeze'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 1150, vy: 0, r: 8, owner: p, life: 1, pierce: true,
      onHit(e) { hurt(e, 9, this.owner, Math.sign(this.vx) * 300, -160); addEffect(e, 'slow', 2.5); },
      trail() { P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.25, size: 2.5, color: '#bff0ff', glow: true }); },
      draw(ctx) { drawIcon(ctx, 'icelance', this.x, this.y, 44, Math.atan2(this.vy, this.vx) + Math.PI / 4); } });
    return true;
  },
});
defItem('battleaxe', {
  name: 'Battle Axe', rarity: 'R', cd: 0.7, desc: 'Infinite. A heavy chop (12) that makes the enemy bleed.', ai: { t: 'melee', range: 90 },
  use(p) {
    p.swing = { t: 0, dur: 0.24, kind: 'hammer' }; sfx('slash');
    meleeHit(p, 90, 45, e => { hurt(e, 12, p, p.facing * 650, -380, { melee: true }); addEffect(e, 'bleed', 2.5, { src: p }); burst(e.x, e.y, 10, { type: 'spark', speed: [150, 400], color: ['#ffffff', '#e0304a'], glow: true }); });
    return true;
  },
});
defItem('toxic', {
  name: 'Toxic Sprayer', rarity: 'R', uses: 2, cd: 0.8, desc: 'Spray poison goo in front of you for 0.7s (poisons).', ai: { t: 'shoot', range: 300, dy: 60 },
  use(p) {
    sfx('slip');
    burstFire(p, 14, 0.05, () => aimShot(p, 620, 0.18, { r: 7, life: 0.42, grav: 300, pierce: true,
      onHit(e) { hurt(e, 1.5, this.owner, Math.sign(this.vx) * 120, -40); addEffect(e, 'poison', 2.5, { src: this.owner }); },
      onTile() { this.dead = true; },
      draw(ctx) { ctx.fillStyle = 'rgba(140,230,80,0.8)'; ctx.beginPath(); ctx.arc(this.x, this.y, 6 + this.age * 12, 0, TAU); ctx.fill(); } }));
    return true;
  },
});
defItem('railgun', {
  name: 'Railgun', rarity: 'E', uses: 3, cd: 0.9, desc: 'An instant energy rail that pierces through everyone (18).', ai: { t: 'shoot', range: 1200, dy: 40 },
  use(p) {
    const h = aimOrigin(p), v = aimVec(p); sfx('laser'); shake(5); muzzle(p, '#6ad8ff', 36);
    const L = hitLine(p, h.x, h.y, v.x, v.y, 1400, 12, e => hurt(e, 18, p, v.x * 750, -300 + v.y * 250));
    fxObj(0.3, function (ctx) { const k = this.t / this.t0; beam(ctx, h.x, h.y, h.x + v.x * L, h.y + v.y * L, '#6ad8ff', 8 * k); });
    return true;
  },
  alt: {
    name: 'Overcharge Fan', cd: 6, desc: '3 rails at once in a fan (14 each).', ai: { t: 'shoot', range: 1100, dy: 160 },
    use(p) {
      const h = aimOrigin(p), a0 = aimAng(p); sfx('laser'); sfx('zap'); shake(8);
      for (const da of [-0.16, 0, 0.16]) {
        const vx = Math.cos(a0 + da), vy = Math.sin(a0 + da);
        const L = hitLine(p, h.x, h.y, vx, vy, 1400, 12, e => hurt(e, 14, p, vx * 700, -300));
        fxObj(0.35, function (ctx) { const k = this.t / this.t0; beam(ctx, h.x, h.y, h.x + vx * L, h.y + vy * L, '#c86bff', 8 * k); });
      }
      return true;
    },
  },
});
defItem('flamethrower', {
  name: 'Flamethrower', rarity: 'E', uses: 2, cd: 0.4, desc: 'A long blast of fire for 0.9s that sets enemies on fire.', ai: { t: 'shoot', range: 320, dy: 60 },
  use(p) {
    sfx('jet'); p.channel = 0.9;
    burstFire(p, 18, 0.05, () => { p.channel = Math.max(p.channel, 0.05); aimShot(p, 700, 0.16, { r: 10, life: 0.45, pierce: true, hitTiles: true,
      onHit(e) { hurt(e, 1.5, this.owner, Math.sign(this.vx) * 140, -60); addEffect(e, 'burn', 2.5, { src: this.owner }); },
      onTile() { this.dead = true; },
      draw(ctx) { const k = this.age / 0.45, s = 8 + k * 22; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = k < 0.3 ? 'rgba(255,240,140,0.7)' : k < 0.6 ? 'rgba(255,150,40,0.55)' : 'rgba(200,60,20,0.35)'; ctx.beginPath(); ctx.arc(this.x, this.y, s, 0, TAU); ctx.fill(); ctx.restore(); } }); });
    return true;
  },
  alt: {
    name: 'Napalm Line', cd: 6, desc: 'Leaves 3 pools of fire on the ground in front of you.', ai: { t: 'shoot', range: 350, dy: 80 },
    use(p) { sfx('boom'); for (let k = 0; k < 3; k++) { const x = p.x + p.facing * (90 + k * 130); burst(x, p.y, 14, { speed: [80, 300], color: ['#fff07a', '#ff8a1a'], glow: true }); firePool(x, p.y, p, 4); } return true; },
  },
});
defItem('moonblade', {
  name: 'Moon Blade', rarity: 'E', uses: 3, cd: 0.55, desc: 'A huge glowing crescent that flies out and comes back (11 each way).', ai: { t: 'shoot', range: 500, dy: 70 },
  use(p) { sfx('slash'); boomer(p, { dmg: 11, r: 20, speed: 950, icon: 'moonblade', size: 54, glow: '#9ab8ff', trail: ['#c8d8ff', '#ffffff'] }); return true; },
  alt: {
    name: 'Lunar Eclipse', cd: 6, desc: '8 crescents slice out in every direction (8 each).', ai: { t: 'auto', range: 320 },
    use(p) { sfx('slash'); sfx('power'); ringShot(p, 8, 800, { dmg: 8, r: 16, icon: 'moonblade', size: 40, col: '#9ab8ff', pierce: true, tiles: false, life: 0.55 }); return true; },
  },
});
defItem('drone', {
  name: 'Attack Drone', rarity: 'E', uses: 1, desc: 'A drone flies with you for 12s and shoots the enemy (4 per shot).', ai: { t: 'auto', range: 700 },
  use(p) {
    sfx('beep'); sfx('jet');
    addObj({ owner: p, x: p.x, y: p.y - 60, t: 12, tick: 0.6, layer: 2, ph: rand(TAU),
      update(dt) {
        const o = this.owner; if (o.dead) return false; this.t -= dt; this.tick -= dt;
        const tx = o.x - o.facing * 40 + Math.sin(G.time * 2 + this.ph) * 20, ty = o.y - 80 + Math.sin(G.time * 3) * 10;
        this.x += (tx - this.x) * Math.min(1, dt * 5); this.y += (ty - this.y) * Math.min(1, dt * 5);
        if (this.tick <= 0) {
          const e = nearestFoe(o, 650);
          if (e) { this.tick = 0.6; sfx('shoot'); const a = Math.atan2(e.y - this.y, e.x - this.x);
            proj({ x: this.x, y: this.y, vx: Math.cos(a) * 1100, vy: Math.sin(a) * 1100, r: 4, owner: o, life: 0.8, noAim: true, onHit(t) { hurt(t, 4, this.owner, Math.sign(this.vx) * 200, -100); }, draw(ctx) { glow(ctx, this.x, this.y, 12, '#ff4a4a', 0.9); ball(ctx, this.x, this.y, 3, '#ffffff', '#ff4a4a'); } });
          } else this.tick = 0.2;
        }
        return this.t > 0;
      },
      draw(ctx) { const k = Math.min(1, this.t); ctx.globalAlpha = k; drawIcon(ctx, 'drone', this.x, this.y, 38, Math.sin(G.time * 4) * 0.1); ctx.globalAlpha = 1; if (this.t < 2 && Math.floor(this.t * 6) % 2) glow(ctx, this.x, this.y, 20, '#ff4a4a', 0.6); } });
    return true;
  },
  alt: {
    name: 'Kamikaze', cd: 5, desc: 'Send a drone diving into the enemy: BOOM (18).', ai: { t: 'auto', range: 900 },
    use(p) { if (!nearestFoe(p, 1300)) return false; sfx('beep'); homer(p, p.x, p.y - 50, p.facing * 200, -300, 18, { rad: 100, icon: 'drone', size: 34, speed: 700, turn: 5, rotOff: 0, smoke: '#777777' }); return true; },
  },
});
function thunderSpear(p, vx, vy) {
  const h = p.handPos();
  return proj({ x: h.x, y: h.y - 6, vx: p.facing * vx, vy, grav: 700, r: 8, owner: p, life: 2, hitPlats: true,
    onHit(e) { hurt(e, 10, this.owner, Math.sign(this.vx) * 400, -200); skyBolt(this.owner, this.x, 10, 0.3); },
    onTile() { this.dead = true; skyBolt(this.owner, this.x, 10, 0.3); },
    trail() { if (Math.random() < 0.5) P({ type: 'spark', x: this.x, y: this.y, vx: rand(-80, 80), vy: rand(-80, 80), life: 0.15, size: 2, color: '#9ae8ff', glow: true }); },
    draw(ctx) { drawIcon(ctx, 'thunderspear', this.x, this.y, 60, Math.atan2(this.vy, this.vx) + Math.PI / 4); } });
}
defItem('thunderspear', {
  name: 'Thunder Spear', rarity: 'E', uses: 3, cd: 0.6, desc: 'Throw a spear (10). Where it lands, lightning strikes (10).', ai: { t: 'lob', range: 650, dy: 100 },
  use(p) { sfx('whip'); thunderSpear(p, 1000, -220); return true; },
  alt: {
    name: 'Javelin Volley', cd: 6, desc: 'Throw 3 thunder spears at once.', ai: { t: 'lob', range: 650, dy: 160 },
    use(p) { sfx('whip'); sfx('zap'); for (const [vx, vy] of [[850, -420], [1000, -220], [1150, -40]]) thunderSpear(p, vx, vy); return true; },
  },
});
defItem('deathray', {
  name: 'Death Ray', rarity: 'L', uses: 3, cd: 1, desc: 'A satellite laser hits the enemy from space after a short warning (24).', ai: { t: 'auto', range: 1100 },
  use(p) { const e = nearestFoe(p, 1400); if (!e) return false; sfx('beep'); beamDown(p, e.x + e.vx * 0.45, 0.6, 24, { col: '#ff3a5a', w: 36 }); return true; },
  alt: {
    name: 'Orbital Sweep', cd: 7, desc: '5 space lasers strike one after another across the enemy (18 each).', ai: { t: 'auto', range: 1100 },
    use(p) { const e = nearestFoe(p, 1400); if (!e) return false; sfx('beep'); const d = Math.sign(e.x - p.x) || 1; for (let k = 0; k < 5; k++) beamDown(p, e.x + d * (k - 2) * 85, 0.5 + k * 0.16, 18, { col: '#ff6a3a', w: 30 }); return true; },
  },
});
defItem('hellfire', {
  name: 'Hellfire Gauntlet', rarity: 'L', uses: 4, cd: 0.7, desc: 'Shoot a dark fireball: big blast (18) that leaves fire behind.', ai: { t: 'shoot', range: 800, dy: 80 },
  use(p) {
    sfx('shoot'); sfx('power'); const h = p.handPos();
    const blow = (x, y, o) => { explode(x, y, 110, 18, o, { destroy: true }); firePool(x, y, o, 3); };
    proj({ x: h.x, y: h.y, vx: p.facing * 800, vy: 0, r: 14, owner: p, life: 1.6,
      onHit() { blow(this.x, this.y, this.owner); }, onTile() { this.dead = true; blow(this.x, this.y, this.owner); },
      trail() { P({ x: this.x, y: this.y, vx: rand(-40, 40), vy: rand(-60, 0), life: 0.35, size: rand(6, 10), color: pick(['#a01aff', '#ff3a1a', '#2a0a2a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 40, '#a01aff', 0.9); ball(ctx, this.x, this.y, 13, '#ff6a3a', '#2a0a2a'); } });
    return true;
  },
  alt: {
    name: 'Hellstorm', cd: 7, desc: '8 dark fireballs rain down around the enemy (8 each).', ai: { t: 'auto', range: 1100 },
    use(p) {
      const e = nearestFoe(p, 1400); if (!e) return false; sfx('buzz');
      for (let k = 0; k < 8; k++) skyStrike(p, e.x + rand(-180, 180), 0.3 + k * 0.12, 70, 8, { r: 14, destroy: false, trail: ['#a01aff', '#ff3a1a', '#ffb02a'], draw: (ctx, o) => { glow(ctx, o.x, o.y, 36, '#a01aff', 0.9); ball(ctx, o.x, o.y, 13, '#ff6a3a', '#2a0a2a'); } });
      return true;
    },
  },
});
defItem('bazooka', {
  name: 'Bazooka', rarity: 'L', uses: 3, cd: 1, desc: 'A speeding rocket with a HUGE explosion (24).', ai: { t: 'shoot', range: 900, dy: 80 },
  use(p) {
    sfx('jet'); sfx('boom'); shake(6); const h = p.handPos(); p.vx -= p.facing * 350;
    burst(h.x - p.facing * 40, h.y, 12, { type: 'smoke', speed: [60, 200], life: [0.4, 0.8], size: [8, 14], color: '#aaaaaa', shrink: false });
    proj({ x: h.x, y: h.y, vx: p.facing * 500, vy: 0, r: 9, owner: p, life: 2,
      preUpdate(dt) { const s = Math.hypot(this.vx, this.vy), ns = Math.min(1500, s + 1800 * dt); this.vx *= ns / s; this.vy *= ns / s; },
      onHit() { explode(this.x, this.y, 140, 24, this.owner); }, onTile() { this.dead = true; explode(this.x, this.y, 140, 24, this.owner); },
      trail() { P({ type: 'smoke', x: this.x, y: this.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.6, size: 9, color: '#bbbbbb', shrink: false, alpha: 0.6 }); P({ x: this.x, y: this.y, vx: -this.vx * 0.1, vy: -this.vy * 0.1, life: 0.15, size: 6, color: '#ffb02a', glow: true }); },
      draw(ctx) { drawIcon(ctx, 'missiles', this.x, this.y, 34, Math.atan2(this.vy, this.vx)); } });
    return true;
  },
  alt: {
    name: 'Rocket Barrage', cd: 7, desc: '4 homing rockets that chase the enemy (10 each).', ai: { t: 'auto', range: 1000 },
    use(p) { burstFire(p, 4, 0.14, k => { sfx('jet'); const h = p.handPos(); homer(p, h.x, h.y - 6, p.facing * 400, -350 + k * 120, 10, { rad: 75, size: 26 }); }); return true; },
  },
});

Object.assign(HOLD, {
  waterpistol: { dx: 6, gun: 1, s: 0.9 }, rubberduck: { s: 0.8 }, bat: { rot: 0.5, s: 1.15, swing: Math.PI / 2 + 0.5 }, kunai: { rot: Math.PI / 4, s: 0.8 },
  stinkbomb: { s: 0.8 }, plunger: { dx: 6, gun: 1 }, chakram: { s: 0.85 }, harpoon: { dx: 8, s: 1.15, gun: 1 }, cactus: { s: 0.85 },
  icelance: { rot: Math.PI / 4, s: 1 }, battleaxe: { rot: 0.4, s: 1.15, swing: Math.PI / 2 + 0.5 }, toxic: { dx: 6, gun: 1 }, railgun: { dx: 8, s: 1.15, gun: 1 },
  flamethrower: { dx: 8, s: 1.15, gun: 1 }, moonblade: { s: 1 }, drone: { s: 0.85 }, thunderspear: { rot: Math.PI / 4, s: 1.3 }, deathray: { s: 0.9 },
  hellfire: { s: 0.9 }, bazooka: { dx: 6, s: 1.25, gun: 1 },
});

// ======================= 6 MORE MYTHICS =======================
function foxWisp(p, x, y, vx, vy, dmg, delay) {
  return proj({ x, y, vx, vy, r: 8, owner: p, life: 2.6, hitTiles: false,
    preUpdate(dt) { if (this.age > delay) { const e = nearestFoe(this.owner, 1300); if (e) steer(this, e.x, e.y, 7, 720, dt); } else { this.vx *= Math.pow(0.15, dt); this.vy *= Math.pow(0.15, dt); } },
    onHit(e) { hurt(e, dmg, this.owner, Math.sign(this.vx || 1) * 260, -160); addEffect(e, 'burn', 1.5, { src: this.owner }); burst(this.x, this.y, 10, { type: 'star', speed: [80, 240], color: ['#ff9ad8', '#6ad8ff', '#ffffff'], glow: true }); },
    trail() { P({ x: this.x, y: this.y, vx: rand(-20, 20), vy: rand(-40, 0), life: 0.3, size: rand(3, 6), color: pick(['#ff9ad8', '#6ad8ff']), glow: true }); },
    draw(ctx) { glow(ctx, this.x, this.y, 26, '#6ad8ff', 0.8); ball(ctx, this.x, this.y, 6, '#ffffff', '#ff7ac8'); } });
}
defItem('ragnarok', {
  name: 'Ragnarok Axe', rarity: 'M', cd: 0.7, desc: 'Infinite. Hurl a burning axe that flies back to you (13 each way) and sets enemies on fire.', ai: { t: 'shoot', range: 500, dy: 70 },
  use(p) { sfx('whoosh'); sfx('slash'); boomer(p, { dmg: 13, r: 20, speed: 1000, icon: 'ragnarok', size: 58, glow: '#ff6a1a', kb: 520, trail: ['#ffdd55', '#ff6a1a', '#ff3a1a'], hit(e) { addEffect(e, 'burn', 2.5, { src: p }); } }); return true; },
  alt: {
    name: 'World Splitter', cd: 6, desc: 'Smash the ground: fire spikes rip out on BOTH sides (16) and lightning hits both ends.', ai: { t: 'auto', range: 420 },
    use(p) {
      if (!needGround(p)) return false;
      const f = p.facing, cols = ['#ffdd55', '#ff6a1a', '#5a1a0a'];
      shake(16); sfx('boom'); p.swing = { t: 0, dur: 0.25, kind: 'hammer' };
      groundSpikes(p, 7, 58, 16, cols); p.facing = -f; groundSpikes(p, 7, 58, 16, cols); p.facing = f;
      skyBolt(p, p.x + f * 440, 12, 0.5); skyBolt(p, p.x - f * 440, 12, 0.5);
      return true;
    },
  },
});
defItem('kitsune', {
  name: 'Kitsune Fan', rarity: 'M', cd: 0.6, desc: 'Infinite. Wave the fan: 5 fox-fire wisps chase the enemy (4 + burn each).', ai: { t: 'shoot', range: 900, dy: 120 },
  use(p) { sfx('whoosh'); const h = p.handPos(); for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.3; foxWisp(p, h.x, h.y, Math.cos(a) * 650 * p.facing, Math.sin(a) * 650, 4, 0.22); } return true; },
  alt: {
    name: 'Nine Tails', cd: 6, desc: '9 fox fires burst out around you, then all hunt the enemy (5 each).', ai: { t: 'auto', range: 900 },
    use(p) { sfx('power'); sfx('whoosh'); const sv = AIM; AIM = null; for (let k = 0; k < 9; k++) { const a = k * TAU / 9; foxWisp(p, p.x, p.y, Math.cos(a) * 520, Math.sin(a) * 520, 5, 0.45); } AIM = sv; rbBurst(p.x, p.y, 20); return true; },
  },
});
defItem('singularity', {
  name: 'Singularity Cannon', rarity: 'M', cd: 0.9, desc: 'Infinite. Fires a mini black hole: it sucks enemies in, then pops (12).', ai: { t: 'shoot', range: 700, dy: 90 },
  use(p) {
    sfx('tele'); const h = p.handPos();
    const pop = (x, y, o) => pullField(o, x, y, 230, 0.6, 1900, '#7a3aff', f => { explode(f.x, f.y, 85, 12, f.owner, { destroy: false, force: 700 }); });
    proj({ x: h.x, y: h.y, vx: p.facing * 560, vy: 0, r: 12, owner: p, life: 0.9,
      onHit() { pop(this.x, this.y, this.owner); }, onTile() { this.dead = true; pop(this.x, this.y, this.owner); }, onExpire() { pop(this.x, this.y, this.owner); },
      trail() { P({ x: this.x + rand(-14, 14), y: this.y + rand(-14, 14), vx: 0, vy: 0, life: 0.3, size: 3, color: pick(['#c86bff', '#4a1a8a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 34, '#7a3aff', 0.9); ball(ctx, this.x, this.y, 10, '#2a0a4a', '#000000'); ctx.strokeStyle = '#e8c8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.x, this.y, 13, this.age * 9, this.age * 9 + 4); ctx.stroke(); } });
    return true;
  },
  alt: {
    name: 'Event Horizon', cd: 7, desc: 'A huge black hole opens on the enemy (or where you aim): it pulls for 1.5s, then explodes (22).', ai: { t: 'auto', range: 900 },
    use(p) {
      const e = nearestFoe(p, 1200); if (!e) return false; sfx('tele'); sfx('buzz');
      const x = e.x, y = e.y - 10;
      pullField(p, x, y, 400, 1.5, 2600, '#c86bff', f => { G.flash = 0.2; G.flashColor = '#e8c8ff'; explode(f.x, f.y, 150, 22, f.owner, { destroy: false, force: 1100 }); });
      fxObj(1.5, function (ctx) { const k = 1 - this.t / this.t0, r = 18 + k * 26; glow(ctx, x, y, r * 3, '#7a3aff', 0.9); ball(ctx, x, y, r, '#1a0a2a', '#000000'); ctx.strokeStyle = 'rgba(232,200,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, r * 2, r * 0.6, G.time * 2, 0, TAU); ctx.stroke(); });
      return true;
    },
  },
});
defItem('lance', {
  name: 'Celestial Lance', rarity: 'M', cd: 0.6, desc: 'Infinite. Throw a spear of starlight that pierces everything (14).', ai: { t: 'shoot', range: 1000, dy: 60 },
  use(p) {
    sfx('laser'); sfx('whip'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 1350, vy: 0, r: 11, owner: p, life: 1, pierce: true, hitTiles: false,
      onHit(e) { hurt(e, 14, this.owner, Math.sign(this.vx) * 600, -300); burst(e.x, e.y, 14, { type: 'star', speed: [100, 320], color: ['#ffffff', '#fff6b0', '#9ae8ff'], glow: true }); },
      trail() { P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.35, size: 3, color: pick(['#ffffff', '#fff6b0', '#9ae8ff']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 30, '#fff6b0', 0.8); drawIcon(ctx, 'lance', this.x, this.y, 70, Math.atan2(this.vy, this.vx) + Math.PI / 4); } });
    return true;
  },
  alt: {
    name: 'Comet Dive', cd: 6, desc: 'Fly like a comet where you aim (18), then crash in a star blast (12).', ai: { t: 'move', range: 450 },
    use(p) {
      sfx('jet'); sfx('power');
      const d = p.dash = { t: 0.33, speed: 1500, dmg: 18, kb: 850, kind: 'comet', hits: [] };
      addObj({ layer: 2, update() {
        if (p.dead) return false;
        if (Math.random() < 0.9) P({ type: 'star', x: p.x, y: p.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.4, size: rand(3, 6), color: pick(['#ffffff', '#fff6b0', '#9ae8ff']), glow: true });
        if (p.dash === d) return true;
        sfx('boom'); shake(10); rbBurst(p.x, p.y, 26);
        P({ type: 'ring', x: p.x, y: p.y, size: 10, grow: 140, lw: 8, life: 0.35, color: '#fff6b0', glow: true, important: true });
        for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 150) hurt(e, 12, p, Math.sign(e.x - p.x || 1) * 650, -550);
        return false;
      }, draw() { } });
      return true;
    },
  },
});
defItem('hydra', {
  name: 'Venom Hydra', rarity: 'M', cd: 0.55, desc: 'Infinite. Three snake heads spit venom (5 + poison each).', ai: { t: 'shoot', range: 700, dy: 110 },
  use(p) {
    sfx('slip'); const h = p.handPos();
    for (const a of [-0.17, 0, 0.17]) proj({ x: h.x, y: h.y, vx: Math.cos(a) * 880 * p.facing, vy: Math.sin(a) * 880 - 40, grav: 260, r: 7, owner: p, life: 1.2,
      onHit(e) { hurt(e, 5, this.owner, Math.sign(this.vx) * 240, -140); addEffect(e, 'poison', 3, { src: this.owner }); },
      onTile() { this.dead = true; burst(this.x, this.y, 6, { speed: [60, 180], color: ['#8be04a', '#3a8a1a'], size: [2, 4], grav: 600 }); },
      trail() { if (Math.random() < 0.5) P({ x: this.x, y: this.y, vx: 0, vy: 30, life: 0.3, size: 3, color: '#8be04a', glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 18, '#8be04a', 0.8); ball(ctx, this.x, this.y, 6, '#e8ff9a', '#3a8a1a'); } });
    return true;
  },
  alt: {
    name: 'Hydra Heads', cd: 6, desc: '3 giant venom heads burst out of the ground under the enemy (11 + poison).', ai: { t: 'auto', range: 900 },
    use(p) {
      const e = nearestFoe(p, 1200); if (!e) return false; sfx('buzz');
      const cx = e.x, cy = e.y; let k = 0;
      burstFire(p, 3, 0.2, () => {
        const x = cx + (k++ - 1) * 85, g0 = groundBelow(x, cy - 220, 700), gy = g0 === null ? cy + 40 : g0;
        sfx('snap'); shake(6);
        for (const o of foes(p)) if (Math.abs(o.x - x) < 46 + o.r && o.y > gy - 180 && o.y < gy + 20) { hurt(o, 11, p, Math.sign(o.x - x || 1) * 250, -820); addEffect(o, 'poison', 3, { src: p }); }
        burst(x, gy, 16, { type: 'square', speed: [150, 420], angle: -Math.PI / 2, spread: 0.9, size: [3, 6], color: ['#8be04a', '#3a6a1a', '#5a4030'], grav: 1400 });
        fxObj(0.55, function (ctx) { const kk = this.t / this.t0, rise = Math.min(1, (1 - kk) * 5) * 90 * (0.3 + 0.7 * kk); ctx.save(); ctx.globalAlpha = Math.min(1, kk * 3); drawIcon(ctx, 'hydra', x, gy - rise * 0.6, 90, 0); ctx.restore(); });
      });
      return true;
    },
  },
});
defItem('titan', {
  name: 'Titan Gauntlet', rarity: 'M', uses: 8, cd: 0.6, desc: 'A colossal punch (14, huge knockback) that also sends a shockwave forward (6).', ai: { t: 'melee', range: 110 },
  use(p) {
    p.swing = { t: 0, dur: 0.2, kind: 'hammer' }; sfx('bonk'); sfx('whoosh'); const h = p.handPos();
    meleeHit(p, 95, 50, e => { hurt(e, 14, p, p.facing * 1050, -520, { melee: true }); shake(9); burst(e.x, e.y, 18, { type: 'spark', speed: [200, 600], color: ['#ffffff', '#ffd27a'], glow: true }); });
    proj({ x: h.x, y: h.y, vx: p.facing * 760, vy: 0, r: 22, owner: p, life: 0.4, pierce: true, hitTiles: false,
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx) * 500, -260); },
      draw(ctx) { const k = Math.max(0, this.life / 0.4), a = Math.atan2(this.vy, this.vx); ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,220,140,${k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-10, 0, 22, -1.1, 1.1); ctx.stroke(); ctx.restore(); } });
    return true;
  },
  alt: {
    name: 'Meteor Fist', cd: 7, desc: 'A GIANT fist falls from the sky onto the enemy (24, huge blast).', ai: { t: 'auto', range: 1100 },
    use(p) { const e = nearestFoe(p, 1400); if (!e) return false; sfx('buzz'); skyStrike(p, e.x + (e.vx || 0) * 0.3, 0.6, 150, 24, { r: 40, trail: ['#ffd27a', '#ffffff', '#c8964a'], draw: (ctx, o) => { glow(ctx, o.x, o.y, 90, '#ffd27a', 0.7); drawIcon(ctx, 'titan', o.x, o.y, 110, Math.PI); } }); return true; },
  },
});
Object.assign(HOLD, { ragnarok: { rot: 0.4, s: 1.2, swing: Math.PI / 2 + 0.5 }, kitsune: { s: 0.95 }, singularity: { dx: 8, s: 1.2, gun: 1 }, lance: { rot: Math.PI / 4, s: 1.35 }, hydra: { s: 1 }, titan: { s: 1 } });

// ======================= longer special cooldowns =======================
// specials are big moves: every special now takes at least 8 seconds to recharge
for (const d of ITEM_LIST) if (d.alt && !d.alt.cdScaled) { d.alt.cdScaled = true; d.alt.cd = Math.max(8, Math.round(d.alt.cd * 1.8)); }

// ======================= the ★ special badge (HUD + touch button) =======================
// k = how charged (0..1), r = radius
function drawSpecialBadge(ctx, x, y, r, k, o = {}) {
  const ready = k >= 1, t = G.time || 0;
  ctx.save(); ctx.translate(x, y);
  if (ready) { const pu = 0.5 + 0.5 * Math.sin(t * 5); glow(ctx, 0, 0, r * (1.9 + pu * 0.4), '#ffb02a', 0.45 + pu * 0.25); }
  // body: gold coin with a dark rim
  const body = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
  if (ready) { body.addColorStop(0, '#fff6b0'); body.addColorStop(0.45, '#ffc23a'); body.addColorStop(1, '#b8600a'); }
  else { body.addColorStop(0, '#6a6a80'); body.addColorStop(1, '#22222e'); }
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  // charge sweep (fills clockwise while recharging)
  if (!ready && k > 0) {
    const sw = ctx.createRadialGradient(0, 0, 0, 0, 0, r); sw.addColorStop(0, 'rgba(255,214,90,0.55)'); sw.addColorStop(1, 'rgba(255,150,30,0.75)');
    ctx.fillStyle = sw; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.closePath(); ctx.fill();
  }
  // rims
  ctx.lineWidth = Math.max(2, r * 0.13); ctx.strokeStyle = ready ? '#5a2a00' : '#0a0a14'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.06); ctx.strokeStyle = ready ? 'rgba(255,250,210,0.9)' : 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.82, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
  // charge ring progress outline
  if (!ready) { ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = '#ffd24a'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, r * 1.02, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); }
  // star
  ctx.save(); if (ready) ctx.rotate(Math.sin(t * 2) * 0.12);
  starPath(ctx, 0, r * 0.04, r * 0.62, r * 0.27, 5);
  const sg = ctx.createLinearGradient(0, -r * 0.6, 0, r * 0.6);
  if (ready) { sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.5, '#fff2a0'); sg.addColorStop(1, '#ffb02a'); } else { sg.addColorStop(0, '#d8d8e8'); sg.addColorStop(1, '#8a8aa0'); }
  ctx.fillStyle = sg; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.strokeStyle = ready ? '#7a3a00' : '#2a2a3a'; ctx.stroke();
  ctx.restore();
  // twinkles orbiting a ready badge
  if (ready && r > 14) for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * TAU / 3; starPath(ctx, Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18, r * 0.16, r * 0.06, 4, a); ctx.fillStyle = '#fffbe0'; ctx.fill(); }
  // seconds left
  if (!ready && o.secs !== undefined && r > 14) {
    ctx.font = F(Math.round(r * 0.62)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = '#000000'; ctx.strokeText(Math.ceil(o.secs), 0, r * 0.05); ctx.fillStyle = '#ffffff'; ctx.fillText(Math.ceil(o.secs), 0, r * 0.05); ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
}
