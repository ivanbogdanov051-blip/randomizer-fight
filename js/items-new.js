'use strict';
// ============================================================
//  20 NEWER ITEMS
// ============================================================
function rollerStep(o, dt, bounce = true) {
  const nx = o.x + o.vx * dt;
  if (solidPx(nx + Math.sign(o.vx) * o.r, o.y)) { if (bounce) { o.vx *= -1; o.bounced = true; } else o.vx = 0; }
  else o.x = nx;
  o.vy += GRAV * dt;
  const ny = o.y + o.vy * dt;
  if (o.vy > 0 && (solidPx(o.x, ny + o.r) || platPx(o.x, ny + o.r))) { o.y = Math.floor((ny + o.r) / TILE) * TILE - o.r; o.vy = 0; o.grounded = true; }
  else if (o.vy < 0 && solidPx(o.x, ny - o.r)) { o.vy = 0; o.grounded = false; }
  else { o.y = ny; o.grounded = false; }
}
function hitscan(p, range) {
  const h = aimOrigin(p), v = aimVec(p);
  const r = rayHit(p, h.x, h.y, v.x, v.y, range, 6, 4);
  return { h, ex: r.ex, ey: r.ey, hit: r.hit, v };
}

// ---------- PORTAL GUN ----------
defItem('portal', {
  name: 'Portal Gun', rarity: 'E', uses: 2, cd: 0.3, desc: 'Shoot two linked portals (blue, then orange). Anyone who walks into one pops out of the other!', ai: { t: 'none' },
  use(p) {
    const h = aimOrigin(p), f = p.facing, v = aimVec(p);
    let ex = h.x, ey = h.y;
    for (let d = 0; d < 900; d += 6) { const x = h.x + v.x * d, y = h.y + v.y * d; if (solidPx(x, y)) break; ex = x; ey = y; }
    ex -= v.x * 16; ey -= v.y * 30;
    const mine = G.objs.filter(o => o.isPortal && o.owner === p && !o.dead);
    if (mine.length >= 2) mine[0].dead = true;
    p.portalN = (p.portalN || 0) + 1;
    const col = p.portalN % 2 ? '#3a9aff' : '#ff8a1a';
    const y = ey;
    addObj({ t: 0.18, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { beam(ctx, h.x, h.y, ex, y, col, 5 * this.t / 0.18 + 1); } });
    addObj({
      isPortal: true, owner: p, x: ex, y, col, t: 18, born: 0, layer: 0,
      update(dt) {
        this.t -= dt; this.born = Math.min(1, this.born + dt * 4);
        const other = G.objs.find(o => o.isPortal && o !== this && o.owner === this.owner && !o.dead);
        if (other) for (const q of G.players) {
          if (q.dead || (q.portalCd || 0) > 0) continue;
          if (Math.abs(q.x - this.x) < 22 && Math.abs(q.y - this.y) < 40) {
            burst(q.x, q.y, 14, { speed: [60, 220], color: [this.col, '#ffffff'], glow: true });
            q.x = other.x; q.y = other.y; q.portalCd = 0.7; safePlace(q);
            burst(q.x, q.y, 14, { speed: [60, 220], color: [other.col, '#ffffff'], glow: true });
            sfx('tele');
          }
        }
        if (Math.random() < 0.5) { const a = rand(TAU); P({ x: this.x + Math.cos(a) * 14, y: this.y + Math.sin(a) * 34, vx: -Math.cos(a) * 30, vy: -Math.sin(a) * 60, life: 0.4, size: 2.5, color: this.col, glow: true }); }
        return this.t > 0;
      },
      draw(ctx) {
        const s = easeOutBack(this.born), k = Math.min(1, this.t);
        glow(ctx, this.x, this.y, 60 * s, this.col, 0.6 * k);
        ctx.save(); ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(10,10,30,0.85)'; ctx.beginPath(); ctx.ellipse(this.x, this.y, 14 * s, 36 * s, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = this.col; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(this.x, this.y, 9 * s, 26 * s, 0, G.time * 4, G.time * 4 + 3.5); ctx.stroke();
        ctx.restore();
      },
    });
    sfx('laser'); muzzle(p, col, 24);
    return true;
  },
});

// ---------- MINION SQUAD ----------
defItem('minions', {
  name: 'Minion Squad', rarity: 'E', uses: 2, cd: 1, desc: 'Release 3 angry mini-yous that chase the enemy, jump over gaps and explode on contact.', ai: { t: 'auto', range: 900 },
  use(p) {
    sfx('pop');
    for (let i = 0; i < 3; i++) {
      addObj({
        x: p.x + p.facing * (16 + i * 12), y: p.y - 10, vx: p.facing * rand(150, 320), vy: -rand(300, 520), r: 10, owner: p, t: 9, jumpCd: 0, layer: 1, color: p.color, face: p.facing, step: rand(TAU),
        update(dt) {
          this.t -= dt; this.jumpCd -= dt; this.step += dt * 18;
          const e = nearestFoe(this.owner);
          if (e && this.grounded) {
            const dir = Math.sign(e.x - this.x) || 1; this.face = dir;
            this.vx = approach(this.vx, dir * 290, 2200 * dt);
            const gapAhead = groundBelow(this.x + dir * 24, this.y, 140) === null;
            if (this.jumpCd <= 0 && (e.y < this.y - 50 || solidPx(this.x + dir * 16, this.y) || gapAhead)) { this.vy = -720; this.jumpCd = 0.5; }
          }
          rollerStep(this, dt, false);
          if (e && dist(e.x, e.y, this.x, this.y) < e.r + this.r + 2) { explode(this.x, this.y, 75, 10, this.owner, { destroy: false }); return false; }
          if (this.y > WORLD_H + 100) return false;
          if (this.t <= 0) { burst(this.x, this.y, 10, { speed: [60, 180], color: this.color }); return false; }
          return true;
        },
        draw(ctx) {
          const x = this.x, y = this.y + (this.grounded ? Math.abs(Math.sin(this.step)) * -3 : 0), r = this.r;
          ctx.fillStyle = shade(this.color, -0.4);
          ctx.fillRect(x - 6 + Math.sin(this.step) * 2, this.y + r - 3, 4, 4); ctx.fillRect(x + 2 - Math.sin(this.step) * 2, this.y + r - 3, 4, 4);
          ball(ctx, x, y, r, shade(this.color, 0.4), shade(this.color, -0.3));
          ctx.lineWidth = 2; ctx.strokeStyle = shade(this.color, -0.6); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
          for (const s of [-1, 1]) {
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + this.face * 3 + s * 4, y - 1, 2.6, 0, TAU); ctx.fill();
            ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + this.face * 4 + s * 4, y - 1, 1.3, 0, TAU); ctx.fill();
          }
          ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 7, y - 6); ctx.lineTo(x - 1, y - 4); ctx.moveTo(x + 7, y - 6); ctx.lineTo(x + 1, y - 4); ctx.stroke();
          if (this.t < 2 && Math.floor(this.t * 8) % 2 === 0) glow(ctx, x, y, 16, '#ff3030', 0.6);
        },
      });
    }
    return true;
  },
});

// ---------- LAVA BUCKET ----------
function lavaPool(x, y, owner) {
  sfx('boom'); shake(5);
  burst(x, y, 18, { speed: [80, 300], angle: -Math.PI / 2, spread: 1.2, color: ['#ffdd55', '#ff8a1a', '#ff3a0a'], glow: true, grav: 900 });
  addObj({
    x, y, owner, t: 7, vy: 0, layer: 0, hits: new Map(),
    update(dt) {
      if (!fallToGround(this, dt, 0)) return false;
      this.t -= dt;
      for (const [k, v] of this.hits) { if (v - dt <= 0) this.hits.delete(k); else this.hits.set(k, v - dt); }
      for (const e of foes(this.owner)) {
        if (Math.abs(e.x - this.x) < 78 && Math.abs(e.y + e.r - this.y) < 30) {
          addEffect(e, 'burn', 2, { src: this.owner });
          if (!this.hits.has(e)) { this.hits.set(e, 0.6); hurt(e, 5, this.owner, Math.sign(e.x - this.x || 1) * 150, -480); }
        }
      }
      if (Math.random() < 0.5) P({ x: this.x + rand(-70, 70), y: this.y - 4, vx: rand(-20, 20), vy: rand(-140, -60), life: rand(0.3, 0.6), size: rand(3, 6), color: pick(['#ffdd55', '#ff8a1a', '#ff4a0a']), glow: true });
      return this.t > 0;
    },
    draw(ctx) {
      const a = Math.min(1, this.t);
      glow(ctx, this.x, this.y - 6, 110, '#ff6a1a', 0.45 * a);
      ctx.save(); ctx.globalAlpha = a;
      const gr = ctx.createLinearGradient(0, this.y - 12, 0, this.y + 2);
      gr.addColorStop(0, '#fff07a'); gr.addColorStop(0.4, '#ff8a1a'); gr.addColorStop(1, '#a8200a');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(this.x, this.y - 3, 84, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,200,0.7)';
      for (let k = 0; k < 4; k++) { const bx = this.x - 60 + k * 40 + Math.sin(G.time * 2 + k) * 8; ctx.beginPath(); ctx.arc(bx, this.y - 6, 3 + Math.sin(G.time * 5 + k * 2) * 1.5, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
  });
}
defItem('lava', {
  name: 'Lava Bucket', rarity: 'R', uses: 1, desc: 'Fling a bucket of lava. It leaves a molten pool that burns and bounces enemies for 7s.', ai: { t: 'lob', range: 600, dy: 140 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 8, vx: f * 600, vy: -380, grav: 1200, r: 8, owner: p, life: 3, hitPlats: true,
      onHit(e) { lavaPool(e.x, e.y + e.r, this.owner); },
      onTile() { this.dead = true; lavaPool(this.x, this.y, this.owner); },
      trail() { P({ x: this.x, y: this.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.3, size: 4, color: pick(['#ffdd55', '#ff8a1a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 26, '#ff7a1a', 0.9); ball(ctx, this.x, this.y, 8, '#fff07a', '#d8300a'); },
    });
    return true;
  },
});

// ---------- YO-YO ----------
defItem('yoyo', {
  name: 'Yo-Yo', rarity: 'C', cd: 0.45, desc: 'Infinite! Flick a yo-yo out and back, hitting on both trips.', ai: { t: 'shoot', range: 200, dy: 40 },
  use(p) {
    sfx('whoosh');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y, vx: f * 950, vy: 0, r: 9, owner: p, life: 0.7, hitTiles: false, pierce: true, reflect: false, back: false,
      preUpdate(dt) {
        const o = this.owner; this.rot += dt * 30;
        if (o.dead) { this.dead = true; return; }
        if (this.age > 0.2) {
          if (!this.back) { this.back = true; this.hitList = []; }
          const dx = o.x - this.x, dy = o.y - this.y, d = Math.hypot(dx, dy) || 1;
          this.vx = dx / d * 1150; this.vy = dy / d * 1150;
          if (d < o.r + 8) this.dead = true;
        } else this.vx *= Math.pow(0.03, dt);
      },
      onHit(e) { hurt(e, 7, this.owner, Math.sign(e.x - this.owner.x || 1) * 430, -260, { melee: true }); },
      draw(ctx) {
        const h = this.owner.handPos();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(this.x, this.y); ctx.stroke();
        drawIcon(ctx, 'yoyo', this.x, this.y, 24, this.rot);
      },
    });
    return true;
  },
});

// ---------- POGO STICK ----------
defItem('pogo', {
  name: 'Pogo Stick', rarity: 'R', desc: 'While selected you bounce automatically, super high. Land on the enemy\'s head for a 14-damage STOMP. Hold DOWN to stop bouncing.',
  hint: 'Bounce on their head!', ai: { t: 'none' },
});

// ---------- STICKY BOMB ----------
function stickyAttach(owner, target, x, y) {
  sfx('click');
  if (target) floatText(target.x, target.y - target.r - 26, 'STUCK!', '#7aff6a', 20);
  addObj({
    owner, target, x, y, ox: target ? x - target.x : 0, oy: target ? y - target.y : 0, fuse: 1.6, layer: 1,
    update(dt) {
      if (this.target) { if (this.target.dead) this.target = null; else { this.x = this.target.x + this.ox * 0.7; this.y = this.target.y + this.oy * 0.7; } }
      this.fuse -= dt;
      if (Math.floor(this.fuse * (this.fuse < 0.6 ? 16 : 6)) % 2 === 0 && !this.beeped) { sfx('beep'); this.beeped = true; } else this.beeped = false;
      if (this.fuse <= 0) { explode(this.x, this.y, 105, 22, this.owner); return false; }
      return true;
    },
    draw(ctx) {
      ball(ctx, this.x, this.y, 8, '#ff8a8a', '#a81a2a');
      ctx.fillStyle = '#7aff6a'; ctx.beginPath(); ctx.ellipse(this.x, this.y - 3, 8, 3, 0, 0, TAU); ctx.fill();
      if (Math.floor(this.fuse * (this.fuse < 0.6 ? 16 : 6)) % 2 === 0) glow(ctx, this.x, this.y, 20, '#ff2a2a', 0.9);
    },
  });
}
defItem('stickybomb', {
  name: 'Sticky Bomb', rarity: 'R', uses: 2, cd: 0.5, desc: 'Throw a gooey bomb that sticks to whatever it hits (even the enemy!) and blows up 1.6s later.', ai: { t: 'shoot', range: 600, dy: 70 },
  use(p) {
    sfx('throw');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 6, vx: f * 820, vy: -220, grav: 900, r: 7, owner: p, life: 3, hitPlats: true,
      onHit(e) { stickyAttach(this.owner, e, this.x, this.y); },
      onTile() { this.dead = true; stickyAttach(this.owner, null, this.x, this.y); },
      onExpire() { stickyAttach(this.owner, null, this.x, this.y); },
      draw(ctx) { ball(ctx, this.x, this.y, 7, '#ff8a8a', '#a81a2a'); ctx.fillStyle = '#7aff6a'; ctx.beginPath(); ctx.ellipse(this.x, this.y - 3, 7, 3, 0, 0, TAU); ctx.fill(); },
    });
    return true;
  },
});

// ---------- FROST NOVA ----------
defItem('frostnova', {
  name: 'Frost Nova', rarity: 'E', uses: 2, cd: 1, desc: 'Blast a ring of ice around you that freezes every nearby enemy solid.', ai: { t: 'auto', range: 230 },
  use(p) {
    sfx('freeze'); shake(8); G.flash = 0.18; G.flashColor = '#c8f0ff';
    for (let i = 0; i < 3; i++) P({ type: 'ring', x: p.x, y: p.y, size: 10 + i * 10, grow: 240, lw: 10 - i * 2, life: 0.45 + i * 0.1, color: '#bff0ff', glow: true, important: true });
    burst(p.x, p.y, 40, { type: 'square', speed: [200, 520], life: [0.4, 0.9], size: [3, 7], color: ['#e8fbff', '#9ae8ff', '#ffffff'], drag: 2.5 });
    for (const e of foes(p)) if (dist(p.x, p.y, e.x, e.y) < 250) { hurt(e, 8, p, Math.sign(e.x - p.x || 1) * 200, -150); addEffect(e, 'frozen', 2.3); }
    return true;
  },
});

// ---------- HUMAN CANNON ----------
defItem('cannon', {
  name: 'Human Cannon', rarity: 'R', uses: 2, cd: 0.6, desc: 'BOOM! Fire yourself diagonally across the arena, smashing into anyone in the way.', ai: { t: 'move', range: 500 },
  use(p) {
    sfx('boom'); shake(10);
    burst(p.x - p.facing * 10, p.y + p.r * 0.5, 18, { type: 'smoke', speed: [60, 220], angle: p.facing > 0 ? Math.PI : 0, spread: 0.8, life: [0.5, 0.9], size: [8, 14], color: '#bbbbbb', shrink: false });
    P({ type: 'flash', x: p.x, y: p.y, size: 90, life: 0.15, color: '#ffd27a', glow: true });
    p.vy = -680;
    p.dash = { t: 0.55, speed: 1100, dmg: 16, kb: 1050, kind: 'cannon', hits: [], grav: true };
    return true;
  },
});

// ---------- DISCO BALL ----------
defItem('disco', {
  name: 'Disco Ball', rarity: 'R', uses: 1, desc: 'Drop the beat! Nearby enemies can\'t resist and dance helplessly for 2.6s.', ai: { t: 'auto', range: 280 },
  use(p) {
    sfx('power'); floatText(p.x, p.y - p.r - 30, 'DANCE!', '#ff9ad0', 26);
    for (const e of foes(p)) if (dist(p.x, p.y, e.x, e.y) < 300) addEffect(e, 'dance', 2.6);
    addObj({
      owner: p, x: p.x, y: p.y - 110, t: 2.6, layer: 1,
      update(dt) {
        this.t -= dt; this.x = lerp(this.x, this.owner.x, 0.1); this.y = lerp(this.y, this.owner.y - 110, 0.1);
        if (Math.random() < 0.6) { const a = rand(0.3, Math.PI - 0.3); P({ x: this.x, y: this.y, vx: Math.cos(a) * 500, vy: Math.sin(a) * 500, life: 0.5, size: 3, color: pick(['#ff9ad0', '#9ae8ff', '#fff27a', '#c8b0ff', '#7aff9a']), glow: true }); }
        return this.t > 0;
      },
      draw(ctx) {
        const k = Math.min(1, this.t * 2, (2.6 - this.t) * 4);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const cols = ['#ff4ab0', '#4ad8ff', '#ffe14a', '#9a7aff'];
        for (let i = 0; i < 4; i++) {
          const a = G.time * 2 + i * Math.PI / 2, ex = this.x + Math.cos(a) * 320, ey = this.y + 380;
          const gr = ctx.createLinearGradient(this.x, this.y, ex, ey); gr.addColorStop(0, rgba(cols[i], 0.45 * k)); gr.addColorStop(1, rgba(cols[i], 0));
          ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(ex - 40, ey); ctx.lineTo(ex + 40, ey); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.x, this.y - 60); ctx.lineTo(this.x, this.y - 20); ctx.stroke();
        drawIcon(ctx, 'disco', this.x, this.y, 56 * k, Math.sin(G.time * 3) * 0.2);
      },
    });
    return true;
  },
});

// ---------- LEAF BLOWER ----------
defItem('blower', {
  name: 'Leaf Blower', rarity: 'C', uses: 1, desc: 'A hurricane in a box. Channel a wind blast for 1.4s that shoves enemies away (and off ledges!).', ai: { t: 'shoot', range: 360, dy: 80 },
  use(p) {
    p.channel = 1.4; sfx('whoosh');
    addObj({
      owner: p, t: 1.4, layer: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false;
        this.t -= dt; o.channel = Math.max(o.channel, 0.02);
        const h = aimOrigin(o), v = aimVec(o);
        for (const e of foes(o)) {
          const rx = e.x - o.x, ry = e.y - o.y, along = rx * v.x + ry * v.y, perp = Math.abs(rx * v.y - ry * v.x);
          if (along > 0 && along < 430 && perp < 70 + along * 0.35) {
            const k = 1 - along / 430;
            e.vx += v.x * 3300 * k * dt; e.vy += (v.y * 3300 - 1000) * k * dt; e.knockT = Math.max(e.knockT, 0.15); e.onGround = false;
          }
        }
        for (let i = 0; i < 2; i++) { const sp = rand(700, 1000), j = rand(-0.15, 0.15); P({ type: 'spark', x: h.x, y: h.y, vx: (v.x - v.y * j) * sp, vy: (v.y + v.x * j) * sp, life: 0.35, size: 2, color: '#e8f4ff', alpha: 0.6 }); }
        if (Math.random() < 0.3) P({ type: 'icon', icon: 'feather', x: h.x, y: h.y, vx: v.x * rand(500, 800), vy: v.y * 600 + rand(-200, 100), life: 0.6, size: 6, vr: 8, shrink: false });
        if (Math.random() < 0.15) sfx('jet');
        return this.t > 0;
      },
      draw() { },
    });
    return true;
  },
});

// ---------- SWITCHEROO ----------
defItem('swap', {
  name: 'Switcheroo Ray', rarity: 'R', uses: 2, cd: 0.8, desc: 'Fire a swap bolt. If it hits, you and the enemy trade places! You have to aim it.', ai: { t: 'shoot', range: 800, dy: 50 },
  use(p) {
    sfx('laser');
    const f = p.facing, h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: f * 820, vy: 0, r: 9, owner: p, life: 1.3,
      onHit(e) { swapPlaces(this.owner, e); },
      onTile() { this.dead = true; burst(this.x, this.y, 10, { type: 'star', speed: [60, 200], color: '#c86bff', glow: true }); },
      trail() { P({ type: 'star', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.3, size: 3, color: pick(['#4ad8ff', '#c86bff']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 26, '#c86bff', 0.9); drawIcon(ctx, 'swap', this.x, this.y, 20, this.age * 10); },
    });
    return true;
  },
});
function swapPlaces(p, e) {
  {
    if (p.dead || e.dead) return;
    const ax = p.x, ay = p.y, bx = e.x, by = e.y;
    burst(ax, ay, 18, { type: 'star', speed: [60, 240], color: ['#4ad8ff', '#ffffff'], glow: true });
    burst(bx, by, 18, { type: 'star', speed: [60, 240], color: ['#c86bff', '#ffffff'], glow: true });
    p.x = bx; p.y = by; e.x = ax; e.y = ay;
    p.vx = 0; p.vy = Math.min(p.vy, 0); e.vx = 0; e.vy = 0; e.knockT = 0.2; p.jumpsUsed = 1;
    safePlace(p); safePlace(e);
    addObj({ t: 0.3, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { beam(ctx, ax, ay, bx, by, '#c86bff', 6 * this.t / 0.3); } });
    sfx('tele');
  }
}

// ---------- HEALING TOTEM ----------
defItem('totem', {
  name: 'Healing Totem', rarity: 'R', uses: 1, desc: 'Plant a sacred totem. Stand near it to heal 7 HP per second for 9 seconds.', ai: { t: 'heal', hp: 65 },
  use(p) {
    if (!needGround(p)) return false;
    sfx('heal');
    addObj({
      x: p.x, y: p.y + p.r, owner: p, t: 9, vy: 0, layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt;
        const o = this.owner;
        if (!o.dead && dist(o.x, o.y, this.x, this.y - 30) < 190) {
          o.hp = Math.min(100, o.hp + 7 * dt);
          if (Math.random() < 0.35) P({ x: this.x, y: this.y - 62, vx: (o.x - this.x) * 2, vy: (o.y - this.y + 62) * 2, life: 0.5, size: 3, color: '#4aff7a', glow: true });
        }
        return this.t > 0;
      },
      onBlast() { this.t = Math.min(this.t, 0.01); },
      draw(ctx) {
        const a = Math.min(1, this.t);
        ctx.save(); ctx.globalAlpha = a * 0.5; ctx.strokeStyle = '#4aff7a'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -G.time * 20;
        ctx.beginPath(); ctx.arc(this.x, this.y - 30, 190, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
        glow(ctx, this.x, this.y - 62, 30, '#4aff7a', 0.6 + Math.sin(G.time * 5) * 0.2);
        drawIcon(ctx, 'totem', this.x, this.y - 32, 66);
      },
    });
    return true;
  },
});

// ---------- SHURIKEN ----------
defItem('shuriken', {
  name: 'Shuriken', rarity: 'C', uses: 4, cd: 0.35, desc: 'Throw a fan of 3 razor stars that stick into walls.', ai: { t: 'shoot', range: 800, dy: 60 },
  use(p) {
    sfx('slash');
    const f = p.facing, h = p.handPos();
    for (const a of [-0.13, 0, 0.13]) {
      proj({
        x: h.x, y: h.y, vx: Math.cos(a) * 1300 * f, vy: Math.sin(a) * 1300, r: 6, owner: p, life: 1.2,
        preUpdate(dt) { this.rot += dt * 30; },
        onHit(e) { hurt(e, 5, this.owner, Math.sign(this.vx) * 260, -140); },
        onTile() {
          this.dead = true; const sx = this.x, sy = this.y, rot = this.rot;
          burst(sx, sy, 4, { type: 'spark', speed: [80, 200], color: '#ffffff', glow: true });
          addObj({ t: 1.5, layer: 0, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { ctx.globalAlpha = Math.min(1, this.t); drawIcon(ctx, 'shuriken', sx, sy, 16, rot); ctx.globalAlpha = 1; } });
        },
        draw(ctx) { drawIcon(ctx, 'shuriken', this.x, this.y, 18, this.rot); },
      });
    }
    return true;
  },
});

// ---------- BOWLING BALL ----------
defItem('bowling', {
  name: 'Bowling Ball', rarity: 'C', uses: 1, desc: 'Roll a heavy ball that bounces off walls and sends enemies flying. STRIKE!', ai: { t: 'shoot', range: 800, dy: 70 },
  use(p) {
    sfx('land');
    const f = p.facing;
    addObj({
      x: p.x + f * (p.r + 8), y: p.y, vx: f * 740, vy: 0, r: 15, owner: p, t: 6, rot: 0, hits: new Map(), layer: 1,
      update(dt) {
        this.t -= dt; this.rot += this.vx * dt / this.r;
        rollerStep(this, dt, true);
        if (this.bounced) { this.bounced = false; sfx('hit'); shake(3); }
        if (this.grounded && Math.random() < 0.3) P({ type: 'smoke', x: this.x, y: this.y + this.r, vx: -this.vx * 0.1, vy: -20, life: 0.4, size: 4, color: '#cccccc', shrink: false });
        for (const [k, v] of this.hits) { if (v - dt <= 0) this.hits.delete(k); else this.hits.set(k, v - dt); }
        for (const e of foes(this.owner)) if (!this.hits.has(e) && dist(e.x, e.y, this.x, this.y) < e.r + this.r) {
          this.hits.set(e, 0.6); hurt(e, 15, this.owner, Math.sign(this.vx || 1) * 950, -520);
          floatText(e.x, e.y - 50, 'STRIKE!', '#ffe14a', 28);
        }
        if (this.y > WORLD_H + 200) return false;
        return this.t > 0;
      },
      draw(ctx) { ctx.globalAlpha = Math.min(1, this.t); drawIcon(ctx, 'bowling', this.x, this.y, this.r * 2.6, this.rot); ctx.globalAlpha = 1; },
    });
    return true;
  },
});

// ---------- TESLA COIL ----------
defItem('tesla', {
  name: 'Tesla Coil', rarity: 'E', uses: 1, desc: 'Build a crackling coil that zaps any enemy within range every 0.8s for 9 seconds.', ai: { t: 'trap' },
  use(p) {
    if (!needGround(p)) return false;
    sfx('zap');
    addObj({
      x: p.x, y: p.y + p.r, owner: p, t: 9, cd: 0.5, vy: 0, zaps: [], layer: 0,
      update(dt) {
        if (!fallToGround(this, dt, 0)) return false;
        this.t -= dt; this.cd -= dt;
        const tx = this.x, ty = this.y - 52;
        this.zaps = this.zaps.filter(z => (z.t -= dt) > 0);
        if (this.cd <= 0) {
          this.cd = 0.8;
          for (const e of foes(this.owner)) if (dist(tx, ty, e.x, e.y) < 290) {
            const pts = []; for (let k = 0; k <= 8; k++) pts.push([lerp(tx, e.x, k / 8) + (k && k < 8 ? rand(-14, 14) : 0), lerp(ty, e.y, k / 8) + (k && k < 8 ? rand(-14, 14) : 0)]);
            this.zaps.push({ pts, t: 0.18 });
            hurt(e, 7, this.owner, Math.sign(e.x - tx || 1) * 200, -200); addEffect(e, 'stun', 0.35); sfx('zap');
          }
        }
        if (Math.random() < 0.3) P({ type: 'spark', x: tx + rand(-12, 12), y: ty + rand(-12, 12), vx: rand(-200, 200), vy: rand(-200, 200), life: 0.12, size: 2, color: '#9ae8ff', glow: true });
        return this.t > 0;
      },
      onBlast() { this.t = Math.min(this.t, 0.01); },
      draw(ctx) {
        glow(ctx, this.x, this.y - 52, 40, '#6ad8ff', 0.5 + Math.random() * 0.3);
        drawIcon(ctx, 'tesla', this.x, this.y - 32, 70);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
        for (const z of this.zaps) for (const [w, c] of [[8, 'rgba(100,200,255,0.4)'], [3, 'rgba(230,250,255,1)']]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); z.pts.forEach((pt, i) => i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])); ctx.stroke();
        }
        ctx.restore();
      },
    });
    return true;
  },
});

// ---------- PLASMA SABER ----------
defItem('saber', {
  name: 'Plasma Saber', rarity: 'E', cd: 0.32, desc: 'Infinite. A humming energy blade with long reach that sets enemies on fire.', ai: { t: 'melee', range: 112 },
  use(p) {
    p.swing = { t: 0, dur: 0.22, kind: 'saber' }; sfx('laser');
    meleeHit(p, 118, 50, e => {
      hurt(e, 13, p, p.facing * 620, -340, { melee: true }); addEffect(e, 'burn', 2, { src: p });
      burst(e.x, e.y, 14, { type: 'spark', speed: [200, 520], color: ['#9ae8ff', '#ffffff'], glow: true });
    });
    return true;
  },
});

// ---------- GOLDEN GUN ----------
defItem('goldengun', {
  name: 'Golden Gun', rarity: 'L', uses: 2, cd: 1, desc: 'Two golden bullets. 45 damage and colossal knockback each. Don\'t miss.', ai: { t: 'shoot', range: 1400, dy: 26 },
  use(p) {
    const { h, ex, ey, hit } = hitscan(p, 1500);
    const y = ey;
    sfx('shoot'); sfx('bighit'); shake(14); G.flash = 0.25; G.flashColor = '#ffe9a0';
    if (hit) {
      const v = aimVec(p);
      if (hasEff(hit, 'mirror')) hurt(p, 45, hit, -v.x * 1500, -420);
      else hurt(hit, 45, p, v.x * 1500, -420 + v.y * 600);
      G.hitstop = 0.18; floatText(hit.x, hit.y - 60, 'BULLSEYE!', '#ffd24a', 34);
      burst(ex, y, 30, { type: 'star', speed: [100, 400], color: ['#ffd24a', '#ffffff'], glow: true });
    }
    addObj({ t: 0.4, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { beam(ctx, h.x, h.y, ex, y, '#ffc23a', 12 * this.t / 0.4 + 1); } });
    muzzle(p, '#ffd24a', 60);
    return true;
  },
});

// ---------- CHICKEN CURSE ----------
defItem('chicken', {
  name: 'Chicken Curse', rarity: 'E', uses: 2, cd: 0.6, desc: 'Zap the enemy with a spell that turns them into a slow, item-less chicken for 6s. BAWK!', ai: { t: 'shoot', range: 800, dy: 50 },
  use(p) {
    sfx('tele');
    const f = p.facing;
    proj({
      x: p.x + f * p.r, y: p.y - 2, vx: f * 900, vy: 0, r: 10, owner: p, life: 1.4,
      onHit(e) { if (addEffect(e, 'chicken', 6)) { floatText(e.x, e.y - 50, 'BAWK!', '#ffffff', 28); burst(e.x, e.y, 20, { type: 'square', speed: [80, 260], size: [3, 6], color: ['#ffffff', '#f0e8d8'], grav: 400 }); sfx('pop'); } },
      onTile() { this.dead = true; burst(this.x, this.y, 10, { type: 'star', speed: [60, 200], color: '#e88aff', glow: true }); },
      trail() { P({ type: 'star', x: this.x + rand(-5, 5), y: this.y + rand(-5, 5), vx: 0, vy: 0, life: 0.35, size: 3, color: pick(['#e88aff', '#ffffff', '#ffe14a']), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 26, '#c86bff', 0.9); drawIcon(ctx, 'chicken', this.x, this.y, 20, Math.sin(this.age * 20) * 0.4); },
    });
    return true;
  },
});

// ---------- TIME REWIND ----------
defItem('rewind', {
  name: 'Time Rewind', rarity: 'L', uses: 1, desc: 'Rewind yourself 3 seconds: back to where you were, with the HP you had (if it was higher), and shake off debuffs.', ai: { t: 'heal', hp: 40 },
  use(p) {
    sfx('tele'); G.tsFx = 0.6;
    const h = p.hist;
    if (h && h.length) {
      const old = h[0];
      for (let i = 0; i < h.length; i++) P({ type: 'dot', x: h[i].x, y: h[i].y, size: p.r * 0.8, color: p.color, life: 0.4 + i * 0.02, alpha: 0.3, shrink: true });
      p.x = old.x; p.y = old.y; p.hp = Math.max(p.hp, old.hp); p.vx = 0; p.vy = 0; p.knockT = 0; p.dash = null; p.grapple = null;
      for (const n of Object.keys(p.effects)) if (EFFECTS[n].bad) delete p.effects[n];
      safePlace(p); p.hist = [];
    }
    for (let i = 0; i < 3; i++) P({ type: 'ring', x: p.x, y: p.y, size: 60 - i * 15, grow: -50, lw: 4, life: 0.4 + i * 0.1, color: '#4ad8ff', glow: true });
    burst(p.x, p.y, 20, { type: 'star', speed: [40, 200], color: ['#4ad8ff', '#ffffff'], glow: true });
    return true;
  },
});

// ---------- GEYSER ----------
defItem('geyser', {
  name: 'Geyser', rarity: 'R', uses: 2, cd: 0.9, desc: 'Make the ground under your enemy bubble... then ERUPT, blasting them sky-high.', ai: { t: 'auto', range: 1000 },
  use(p) {
    const e = nearestFoe(p, 1300);
    if (!e) { floatText(p.x, p.y - p.r - 30, 'No target!', '#ffffff', 14); return false; }
    const x = e.x + e.vx * 0.2;
    const gy = groundBelow(x, e.y, 800);
    sfx('buzz');
    addObj({
      x, y: gy !== null ? gy : e.y + e.r, owner: p, warn: 0.6, t: 0.9, fired: false, layer: 1,
      update(dt) {
        if (this.warn > 0) {
          this.warn -= dt;
          if (Math.random() < 0.6) P({ x: this.x + rand(-30, 30), y: this.y - 2, vx: 0, vy: rand(-120, -40), life: 0.4, size: rand(2, 4), color: '#9ae0ff' });
          return true;
        }
        if (!this.fired) {
          this.fired = true; sfx('boom'); shake(9);
          for (const o of foes(this.owner)) if (Math.abs(o.x - this.x) < 52 && o.y < this.y + 10 && o.y > this.y - 520) hurt(o, 10, this.owner, rand(-80, 80), -1150);
          breakTile(Math.floor(this.x / TILE), Math.floor((this.y + 4) / TILE));
        }
        this.t -= dt;
        for (let k = 0; k < 4; k++) P({ x: this.x + rand(-22, 22), y: this.y - rand(0, 360), vx: rand(-120, 120), vy: rand(-500, -200), grav: 900, life: rand(0.4, 0.8), size: rand(3, 6), color: pick(['#e8fbff', '#9ae0ff', '#5ab0ff']) });
        return this.t > 0;
      },
      draw(ctx) {
        if (this.warn > 0) {
          ctx.fillStyle = `rgba(90,170,255,${0.3 + (1 - this.warn / 0.6) * 0.4})`; ctx.beginPath(); ctx.ellipse(this.x, this.y - 2, 36, 7, 0, 0, TAU); ctx.fill();
          return;
        }
        const k = Math.min(1, this.t * 2.5), hgt = 380 * Math.min(1, (0.9 - this.t) * 6 + 0.2);
        const gr = ctx.createLinearGradient(0, this.y - hgt, 0, this.y);
        gr.addColorStop(0, 'rgba(232,251,255,0)'); gr.addColorStop(0.3, `rgba(200,240,255,${0.8 * k})`); gr.addColorStop(1, `rgba(60,150,255,${0.9 * k})`);
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(this.x - 26, this.y);
        for (let yy = 0; yy <= hgt; yy += 20) ctx.lineTo(this.x - 22 - Math.sin(yy * 0.05 + G.time * 20) * 6, this.y - yy);
        for (let yy = hgt; yy >= 0; yy -= 20) ctx.lineTo(this.x + 22 + Math.sin(yy * 0.05 + G.time * 20 + 1) * 6, this.y - yy);
        ctx.closePath(); ctx.fill();
      },
    });
    return true;
  },
});

// ---------- how each item is held (icons are drawn facing right) ----------
// rot: tilt when held, dx: push forward from the hand, s: size, swing: blade angle for slash animations, gun: kicks back on use
const HOLD = {
  laser: { dx: 6, gun: 1 }, shotgun: { rot: 0.32, dx: 8, s: 1.25, gun: 1 }, freezeray: { dx: 6, gun: 1 }, shrinkray: { dx: 6, gun: 1 },
  portal: { dx: 6, gun: 1 }, goldengun: { dx: 6, gun: 1 }, bow: { dx: 0, s: 1.15, gun: 1 }, rocket: { rot: Math.PI / 4, dx: 4, s: 1.1, gun: 1 },
  sword: { rot: -0.15, swing: Math.PI / 4 }, saber: { rot: -0.15, swing: Math.PI / 4, s: 1.2 }, hammer: { rot: 0.4, s: 1.15, swing: Math.PI / 2 + 0.55 },
  dart: { rot: 0.75 }, firewand: { rot: 0.15 }, whip: { rot: 0.2 }, chicken: { s: 0.9 }, blower: { dx: 6, s: 1.1, gun: 1 },
  bowling: { s: 0.9 }, cannon: { s: 1.1 }, yoyo: { s: 0.8 }, shuriken: { s: 0.8 }, grapple: { rot: -0.3, gun: 1 },
};
