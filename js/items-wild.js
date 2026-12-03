'use strict';
// ============================================================
//  WILD WEAPONS: 16 more items (5 with ★ specials)
// ============================================================
defItem('nunchucks', {
  name: 'Nunchucks', rarity: 'C', cd: 0.45, desc: 'Infinite. Two lightning-fast hits (4 + 4).', ai: { t: 'melee', range: 70 },
  use(p) {
    burstFire(p, 2, 0.11, () => { p.swing = { t: 0, dur: 0.1, kind: 'sword' }; sfx('whip'); meleeHit(p, 70, 32, e => hurt(e, 4, p, p.facing * 380, -220, { melee: true })); });
    return true;
  },
});
defItem('beachball', {
  name: 'Beach Ball', rarity: 'C', uses: 3, cd: 0.5, desc: 'A huge bouncy ball (3) that knocks enemies FAR.', ai: { t: 'shoot', range: 600, dy: 90 },
  use(p) {
    sfx('spring'); const h = p.handPos();
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 620, vy: -260, grav: 900, r: 18, owner: p, life: 3.5, hitPlats: true, bounces: 0,
      onHit(e) { hurt(e, 3, this.owner, Math.sign(this.vx || 1) * 1000, -650); sfx('spring'); this.vx *= -0.6; this.vy = -500; },
      onTile(tx, ty, nx) { if (++this.bounces > 6) { this.dead = true; sfx('pop'); return; } if (solidPx(nx, this.y)) this.vx = -this.vx * 0.85; else this.vy = -Math.abs(this.vy) * 0.8; },
      draw(ctx) { drawIcon(ctx, 'beachball', this.x, this.y, 40, this.age * 6 * Math.sign(this.vx || 1)); } });
    return true;
  },
});
defItem('gluegun', {
  name: 'Glue Gun', rarity: 'C', uses: 4, cd: 0.4, desc: 'Sticky glue (2) that slows the enemy a lot for 2.5s.', ai: { t: 'shoot', range: 600, dy: 60 },
  use(p) {
    sfx('slip'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 850, vy: -80, grav: 400, r: 8, owner: p, life: 1.2,
      onHit(e) { hurt(e, 2, this.owner, Math.sign(this.vx) * 120, -60); addEffect(e, 'slow', 2.5); addEffect(e, 'slimed', 2.5); burst(this.x, this.y, 8, { speed: [60, 180], color: ['#ffffff', '#f0f0d8'], size: [3, 6], grav: 500 }); },
      onTile() { this.dead = true; burst(this.x, this.y, 6, { speed: [40, 140], color: '#f0f0d8', size: [3, 5], grav: 500 }); },
      draw(ctx) { ball(ctx, this.x, this.y, 7, '#ffffff', '#d8d8b8'); } });
    return true;
  },
});
defItem('tennis', {
  name: 'Tennis Racket', rarity: 'C', cd: 0.5, desc: 'Infinite. A swing (5) that also hits enemy projectiles BACK at them!', ai: { t: 'melee', range: 80 },
  use(p) {
    p.swing = { t: 0, dur: 0.18, kind: 'sword' }; sfx('whoosh');
    meleeHit(p, 80, 40, e => hurt(e, 5, p, p.facing * 600, -350, { melee: true }));
    let n = 0;
    for (const o of G.objs) if (o.isProj && !o.dead && o.owner !== p) { const dx = (o.x - p.x) * p.facing; if (dx > -20 && dx < 110 && Math.abs(o.y - p.y) < 70) { o.owner = p; o.vx = p.facing * Math.max(500, Math.abs(o.vx) * 1.3); o.vy = -Math.abs(o.vy) * 0.3; o.age = 0; o.hitList = []; n++; } }
    if (n) { sfx('bonk'); floatText(p.x, p.y - p.r - 30, 'RETURNED!', '#c8ff4a', 20); }
    return true;
  },
});
defItem('coconut', {
  name: 'Coconut', rarity: 'C', uses: 3, cd: 0.5, desc: 'A heavy coconut (9) that bonks enemies dizzy.', ai: { t: 'lob', range: 520, dy: 140 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    proj({ x: h.x, y: h.y - 6, vx: p.facing * 600, vy: -450, grav: 1300, r: 11, owner: p, life: 2.5, hitPlats: true,
      onHit(e) { hurt(e, 9, this.owner, Math.sign(this.vx) * 380, -300); addEffect(e, 'stun', 0.5); sfx('bonk'); floatText(e.x, e.y - e.r - 24, 'BONK!', '#c8964a', 22); },
      onTile() { this.dead = true; sfx('bonk'); burst(this.x, this.y, 8, { type: 'square', speed: [80, 220], size: [3, 6], color: ['#6a4a2a', '#ffffff'], grav: 900 }); },
      draw(ctx) { drawIcon(ctx, 'coconut', this.x, this.y, 26, this.age * 8); } });
    return true;
  },
});
defItem('airhorn', {
  name: 'Air Horn', rarity: 'C', uses: 3, cd: 0.6, desc: 'HONK! A blast of sound that pushes enemies in front of you far away (2).', ai: { t: 'melee', range: 200 },
  use(p) {
    sfx('buzz'); sfx('whoosh'); shake(5);
    for (let k = 0; k < 3; k++) P({ type: 'ring', x: p.x + p.facing * (30 + k * 30), y: p.y, size: 10 + k * 8, grow: 90, lw: 5, life: 0.3, color: '#ffffff', glow: true });
    floatText(p.x + p.facing * 40, p.y - p.r - 20, 'HONK!', '#ffe14a', 24);
    for (const e of foes(p)) { const dx = (e.x - p.x) * p.facing; if (dx > 0 && dx < 220 && Math.abs(e.y - p.y) < 90) hurt(e, 2, p, p.facing * 1200, -450); }
    if (G.mobs) for (const m of G.mobs) { const dx = (m.x - p.x) * p.facing; if (mobHostileTo(m, p) && dx > 0 && dx < 220 && Math.abs(m.y - p.y) < 90) mobHurt(m, 2, p, p.facing * 1200, -450); }
    return true;
  },
});
defItem('chainsaw', {
  name: 'Chainsaw', rarity: 'R', uses: 2, cd: 0.6, desc: 'VRRRM! Shred everything in front of you for 1 second (many hits + bleed).', ai: { t: 'melee', range: 80 },
  use(p) {
    sfx('buzz'); p.channel = 1;
    burstFire(p, 10, 0.1, () => { p.channel = Math.max(p.channel, 0.05); p.recoil = 0.05; meleeHit(p, 78, 34, e => { hurt(e, 2, p, p.facing * 160, -80, { melee: true }); addEffect(e, 'bleed', 1.5, { src: p }); }); const h = p.handPos(); burst(h.x + p.facing * 20, h.y, 3, { type: 'spark', speed: [100, 300], color: ['#ffe08a', '#ffffff'], glow: true }); });
    return true;
  },
});
defItem('doublebarrel', {
  name: 'Double Barrel', rarity: 'R', uses: 4, cd: 0.7, desc: 'A wide blast of 8 pellets (2.5 each). Up close it hurts a LOT.', ai: { t: 'shoot', range: 320, dy: 70 },
  use(p) {
    sfx('boom'); shake(5); muzzle(p, '#ffd27a', 40); p.vx -= p.facing * 220;
    for (let k = 0; k < 8; k++) aimShot(p, 1150, 0.22, { r: 4, life: 0.32, onHit(e) { hurt(e, 2.5, this.owner, Math.sign(this.vx) * 260, -120); }, onTile() { this.dead = true; }, draw(ctx) { ball(ctx, this.x, this.y, 3, '#ffffff', '#ffb02a'); } });
    return true;
  },
  alt: {
    name: 'Both Barrels', cd: 6, desc: '16 pellets at once - you fly back from the kick!', ai: { t: 'shoot', range: 300, dy: 120 },
    use(p) { sfx('boom'); sfx('boom'); shake(12); muzzle(p, '#ffd27a', 60); const v = aimVec(p); p.vx -= v.x * 900; p.vy -= v.y * 500 + 200; p.onGround = false;
      for (let k = 0; k < 16; k++) aimShot(p, 1200, 0.3, { r: 4, life: 0.32, onHit(e) { hurt(e, 2.5, this.owner, Math.sign(this.vx) * 320, -150); }, onTile() { this.dead = true; }, draw(ctx) { ball(ctx, this.x, this.y, 3, '#ffffff', '#ffb02a'); } });
      return true; },
  },
});
defItem('frostbow', {
  name: 'Frost Bow', rarity: 'R', uses: 4, cd: 0.6, desc: 'Ice arrows (7) that FREEZE the enemy for 1 second.', ai: { t: 'shoot', range: 850, dy: 60 },
  use(p) {
    sfx('whip'); sfx('freeze'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 1050, vy: -60, grav: 300, r: 6, owner: p, life: 1.4,
      onHit(e) { hurt(e, 7, this.owner, Math.sign(this.vx) * 250, -120); addEffect(e, 'frozen', 1); },
      trail() { P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.25, size: 2.5, color: '#bff0ff', glow: true }); },
      draw(ctx) { ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(Math.atan2(this.vy, this.vx)); ctx.fillStyle = '#c8ccd6'; ctx.fillRect(-18, -1.5, 18, 3); ctx.fillStyle = '#9ae8ff'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-2, -5); ctx.lineTo(-2, 5); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-22, -3, 6, 6); ctx.restore(); } });
    return true;
  },
});
defItem('balllightning', {
  name: 'Ball Lightning', rarity: 'R', uses: 3, cd: 0.8, desc: 'A slow ball of lightning that zaps every enemy near it (3 each zap).', ai: { t: 'shoot', range: 600, dy: 120 },
  use(p) {
    sfx('zap'); const h = p.handPos();
    proj({ x: h.x, y: h.y, vx: p.facing * 260, vy: 0, r: 12, owner: p, life: 2.6, pierce: true, hitTiles: false, zap: 0,
      preUpdate(dt) { this.zap -= dt; if (this.zap <= 0) { this.zap = 0.3; const o = this.owner; for (const e of foes(o)) if (dist(e.x, e.y, this.x, this.y) < 150) { hurt(e, 3, o, Math.sign(e.x - this.x) * 120, -80); const b = boltPts(this.x, this.y, e.x, e.y, 6, 12); fxObj(0.15, function (ctx) { drawBolt(ctx, b, this.t / this.t0); }); sfx('zap'); } } },
      onHit() { },
      draw(ctx) { glow(ctx, this.x, this.y, 40, '#9ae8ff', 0.9); ball(ctx, this.x, this.y, 10, '#ffffff', '#4a9aff'); if (Math.random() < 0.6) { const b = boltPts(this.x, this.y, this.x + rand(-30, 30), this.y + rand(-30, 30), 4, 6); drawBolt(ctx, b, 0.7); } } });
    return true;
  },
});
defItem('spikeball', {
  name: 'Spike Ball', rarity: 'R', uses: 2, cd: 0.7, desc: 'A spiked ball rolls along the ground through enemies (10 + bleed).', ai: { t: 'shoot', range: 700, dy: 50 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    addObj({ x: h.x, y: h.y, vx: p.facing * 560, vy: 0, r: 15, owner: p, t: 4, rot: 0, layer: 1, hits: new Map(),
      update(dt) {
        this.t -= dt; this.rot += this.vx * dt * 0.06; tickHits(this.hits, dt);
        rollerStep(this, dt, true);
        for (const e of foes(this.owner)) if (!this.hits.has(e) && dist(e.x, e.y, this.x, this.y) < e.r + this.r) { this.hits.set(e, 0.6); hurt(e, 10, this.owner, Math.sign(this.vx) * 500, -420); addEffect(e, 'bleed', 2, { src: this.owner }); }
        if (G.mobs) for (const m of G.mobs) if (!this.hits.has(m) && mobHostileTo(m, this.owner) && dist(m.x, m.y, this.x, this.y) < m.r + this.r) { this.hits.set(m, 0.6); mobHurt(m, 10, this.owner, Math.sign(this.vx) * 500, -420); }
        return this.t > 0 && this.y < WORLD_H + 100;
      },
      draw(ctx) { drawIcon(ctx, 'spikeball', this.x, this.y, 40, this.rot); } });
    return true;
  },
});
defItem('warhorn', {
  name: 'War Horn', rarity: 'R', uses: 1, desc: 'Blow the war horn: Rage + Shield for 4 seconds.', ai: { t: 'buff', eff: 'rage', range: 450 },
  use(p) { sfx('buzz'); sfx('power'); addEffect(p, 'rage', 4); addEffect(p, 'shield', 4); floatText(p.x, p.y - p.r - 36, 'WAAAGH!', '#ff6a3a', 28); P({ type: 'ring', x: p.x, y: p.y, size: 10, grow: 150, lw: 7, life: 0.45, color: '#ff6a3a', glow: true }); return true; },
});
defItem('voidbow', {
  name: 'Void Bow', rarity: 'E', uses: 3, cd: 0.6, desc: 'A void arrow (9). Where it lands, YOU teleport there!', ai: { t: 'shoot', range: 800, dy: 80 },
  use(p) {
    sfx('whip'); sfx('tele'); const h = p.handPos();
    const port = (x, y, o) => { if (o.dead) return; burst(o.x, o.y, 16, { type: 'star', speed: [60, 220], color: ['#c86bff', '#2a0a4a'], glow: true }); o.x = x; o.y = y - o.r - 4; o.vx = 0; o.vy = 0; safePlace(o); burst(o.x, o.y, 16, { type: 'star', speed: [60, 220], color: ['#c86bff', '#ffffff'], glow: true }); sfx('tele'); };
    proj({ x: h.x, y: h.y, vx: p.facing * 1000, vy: -120, grav: 600, r: 6, owner: p, life: 1.6, hitPlats: true,
      onHit(e) { hurt(e, 9, this.owner, Math.sign(this.vx) * 300, -200); port(this.x - Math.sign(this.vx) * 40, this.y, this.owner); },
      onTile() { this.dead = true; port(this.x - Math.sign(this.vx) * 10, this.y, this.owner); },
      trail() { P({ x: this.x, y: this.y, vx: 0, vy: 0, life: 0.3, size: 4, color: pick(['#c86bff', '#4a1a8a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 18, '#c86bff', 0.8); ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(Math.atan2(this.vy, this.vx)); ctx.fillStyle = '#2a0a4a'; ctx.fillRect(-18, -1.5, 18, 3); ctx.fillStyle = '#c86bff'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-2, -5); ctx.lineTo(-2, 5); ctx.fill(); ctx.restore(); } });
    return true;
  },
  alt: {
    name: 'Void Rain', cd: 6, desc: '7 void arrows rain onto the enemy (6 each).', ai: { t: 'auto', range: 1000 },
    use(p) {
      const e = nearestFoe(p, 1300); if (!e) return false; sfx('tele'); const cx = e.x, cy = e.y;
      burstFire(p, 7, 0.08, () => proj({ x: cx + rand(-110, 110), y: cy - 520, vx: rand(-30, 30), vy: 1150, r: 6, owner: p, life: 1.2, hitPlats: true, noAim: true,
        onHit(o) { hurt(o, 6, this.owner, rand(-150, 150), -150); }, onTile() { this.dead = true; burst(this.x, this.y, 6, { type: 'star', speed: [60, 160], color: '#c86bff', glow: true }); },
        draw(ctx) { glow(ctx, this.x, this.y, 16, '#c86bff', 0.8); ctx.fillStyle = '#c86bff'; ctx.fillRect(this.x - 1.5, this.y - 18, 3, 18); } }));
      return true;
    },
  },
});
defItem('sandstorm', {
  name: 'Sandstorm Jar', rarity: 'E', uses: 2, cd: 0.8, desc: 'Release a sandstorm that chases the enemy for 4s (slows + 2 per tick).', ai: { t: 'auto', range: 800 },
  use(p) {
    sfx('whoosh'); const h = p.handPos();
    addObj({ x: h.x, y: h.y, owner: p, t: 4, tick: 0, layer: 2,
      update(dt) {
        this.t -= dt; this.tick -= dt; const e = nearestFoe(this.owner, 1500);
        if (e) { this.x = approach(this.x, e.x, 210 * dt); this.y = approach(this.y, e.y, 160 * dt); }
        if (this.tick <= 0) { this.tick = 0.4; for (const o of foes(this.owner)) if (dist(o.x, o.y, this.x, this.y) < 110) { hurt(o, 2, this.owner, rand(-200, 200), -150, { dot: true }); addEffect(o, 'slow', 0.6); } }
        for (let k = 0; k < 3; k++) { const a = rand(TAU), r = rand(20, 100); P({ x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r * 0.7, vx: -Math.sin(a) * 260, vy: Math.cos(a) * 120 - 30, life: 0.4, size: rand(2, 4), color: pick(['#e8c890', '#c8a060', '#f0d8a8']), alpha: 0.8 }); }
        return this.t > 0;
      },
      draw(ctx) { glow(ctx, this.x, this.y, 120, '#d8b070', 0.35 * Math.min(1, this.t)); } });
    return true;
  },
  alt: {
    name: 'Dust Devil', cd: 6, desc: 'A spinning dust devil lifts every enemy near you into the air (6).', ai: { t: 'auto', range: 230 },
    use(p) { sfx('whoosh'); burst(p.x, p.y, 40, { speed: [200, 500], color: ['#e8c890', '#c8a060'], size: [2, 5] }); for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 240) { hurt(e, 6, p, Math.sign(e.x - p.x || 1) * 300, -1100); addEffect(e, 'slow', 2); } return true; },
  },
});
defItem('cryocannon', {
  name: 'Cryo Cannon', rarity: 'E', uses: 2, cd: 0.9, desc: 'A big ice ball: explodes (12) and freezes everyone in the blast.', ai: { t: 'shoot', range: 700, dy: 80 },
  use(p) {
    sfx('freeze'); sfx('shoot'); const h = p.handPos();
    const blow = (x, y, o) => { sfx('freeze'); shake(8); P({ type: 'ring', x, y, size: 10, grow: 130, lw: 8, life: 0.4, color: '#bff0ff', glow: true, important: true }); burst(x, y, 30, { type: 'square', speed: [150, 450], size: [3, 7], color: ['#ffffff', '#bff0ff', '#6ad8ff'], drag: 2 }); for (const e of foes(o)) if (dist(e.x, e.y, x, y) < 130 + e.r) { hurt(e, 12, o, Math.sign(e.x - x || 1) * 300, -300); addEffect(e, 'frozen', 1.4); } if (G.mobs) blastMobs(x, y, 130, 12, o); };
    proj({ x: h.x, y: h.y, vx: p.facing * 750, vy: -100, grav: 400, r: 13, owner: p, life: 1.6,
      onHit() { blow(this.x, this.y, this.owner); }, onTile() { this.dead = true; blow(this.x, this.y, this.owner); },
      trail() { P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.3, size: 3, color: '#bff0ff', glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 30, '#6ad8ff', 0.8); ball(ctx, this.x, this.y, 12, '#ffffff', '#4ab8e8'); } });
    return true;
  },
  alt: {
    name: 'Deep Freeze', cd: 7, desc: 'Everything around you freezes solid for 1.8s (8).', ai: { t: 'auto', range: 220 },
    use(p) { sfx('freeze'); shake(10); G.flash = 0.2; G.flashColor = '#d8f8ff'; P({ type: 'ring', x: p.x, y: p.y, size: 20, grow: 230, lw: 10, life: 0.5, color: '#bff0ff', glow: true, important: true }); burst(p.x, p.y, 40, { type: 'star', speed: [150, 450], color: ['#ffffff', '#bff0ff'], glow: true }); for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 240) { hurt(e, 8, p, 0, -100); addEffect(e, 'frozen', 1.8); } if (G.mobs) blastMobs(p.x, p.y, 240, 8, p); return true; },
  },
});
defItem('dragonegg', {
  name: 'Dragon Egg', rarity: 'L', uses: 1, desc: 'Hatch a baby dragon that flies with you for 14s and shoots fireballs at the enemy.', ai: { t: 'auto', range: 800 },
  use(p) {
    sfx('pop'); sfx('power'); floatText(p.x, p.y - p.r - 40, 'IT HATCHED!', '#ff8a3a', 26);
    burst(p.x, p.y - 30, 18, { type: 'square', speed: [80, 260], size: [3, 6], color: ['#f0e8d0', '#8ad84a'], grav: 900 });
    addObj({ owner: p, x: p.x, y: p.y - 60, t: 14, tick: 1, layer: 2, face: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false; this.t -= dt; this.tick -= dt;
        const tx = o.x + o.facing * 50 + Math.sin(G.time * 2) * 26, ty = o.y - 95 + Math.sin(G.time * 3.3) * 14;
        this.x += (tx - this.x) * Math.min(1, dt * 4); this.y += (ty - this.y) * Math.min(1, dt * 4);
        const e = nearestFoe(o, 750); if (e) this.face = Math.sign(e.x - this.x) || 1; else this.face = o.facing;
        if (this.tick <= 0 && e) {
          this.tick = 0.9; sfx('shoot'); const a = Math.atan2(e.y - this.y, e.x - this.x);
          proj({ x: this.x + Math.cos(a) * 20, y: this.y + Math.sin(a) * 20, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, r: 9, owner: o, life: 1.2, noAim: true,
            onHit() { explode(this.x, this.y, 55, 6, this.owner, { destroy: false }); }, onTile() { this.dead = true; explode(this.x, this.y, 55, 6, this.owner, { destroy: false }); },
            trail() { P({ x: this.x, y: this.y, vx: 0, vy: 0, life: 0.2, size: 5, color: pick(['#ffdd55', '#ff6a1a']), glow: true }); },
            draw(ctx) { glow(ctx, this.x, this.y, 20, '#ff6a1a', 0.9); ball(ctx, this.x, this.y, 7, '#ffdd55', '#ff4a1a'); } });
        }
        return this.t > 0;
      },
      draw(ctx) { ctx.globalAlpha = Math.min(1, this.t); drawIcon(ctx, 'babydragon', this.x, this.y, 52, Math.sin(G.time * 5) * 0.08, this.face); ctx.globalAlpha = 1; } });
    return true;
  },
  alt: {
    name: 'Dragon Roar', cd: 6, desc: 'Hatch it with a ROAR: a fire wave around you (14 + burn).', ai: { t: 'auto', range: 220 },
    use(p) { sfx('boom'); sfx('buzz'); shake(12); burst(p.x, p.y, 40, { speed: [200, 600], life: [0.3, 0.7], size: [5, 10], color: ['#fff07a', '#ffb02a', '#ff3a0a'], glow: true }); P({ type: 'ring', x: p.x, y: p.y, size: 10, grow: 220, lw: 10, life: 0.4, color: '#ff8a3a', glow: true, important: true }); for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 230) { hurt(e, 14, p, Math.sign(e.x - p.x || 1) * 750, -550); addEffect(e, 'burn', 3, { src: p }); } if (G.mobs) blastMobs(p.x, p.y, 230, 14, p); return true; },
  },
});
Object.assign(HOLD, {
  nunchucks: { rot: 0.3, s: 0.9, swing: Math.PI / 3 }, beachball: { s: 0.85 }, gluegun: { dx: 6, gun: 1 }, tennis: { rot: 0.4, s: 1.1, swing: Math.PI / 2 }, coconut: { s: 0.8 },
  airhorn: { dx: 6, s: 0.9 }, chainsaw: { dx: 8, s: 1.15 }, doublebarrel: { dx: 8, s: 1.15, gun: 1 }, frostbow: { s: 1.1, gun: 1 }, balllightning: { s: 0.85 },
  spikeball: { s: 0.85 }, warhorn: { s: 0.9 }, voidbow: { s: 1.1, gun: 1 }, sandstorm: { s: 0.85 }, cryocannon: { dx: 8, s: 1.15, gun: 1 }, dragonegg: { s: 0.85 },
});

// ======================= 6 MORE MYTHICS =======================
defItem('midas', {
  name: 'Midas Gauntlet', rarity: 'M', cd: 0.7, desc: 'Infinite. A golden beam (9) that turns enemies to GOLD for a moment (they freeze).', ai: { t: 'shoot', range: 900, dy: 50 },
  use(p) {
    const h = aimOrigin(p), v = aimVec(p); sfx('laser'); sfx('pickup');
    const L = hitLine(p, h.x, h.y, v.x, v.y, 950, 14, e => { hurt(e, 9, p, v.x * 350, -200); addEffect(e, 'frozen', 0.8); floatText(e.x, e.y - e.r - 26, 'GOLD!', '#ffd24a', 20); burst(e.x, e.y, 14, { type: 'star', speed: [80, 260], color: ['#fff6b0', '#ffd24a', '#ffffff'], glow: true }); });
    fxObj(0.3, function (ctx) { const k = this.t / this.t0; beam(ctx, h.x, h.y, h.x + v.x * L, h.y + v.y * L, '#ffd24a', 9 * k); });
    return true;
  },
  alt: {
    name: 'Gold Rush', cd: 6, desc: '8 giant gold coins crash down around the enemy (7 each).', ai: { t: 'auto', range: 1000 },
    use(p) {
      const e = nearestFoe(p, 1300); if (!e) return false; sfx('pickup'); sfx('buzz');
      for (let k = 0; k < 8; k++) skyStrike(p, e.x + rand(-170, 170), 0.3 + k * 0.1, 60, 7, { r: 14, destroy: false, trail: ['#fff6b0', '#ffd24a'], draw: (ctx, o) => { glow(ctx, o.x, o.y, 30, '#ffd24a', 0.7); ctx.save(); ctx.translate(o.x, o.y); ctx.scale(Math.cos(G.time * 12), 1); ball(ctx, 0, 0, 14, '#fff6b0', '#c8961a'); ctx.restore(); } });
      return true;
    },
  },
});
defItem('necro', {
  name: 'Necromancer Staff', rarity: 'M', cd: 0.6, desc: 'Infinite. Fires 3 homing soul skulls (5 each + poison).', ai: { t: 'shoot', range: 900, dy: 120 },
  use(p) {
    sfx('whoosh'); const h = p.handPos();
    for (const a of [-0.3, 0, 0.3]) proj({ x: h.x, y: h.y, vx: Math.cos(a) * 560 * p.facing, vy: Math.sin(a) * 560, r: 8, owner: p, life: 2.2, hitTiles: false,
      preUpdate(dt) { if (this.age > 0.2) { const e = nearestFoe(this.owner, 1100); if (e) steer(this, e.x, e.y, 5.5, 640, dt); } },
      onHit(e) { hurt(e, 5, this.owner, Math.sign(this.vx || 1) * 220, -150); addEffect(e, 'poison', 2, { src: this.owner }); burst(this.x, this.y, 10, { type: 'smoke', speed: [60, 200], color: ['#8aff8a', '#2a5a2a'], shrink: false, alpha: 0.7 }); },
      trail() { P({ x: this.x, y: this.y, vx: 0, vy: -20, life: 0.35, size: rand(3, 6), color: pick(['#8aff8a', '#3ad85a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 20, '#6aff6a', 0.8); ctx.save(); ctx.translate(this.x, this.y); ctx.fillStyle = '#e8f0e0'; ctx.beginPath(); ctx.arc(0, -1, 7, 0, TAU); ctx.fill(); ctx.fillRect(-4, 3, 8, 5); ctx.fillStyle = '#1a3a1a'; ctx.beginPath(); ctx.arc(-2.6, -1, 2, 0, TAU); ctx.arc(2.6, -1, 2, 0, TAU); ctx.fill(); ctx.restore(); } });
    return true;
  },
  alt: {
    name: 'Raise the Dead', cd: 8, desc: '3 zombies rise from the ground and fight FOR you for 12 seconds.', ai: { t: 'auto', range: 800 },
    use(p) {
      sfx('buzz'); shake(6);
      for (let k = 0; k < 3; k++) { const m = spawnMob('zombie', p.x + (k - 1) * 60, p.y - 20, p); m.owner = p; m.ownerCol = p.color; m.t = 12; burst(m.x, m.y + 16, 12, { type: 'square', speed: [80, 260], angle: -Math.PI / 2, spread: 1, size: [3, 6], color: ['#5a4030', '#3a2a1a'], grav: 1200 }); }
      return true;
    },
  },
});
defItem('glaive', {
  name: 'Vortex Glaive', rarity: 'M', cd: 0.6, desc: 'Infinite. A huge spinning glaive that flies out and back, cutting through everything (12 each way).', ai: { t: 'shoot', range: 550, dy: 80 },
  use(p) { sfx('slash'); sfx('whoosh'); boomer(p, { dmg: 12, r: 24, speed: 1000, icon: 'glaive', size: 64, glow: '#6af0ff', kb: 480, trail: ['#6af0ff', '#ffffff', '#c86bff'] }); return true; },
  alt: {
    name: 'Blade Orbit', cd: 7, desc: '3 glaives circle around you for 4 seconds, cutting anyone close (6 per hit).', ai: { t: 'auto', range: 140 },
    use(p) {
      sfx('slash'); sfx('power');
      addObj({ owner: p, t: 4, layer: 2, hits: new Map(), ang: 0,
        update(dt) {
          const o = this.owner; if (o.dead) return false; this.t -= dt; this.ang += dt * 7; tickHits(this.hits, dt);
          for (let k = 0; k < 3; k++) {
            const a = this.ang + k * TAU / 3, x = o.x + Math.cos(a) * 82, y = o.y + Math.sin(a) * 82;
            for (const e of foes(o)) if (!this.hits.has(e) && dist(e.x, e.y, x, y) < e.r + 22) { this.hits.set(e, 0.35); hurt(e, 6, o, Math.sign(e.x - o.x || 1) * 420, -260); sfx('slash'); }
            if (G.mobs) for (const m of G.mobs) if (!this.hits.has(m) && mobHostileTo(m, o) && dist(m.x, m.y, x, y) < m.r + 22) { this.hits.set(m, 0.35); mobHurt(m, 6, o, Math.sign(m.x - o.x || 1) * 420, -260); }
          }
          return this.t > 0;
        },
        draw(ctx) { const o = this.owner; for (let k = 0; k < 3; k++) { const a = this.ang + k * TAU / 3, x = o.x + Math.cos(a) * 82, y = o.y + Math.sin(a) * 82; glow(ctx, x, y, 30, '#6af0ff', 0.6); drawIcon(ctx, 'glaive', x, y, 44, this.ang * 3); } } });
      return true;
    },
  },
});
defItem('aegis', {
  name: 'Aegis Shield', rarity: 'M', cd: 0.7, desc: 'Infinite. Charge behind a holy shield: rams enemies (12) and bounces every shot back.', ai: { t: 'move', range: 280 },
  use(p) { sfx('shield'); sfx('whoosh'); addEffect(p, 'mirror', 0.45); p.dash = { t: 0.25, speed: 1050, dmg: 12, kb: 950, kind: 'bash', hits: [] }; burst(p.x, p.y, 12, { type: 'star', speed: [80, 220], color: ['#fff6b0', '#ffffff'], glow: true }); return true; },
  alt: {
    name: 'Bulwark', cd: 8, desc: 'For 3 seconds: a shield blocks all damage AND every shot bounces back.', ai: { t: 'buff', eff: 'shield', range: 600 },
    use(p) { sfx('shield'); sfx('power'); addEffect(p, 'shield', 3); addEffect(p, 'mirror', 3); P({ type: 'ring', x: p.x, y: p.y, size: 10, grow: 90, lw: 8, life: 0.45, color: '#fff6b0', glow: true }); floatText(p.x, p.y - p.r - 36, 'BULWARK!', '#fff6b0', 24); return true; },
  },
});
// picks the same "random" mythic on the host and when an online guest replays the move
function chaosPick(p, alt) {
  const list = ITEM_LIST.filter(d => d.rarity === 'M' && d.id !== 'chaosdice' && (alt ? d.alt : d.use));
  const seed = Math.abs(Math.round(p.x) * 31 + Math.round(p.y) * 17 + Math.round(p.vx || 0) * 7 + (alt ? 3 : 0));
  return list[seed % list.length];
}
defItem('chaosdice', {
  name: 'Chaos Dice', rarity: 'M', cd: 0.8, desc: 'Infinite. Roll the dice: fires the attack of a RANDOM mythic item!', ai: { t: 'shoot', range: 600, dy: 80 },
  use(p, inst) { const d = chaosPick(p, false); floatText(p.x, p.y - p.r - 34, '🎲 ' + d.name, rbCol(G.time), 16); sfx('lucky'); rbBurst(p.x, p.y, 10); return d.use(p, newInst(d)) !== false; },
  alt: {
    name: 'Chaos Roll', cd: 7, desc: 'Roll for a RANDOM mythic special move!', ai: { t: 'auto', range: 500 },
    use(p) { const d = chaosPick(p, true); floatText(p.x, p.y - p.r - 34, '🎲 ★ ' + d.alt.name, rbCol(G.time), 18); sfx('lucky'); rbBurst(p.x, p.y, 20); return d.alt.use(p, newInst(d)) !== false; },
  },
});
defItem('abyss', {
  name: 'Abyss Tome', rarity: 'M', cd: 0.7, desc: 'Infinite. Dark tentacles burst out of the ground in front of you (9) and grab enemies.', ai: { t: 'shoot', range: 380, dy: 60 },
  use(p) { sfx('buzz'); groundSpikes(p, 5, 60, 9, ['#c86bff', '#5a1a8a', '#1a0a2a'], e => addEffect(e, 'trapped', 0.6, { x: e.x })); return true; },
  alt: {
    name: 'Abyss Grasp', cd: 7, desc: 'A giant tentacle rises under the enemy (or where you aim): grabs them for 2s (15).', ai: { t: 'auto', range: 900 },
    use(p) {
      const e0 = nearestFoe(p, 1200); if (!e0) return false; sfx('buzz'); sfx('snap'); shake(8);
      const x = e0.x, g0 = groundBelow(x, e0.y - 100, 700), gy = g0 === null ? e0.y + 40 : g0;
      for (const e of foes(p)) if (Math.abs(e.x - x) < 70 + e.r && e.y > gy - 220 && e.y < gy + 20) { hurt(e, 15, p, 0, -200); addEffect(e, 'trapped', 2, { x: e.x }); }
      if (G.mobs) for (const m of G.mobs) if (mobHostileTo(m, p) && Math.abs(m.x - x) < 70 + m.r && m.y > gy - 220) mobHurt(m, 15, p, 0, -200);
      burst(x, gy, 24, { type: 'square', speed: [120, 400], angle: -Math.PI / 2, spread: 1, size: [3, 7], color: ['#5a1a8a', '#1a0a2a'], grav: 1300 });
      fxObj(2, function (ctx) {
        const k = Math.min(1, (this.t0 - this.t) * 5) * Math.min(1, this.t * 3), h = 200 * k;
        ctx.save(); ctx.lineCap = 'round';
        for (const [w, c] of [[30, '#2a0a3a'], [20, '#7a2aaa'], [8, '#c86bff']]) { ctx.strokeStyle = c; ctx.lineWidth = w * (0.6 + 0.4 * k); ctx.beginPath(); ctx.moveTo(x, gy); for (let i = 1; i <= 10; i++) { const t = i / 10; ctx.lineTo(x + Math.sin(t * 5 + G.time * 4) * 26 * t, gy - h * t); } ctx.stroke(); }
        for (let i = 2; i < 10; i += 2) { const t = i / 10; ctx.fillStyle = '#e8c8ff'; ctx.beginPath(); ctx.arc(x + Math.sin(t * 5 + G.time * 4) * 26 * t + 8, gy - h * t, 3, 0, TAU); ctx.fill(); }
        ctx.restore();
      });
      return true;
    },
  },
});
Object.assign(HOLD, { midas: { s: 1 }, necro: { rot: -0.3, s: 1.25 }, glaive: { s: 1.05 }, aegis: { s: 1.05 }, chaosdice: { s: 0.8 }, abyss: { s: 0.9 } });
// the new specials get the same longer cooldowns as the rest
for (const d of ITEM_LIST) if (d.alt && !d.alt.cdScaled) { d.alt.cdScaled = true; d.alt.cd = Math.max(8, Math.round(d.alt.cd * 1.8)); }
