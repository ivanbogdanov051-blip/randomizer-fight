'use strict';
// ============================================================
//  20 MORE ITEMS (set 3)
// ============================================================
function tickHits(map, dt) { for (const [k, v] of map) { if (v - dt <= 0) map.delete(k); else map.set(k, v - dt); } }

// ---------- SPRING GLOVE ----------
defItem('springglove', {
  name: 'Spring Glove', rarity: 'C', uses: 6, cd: 0.45, desc: 'BOING! A boxing glove on a giant spring punches from far away with huge knockback.', ai: { t: 'melee', range: 190 },
  use(p) {
    sfx('spring');
    addObj({
      owner: p, t: 0, dur: 0.34, hit: false, layer: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false;
        this.t += dt;
        const k = this.t < 0.12 ? easeOutBack(this.t / 0.12) : 1 - (this.t - 0.12) / (this.dur - 0.12);
        const h = o.handPos();
        this.x = h.x + o.facing * 200 * k; this.y = h.y - 2; this.f = o.facing; this.hx = h.x; this.hy = h.y;
        if (!this.hit && this.t < 0.2) for (const e of foes(o)) if (dist(e.x, e.y, this.x, this.y) < e.r + 16) {
          this.hit = true; hurt(e, 12, o, o.facing * 1050, -420, { melee: true }); sfx('bonk'); shake(6);
          floatText(e.x, e.y - e.r - 24, 'POW!', '#ff5a5a', 26);
          burst(this.x, this.y, 12, { type: 'star', speed: [100, 300], color: ['#ffffff', '#ff8a8a'], glow: true });
        }
        return this.t < this.dur;
      },
      draw(ctx) {
        if (this.x === undefined) return;
        const n = 10, len = this.x - this.hx;
        ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.hx, this.hy);
        for (let i = 1; i < n; i++) ctx.lineTo(this.hx + len * i / n, this.hy + (i % 2 ? -7 : 7));
        ctx.lineTo(this.x, this.y); ctx.stroke();
        drawIcon(ctx, 'springglove', this.x, this.y, 30, 0, this.f);
      },
    });
    return true;
  },
});

// ---------- ANGEL WINGS ----------
defItem('wings', {
  name: 'Angel Wings', rarity: 'R', desc: 'While selected you get 4 extra mid-air jumps, and holding JUMP lets you glide gently down.',
  hint: 'Jump in mid-air to flap!', ai: { t: 'none' },
});

// ---------- FAKE LUCKY BLOCK ----------
defItem('fakeblock', {
  name: 'Fake Lucky Block', rarity: 'R', uses: 1, desc: 'Places a lucky block that looks totally real... until the enemy touches it. KABOOM!', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('click');
    addObj({
      x: p.x + p.facing * 40, y: p.y + p.r, owner: p, t: 30, arm: 0.5, layer: 0, bob: rand(TAU), born: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.arm -= dt; this.bob += dt * 2; this.born = Math.min(1, this.born + dt * 3);
        if (this.arm <= 0) for (const e of foes(this.owner)) if (Math.abs(e.x - this.x) < e.r + 16 && Math.abs(e.y - (this.y - 18)) < e.r + 16) {
          floatText(this.x, this.y - 60, 'GOTCHA!', '#ff5a5a', 28);
          explode(this.x, this.y - 18, 95, 22, this.owner);
          return false;
        }
        return this.t > 0;
      },
      onBlast() { this.t = Math.min(this.t, 0.01); },
      draw(ctx) { drawLucky(ctx, { x: this.x, y: this.y - 18, born: this.born, bob: this.bob }); },
    });
    return true;
  },
});

// ---------- WATER BALLOON ----------
function splash(x, y, owner) {
  sfx('pop'); sfx('slip');
  burst(x, y, 26, { speed: [100, 420], life: [0.3, 0.7], size: [3, 6], color: ['#bfe8ff', '#5ab0ff', '#ffffff'], grav: 900 });
  P({ type: 'ring', x, y, size: 10, grow: 120, lw: 5, life: 0.35, color: '#9ae0ff' });
  for (const e of foes(owner)) if (dist(e.x, e.y, x, y) < 95 + e.r) {
    hurt(e, 4, owner, Math.sign(e.x - x || 1) * 420, -300); addEffect(e, 'slow', 2.5);
  }
}
defItem('waterballoon', {
  name: 'Water Balloon', rarity: 'C', uses: 3, cd: 0.4, desc: 'Lob a wobbly balloon that splashes everyone nearby, soaking them so they slow down.', ai: { t: 'lob', range: 550, dy: 150 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 10, vx: f * 560, vy: -420, grav: 1300, r: 9, owner: p, life: 3, hitPlats: true,
      onHit() { splash(this.x, this.y, this.owner); },
      onTile() { this.dead = true; splash(this.x, this.y, this.owner); },
      draw(ctx) { const w = Math.sin(this.age * 25) * 0.12; ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1 + w, 1 - w); drawIcon(ctx, 'waterballoon', 0, 0, 22); ctx.restore(); },
    });
    return true;
  },
});

// ---------- DRAGON BREATH ----------
defItem('dragon', {
  name: 'Dragon Breath', rarity: 'R', uses: 1, desc: 'Breathe a roaring cone of fire for 1.4s, burning everything in front of you.', ai: { t: 'shoot', range: 260, dy: 70 },
  use(p) {
    p.channel = 1.4; sfx('boom');
    addObj({
      owner: p, t: 1.4, tick: 0, layer: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false;
        this.t -= dt; this.tick -= dt; o.channel = Math.max(o.channel, 0.02);
        const h = aimOrigin(o), A = aimAng(o);
        for (let i = 0; i < 4; i++) { const a = A + rand(-0.28, 0.28); const sp = rand(450, 700); P({ x: h.x, y: h.y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: rand(0.3, 0.45), size: rand(5, 10), color: pick(['#fff07a', '#ffb02a', '#ff6a1a', '#ff3a0a']), glow: true, drag: 1.5 }); }
        if (Math.random() < 0.3) P({ type: 'smoke', x: h.x + Math.cos(A) * 200, y: h.y + Math.sin(A) * 200 - 20, vx: Math.cos(A) * 100, vy: -60, life: 0.7, size: 10, color: '#4a4a52', shrink: false });
        if (this.tick <= 0) {
          this.tick = 0.15; sfx('jet');
          const vx = Math.cos(A), vy = Math.sin(A);
          for (const e of foes(o)) { const rx = e.x - o.x, ry = e.y - o.y, along = rx * vx + ry * vy, perp = Math.abs(rx * vy - ry * vx); if (along > 0 && along < 270 && perp < 30 + along * 0.3) { hurt(e, 2.5, o, vx * 160, -120); addEffect(e, 'burn', 2, { src: o }); } }
        }
        return this.t > 0;
      },
      draw() { },
    });
    return true;
  },
});

// ---------- ANVIL ----------
defItem('anvil', {
  name: 'Anvil Drop', rarity: 'R', uses: 2, cd: 0.8, desc: 'Look up! An anvil falls from the sky right where the enemy is standing. 22 damage + stun.', ai: { t: 'auto', range: 1100 },
  use(p) {
    const e = nearestFoe(p, 1400);
    if (!e) { floatText(p.x, p.y - p.r - 30, 'No target!', '#ffffff', 14); return false; }
    sfx('buzz');
    const x = e.x + e.vx * 0.25, gy = groundBelow(x, e.y - 40, 900);
    addObj({
      x, y: e.y - 560, gy: gy !== null ? gy : WORLD_H + 300, owner: p, warn: 0.7, vy: 0, landed: 0, hit: [], layer: 1,
      update(dt) {
        if (this.warn > 0) { this.warn -= dt; return true; }
        if (this.landed > 0) { this.landed -= dt; return this.landed > 0; }
        this.vy += GRAV * 1.6 * dt; this.y += this.vy * dt;
        for (const o of foes(this.owner)) if (!this.hit.includes(o) && Math.abs(o.x - this.x) < o.r + 22 && Math.abs(o.y - this.y) < o.r + 18) {
          this.hit.push(o); hurt(o, 22, this.owner, rand(-120, 120), 500); addEffect(o, 'stun', 1.1);
          floatText(o.x, o.y - o.r - 30, 'CLANK!', '#c8ccd6', 28); sfx('bonk');
        }
        if (this.y + 16 >= this.gy) {
          this.y = this.gy - 16; this.landed = 1.2; sfx('bighit'); shake(10);
          burst(this.x, this.gy, 16, { type: 'smoke', speed: [80, 260], angle: -Math.PI / 2, spread: 2.6, life: [0.4, 0.8], size: [6, 12], color: '#bbbbbb', shrink: false });
          breakTile(Math.floor(this.x / TILE), Math.floor((this.gy + 4) / TILE));
        }
        return this.y < WORLD_H + 200;
      },
      draw(ctx) {
        if (this.gy < WORLD_H) {
          const k = this.landed > 0 ? 0 : clamp(1 - (this.gy - this.y) / 600, 0.2, 1);
          ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`; ctx.beginPath(); ctx.ellipse(this.x, this.gy - 2, 28 * k + 6, 6, 0, 0, TAU); ctx.fill();
          if (this.warn > 0 && Math.floor(this.warn * 10) % 2 === 0) { ctx.strokeStyle = '#ff4a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(this.x, this.gy - 2, 32, 7, 0, 0, TAU); ctx.stroke(); }
        }
        if (this.warn > 0) return;
        ctx.globalAlpha = this.landed > 0 ? Math.min(1, this.landed * 2) : 1;
        drawIcon(ctx, 'anvil', this.x, this.y, 50);
        ctx.globalAlpha = 1;
      },
    });
    return true;
  },
});

// ---------- VENUS FLYTRAP ----------
defItem('flytrap', {
  name: 'Venus Flytrap', rarity: 'R', uses: 1, desc: 'Plant a hungry flytrap. It CHOMPS any enemy that wanders close (4 bites, 12s).', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('pop');
    addObj({
      x: p.x, y: p.y + p.r, owner: p, t: 12, bites: 4, cd: 0, chomp: 0, grow: 0, face: p.facing, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.cd -= dt; this.chomp = Math.max(0, this.chomp - dt); this.grow = Math.min(1, this.grow + dt * 2.5);
        const e = nearestFoe(this.owner, 140);
        if (e) this.face = Math.sign(e.x - this.x) || this.face;
        if (e && this.cd <= 0 && dist(e.x, e.y, this.x + this.face * 20, this.y - 40) < 70 + e.r) {
          this.cd = 1.1; this.chomp = 0.35; this.bites--;
          hurt(e, 11, this.owner, this.face * 300, -500, { melee: true }); addEffect(e, 'poison', 3, { src: this.owner });
          sfx('snap'); floatText(e.x, e.y - e.r - 24, 'CHOMP!', '#7aff6a', 24);
          burst(e.x, e.y, 10, { speed: [80, 220], color: ['#7aff6a', '#3aa83a'] });
        }
        return this.t > 0 && this.bites > 0;
      },
      onBlast() { this.t = Math.min(this.t, 0.01); },
      draw(ctx) {
        const s = easeOutBack(this.grow), sway = Math.sin(G.time * 3) * 0.08;
        ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.face, 1); ctx.rotate(sway + (this.chomp > 0 ? 0.5 * Math.sin(this.chomp / 0.35 * Math.PI) : 0));
        ctx.globalAlpha = Math.min(1, this.t);
        drawIcon(ctx, 'flytrap', 0, -34 * s, 72 * s);
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- NINJA SMOKE BOMB ----------
defItem('smokebomb', {
  name: 'Smoke Bomb', rarity: 'R', uses: 2, cd: 0.8, desc: 'POOF! Vanish in smoke, reappear right behind the enemy and stay invisible for 2.5s.', ai: { t: 'auto', range: 700 },
  use(p) {
    const puff = (x, y) => burst(x, y, 26, { type: 'smoke', speed: [40, 220], life: [0.6, 1.1], size: [10, 20], color: ['#55555f', '#77777f', '#3a3a44'], drag: 3, shrink: false });
    sfx('whoosh'); sfx('pop'); puff(p.x, p.y);
    const e = nearestFoe(p, 1000);
    if (e) {
      let side = -e.facing;
      if (groundBelow(e.x + side * 60, e.y, 300) === null || solidPx(e.x + side * 60, e.y)) side = -side;
      p.x = clamp(e.x + side * 60, 30, WORLD_W - 30); p.y = e.y - 4; p.vx = 0; p.vy = 0; p.facing = -side;
      safePlace(p); puff(p.x, p.y);
    }
    addEffect(p, 'invis', 2.5);
    return true;
  },
});

// ---------- BALL & CHAIN ----------
defItem('flail', {
  name: 'Ball & Chain', rarity: 'R', uses: 3, cd: 0.4, desc: 'Whirl a spiked ball around you for 1.6s. You can still move and jump while it spins!', ai: { t: 'melee', range: 90 },
  use(p) {
    sfx('whoosh');
    addObj({
      owner: p, t: 1.6, a: p.facing > 0 ? Math.PI : 0, hits: new Map(), layer: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false;
        this.t -= dt; this.a += dt * 10 * o.facing; tickHits(this.hits, dt);
        const R = 78 * Math.min(1, (1.6 - this.t) * 6);
        this.x = o.x + Math.cos(this.a) * R; this.y = o.y + Math.sin(this.a) * R; this.ox = o.x; this.oy = o.y;
        if (Math.random() < 0.15) sfx('whoosh');
        for (const e of foes(o)) if (!this.hits.has(e) && dist(e.x, e.y, this.x, this.y) < e.r + 16) {
          this.hits.set(e, 0.45);
          const nx = (e.x - o.x) / (dist(e.x, e.y, o.x, o.y) || 1);
          hurt(e, 9, o, nx * 700 + Math.sign(nx || 1) * 100, -380, { melee: true }); sfx('hit');
          burst(this.x, this.y, 10, { type: 'spark', speed: [150, 400], color: ['#ffffff', '#ffe08a'], glow: true });
        }
        return this.t > 0;
      },
      draw(ctx) {
        if (this.x === undefined) return;
        ctx.strokeStyle = '#8a909e'; ctx.lineWidth = 3; ctx.setLineDash([5, 3]);
        ctx.beginPath(); ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.x, this.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(this.ox, this.oy, dist(this.x, this.y, this.ox, this.oy), this.a - 0.8 * Math.sign(this.owner.facing), this.a, this.owner.facing < 0); ctx.stroke(); ctx.restore();
        drawIcon(ctx, 'flail', this.x, this.y, 34, this.a * 2);
      },
    });
    return true;
  },
});

// ---------- HAUNTING GHOST ----------
defItem('ghost', {
  name: 'Haunting Ghost', rarity: 'E', uses: 2, cd: 1, desc: 'Release a spooky ghost that floats THROUGH walls toward the enemy. BOO! Damage + slow.', ai: { t: 'auto', range: 1200 },
  use(p) {
    sfx('tele');
    addObj({
      x: p.x, y: p.y - 30, vx: 0, vy: -100, owner: p, t: 8, layer: 2, face: p.facing,
      update(dt) {
        this.t -= dt;
        const e = nearestFoe(this.owner);
        if (e) { steer(this, e.x, e.y, 3.2, 260, dt); this.face = Math.sign(this.vx) || this.face; }
        this.x += this.vx * dt; this.y += this.vy * dt;
        if (Math.random() < 0.4) P({ x: this.x + rand(-12, 12), y: this.y + 14, vx: 0, vy: 20, life: 0.5, size: rand(3, 6), color: '#d8e4ff', alpha: 0.5 });
        if (e && dist(e.x, e.y, this.x, this.y) < e.r + 18) {
          hurt(e, 13, this.owner, Math.sign(this.vx || 1) * 350, -350); addEffect(e, 'slow', 3); addEffect(e, 'stun', 0.5);
          floatText(e.x, e.y - e.r - 30, 'BOO!', '#d8e4ff', 32); sfx('death');
          burst(this.x, this.y, 20, { speed: [80, 260], color: ['#ffffff', '#c8d4ff'], glow: true });
          return false;
        }
        if (this.t <= 0) { burst(this.x, this.y, 12, { speed: [40, 120], color: '#d8e4ff', glow: true }); return false; }
        return true;
      },
      draw(ctx) {
        ctx.save(); ctx.globalAlpha = 0.75 + Math.sin(G.time * 6) * 0.15;
        glow(ctx, this.x, this.y, 40, '#b8c8ff', 0.4);
        drawIcon(ctx, 'ghost', this.x, this.y + Math.sin(G.time * 5) * 4, 44, Math.sin(G.time * 3) * 0.1, this.face);
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- STORM CLOUD ----------
defItem('raincloud', {
  name: 'Storm Cloud', rarity: 'E', uses: 2, cd: 1, desc: 'A grumpy cloud follows the enemy for 6s, raining on them (slow + damage), then ends with a THUNDERBOLT.', ai: { t: 'auto', range: 1200 },
  use(p) {
    const e = nearestFoe(p, 1500);
    if (!e) { floatText(p.x, p.y - p.r - 30, 'No target!', '#ffffff', 14); return false; }
    sfx('buzz');
    addObj({
      x: p.x, y: p.y - 140, owner: p, target: e, t: 6, tick: 0.5, layer: 2, bolt: 0,
      update(dt) {
        const e = this.target; if (e.dead) { this.t = Math.min(this.t, 0.3); }
        this.t -= dt; this.tick -= dt; this.bolt -= dt;
        if (!e.dead) { this.x = lerp(this.x, e.x, 1 - Math.exp(-2.5 * dt)); this.y = lerp(this.y, e.y - 170, 1 - Math.exp(-3 * dt)); }
        for (let i = 0; i < 2; i++) P({ type: 'spark', x: this.x + rand(-50, 50), y: this.y + 20, vx: 0, vy: 700, life: 0.35, size: 1.5, color: '#9ac8ff', alpha: 0.7 });
        if (this.tick <= 0 && this.t > 0.3) {
          this.tick = 0.5;
          if (!e.dead && Math.abs(e.x - this.x) < 60 + e.r && e.y > this.y) { hurt(e, 2, this.owner, 0, 0, { dot: true }); addEffect(e, 'slow', 0.7); }
        }
        if (this.t <= 0 && !this.fired) {
          this.fired = true; this.bolt = 0.25; sfx('zap'); shake(8); G.flash = 0.15; G.flashColor = '#e8f0ff';
          this.bx = e.x; this.by = e.dead ? this.y + 300 : e.y;
          if (!e.dead && Math.abs(e.x - this.x) < 80 + e.r) { hurt(e, 14, this.owner, rand(-200, 200), -500); addEffect(e, 'stun', 0.9); }
        }
        return this.t > -0.4;
      },
      draw(ctx) {
        const k = clamp(Math.min(this.t + 0.4, (6 - this.t) * 3), 0, 1);
        ctx.save(); ctx.globalAlpha = k;
        drawIcon(ctx, 'raincloud', this.x, this.y + Math.sin(G.time * 2) * 3, 110);
        ctx.restore();
        if (this.bolt > 0) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
          const pts = []; for (let i = 0; i <= 8; i++) pts.push([lerp(this.x, this.bx, i / 8) + (i && i < 8 ? rand(-18, 18) : 0), lerp(this.y + 20, this.by, i / 8)]);
          for (const [w, c] of [[10, 'rgba(150,200,255,0.4)'], [3, 'rgba(255,255,255,1)']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); }
          ctx.restore();
        }
      },
    });
    return true;
  },
});

// ---------- HOMING MISSILES ----------
defItem('missiles', {
  name: 'Homing Missiles', rarity: 'E', uses: 2, cd: 0.8, desc: 'Launch 4 mini rockets that arc up and then lock onto the enemy.', ai: { t: 'auto', range: 1000 },
  use(p) {
    sfx('shoot'); sfx('whoosh');
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.35 - p.facing * 0.3;
      proj({
        x: p.x, y: p.y - p.r, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 6, owner: p, life: 3.2, delay: 0.25 + i * 0.06,
        preUpdate(dt) {
          this.delay -= dt;
          if (this.delay <= 0) { const e = nearestFoe(this.owner); if (e) steer(this, e.x, e.y, 6, 640, dt); }
          this.rot = Math.atan2(this.vy, this.vx);
        },
        onHit() { explode(this.x, this.y, 55, 7, this.owner, { destroy: false, force: 500 }); },
        onTile() { this.dead = true; explode(this.x, this.y, 50, 7, this.owner, { force: 500 }); },
        trail() { P({ type: 'smoke', x: this.x, y: this.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.45, size: 4, color: '#bbbbbb', shrink: false }); P({ x: this.x, y: this.y, vx: 0, vy: 0, life: 0.12, size: 4, color: '#ffb02a', glow: true }); },
        draw(ctx) { drawIcon(ctx, 'missiles', this.x, this.y, 20, this.rot); },
      });
    }
    return true;
  },
});

// ---------- MINIGUN ----------
defItem('minigun', {
  name: 'Minigun', rarity: 'E', uses: 2, cd: 1, desc: 'Spin up and spray a storm of bullets for 1.6 seconds. BRRRRRT!', ai: { t: 'shoot', range: 700, dy: 60 },
  use(p) {
    p.channel = 1.6; sfx('buzz');
    addObj({
      owner: p, t: 1.6, tick: 0.15, layer: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false;
        this.t -= dt; this.tick -= dt; o.channel = Math.max(o.channel, 0.02); o.recoil = 0.05;
        if (this.tick <= 0) {
          this.tick = 0.055; sfx('shoot');
          const h = aimOrigin(o), f = o.facing, a = aimAng(o) + rand(-0.08, 0.08);
          o.vx -= Math.cos(a) * 30;
          proj({
            x: h.x + Math.cos(a) * 16, y: h.y + Math.sin(a) * 16, vx: Math.cos(a) * 1500, vy: Math.sin(a) * 1500, r: 4, owner: o, life: 0.8, noAim: true,
            onHit(e) { hurt(e, 1.8, this.owner, Math.sign(this.vx) * 170, -60); },
            onTile() { this.dead = true; burst(this.x, this.y, 3, { type: 'spark', speed: [60, 200], color: '#ffe08a', glow: true }); },
            draw(ctx) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 0.012, this.y - this.vy * 0.012); ctx.stroke(); },
          });
          muzzle(o, '#ffd27a', 18);
          P({ type: 'square', x: o.x, y: o.y, vx: -f * rand(80, 200), vy: rand(-300, -150), grav: 1200, life: 0.6, size: 2.5, color: '#ffc23a' });
        }
        return this.t > 0;
      },
      draw() { },
    });
    return true;
  },
});

// ---------- FISHING ROD ----------
defItem('fishingrod', {
  name: 'Fishing Rod', rarity: 'C', uses: 3, cd: 0.5, desc: 'Cast a hook. If it snags the enemy, you REEL them in right next to you.', ai: { t: 'shoot', range: 600, dy: 60 },
  use(p) {
    sfx('whip');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 10, vx: f * 1100, vy: -120, grav: 300, r: 8, owner: p, life: 0.55, reflect: false,
      onHit(e) {
        const o = this.owner;
        hurt(e, 4, o, Math.sign(o.x - e.x || -f) * Math.min(1100, Math.abs(o.x - e.x) * 2.6 + 200), -380);
        floatText(e.x, e.y - e.r - 24, 'REELED IN!', '#4ad8ff', 20); sfx('snap');
        const sx = this.x, sy = this.y;
        addObj({ t: 0.35, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { const h = o.handPos(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(h.x, h.y - 18); ctx.lineTo(e.x, e.y); ctx.stroke(); } });
      },
      draw(ctx) {
        const h = this.owner.handPos();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(h.x + this.owner.facing * 10, h.y - 18); ctx.quadraticCurveTo((h.x + this.x) / 2, Math.max(h.y, this.y) + 30, this.x, this.y); ctx.stroke();
        ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(this.x, this.y + 3, 6, 0, Math.PI); ctx.lineTo(this.x - 6, this.y - 2); ctx.stroke();
        ball(ctx, this.x, this.y - 10, 4, '#ffffff', '#ff3a3a');
      },
    });
    return true;
  },
});

// ---------- UFO ABDUCTION ----------
defItem('ufo', {
  name: 'UFO Abduction', rarity: 'E', uses: 2, cd: 1, desc: 'Call in a flying saucer that beams the enemy up into the sky... then drops them. Return trip not included.', ai: { t: 'auto', range: 1200 },
  use(p) {
    const e = nearestFoe(p, 1500);
    if (!e) { floatText(p.x, p.y - p.r - 30, 'No target!', '#ffffff', 14); return false; }
    sfx('tele');
    addObj({
      x: e.x, y: -80, owner: p, target: e, t: 0, layer: 2,
      update(dt) {
        const e = this.target; this.t += dt;
        const ty = Math.max(60, e.y - 300);
        if (this.t < 0.9) { this.x = lerp(this.x, e.x, 1 - Math.exp(-6 * dt)); this.y = lerp(this.y, ty, 1 - Math.exp(-5 * dt)); return true; }
        if (this.t < 2.6) {
          if (!e.dead && Math.abs(e.x - this.x) < 70) {
            e.vx = (this.x - e.x) * 6; e.vy = approach(e.vy, -260, 3000 * dt); e.onGround = false; e.knockT = Math.max(e.knockT, 0.1);
            if (Math.random() < 0.15) sfx('buzz');
          } else this.x = lerp(this.x, e.x, 1 - Math.exp(-1.5 * dt));
          if (Math.random() < 0.6) P({ x: this.x + rand(-40, 40), y: this.y + rand(20, 300), vx: 0, vy: -150, life: 0.5, size: 2.5, color: '#9aff9a', glow: true });
          return true;
        }
        if (!this.dropped) {
          this.dropped = true; sfx('pop');
          if (!e.dead && Math.abs(e.x - this.x) < 80 && e.y < this.y + 200) { hurt(e, 10, this.owner, rand(-300, 300), 600); addEffect(e, 'stun', 0.8); floatText(e.x, e.y + 30, 'YEET!', '#9aff9a', 26); }
        }
        this.y -= 700 * dt; this.x += 300 * dt;
        return this.y > -200;
      },
      draw(ctx) {
        if (this.t > 0.9 && this.t < 2.6) {
          const gr = ctx.createLinearGradient(0, this.y, 0, this.y + 360);
          gr.addColorStop(0, 'rgba(150,255,150,0.55)'); gr.addColorStop(1, 'rgba(150,255,150,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(this.x - 18, this.y + 10); ctx.lineTo(this.x + 18, this.y + 10); ctx.lineTo(this.x + 70, this.y + 360); ctx.lineTo(this.x - 70, this.y + 360); ctx.closePath(); ctx.fill();
        }
        glow(ctx, this.x, this.y + 8, 50, '#7aff9a', 0.4);
        drawIcon(ctx, 'ufo', this.x, this.y, 96, Math.sin(G.time * 4) * 0.06);
      },
    });
    return true;
  },
});

// ---------- MINI VOLCANO ----------
defItem('volcano', {
  name: 'Mini Volcano', rarity: 'E', uses: 1, desc: 'Build a tiny volcano that lobs flaming lava rocks at the enemy for 8 seconds.', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('boom'); shake(5);
    addObj({
      x: p.x, y: p.y + p.r, owner: p, t: 8, cd: 0.6, grow: 0, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.cd -= dt; this.grow = Math.min(1, this.grow + dt * 2);
        if (Math.random() < 0.3) P({ type: 'smoke', x: this.x + rand(-6, 6), y: this.y - 46, vx: rand(-15, 15), vy: -60, life: 1, size: 8, color: '#55555f', shrink: false });
        const e = nearestFoe(this.owner, 900);
        if (this.cd <= 0 && e) {
          this.cd = 0.9; sfx('throw');
          const T = 1.0, sx = this.x, sy = this.y - 48;
          const tx = e.x + e.vx * 0.5, ty = e.y;
          burst(sx, sy, 8, { speed: [80, 220], angle: -Math.PI / 2, spread: 0.8, color: ['#ffdd55', '#ff6a1a'], glow: true });
          proj({
            x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy - 0.5 * 1200 * T * T) / T, grav: 1200, r: 8, owner: this.owner, life: 3, hitPlats: true,
            onHit(e) { hurt(e, 8, this.owner, Math.sign(this.vx || 1) * 300, -350); addEffect(e, 'burn', 2, { src: this.owner }); fireBurst(this.x, this.y); },
            onTile() { this.dead = true; fireBurst(this.x, this.y); },
            trail() { P({ x: this.x, y: this.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.3, size: 5, color: pick(['#ffdd55', '#ff8a1a', '#ff4a0a']), glow: true }); },
            draw(ctx) { glow(ctx, this.x, this.y, 22, '#ff7a1a', 0.8); ball(ctx, this.x, this.y, 8, '#ffb05a', '#5a1a0a'); },
          });
        }
        return this.t > 0;
      },
      onBlast() { this.t = Math.min(this.t, 0.01); },
      draw(ctx) {
        const s = easeOutBack(this.grow);
        ctx.globalAlpha = Math.min(1, this.t);
        glow(ctx, this.x, this.y - 46 * s, 30, '#ff6a1a', 0.5 + Math.sin(G.time * 6) * 0.15);
        drawIcon(ctx, 'volcano', this.x, this.y - 28 * s, 70 * s);
        ctx.globalAlpha = 1;
      },
    });
    return true;
  },
});

// ---------- HOT POTATO ----------
defItem('potato', {
  name: 'Hot Potato', rarity: 'R', uses: 1, desc: 'Toss a ticking potato. It sticks to whoever it hits, but touching someone passes it on! It explodes after 6s on whoever holds it.', ai: { t: 'shoot', range: 500, dy: 60 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    addObj({
      x: p.x + f * (p.r + 8), y: p.y - 10, vx: f * 700, vy: -300, r: 10, owner: p, thrower: p, holder: null, fuse: 6, passCd: 0.35, layer: 2, rot: 0,
      update(dt) {
        this.fuse -= dt; this.passCd -= dt; this.rot += dt * 8;
        if (Math.floor(this.fuse * (this.fuse < 2 ? 8 : 3)) % 2 === 0) { if (!this.bp) { sfx('beep'); this.bp = true; } } else this.bp = false;
        if (this.holder) {
          const h = this.holder;
          if (h.dead) { this.holder = null; this.vx = 0; this.vy = 0; }
          else {
            this.x = h.x; this.y = h.y - h.r - 14;
            if (this.passCd <= 0) for (const o of G.players) if (o !== h && !o.dead && dist(o.x, o.y, h.x, h.y) < o.r + h.r + 6) {
              this.holder = o; this.passCd = 0.6; sfx('pop'); floatText(o.x, o.y - o.r - 40, 'TAG! HOT!', '#ff8a2a', 22); break;
            }
          }
        } else {
          rollerStep(this, dt, true); this.vx *= Math.pow(0.4, dt);
          for (const o of G.players) if (!o.dead && (o !== this.thrower || this.passCd < 0) && dist(o.x, o.y, this.x, this.y) < o.r + this.r) {
            this.holder = o; this.passCd = 0.6; sfx('pop'); floatText(o.x, o.y - o.r - 40, 'HOT POTATO!', '#ff8a2a', 22); break;
          }
          if (this.y > WORLD_H + 100) return false;
        }
        if (Math.random() < 0.4) P({ type: 'smoke', x: this.x, y: this.y - 8, vx: rand(-10, 10), vy: -50, life: 0.5, size: 4, color: '#dddddd', shrink: false });
        if (this.fuse <= 0) {
          const h = this.holder;
          if (h) hurt(h, 26, h === this.owner ? null : this.owner, rand(-400, 400), -900);
          explode(this.x, this.y, 80, 10, h || this.owner, { destroy: false });
          return false;
        }
        return true;
      },
      draw(ctx) {
        if (this.fuse < 2 && Math.floor(this.fuse * 8) % 2 === 0) glow(ctx, this.x, this.y, 30, '#ff3a1a', 0.8);
        else glow(ctx, this.x, this.y, 22, '#ff8a2a', 0.4);
        drawIcon(ctx, 'potato', this.x, this.y, 30, Math.sin(this.rot) * 0.3);
        ctx.font = F(13); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
        const s = Math.ceil(this.fuse) + ''; ctx.strokeText(s, this.x, this.y - 18); ctx.fillText(s, this.x, this.y - 18);
      },
    });
    return true;
  },
});

// ---------- WRECKING BALL ----------
defItem('wreckingball', {
  name: 'Wrecking Ball', rarity: 'L', uses: 2, cd: 1, desc: 'A colossal wrecking ball swings down from the sky in front of you, smashing walls and launching enemies.', ai: { t: 'melee', range: 280 },
  use(p) {
    sfx('power'); shake(4);
    const f = p.facing, L = 250;
    addObj({
      ax: p.x + f * 40, ay: p.y - 230, f, L, t: 0, T: 1.0, owner: p, hits: [], layer: 2,
      update(dt) {
        this.t += dt;
        const u = Math.min(1, this.t / this.T), th = -this.f * 1.45 * Math.cos(Math.PI * u);
        this.x = this.ax + Math.sin(th) * this.L; this.y = this.ay + Math.cos(th) * this.L; this.th = th;
        if (u < 1) {
          const cx = Math.floor(this.x / TILE), cy = Math.floor(this.y / TILE);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dist((cx + dx + 0.5) * TILE, (cy + dy + 0.5) * TILE, this.x, this.y) < 44) breakTile(cx + dx, cy + dy);
          for (const e of foes(this.owner)) if (!this.hits.includes(e) && dist(e.x, e.y, this.x, this.y) < e.r + 36) {
            this.hits.push(e); hurt(e, 26, this.owner, this.f * 1350, -560); sfx('bighit'); shake(14); G.hitstop = 0.1;
            floatText(e.x, e.y - e.r - 30, 'WRECKED!', '#ffc23a', 30);
          }
          if (Math.random() < 0.5) P({ type: 'smoke', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.4, size: 14, color: '#888888', alpha: 0.3, shrink: false });
        }
        return this.t < this.T + 0.4;
      },
      draw(ctx) {
        if (this.x === undefined) return;
        ctx.globalAlpha = clamp((this.T + 0.4 - this.t) * 2.5, 0, 1);
        ctx.strokeStyle = '#5a6070'; ctx.lineWidth = 5; ctx.setLineDash([9, 4]);
        ctx.beginPath(); ctx.moveTo(this.ax, this.ay - 600); ctx.lineTo(this.ax, this.ay); ctx.lineTo(this.x, this.y); ctx.stroke(); ctx.setLineDash([]);
        drawIcon(ctx, 'wreckingball', this.x, this.y, 96, -this.th);
        ctx.globalAlpha = 1;
      },
    });
    return true;
  },
});

// ---------- SPIDER WEB ----------
defItem('web', {
  name: 'Spider Web', rarity: 'R', uses: 2, cd: 0.6, desc: 'Shoot a sticky web that glues the enemy in place for 1.8 seconds.', ai: { t: 'shoot', range: 650, dy: 50 },
  use(p) {
    sfx('whip');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 4, vx: f * 1000, vy: -60, grav: 200, r: 10, owner: p, life: 1.2,
      onHit(e) {
        if (!addEffect(e, 'trapped', 1.8, { x: e.x })) return;
        hurt(e, 4, this.owner, 0, 0); sfx('slip'); floatText(e.x, e.y - e.r - 26, 'STUCK!', '#ffffff', 22);
        addObj({ t: 1.8, e, layer: 2, update(dt) { this.t -= dt; return this.t > 0 && !this.e.dead; }, draw(ctx) { ctx.globalAlpha = Math.min(1, this.t * 3) * 0.9; drawIcon(ctx, 'web', this.e.x, this.e.y, this.e.r * 3.6); ctx.globalAlpha = 1; } });
      },
      onTile() { this.dead = true; burst(this.x, this.y, 8, { speed: [40, 140], color: '#ffffff' }); },
      draw(ctx) { drawIcon(ctx, 'web', this.x, this.y, 22, this.age * 8); },
    });
    return true;
  },
});

// ---------- KATANA ----------
defItem('katana', {
  name: 'Katana', rarity: 'E', cd: 0.9, desc: 'Infinite. Dash through the enemy in a blink with a razor slash that makes them bleed.', ai: { t: 'move', range: 330 },
  use(p) {
    sfx('slash'); sfx('whoosh');
    const sx = p.x, sy = p.y;
    p.dash = { t: 0.17, speed: 1700, dmg: 13, kb: 420, kind: 'katana', hits: [], onHit(o) { addEffect(o, 'bleed', 3, { src: p }); floatText(o.x, o.y - o.r - 24, 'SLASH!', '#ff5a7a', 22); } };
    addObj({ t: 0.3, layer: 2, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { beam(ctx, sx, sy, p.x, p.y, '#e8f4ff', 8 * this.t / 0.3); } });
    return true;
  },
});

// held poses for this set
Object.assign(HOLD, {
  springglove: { s: 0.9 }, minigun: { dx: 8, s: 1.3, gun: 1 }, fishingrod: { rot: -0.6, s: 1.2 }, web: { s: 0.8 },
  katana: { rot: -0.2, s: 1.1 }, waterballoon: { s: 0.8 }, potato: { s: 0.8 }, dragon: { s: 0.9 },
});
