'use strict';
// ============================================================
//  SPECIAL MOVES (Down+Use / right-click / G / ★ button) for mythic + legendary items,
//  6 new MYTHIC items and 20 more weapons
// ============================================================
// a special: { name, desc, cd, ai, use(p, inst) } — no uses spent, its own cooldown
function defSpecial(id, sp) { const d = ITEMS[id]; if (d) d.alt = sp; }
function blinkPath(p, distMax) {
  const v = aimVec(p); let ex = p.x, ey = p.y;
  for (let d = 16; d <= distMax; d += 16) { const x = p.x + v.x * d, y = p.y + v.y * d; if (boxSolid(x, y, p.r * 0.8) || x < 20 || x > WORLD_W - 20) break; ex = x; ey = y; }
  return { sx: p.x, sy: p.y, ex, ey };
}
function hitLine(p, ox, oy, vx, vy, range, width, fn) {
  let L = range;
  for (let d = 0; d < range; d += 8) if (solidPx(ox + vx * d, oy + vy * d)) { L = d; break; }
  for (const e of foes(p)) { const rx = e.x - ox, ry = e.y - oy, al = rx * vx + ry * vy, pe = Math.abs(rx * vy - ry * vx); if (al > -e.r && al < L + e.r && pe < e.r + width) fn(e); }
  if (G.mobs && G.mobs.length) lineMobs(p, ox, oy, vx, vy, L, width, m => { const h0 = m.hp; try { fn(m); } catch (e) { } if (m.hp === h0 && !m.dead) mobHurt(m, 10, p); });
  return L;
}
function skyStrike(owner, x, warn, rad, dmg, opts = {}) {
  const gy0 = groundBelow(x, -200, 3000);
  addObj({
    x, gy: gy0 === null ? WORLD_H + 300 : gy0, y: -300, warn, vy: 0, owner, layer: 2, r: opts.r || 30,
    update(dt) {
      if (this.warn > 0) { this.warn -= dt; return true; }
      this.vy += 3600 * dt; this.y += this.vy * dt;
      if (Math.random() < 0.8) P({ x: this.x + rand(-this.r, this.r) * 0.6, y: this.y - this.r, vx: rand(-40, 40), vy: -rand(100, 200), life: 0.4, size: rand(4, 9), color: pick(opts.trail || ['#ffdd55', '#ff8a2a', '#ff4a1a']), glow: true });
      for (const e of foes(this.owner)) if (dist(e.x, e.y, this.x, this.y) < e.r + this.r) { this.y = this.gy; break; }
      if (this.y >= this.gy - 4) { explode(this.x, Math.min(this.y, this.gy - 6), rad, dmg, this.owner, { destroy: opts.destroy !== false }); return false; }
      return this.y < WORLD_H + 300;
    },
    draw(ctx) {
      if (this.gy < WORLD_H) { const k = this.warn > 0 ? 1 - this.warn / warn : 1; ctx.strokeStyle = `rgba(255,60,60,${0.4 + 0.5 * Math.abs(Math.sin(G.time * 14))})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(this.x, this.gy - 2, rad * 0.5 * (0.5 + k * 0.5), 8, 0, 0, TAU); ctx.stroke(); }
      if (this.warn > 0) return;
      if (opts.draw) opts.draw(ctx, this); else { glow(ctx, this.x, this.y, this.r * 2.4, '#ff7a1a', 0.8); ball(ctx, this.x, this.y, this.r, '#ffb05a', '#5a1a0a'); }
    },
  });
}

// ======================= specials for existing mythics =======================
defSpecial('excalibur', {
  name: 'Holy Storm', cd: 4, desc: 'Spin and fire 8 light waves in every direction.', ai: { t: 'auto', range: 260 },
  use(p) {
    p.spin = 1; sfx('slash'); sfx('power'); shake(6);
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 130) hurt(e, 12, p, Math.sign(e.x - p.x || 1) * 600, -420, { melee: true });
    for (let k = 0; k < 8; k++) {
      const a = k * TAU / 8;
      proj({
        x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 24, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, r: 18, owner: p, life: 0.5, pierce: true, hitTiles: false, reflect: false, noAim: true,
        onHit(e) { hurt(e, 8, this.owner, Math.cos(a) * 500, Math.sin(a) * 300 - 200); },
        draw(ctx) { const k2 = Math.min(1, this.life * 3); glow(ctx, this.x, this.y, 36, '#ffd24a', 0.6 * k2); ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,246,176,${k2})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-14, 0, 22, -1, 1); ctx.stroke(); ctx.restore(); },
      });
    }
    return true;
  },
});
defSpecial('thunder', {
  name: 'Thunder Leap', cd: 5, desc: 'Leap high, then crash down in a ring of lightning.', ai: { t: 'auto', range: 380 },
  use(p) {
    p.vy = -1100; p.onGround = false; p.jumpsUsed = 2; sfx('jump'); sfx('zap');
    addObj({
      owner: p, t: 3, up: 0.15, layer: 2, bolts: null, bt: 0,
      update(dt) {
        const o = this.owner; this.t -= dt; this.up -= dt;
        if (this.bolts) { this.bt -= dt; return this.bt > 0; }
        if (o.dead) return false;
        if (Math.random() < 0.6) P({ type: 'spark', x: o.x + rand(-14, 14), y: o.y + rand(-14, 14), vx: rand(-200, 200), vy: rand(-200, 200), life: 0.15, size: 2, color: '#9ae8ff', glow: true });
        if (this.up <= 0 && o.onGround) {
          sfx('boom'); sfx('zap'); shake(16); G.flash = 0.2; G.flashColor = '#d8ecff';
          P({ type: 'ring', x: o.x, y: o.y + o.r, size: 10, grow: 240, lw: 10, life: 0.4, color: '#9ad8ff', glow: true, important: true });
          this.bolts = []; this.bt = 0.35;
          for (let k = 0; k < 6; k++) { const x = o.x + (k - 2.5) * 80; this.bolts.push(boltPts(x, o.y - 500, x + rand(-20, 20), o.y + o.r)); }
          for (const e of foes(o)) if (dist(e.x, e.y, o.x, o.y) < 250) { hurt(e, 20, o, Math.sign(e.x - o.x || 1) * 650, -700); addEffect(e, 'stun', 0.8); }
          return true;
        }
        return this.t > 0;
      },
      draw(ctx) { if (this.bolts) for (const b of this.bolts) drawBolt(ctx, b, this.bt / 0.35); },
    });
    return true;
  },
});
defSpecial('dragonstaff', {
  name: 'Inferno Breath', cd: 5, desc: 'The staff breathes a roaring cone of dragon fire for 1.4s.', ai: { t: 'shoot', range: 260, dy: 70 },
  use(p) { return ITEMS.dragon.use(p); },
});
defSpecial('galaxy', {
  name: 'Wormhole', cd: 4, desc: 'Teleport where you aim, blasting stars at both ends.', ai: { t: 'move', range: 350 },
  use(p) {
    const { sx, sy, ex, ey } = blinkPath(p, 340);
    const blast = (x, y) => { rbBurst(x, y, 24); P({ type: 'ring', x, y, size: 10, grow: 90, lw: 6, life: 0.35, color: '#c86bff', glow: true }); for (const e of foes(p)) if (dist(e.x, e.y, x, y) < 95) hurt(e, 10, p, Math.sign(e.x - x || 1) * 500, -350); };
    blast(sx, sy); p.x = ex; p.y = ey; p.vx = 0; p.vy = Math.min(p.vy, 0); safePlace(p); blast(p.x, p.y);
    fxObj(0.3, function (ctx) { beam(ctx, sx, sy, ex, ey, '#c86bff', 8 * this.t / this.t0); });
    sfx('tele');
    return true;
  },
});
defSpecial('phoenix', {
  name: 'Rebirth Nova', cd: 6, desc: 'Explode in a ring of fire (18 dmg) and heal 10 HP.', ai: { t: 'auto', range: 190 },
  use(p) {
    p.hp = Math.min(100, p.hp + 10);
    explode(p.x, p.y, 190, 18, p, { destroy: false, force: 1100 });
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 200) addEffect(e, 'burn', 3, { src: p });
    burst(p.x, p.y, 40, { speed: [200, 600], life: [0.4, 0.8], size: [5, 10], color: ['#fff07a', '#ffb02a', '#ff4a1a'], glow: true });
    return true;
  },
});
defSpecial('infinity', {
  name: 'Prism Beam', cd: 4, desc: 'A piercing rainbow beam that hits EVERYONE in the line for 22.', ai: { t: 'shoot', range: 1100, dy: 40 },
  use(p) {
    const h = aimOrigin(p), v = aimVec(p);
    const L = hitLine(p, h.x, h.y, v.x, v.y, 1300, 26, e => { hurt(e, 22, p, v.x * 800, -300 + v.y * 300); rbBurst(e.x, e.y, 16); });
    sfx('laser'); sfx('zap'); shake(8); G.flash = 0.15; G.flashColor = '#ffffff';
    const ex = h.x + v.x * L, ey = h.y + v.y * L, a = Math.atan2(v.y, v.x);
    fxObj(0.45, function (ctx) {
      const k = this.t / this.t0;
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      RB.forEach((c, i) => { ctx.strokeStyle = rgba(c, 0.6 * k); ctx.lineWidth = 7 * k; ctx.beginPath(); ctx.moveTo(0, (i - 3) * 4 * k); ctx.lineTo(L, (i - 3) * 4 * k); ctx.stroke(); });
      ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.restore(); glow(ctx, ex, ey, 60 * k, '#ffffff', 0.8);
    });
    return true;
  },
});
defSpecial('scythe', {
  name: 'Reaper Spin', cd: 3.5, desc: 'Spin-dash forward, slicing and stealing 8 HP per hit.', ai: { t: 'move', range: 320 },
  use(p) {
    p.spin = 1; sfx('slash'); sfx('whoosh');
    p.dash = { t: 0.35, speed: 1100, dmg: 14, kb: 600, kind: 'reaper', hits: [], onHit(o) { if (!p.dead) p.hp = Math.min(100, p.hp + 8); burst(o.x, o.y, 14, { color: ['#7a3aff', '#c86bff'], speed: [100, 300], glow: true }); } };
    return true;
  },
});
defSpecial('halo', {
  name: 'Judgement', cd: 5, desc: 'Five pillars of holy light strike the ground in front of you.', ai: { t: 'shoot', range: 450, dy: 140 },
  use(p) {
    sfx('power'); const f = p.facing, sx = p.x;
    let k = 0;
    burstFire(p, 5, 0.12, () => {
      k++;
      const x = sx + f * (60 + k * 75), gy = groundBelow(x, p.y - 150, 600), y = gy === null ? p.y + 80 : gy;
      sfx('zap');
      for (const e of foes(p)) if (Math.abs(e.x - x) < 42 && e.y < y + 20 && e.y > y - 320) hurt(e, 12, p, f * 250, -700);
      burst(x, y, 14, { type: 'star', speed: [80, 300], angle: -Math.PI / 2, spread: 1.2, color: ['#fff6b0', '#ffffff'], glow: true });
      fxObj(0.4, function (ctx) { const kk = this.t / this.t0, gr = ctx.createLinearGradient(0, y - 500, 0, y); gr.addColorStop(0, 'rgba(255,246,176,0)'); gr.addColorStop(1, `rgba(255,246,176,${0.85 * kk})`); ctx.fillStyle = gr; ctx.fillRect(x - 26 * kk, y - 500, 52 * kk, 500); glow(ctx, x, y, 50 * kk, '#fff6b0', 0.8); });
    });
    return true;
  },
});

// ======================= specials for legendaries =======================
defSpecial('goldengun', {
  name: 'Ricochet Shot', cd: 6, desc: 'A golden bullet that bounces off 4 walls (25 dmg).', ai: { t: 'shoot', range: 1000, dy: 60 },
  use(p) {
    const h = p.handPos(); sfx('shoot'); muzzle(p, '#ffd24a', 40);
    proj({
      x: h.x, y: h.y, vx: p.facing * 1500, vy: 0, r: 6, owner: p, life: 2.5, bounces: 0,
      onHit(e) { hurt(e, 25, this.owner, Math.sign(this.vx) * 900, -400); floatText(e.x, e.y - e.r - 26, 'RICOCHET!', '#ffd24a', 24); },
      onTile(tx, ty, nx) { if (++this.bounces > 4) { this.dead = true; return; } sfx('click'); burst(this.x, this.y, 5, { type: 'spark', speed: [100, 260], color: '#ffd24a', glow: true }); if (solidPx(nx, this.y)) this.vx = -this.vx; else this.vy = -this.vy; },
      draw(ctx) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,200,60,0.7)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 0.02, this.y - this.vy * 0.02); ctx.stroke(); ctx.restore(); },
    });
    return true;
  },
});
defSpecial('megalaser', {
  name: 'Rainbow Nova', cd: 5, desc: 'Burst 12 rainbow bolts out in every direction.', ai: { t: 'auto', range: 320 },
  use(p) {
    sfx('laser'); sfx('power');
    for (let k = 0; k < 12; k++) {
      const a = k * TAU / 12, col = RB[k % RB.length];
      proj({ x: p.x, y: p.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, r: 7, owner: p, life: 0.8, noAim: true, col,
        onHit(e) { hurt(e, 6, this.owner, Math.cos(a) * 400, Math.sin(a) * 300 - 150); },
        draw(ctx) { glow(ctx, this.x, this.y, 20, this.col, 0.9); ball(ctx, this.x, this.y, 5, '#ffffff', this.col); } });
    }
    return true;
  },
});
defSpecial('wreckingball', {
  name: 'Demolition Drop', cd: 6, desc: 'Drop a huge iron ball from the sky onto the enemy.', ai: { t: 'auto', range: 1100 },
  use(p) {
    const e = nearestFoe(p, 1400); if (!e) return false;
    sfx('buzz');
    skyStrike(p, e.x + e.vx * 0.3, 0.6, 120, 24, { r: 36, trail: ['#9aa0b0', '#c8ccd6'], draw: (ctx, o) => drawIcon(ctx, 'wreckingball', o.x, o.y, 96) });
    return true;
  },
});
defSpecial('meteor', {
  name: 'Mega Meteor', cd: 8, desc: 'One GIANT meteor crashes onto the enemy (26 dmg, huge blast).', ai: { t: 'auto', range: 1200 },
  use(p) {
    const e = nearestFoe(p, 1500); if (!e) return false;
    sfx('buzz'); skyStrike(p, e.x + e.vx * 0.4, 0.8, 160, 26, { r: 42 });
    return true;
  },
});
defSpecial('timestop', {
  name: 'Slow Field', cd: 6, desc: 'A 3-second field around you that slows every enemy inside.', ai: { t: 'auto', range: 280 },
  use(p) {
    sfx('freeze'); const x = p.x, y = p.y;
    addObj({ x, y, t: 3, owner: p, layer: 0, update(dt) { this.t -= dt; for (const e of foes(this.owner)) if (dist(e.x, e.y, this.x, this.y) < 280) addEffect(e, 'slow', 0.4); return this.t > 0; },
      draw(ctx) { const k = Math.min(1, this.t * 2); ctx.save(); ctx.globalAlpha = 0.25 * k; ctx.fillStyle = '#9a7aff'; ctx.beginPath(); ctx.arc(this.x, this.y, 280, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.7 * k; ctx.strokeStyle = '#c9b6ff'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.lineDashOffset = G.time * 30; ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } });
    return true;
  },
});
defSpecial('rewind', {
  name: 'Blink', cd: 3, desc: 'Short-range teleport where you aim.', ai: { t: 'move', range: 300 },
  use(p) {
    const { sx, sy, ex, ey } = blinkPath(p, 260);
    burst(sx, sy, 14, { type: 'star', speed: [60, 200], color: ['#4ad8ff', '#ffffff'], glow: true });
    p.x = ex; p.y = ey; p.vx = 0; p.vy = Math.min(p.vy, 0); safePlace(p); sfx('tele');
    burst(p.x, p.y, 14, { type: 'star', speed: [60, 200], color: ['#4ad8ff', '#ffffff'], glow: true });
    return true;
  },
});

// ======================= 6 NEW MYTHICS =======================
defItem('starbow', {
  name: 'Cosmic Bow', rarity: 'M', cd: 0.55, desc: 'Infinite. Fires 3 homing star arrows.', ai: { t: 'shoot', range: 900, dy: 90 },
  use(p) {
    sfx('whip'); sfx('laser'); const h = p.handPos();
    for (const a of [-0.18, 0, 0.18]) proj({
      x: h.x, y: h.y, vx: Math.cos(a) * 900 * p.facing, vy: Math.sin(a) * 900, r: 6, owner: p, life: 1.6,
      preUpdate(dt) { if (this.age > 0.15) { const e = nearestFoe(this.owner, 700); if (e) steer(this, e.x, e.y, 5, 950, dt); } },
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx || 1) * 280, -160); burst(this.x, this.y, 8, { type: 'star', speed: [80, 220], color: ['#9ae8ff', '#ffffff'], glow: true }); },
      trail() { P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.35, size: 3, color: pick(['#9ae8ff', '#ffffff', '#c8a8ff']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 22, '#9ae8ff', 0.9); drawIcon(ctx, 'sparkle', this.x, this.y, 14, this.age * 8); },
    });
    return true;
  },
  alt: {
    name: 'Starfall', cd: 5, desc: '12 stars rain down over the enemy.', ai: { t: 'auto', range: 1000 },
    use(p) {
      const e = nearestFoe(p, 1300); if (!e) return false;
      sfx('power'); const cx = e.x;
      burstFire(p, 12, 0.09, () => {
        const x = cx + rand(-160, 160);
        proj({ x, y: e.y - 520 + rand(-60, 0), vx: rand(-60, 60), vy: 1100, r: 8, owner: p, life: 1.4, hitPlats: true, noAim: true,
          onHit() { explode(this.x, this.y, 44, 6, this.owner, { destroy: false, force: 500 }); },
          onTile() { this.dead = true; explode(this.x, this.y, 44, 6, this.owner, { destroy: false, force: 500 }); },
          trail() { P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: -40, life: 0.3, size: 3, color: pick(['#9ae8ff', '#ffffff', '#ffe14a']), glow: true }); },
          draw(ctx) { glow(ctx, this.x, this.y, 26, '#ffe14a', 0.8); drawIcon(ctx, 'sparkle', this.x, this.y, 18, this.age * 10); } });
      });
      return true;
    },
  },
});
defItem('trident', {
  name: 'Kraken Trident', rarity: 'M', cd: 0.55, desc: 'Infinite. A long-reach trident thrust with a crashing splash.', ai: { t: 'melee', range: 130 },
  use(p) {
    p.swing = { t: 0, dur: 0.2, kind: 'sword' }; sfx('whoosh');
    meleeHit(p, 140, 40, e => { hurt(e, 12, p, p.facing * 640, -320, { melee: true }); burst(e.x, e.y, 18, { speed: [100, 340], color: ['#bfe8ff', '#4aa8ff', '#ffffff'], grav: 800 }); });
    burst(p.x + p.facing * 110, p.y, 10, { speed: [60, 220], color: ['#bfe8ff', '#4aa8ff'], grav: 800 });
    return true;
  },
  alt: {
    name: 'Tidal Wave', cd: 5, desc: 'Summon a giant wave that sweeps enemies away.', ai: { t: 'shoot', range: 600, dy: 80 },
    use(p) {
      sfx('boom'); sfx('slip');
      addObj({
        owner: p, x: p.x + p.facing * 30, y: p.y + p.r, f: p.facing, t: 1.1, hits: [], layer: 2,
        update(dt) {
          this.t -= dt; this.x += this.f * 620 * dt;
          const gy = groundBelow(this.x, this.y - 60, 200); if (gy !== null) this.y = gy;
          for (const e of foes(this.owner)) if (!this.hits.includes(e) && Math.abs(e.x - this.x) < 50 && e.y > this.y - 130 && e.y < this.y + 20) { this.hits.push(e); hurt(e, 10, this.owner, this.f * 1100, -600); }
          for (let k = 0; k < 3; k++) P({ x: this.x + rand(-30, 30), y: this.y - rand(0, 110), vx: this.f * rand(100, 300), vy: rand(-200, 0), grav: 900, life: 0.5, size: rand(3, 6), color: pick(['#ffffff', '#bfe8ff', '#4aa8ff']) });
          return this.t > 0;
        },
        draw(ctx) {
          const k = Math.min(1, this.t * 3, (1.1 - this.t) * 6);
          ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.f, 1);
          const gr = ctx.createLinearGradient(0, -130, 0, 0); gr.addColorStop(0, `rgba(230,250,255,${0.9 * k})`); gr.addColorStop(1, `rgba(40,120,220,${0.85 * k})`);
          ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-70, 0); ctx.quadraticCurveTo(-40, -60, 10, -130 * k); ctx.quadraticCurveTo(40, -120 * k, 30, -80 * k); ctx.quadraticCurveTo(20, -40, 40, 0); ctx.closePath(); ctx.fill();
          ctx.restore();
        },
      });
      return true;
    },
  },
});
defItem('froststaff', {
  name: 'Frost Queen Staff', rarity: 'M', cd: 0.5, desc: 'Infinite. Shoots a fan of 3 ice shards that chill the enemy.', ai: { t: 'shoot', range: 700, dy: 80 },
  use(p) {
    sfx('freeze'); const h = p.handPos();
    for (const a of [-0.15, 0, 0.15]) proj({
      x: h.x, y: h.y, vx: Math.cos(a) * 1050 * p.facing, vy: Math.sin(a) * 1050, r: 6, owner: p, life: 0.9,
      onHit(e) { hurt(e, 5, this.owner, Math.sign(this.vx) * 220, -120); addEffect(e, 'slow', 1.5); snowPoof(this.x, this.y); },
      onTile() { this.dead = true; snowPoof(this.x, this.y); },
      draw(ctx) { drawIcon(ctx, 'glacier', this.x, this.y, 20, Math.atan2(this.vy, this.vx) + Math.PI / 4 * 0); },
    });
    return true;
  },
  alt: {
    name: 'Blizzard', cd: 6, desc: 'A 3s blizzard around you: chills, damages, then freezes.', ai: { t: 'auto', range: 260 },
    use(p) {
      sfx('freeze'); shake(6);
      addObj({
        owner: p, t: 3, tick: 0, layer: 2,
        update(dt) {
          const o = this.owner; if (o.dead) return false;
          this.t -= dt; this.tick -= dt;
          for (let k = 0; k < 4; k++) { const a = rand(TAU), r = rand(40, 260); P({ type: 'square', x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r, vx: -Math.sin(a) * 300, vy: Math.cos(a) * 300, life: 0.4, size: rand(2, 4), color: pick(['#ffffff', '#bff0ff', '#9ae8ff']) }); }
          if (this.tick <= 0) { this.tick = 0.4; for (const e of foes(o)) if (dist(e.x, e.y, o.x, o.y) < 260) { hurt(e, 3, o, 0, 0, { dot: true }); addEffect(e, 'slow', 0.6); } }
          if (this.t <= 0) { for (const e of foes(o)) if (dist(e.x, e.y, o.x, o.y) < 260) addEffect(e, 'frozen', 1.5); sfx('freeze'); return false; }
          return true;
        },
        draw(ctx) { const o = this.owner; ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#bff0ff'; ctx.beginPath(); ctx.arc(o.x, o.y, 260, 0, TAU); ctx.fill(); ctx.restore(); },
      });
      return true;
    },
  },
});
defItem('chrono', {
  name: 'Chrono Clock', rarity: 'M', cd: 0.6, desc: 'Infinite. Time bolts that damage and slow the enemy down.', ai: { t: 'shoot', range: 800, dy: 50 },
  use(p) {
    sfx('tele'); const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 1000, vy: 0, r: 8, owner: p, life: 1.1,
      onHit(e) { hurt(e, 7, this.owner, Math.sign(this.vx) * 260, -150); addEffect(e, 'slow', 2); P({ type: 'ring', x: e.x, y: e.y, size: 10, grow: 50, lw: 4, life: 0.3, color: '#c9b6ff', glow: true }); },
      onTile() { this.dead = true; burst(this.x, this.y, 8, { type: 'star', speed: [60, 200], color: '#c9b6ff', glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 26, '#9a7aff', 0.9); drawIcon(ctx, 'chrono', this.x, this.y, 22, this.age * 6); },
    });
    return true;
  },
  alt: {
    name: 'Time Freeze', cd: 7, desc: 'Freeze time for every nearby enemy for 2.2s.', ai: { t: 'auto', range: 650 },
    use(p) {
      sfx('freeze'); sfx('tele'); G.tsFx = 0.6; G.flash = 0.2; G.flashColor = '#c9b6ff';
      let n = 0; for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 700) { addEffect(e, 'timestop', 2.2); n++; }
      for (let i = 0; i < 3; i++) P({ type: 'ring', x: p.x, y: p.y, size: 20, grow: 600, lw: 6, life: 0.6 + i * 0.1, color: '#c9b6ff', glow: true, important: true });
      if (!n) floatText(p.x, p.y - p.r - 30, 'Nobody in range', '#ffffff', 14);
      return true;
    },
  },
});
defItem('shadow', {
  name: 'Shadow Mask', rarity: 'M', cd: 0.9, desc: 'Infinite. Dash through the enemy as a shadow, slicing them.', ai: { t: 'move', range: 320 },
  use(p) {
    sfx('slash'); addEffect(p, 'invis', 0.4);
    p.dash = { t: 0.2, speed: 1500, dmg: 12, kb: 450, kind: 'shadow', hits: [], onHit(o) { burst(o.x, o.y, 14, { color: ['#1a0a2a', '#7a3aff', '#000000'], speed: [100, 300] }); } };
    burst(p.x, p.y, 14, { type: 'smoke', speed: [40, 160], color: ['#1a0a2a', '#3a2a5a'], life: [0.4, 0.8], size: [8, 14], shrink: false });
    return true;
  },
  alt: {
    name: 'Shadow Clones', cd: 7, desc: 'Summon 2 shadow clones that hunt and punch the enemy for 6s.', ai: { t: 'auto', range: 900 },
    use(p) {
      sfx('tele');
      for (let i = 0; i < 2; i++) addObj({
        x: p.x + (i ? 30 : -30), y: p.y - 10, vx: 0, vy: -400, r: 18, owner: p, t: 6, cd: 0.5, jumpCd: 0, face: p.facing, layer: 1, step: rand(TAU),
        update(dt) {
          this.t -= dt; this.cd -= dt; this.jumpCd -= dt; this.step += dt * 12;
          const e = nearestFoe(this.owner);
          if (e && this.grounded) {
            const dir = Math.sign(e.x - this.x) || 1; this.face = dir;
            if (Math.abs(e.x - this.x) > 30) this.vx = approach(this.vx, dir * 340, 2400 * dt); else this.vx *= 0.8;
            if (this.jumpCd <= 0 && (e.y < this.y - 60 || solidPx(this.x + dir * 22, this.y) || groundBelow(this.x + dir * 30, this.y, 160) === null)) { this.vy = -760; this.jumpCd = 0.6; }
          }
          rollerStep(this, dt, false);
          if (e && this.cd <= 0 && dist(e.x, e.y, this.x, this.y) < e.r + this.r + 18) { this.cd = 0.55; hurt(e, 6, this.owner, this.face * 420, -260, { melee: true }); sfx('hit'); burst(e.x, e.y, 8, { color: ['#7a3aff', '#000000'], speed: [80, 220] }); }
          if (this.t <= 0 || this.y > WORLD_H + 100) { burst(this.x, this.y, 14, { type: 'smoke', speed: [40, 160], color: ['#1a0a2a', '#3a2a5a'], size: [6, 12], shrink: false }); return false; }
          return true;
        },
        draw(ctx) {
          ctx.save(); ctx.globalAlpha = 0.85;
          ball(ctx, this.x, this.y, this.r, '#5a3a8a', '#0a0414'); ctx.strokeStyle = '#7a3aff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, TAU); ctx.stroke();
          for (const s of [-1, 1]) { glow(ctx, this.x + this.face * 4 + s * 6, this.y - 3, 8, '#ff3a5a', 0.9); ctx.fillStyle = '#ff6a7a'; ctx.beginPath(); ctx.arc(this.x + this.face * 4 + s * 6, this.y - 3, 2.5, 0, TAU); ctx.fill(); }
          ctx.restore();
        },
      });
      return true;
    },
  },
});
defItem('solar', {
  name: 'Solar Cannon', rarity: 'M', cd: 0.8, desc: 'Infinite. Fires a blazing sun orb that explodes and burns.', ai: { t: 'shoot', range: 750, dy: 60 },
  use(p) {
    sfx('shoot'); sfx('boom'); muzzle(p, '#ffd24a', 40); const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 800, vy: 0, r: 12, owner: p, life: 1.3,
      onHit(e) { explode(this.x, this.y, 80, 14, this.owner, { destroy: false }); addEffect(e, 'burn', 3, { src: this.owner }); },
      onTile() { this.dead = true; explode(this.x, this.y, 80, 14, this.owner); },
      trail() { P({ x: this.x, y: this.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.35, size: rand(4, 8), color: pick(['#fff07a', '#ffb02a', '#ff6a1a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 46, '#ffb02a', 0.9); ball(ctx, this.x, this.y, 12, '#ffffff', '#ffb02a'); },
    });
    return true;
  },
  alt: {
    name: 'Mini Sun', cd: 7, desc: 'A tiny sun follows the enemy for 2.5s, scorching them with a beam.', ai: { t: 'auto', range: 900 },
    use(p) {
      const e = nearestFoe(p, 1300); if (!e) return false;
      sfx('power');
      addObj({
        owner: p, target: e, x: e.x, y: e.y - 260, t: 2.5, tick: 0, layer: 2,
        update(dt) {
          if (this.target.fake) { const r = nearestFoe(this.owner, 2000); if (r) this.target = r; }
          const t = this.target; this.t -= dt; this.tick -= dt;
          if (!t.dead) { this.x = lerp(this.x, t.x, 1 - Math.exp(-3 * dt)); this.y = lerp(this.y, t.y - 240, 1 - Math.exp(-3 * dt)); }
          if (this.tick <= 0 && !t.dead && Math.abs(t.x - this.x) < 50) { this.tick = 0.25; hurt(t, 4, this.owner, 0, -60, { dot: true }); addEffect(t, 'burn', 1.5, { src: this.owner }); }
          if (Math.random() < 0.7) P({ x: this.x + rand(-20, 20), y: this.y + rand(-20, 20), vx: rand(-60, 60), vy: rand(-60, 60), life: 0.4, size: rand(3, 7), color: pick(['#fff07a', '#ffb02a']), glow: true });
          return this.t > 0;
        },
        draw(ctx) {
          const k = Math.min(1, this.t * 3);
          const t = this.target, by = t.dead ? this.y + 240 : t.y;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const gr = ctx.createLinearGradient(0, this.y, 0, by); gr.addColorStop(0, `rgba(255,220,100,${0.8 * k})`); gr.addColorStop(1, `rgba(255,120,30,${0.4 * k})`);
          ctx.fillStyle = gr; ctx.fillRect(this.x - 16, this.y, 32, by - this.y); ctx.restore();
          glow(ctx, this.x, this.y, 90 * k, '#ffb02a', 0.8); ball(ctx, this.x, this.y, 26 * k, '#ffffff', '#ffb02a');
        },
      });
      return true;
    },
  },
});

// ======================= 20 MORE WEAPONS =======================
defItem('slingshot', {
  name: 'Slingshot', rarity: 'C', uses: 6, cd: 0.35, desc: 'Flings fast pebbles in a slight arc.', ai: { t: 'shoot', range: 700, dy: 60 },
  use(p) { sfx('whip'); const h = p.handPos(); proj({ x: h.x, y: h.y, vx: p.facing * 1050, vy: -160, grav: 700, r: 5, owner: p, life: 1.5, onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx) * 300, -160); sfx('bonk'); }, onTile() { this.dead = true; burst(this.x, this.y, 4, { type: 'square', speed: [60, 180], size: [2, 4], color: '#8a8a96', grav: 600 }); }, draw(ctx) { ball(ctx, this.x, this.y, 5, '#c8ccd6', '#5a6070'); } }); return true; },
});
defItem('daggers', {
  name: 'Twin Daggers', rarity: 'C', cd: 0.3, desc: 'Infinite. Two lightning-fast stabs in a row.', ai: { t: 'melee', range: 65 },
  use(p) {
    p.swing = { t: 0, dur: 0.12, kind: 'sword' }; sfx('slash');
    meleeHit(p, 68, 30, e => hurt(e, 4, p, p.facing * 200, -120, { melee: true }));
    burstFire(p, 1, 0.12, () => { p.swing = { t: 0, dur: 0.12, kind: 'sword' }; sfx('slash'); meleeHit(p, 68, 30, e => { hurt(e, 5, p, p.facing * 420, -220, { melee: true }); addEffect(e, 'bleed', 1.5, { src: p }); }); });
    return true;
  },
});
defItem('mace', {
  name: 'Spiked Mace', rarity: 'R', cd: 0.65, desc: 'Infinite. A heavy spiked smash that stuns briefly.', ai: { t: 'melee', range: 85 },
  use(p) { p.swing = { t: 0, dur: 0.26, kind: 'hammer' }; sfx('whoosh'); meleeHit(p, 88, 40, e => { hurt(e, 13, p, p.facing * 620, -360, { melee: true }); addEffect(e, 'stun', 0.4); sfx('hit'); shake(5); }); return true; },
});
defItem('paintgun', {
  name: 'Paint Blaster', rarity: 'C', uses: 5, cd: 0.35, desc: 'Splats sticky paint that slows the enemy down.', ai: { t: 'shoot', range: 650, dy: 50 },
  use(p) {
    const col = pick(['#ff4a8a', '#4ad8ff', '#ffe14a', '#7aff6a', '#c86bff']); sfx('pop'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 950, vy: -80, grav: 500, r: 8, owner: p, life: 1.2, col,
      onHit(e) { hurt(e, 4, this.owner, Math.sign(this.vx) * 200, -100); addEffect(e, 'slow', 2.5); burst(this.x, this.y, 14, { speed: [80, 260], color: this.col, size: [3, 6], grav: 700 }); },
      onTile() { this.dead = true; burst(this.x, this.y, 12, { speed: [60, 200], color: this.col, size: [3, 6], grav: 700 }); },
      draw(ctx) { ball(ctx, this.x, this.y, 8, '#ffffff', this.col); } });
    return true;
  },
});
defItem('icebomb', {
  name: 'Ice Bomb', rarity: 'R', uses: 2, cd: 0.6, desc: 'Lob a bomb that bursts into a freezing blast.', ai: { t: 'lob', range: 550, dy: 140 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    const blast = (x, y, o) => { sfx('freeze'); shake(6); P({ type: 'ring', x, y, size: 10, grow: 130, lw: 8, life: 0.35, color: '#bff0ff', glow: true }); burst(x, y, 30, { type: 'square', speed: [150, 450], size: [3, 7], color: ['#ffffff', '#bff0ff', '#9ae8ff'], drag: 2 }); for (const e of foes(o)) if (dist(e.x, e.y, x, y) < 130 + e.r) { hurt(e, 8, o, Math.sign(e.x - x || 1) * 200, -200); addEffect(e, 'frozen', 1.6); } };
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 600, vy: -420, grav: 1200, r: 9, owner: p, life: 2.5, hitPlats: true, onHit() { blast(this.x, this.y, this.owner); }, onTile() { this.dead = true; blast(this.x, this.y, this.owner); }, draw(ctx) { drawIcon(ctx, 'icebomb', this.x, this.y, 24, this.age * 5); } });
    return true;
  },
});
defItem('lightningrod', {
  name: 'Lightning Rod', rarity: 'R', uses: 1, desc: 'Plant a rod that attracts 4 lightning strikes, zapping anyone near it.', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false; sfx('click');
    addObj({ x: p.x + p.facing * 30, y: p.y + p.r, owner: p, t: 5, cd: 1, n: 4, bolt: null, bt: 0, vy: 0, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.cd -= dt; this.bt -= dt;
        if (this.cd <= 0 && this.n > 0) { this.cd = 1; this.n--; this.bolt = boltPts(this.x + rand(-30, 30), this.y - 700, this.x, this.y - 60, 10, 22); this.bt = 0.3; sfx('zap'); shake(6); for (const e of foes(this.owner)) if (dist(e.x, e.y, this.x, this.y - 30) < 160) { hurt(e, 11, this.owner, Math.sign(e.x - this.x || 1) * 400, -400); addEffect(e, 'stun', 0.5); } P({ type: 'ring', x: this.x, y: this.y - 30, size: 10, grow: 150, lw: 5, life: 0.3, color: '#9ae8ff', glow: true }); }
        return this.n > 0 || this.bt > 0;
      },
      onBlast() { this.n = 0; },
      draw(ctx) { drawIcon(ctx, 'lightningrod', this.x, this.y - 30, 60); if (this.bt > 0 && this.bolt) drawBolt(ctx, this.bolt, this.bt / 0.3); } });
    return true;
  },
});
defItem('tranq', {
  name: 'Tranquilizer Gun', rarity: 'R', uses: 2, cd: 0.7, desc: 'A sleepy dart: the enemy dozes off for 2 seconds. Zzz...', ai: { t: 'shoot', range: 800, dy: 40 },
  use(p) {
    sfx('shoot'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 1300, vy: 0, r: 5, owner: p, life: 1,
      onHit(e) { hurt(e, 4, this.owner, 0, 0); if (addEffect(e, 'stun', 2)) { floatText(e.x, e.y - e.r - 26, 'Zzz...', '#c8d8ff', 24); for (let i = 0; i < 3; i++) P({ type: 'text', text: 'z', x: e.x + 10, y: e.y - 20, vx: 30 + i * 10, vy: -60, life: 1.2 + i * 0.3, size: 14 + i * 4, color: '#c8d8ff', shrink: false }); } },
      draw(ctx) { const a = Math.atan2(this.vy, this.vx); ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a); ctx.fillStyle = '#c8ccd6'; ctx.fillRect(-10, -2, 12, 4); ctx.fillStyle = '#ff5aa8'; ctx.fillRect(-14, -3, 5, 6); ctx.restore(); } });
    return true;
  },
});
function firePool(x, y, owner, t = 4) {
  addObj({ x, y, owner, t, vy: 0, layer: 0, hits: new Map(),
    update(dt) {
      if (!fallToGround(this, dt, 0)) return false;
      this.t -= dt; tickHits(this.hits, dt);
      for (const e of foes(this.owner)) if (Math.abs(e.x - this.x) < 70 && Math.abs(e.y + e.r - this.y) < 30) { addEffect(e, 'burn', 1.5, { src: this.owner }); if (!this.hits.has(e)) { this.hits.set(e, 0.5); hurt(e, 3, this.owner, 0, -200); } }
      if (Math.random() < 0.8) P({ x: this.x + rand(-65, 65), y: this.y - 4, vx: rand(-20, 20), vy: rand(-180, -80), life: rand(0.3, 0.6), size: rand(4, 8), color: pick(['#fff07a', '#ffb02a', '#ff5a1a']), glow: true });
      return this.t > 0;
    },
    draw(ctx) { glow(ctx, this.x, this.y - 10, 90, '#ff6a1a', 0.45 * Math.min(1, this.t)); } });
}
defItem('molotov', {
  name: 'Molotov', rarity: 'R', uses: 2, cd: 0.6, desc: 'Smashes into a pool of fire that burns for 4 seconds.', ai: { t: 'lob', range: 560, dy: 140 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    const smash = (x, y, o) => { sfx('boom'); burst(x, y, 20, { speed: [80, 300], angle: -Math.PI / 2, spread: 1.3, color: ['#fff07a', '#ff8a1a'], glow: true, grav: 800 }); burst(x, y, 8, { type: 'square', speed: [100, 260], size: [3, 5], color: '#9ad8a8', grav: 900 }); firePool(x, y, o); };
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 600, vy: -400, grav: 1200, r: 8, owner: p, life: 2.5, hitPlats: true, onHit(e) { smash(e.x, e.y + e.r, this.owner); }, onTile() { this.dead = true; smash(this.x, this.y, this.owner); }, trail() { P({ x: this.x, y: this.y - 8, vx: 0, vy: -40, life: 0.2, size: 4, color: '#ffb02a', glow: true }); }, draw(ctx) { drawIcon(ctx, 'molotov', this.x, this.y, 26, this.age * 7); } });
    return true;
  },
});
defItem('shieldbash', {
  name: 'Shield Bash', rarity: 'C', uses: 4, cd: 0.6, desc: 'Charge forward behind a shield: bounces projectiles back and rams the enemy.', ai: { t: 'move', range: 260 },
  use(p) { sfx('shield'); sfx('whoosh'); addEffect(p, 'mirror', 0.35); p.dash = { t: 0.22, speed: 950, dmg: 9, kb: 800, kind: 'bash', hits: [] }; return true; },
});
defItem('balloonbomb', {
  name: 'Balloon Bomb', rarity: 'C', uses: 2, cd: 0.6, desc: 'A balloon with a bomb drifts slowly toward the enemy, then BOOM.', ai: { t: 'auto', range: 700 },
  use(p) {
    sfx('pop');
    addObj({ x: p.x, y: p.y - 40, vx: 0, vy: -60, owner: p, t: 6, layer: 2, col: pick(['#ff4a6a', '#4ad8ff', '#ffe14a', '#c86bff']),
      update(dt) { this.t -= dt; const e = nearestFoe(this.owner); if (e) { this.vx = approach(this.vx, Math.sign(e.x - this.x) * 160, 300 * dt); this.vy = approach(this.vy, Math.sign(e.y - 40 - this.y) * 90, 300 * dt); } this.x += this.vx * dt; this.y += this.vy * dt + Math.sin(G.time * 3) * 0.3;
        if ((e && dist(e.x, e.y, this.x, this.y + 30) < e.r + 20) || this.t <= 0) { explode(this.x, this.y + 30, 85, 16, this.owner, { destroy: false }); return false; } return true; },
      onBlast() { this.t = 0; },
      draw(ctx) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(this.x, this.y + 18); ctx.lineTo(this.x, this.y + 26); ctx.stroke(); ball(ctx, this.x, this.y, 18, '#ffffff', this.col); drawBomb(ctx, this.x, this.y + 34, 9, this.t < 1 && Math.floor(this.t * 10) % 2 === 0); } });
    return true;
  },
});
defItem('magnetmine', {
  name: 'Magnet Mine', rarity: 'R', uses: 1, desc: 'A mine that drags nearby enemies onto itself, then detonates.', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false; sfx('click');
    addObj({ x: p.x, y: p.y + p.r, owner: p, t: 10, arm: 0.6, fuse: -1, vy: 0, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.arm -= dt;
        if (this.arm <= 0) for (const e of foes(this.owner)) { const d = dist(e.x, e.y, this.x, this.y); if (d < 230) { e.vx += (this.x - e.x) / (d || 1) * 1800 * dt; if (this.fuse < 0) { this.fuse = 1; sfx('beep'); } if (Math.random() < 0.3) P({ x: e.x, y: e.y, vx: (this.x - e.x) * 2, vy: (this.y - e.y) * 2, life: 0.3, size: 2, color: '#ff4a4a', glow: true }); } }
        if (this.fuse >= 0) { this.fuse -= dt; if (this.fuse <= 0) { explode(this.x, this.y - 10, 110, 20, this.owner); return false; } }
        return this.t > 0;
      },
      onBlast() { this.fuse = 0.01; },
      draw(ctx) { drawIcon(ctx, 'magnetmine', this.x, this.y - 10, 32); if (this.fuse >= 0 && Math.floor(this.fuse * 14) % 2 === 0) glow(ctx, this.x, this.y - 10, 26, '#ff2a2a', 0.9); } });
    return true;
  },
});
defItem('confetti', {
  name: 'Confetti Cannon', rarity: 'C', uses: 3, cd: 0.5, desc: 'PARTY! A huge cone of confetti that blasts enemies backwards.', ai: { t: 'shoot', range: 260, dy: 80 },
  use(p) {
    sfx('boom'); sfx('pop'); const h = aimOrigin(p), A = aimAng(p);
    burst(h.x, h.y, 60, { type: 'square', speed: [300, 800], angle: A, spread: 0.6, life: [0.6, 1.2], size: [3, 6], color: ['#ff4a8a', '#4ad8ff', '#ffe14a', '#7aff6a', '#c86bff', '#ffffff'], grav: 500, drag: 2 });
    const vx = Math.cos(A), vy = Math.sin(A);
    for (const e of foes(p)) { const rx = e.x - p.x, ry = e.y - p.y, al = rx * vx + ry * vy, pe = Math.abs(rx * vy - ry * vx); if (al > 0 && al < 280 && pe < 40 + al * 0.4) hurt(e, 3, p, vx * 900, -400 + vy * 300); }
    return true;
  },
});
defItem('caltrops', {
  name: 'Caltrops', rarity: 'C', uses: 2, cd: 0.6, desc: 'Scatter sharp spikes on the ground. Stepping on them hurts and slows.', ai: { t: 'trap' },
  use(p) {
    sfx('click');
    for (let i = 0; i < 5; i++) addObj({ x: p.x + p.facing * 20, y: p.y, vx: p.facing * rand(80, 380) + rand(-60, 60), vy: rand(-380, -200), r: 4, owner: p, t: 12, layer: 0,
      update(dt) { this.t -= dt; rollerStep(this, dt, false); if (this.grounded) this.vx *= 0.8; if (this.grounded) for (const e of foes(this.owner)) if (Math.abs(e.x - this.x) < e.r && Math.abs(e.y + e.r - this.y - 4) < 12) { hurt(e, 6, this.owner, 0, -300); addEffect(e, 'slow', 1.5); addEffect(e, 'bleed', 2, { src: this.owner }); sfx('hit'); return false; } return this.t > 0 && this.y < WORLD_H + 100; },
      draw(ctx) { ctx.fillStyle = '#8a909e'; ctx.strokeStyle = '#3a3e4a'; ctx.lineWidth = 1; for (let k = 0; k < 3; k++) { const a = k * TAU / 3 - Math.PI / 2; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x + Math.cos(a) * 7, this.y + Math.sin(a) * 7); ctx.lineTo(this.x + Math.cos(a + 0.5) * 3, this.y + Math.sin(a + 0.5) * 3); ctx.fill(); ctx.stroke(); } } });
    return true;
  },
});
defItem('flamefist', {
  name: 'Flame Fist', rarity: 'R', cd: 0.6, desc: 'Infinite. A burning punch that also sends a short wave of fire forward.', ai: { t: 'melee', range: 140 },
  use(p) {
    p.swing = { t: 0, dur: 0.16, kind: 'punch' }; sfx('boom');
    meleeHit(p, 70, 35, e => { hurt(e, 9, p, p.facing * 520, -280, { melee: true }); addEffect(e, 'burn', 2, { src: p }); });
    const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 700, vy: 0, r: 14, owner: p, life: 0.3, pierce: true, hitTiles: false, onHit(e) { hurt(e, 4, this.owner, Math.sign(this.vx) * 300, -150); addEffect(e, 'burn', 2, { src: this.owner }); }, trail() { for (let k = 0; k < 2; k++) P({ x: this.x + rand(-8, 8), y: this.y + rand(-10, 10), vx: this.vx * 0.2, vy: rand(-60, 0), life: 0.3, size: rand(5, 9), color: pick(['#fff07a', '#ffb02a', '#ff5a1a']), glow: true }); }, draw() { } });
    return true;
  },
});
defItem('cards', {
  name: 'Trick Cards', rarity: 'C', uses: 4, cd: 0.4, desc: 'Flick a fan of 4 razor cards. One might be the ACE (triple damage)!', ai: { t: 'shoot', range: 650, dy: 60 },
  use(p) {
    sfx('slash'); const h = p.handPos(); const ace = randi(0, 3);
    [-0.15, -0.05, 0.05, 0.15].forEach((a, i) => proj({ x: h.x, y: h.y, vx: Math.cos(a) * 1100 * p.facing, vy: Math.sin(a) * 1100, r: 6, owner: p, life: 0.8, ace: i === ace,
      preUpdate(dt) { this.rot += dt * 25; },
      onHit(e) { hurt(e, this.ace ? 9 : 3, this.owner, Math.sign(this.vx) * (this.ace ? 500 : 180), -120); if (this.ace) floatText(e.x, e.y - e.r - 24, 'ACE!', '#ff3a5a', 22); },
      draw(ctx) { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.fillStyle = '#ffffff'; ctx.fillRect(-6, -8, 12, 16); ctx.strokeStyle = '#2a2e3a'; ctx.lineWidth = 1; ctx.strokeRect(-6, -8, 12, 16); ctx.fillStyle = this.ace ? '#e8283a' : '#2a2e3a'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(this.ace ? 'A' : '♠', 0, 3); ctx.restore(); } }));
    return true;
  },
});
defItem('jackhammer', {
  name: 'Jackhammer', rarity: 'R', uses: 1, desc: 'Rattle for 1.2s: breaks blocks in front and repeatedly pounds anyone close.', ai: { t: 'melee', range: 80 },
  use(p) {
    p.channel = 1.2; sfx('buzz');
    addObj({ owner: p, t: 1.2, tick: 0, layer: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false;
        this.t -= dt; this.tick -= dt; o.channel = Math.max(o.channel, 0.02); shake(2);
        if (this.tick <= 0) {
          this.tick = 0.1; sfx('hit');
          const v = aimVec(o), x = o.x + v.x * 44, y = o.y + v.y * 44 + 8;
          const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (isBreakT(tileAt(tx, ty))) breakTile(tx, ty);
          burst(x, y, 4, { type: 'square', speed: [60, 200], size: [2, 4], color: ['#8a8a96', '#c8a070'], grav: 800 });
          for (const e of foes(o)) if (dist(e.x, e.y, x, y) < e.r + 30) hurt(e, 3, o, v.x * 200, -120);
        }
        return this.t > 0;
      }, draw() { } });
    return true;
  },
});
defItem('holywater', {
  name: 'Holy Water', rarity: 'R', uses: 2, cd: 0.6, desc: 'A blessed splash: hurts enemies (10) and heals you 12 if you are close.', ai: { t: 'lob', range: 450, dy: 140 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    const splash2 = (x, y, o) => { sfx('heal'); burst(x, y, 24, { type: 'star', speed: [100, 320], color: ['#fff6b0', '#bfe8ff', '#ffffff'], glow: true }); P({ type: 'ring', x, y, size: 10, grow: 110, lw: 6, life: 0.35, color: '#fff6b0', glow: true }); for (const e of foes(o)) if (dist(e.x, e.y, x, y) < 110 + e.r) hurt(e, 10, o, Math.sign(e.x - x || 1) * 350, -300); if (!o.dead && dist(o.x, o.y, x, y) < 160) { o.hp = Math.min(100, o.hp + 12); floatText(o.x, o.y - o.r - 20, '+12', '#4aff7a', 20); } };
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 520, vy: -380, grav: 1200, r: 8, owner: p, life: 2.5, hitPlats: true, onHit() { splash2(this.x, this.y, this.owner); }, onTile() { this.dead = true; splash2(this.x, this.y, this.owner); }, draw(ctx) { glow(ctx, this.x, this.y, 20, '#fff6b0', 0.7); drawIcon(ctx, 'holywater', this.x, this.y, 24, this.age * 6); } });
    return true;
  },
});
defItem('handcannon', {
  name: 'Hand Cannon', rarity: 'E', uses: 2, cd: 0.9, desc: 'A pirate hand cannon: a heavy cannonball that explodes and breaks walls.', ai: { t: 'shoot', range: 700, dy: 80 },
  use(p) {
    sfx('boom'); shake(8); muzzle(p, '#ffd27a', 50); p.vx -= p.facing * 300; const h = p.handPos();
    burst(h.x, h.y, 10, { type: 'smoke', speed: [60, 200], life: [0.5, 0.9], size: [8, 14], color: '#aaaaaa', shrink: false });
    proj({ x: h.x, y: h.y, vx: p.facing * 1000, vy: -120, grav: 500, r: 11, owner: p, life: 2, onHit() { explode(this.x, this.y, 95, 20, this.owner); }, onTile() { this.dead = true; explode(this.x, this.y, 95, 20, this.owner); }, draw(ctx) { ball(ctx, this.x, this.y, 11, '#6a6a7a', '#0a0a12'); } });
    return true;
  },
});
defItem('pepper', {
  name: 'Ghost Pepper', rarity: 'E', uses: 1, desc: 'SO SPICY! Gain Rage and Speed for 6s, and blow fire when you eat it.', ai: { t: 'buff', eff: 'rage', range: 500 },
  use(p) {
    addEffect(p, 'rage', 6); addEffect(p, 'speed', 6); sfx('power'); floatText(p.x, p.y - p.r - 30, 'SPICY!!', '#ff3a1a', 28);
    burst(p.x + p.facing * p.r, p.y, 30, { speed: [200, 600], angle: p.facing > 0 ? 0 : Math.PI, spread: 0.5, life: [0.3, 0.6], size: [5, 10], color: ['#fff07a', '#ffb02a', '#ff3a0a'], glow: true });
    for (const e of foes(p)) { const dx = (e.x - p.x) * p.facing; if (dx > 0 && dx < 200 && Math.abs(e.y - p.y) < 60) { hurt(e, 8, p, p.facing * 400, -200); addEffect(e, 'burn', 3, { src: p }); } }
    return true;
  },
});
defItem('electronet', {
  name: 'Electro Net', rarity: 'E', uses: 2, cd: 0.7, desc: 'A crackling net that traps the enemy for 1.6s and shocks them.', ai: { t: 'shoot', range: 650, dy: 60 },
  use(p) {
    sfx('zap'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 850, vy: -100, grav: 300, r: 14, owner: p, life: 1.2,
      onHit(e) { if (addEffect(e, 'trapped', 1.6, { x: e.x })) { hurt(e, 8, this.owner, 0, 0); sfx('zap'); const ee = e, ow = this.owner; addObj({ t: 1.6, tick: 0.4, layer: 2, update(dt) { this.t -= dt; this.tick -= dt; if (this.tick <= 0) { this.tick = 0.4; hurt(ee, 2, ow, 0, 0, { dot: true }); } return this.t > 0 && !ee.dead; }, draw(ctx) { ctx.globalAlpha = 0.85; drawIcon(ctx, 'electronet', ee.x, ee.y, ee.r * 3.4, Math.sin(G.time * 20) * 0.05); ctx.globalAlpha = 1; if (Math.random() < 0.5) P({ type: 'spark', x: ee.x + rand(-20, 20), y: ee.y + rand(-20, 20), vx: rand(-200, 200), vy: rand(-200, 200), life: 0.12, size: 2, color: '#9ae8ff', glow: true }); } }); } },
      onTile() { this.dead = true; burst(this.x, this.y, 8, { type: 'spark', speed: [80, 220], color: '#9ae8ff', glow: true }); },
      draw(ctx) { drawIcon(ctx, 'electronet', this.x, this.y, 30, this.age * 8); } });
    return true;
  },
});

Object.assign(HOLD, {
  starbow: { s: 1.15, gun: 1 }, trident: { rot: Math.PI / 4, s: 1.35, swing: Math.PI / 4 }, froststaff: { rot: -0.3, s: 1.2 }, chrono: { s: 0.85 },
  shadow: { s: 0.85 }, solar: { dx: 8, s: 1.2, gun: 1 }, slingshot: { s: 0.9, gun: 1 }, daggers: { rot: -0.1, swing: Math.PI / 4 }, mace: { rot: 0.4, s: 1.1, swing: Math.PI / 2 + 0.55 },
  paintgun: { dx: 6, gun: 1 }, icebomb: { s: 0.8 }, lightningrod: { rot: -0.2 }, tranq: { dx: 6, gun: 1 }, molotov: { s: 0.85 }, shieldbash: { s: 1 },
  balloonbomb: { s: 0.85 }, magnetmine: { s: 0.8 }, confetti: { dx: 6, s: 1.1, gun: 1 }, caltrops: { s: 0.8 }, flamefist: { s: 0.85 }, cards: { s: 0.8 },
  jackhammer: { rot: 0.6, s: 1.1 }, holywater: { s: 0.8 }, handcannon: { dx: 6, s: 1.15, gun: 1 }, pepper: { s: 0.8 }, electronet: { s: 0.85 },
});
