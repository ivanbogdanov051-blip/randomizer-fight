'use strict';
// ============================================================
//  MYTHIC items (only from RAINBOW lucky blocks) + 20 more weapons
// ============================================================
const RB = ['#ff4a4a', '#ffa23a', '#ffe14a', '#4aff7a', '#4ad8ff', '#7a6aff', '#e86aff'];
const rbCol = t => RB[Math.floor((((t % 1) + 1) % 1) * RB.length)];
function rbBurst(x, y, n, sp = [100, 400]) { burst(x, y, n, { type: 'star', speed: sp, life: [0.4, 0.9], size: [3, 7], color: RB, glow: true }); }
function fxObj(t, draw) { return addObj({ t, t0: t, layer: 2, update(dt) { this.t -= dt; return this.t > 0; }, draw }); }
function boltPts(x1, y1, x2, y2, n = 10, j = 18) { const pts = []; for (let k = 0; k <= n; k++) pts.push([lerp(x1, x2, k / n) + (k && k < n ? rand(-j, j) : 0), lerp(y1, y2, k / n) + (k && k < n ? rand(-j * 0.4, j * 0.4) : 0)]); return pts; }
function drawBolt(ctx, pts, a, c1 = 'rgba(150,200,255,', c2 = 'rgba(255,255,255,') {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
  for (const [w, c] of [[12, c1 + 0.35 * a + ')'], [4, c2 + a + ')']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); }
  ctx.restore();
}
// repeated shots from a held item that follow the live aim
function burstFire(p, n, gap, fn) {
  let k = 0;
  addObj({ t: 0, layer: 1, update(dt) { if (p.dead) return false; this.t -= dt; if (this.t <= 0) { this.t = gap; fn(k++); } return k < n; }, draw() { } });
}

// ======================= MYTHIC =======================
defItem('excalibur', {
  name: 'Excalibur', rarity: 'M', cd: 0.45, desc: 'Infinite. A legendary blade of light: every swing also launches a golden crescent wave that pierces everything.', ai: { t: 'melee', range: 260 },
  use(p) {
    p.swing = { t: 0, dur: 0.22, kind: 'saber' }; sfx('slash'); sfx('laser');
    meleeHit(p, 120, 55, e => { hurt(e, 14, p, p.facing * 760, -380, { melee: true }); burst(e.x, e.y, 16, { type: 'spark', speed: [200, 520], color: ['#fff6b0', '#ffffff'], glow: true }); });
    const h = p.handPos();
    proj({
      x: h.x, y: h.y - 4, vx: p.facing * 950, vy: 0, r: 24, owner: p, life: 0.6, pierce: true, hitTiles: false, reflect: false,
      onHit(e) { hurt(e, 9, this.owner, Math.sign(this.vx) * 560, -260); },
      trail() { if (Math.random() < 0.7) P({ type: 'star', x: this.x + rand(-6, 6), y: this.y + rand(-22, 22), vx: -this.vx * 0.1, vy: 0, life: 0.4, size: rand(2, 4), color: pick(['#fff6b0', '#ffd24a', '#ffffff']), glow: true }); },
      draw(ctx) {
        const k = Math.min(1, this.life * 3), a = Math.atan2(this.vy, this.vx);
        glow(ctx, this.x, this.y, 50, '#ffd24a', 0.6 * k);
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter';
        for (const [w, c] of [[14, 'rgba(255,210,74,0.35)'], [6, 'rgba(255,246,176,0.9)'], [2.5, 'rgba(255,255,255,1)']]) { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.arc(-18, 0, 30, -1.1, 1.1); ctx.stroke(); }
        ctx.restore();
      },
    });
    return true;
  },
});

defItem('thunder', {
  name: 'Thunderstrike Hammer', rarity: 'M', uses: 4, cd: 0.8, desc: 'Slam the hammer and call down lightning on EVERY enemy nearby: big damage, stun and a shockwave.', ai: { t: 'auto', range: 600 },
  use(p) {
    p.swing = { t: 0, dur: 0.3, kind: 'hammer' }; sfx('zap'); sfx('boom'); shake(14); G.flash = 0.25; G.flashColor = '#d8ecff';
    P({ type: 'ring', x: p.x, y: p.y + p.r, size: 10, grow: 260, lw: 10, life: 0.45, color: '#9ad8ff', glow: true, important: true });
    const bolts = [];
    const targets = foes(p).filter(e => dist(e.x, e.y, p.x, p.y) < 650);
    for (const e of targets) { bolts.push(boltPts(e.x + rand(-40, 40), e.y - 700, e.x, e.y)); hurt(e, 17, p, Math.sign(e.x - p.x || 1) * 420, -620); addEffect(e, 'stun', 0.7); burst(e.x, e.y, 20, { type: 'spark', speed: [200, 600], color: ['#9ad8ff', '#ffffff'], glow: true }); }
    for (let i = targets.length; i < 3; i++) { const x = p.x + rand(-320, 320), gy = groundBelow(x, p.y - 200, 800); bolts.push(boltPts(x, p.y - 700, x, gy === null ? p.y + 200 : gy)); }
    for (const e of foes(p)) if (dist(e.x, e.y, p.x, p.y) < 160) hurt(e, 6, p, Math.sign(e.x - p.x || 1) * 700, -300);
    fxObj(0.35, function (ctx) { for (const b of bolts) drawBolt(ctx, b, this.t / this.t0); });
    return true;
  },
});

defItem('dragonstaff', {
  name: 'Dragon Staff', rarity: 'M', uses: 2, cd: 1, desc: 'Summon a fire dragon that circles above you for 7s and rains fireballs on the enemy.', ai: { t: 'auto', range: 1000 },
  use(p) {
    sfx('power'); sfx('boom'); rbBurst(p.x, p.y - 40, 20);
    addObj({
      owner: p, x: p.x, y: p.y - 120, t: 7, cd: 0.8, ph: rand(TAU), face: 1, hist: [], layer: 2,
      update(dt) {
        const o = this.owner; if (o.dead) this.t = Math.min(this.t, 0.4);
        this.t -= dt; this.cd -= dt; this.ph += dt * 2.2;
        const tx = o.x + Math.cos(this.ph) * 140, ty = o.y - 150 + Math.sin(this.ph * 2) * 40;
        const nx = lerp(this.x, tx, 1 - Math.exp(-4 * dt)), ny = lerp(this.y, ty, 1 - Math.exp(-4 * dt));
        this.face = Math.sign(nx - this.x) || this.face; this.x = nx; this.y = ny;
        this.hist.unshift([this.x, this.y]); if (this.hist.length > 16) this.hist.pop();
        if (Math.random() < 0.5) P({ x: this.x - this.face * 20, y: this.y + 6, vx: rand(-40, 40), vy: rand(20, 80), life: 0.4, size: rand(3, 6), color: pick(['#ffdd55', '#ff8a1a', '#ff4a1a']), glow: true });
        const e = nearestFoe(o, 900);
        if (e && this.cd <= 0 && this.t > 0.4) {
          this.cd = 0.75; sfx('throw');
          const T = 0.55, vx = (e.x + e.vx * 0.3 - this.x) / T, vy = (e.y - this.y - 0.5 * 600 * T * T) / T;
          proj({
            x: this.x + this.face * 24, y: this.y, vx, vy, grav: 600, r: 9, owner: o, life: 2, hitPlats: true, noAim: true,
            onHit(t) { hurt(t, 8, this.owner, Math.sign(this.vx || 1) * 380, -320); addEffect(t, 'burn', 2.5, { src: this.owner }); fireBurst(this.x, this.y); },
            onTile() { this.dead = true; fireBurst(this.x, this.y); },
            trail() { P({ x: this.x, y: this.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.3, size: 5, color: pick(['#ffdd55', '#ff8a1a']), glow: true }); },
            draw(ctx) { glow(ctx, this.x, this.y, 26, '#ff7a1a', 0.9); ball(ctx, this.x, this.y, 9, '#fff07a', '#d8300a'); },
          });
        }
        return this.t > 0;
      },
      draw(ctx) {
        const a = Math.min(1, this.t * 2);
        ctx.save(); ctx.globalAlpha = a;
        for (let i = this.hist.length - 1; i >= 2; i -= 2) { const [hx, hy] = this.hist[i]; const s = 14 * (1 - i / 18); ball(ctx, hx, hy, s, '#ffb05a', '#a8200a'); }
        glow(ctx, this.x, this.y, 60, '#ff6a1a', 0.5);
        drawIcon(ctx, 'dragon', this.x, this.y, 64, Math.sin(this.ph * 3) * 0.1, this.face);
        ctx.restore();
      },
    });
    return true;
  },
});

defItem('galaxy', {
  name: 'Galaxy Gauntlet', rarity: 'M', uses: 3, cd: 0.7, desc: 'Fire a swirling galaxy. It sucks every enemy nearby into its core, then explodes into a supernova.', ai: { t: 'shoot', range: 700, dy: 90 },
  use(p) {
    sfx('tele'); muzzle(p, '#c86bff', 40);
    const h = p.handPos();
    const nova = (x, y, owner) => addObj({
      x, y, owner, t: 0.9, layer: 2,
      update(dt) {
        this.t -= dt;
        for (const e of foes(this.owner)) { const d = dist(e.x, e.y, this.x, this.y); if (d < 280 && d > 10) { e.vx += (this.x - e.x) / d * 2600 * dt; e.vy += (this.y - e.y) / d * 2600 * dt - GRAV * 0.6 * dt; e.knockT = Math.max(e.knockT, 0.1); e.onGround = false; } }
        if (Math.random() < 0.8) { const a = rand(TAU), r = rand(80, 240); P({ x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.5, vy: -Math.sin(a) * r * 2.5, life: 0.35, size: rand(2, 4), color: pick(RB), glow: true }); }
        if (this.t <= 0) { explode(this.x, this.y, 140, 24, this.owner, { destroy: true }); rbBurst(this.x, this.y, 40, [200, 700]); G.flash = 0.2; G.flashColor = '#e8c8ff'; return false; }
        return true;
      },
      draw(ctx) {
        glow(ctx, this.x, this.y, 120, '#7a3aff', 0.6);
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(G.time * 6);
        for (let arm = 0; arm < 3; arm++) for (let k = 0; k < 14; k++) { const a = arm * TAU / 3 + k * 0.25, r = k * 6; ctx.fillStyle = RB[(k + arm * 2) % RB.length]; ctx.globalAlpha = 1 - k / 15; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 4 - k * 0.2, 0, TAU); ctx.fill(); }
        ctx.restore(); ctx.globalAlpha = 1;
        glow(ctx, this.x, this.y, 24, '#ffffff', 1);
      },
    });
    proj({
      x: h.x, y: h.y, vx: p.facing * 520, vy: 0, r: 16, owner: p, life: 1.4,
      preUpdate(dt) { this.rot += dt * 8; },
      onHit() { nova(this.x, this.y, this.owner); },
      onTile() { this.dead = true; nova(this.x, this.y, this.owner); },
      onExpire() { nova(this.x, this.y, this.owner); },
      trail() { P({ type: 'star', x: this.x + rand(-10, 10), y: this.y + rand(-10, 10), vx: 0, vy: 0, life: 0.4, size: 3, color: pick(RB), glow: true }); },
      draw(ctx) { glow(ctx, this.x, this.y, 44, '#9a5aff', 0.9); drawIcon(ctx, 'galaxy', this.x, this.y, 30, this.rot); },
    });
    return true;
  },
});

defItem('phoenix', {
  name: 'Phoenix Feather', rarity: 'M', uses: 2, cd: 1, desc: 'Become a PHOENIX for 6s: hold JUMP to fly freely, burn anyone you touch, and heal 15 HP.', ai: { t: 'buff', eff: 'phoenix', range: 700 },
  use(p) {
    addEffect(p, 'phoenix', 6); p.hp = Math.min(100, p.hp + 15);
    sfx('power'); sfx('boom'); shake(8);
    burst(p.x, p.y, 40, { speed: [100, 500], life: [0.4, 0.9], size: [4, 9], color: ['#fff07a', '#ffb02a', '#ff6a1a', '#ff3a0a'], glow: true, grav: -300 });
    for (let i = 0; i < 3; i++) P({ type: 'ring', x: p.x, y: p.y, size: 10 + i * 18, grow: 150, lw: 6, life: 0.5 + i * 0.1, color: '#ff8a2a', glow: true });
    floatText(p.x, p.y - p.r - 30, 'PHOENIX!', '#ffb02a', 30);
    return true;
  },
});

defItem('infinity', {
  name: 'Infinity Blaster', rarity: 'M', cd: 0.16, desc: 'Infinite. Rapid-fire rainbow bolts that bounce off walls once. Never runs out!', ai: { t: 'shoot', range: 900, dy: 50 },
  use(p) {
    const h = p.handPos(); p.ib = (p.ib || 0) + 1;
    const col = RB[p.ib % RB.length];
    sfx('laser'); muzzle(p, col, 22);
    proj({
      x: h.x, y: h.y, vx: p.facing * 1300, vy: rand(-30, 30), r: 6, owner: p, life: 1.1, col,
      onHit(e) { hurt(e, 6, this.owner, Math.sign(this.vx) * 260, -130); burst(this.x, this.y, 6, { type: 'spark', speed: [100, 300], color: [this.col, '#ffffff'], glow: true }); },
      onTile(tx, ty, nx, ny) {
        if (this.bounced) { this.dead = true; burst(this.x, this.y, 5, { type: 'spark', speed: [80, 220], color: this.col, glow: true }); return; }
        this.bounced = true; if (solidPx(nx, this.y)) this.vx = -this.vx; else this.vy = -this.vy;
      },
      draw(ctx) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.strokeStyle = rgba(this.col, 0.5); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 0.022, this.y - this.vy * 0.022); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); },
    });
    return true;
  },
});

defItem('scythe', {
  name: 'Void Scythe', rarity: 'M', cd: 0.8, desc: 'Infinite. Hurl a spinning void scythe that slices through everything, returns to you, and steals life on every hit.', ai: { t: 'shoot', range: 520, dy: 70 },
  use(p) {
    sfx('slash'); sfx('whoosh');
    const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 1000, vy: 0, r: 22, owner: p, life: 1.6, hitTiles: false, pierce: true, reflect: false, back: false,
      preUpdate(dt) {
        const o = this.owner; this.rot += dt * 22;
        if (o.dead) { this.dead = true; return; }
        if (this.age > 0.32) {
          if (!this.back) { this.back = true; this.hitList = []; }
          const dx = o.x - this.x, dy = o.y - this.y, d = Math.hypot(dx, dy) || 1;
          this.vx = dx / d * 1150; this.vy = dy / d * 1150;
          if (d < o.r + 14) this.dead = true;
        } else { this.vx *= Math.pow(0.08, dt); this.vy *= Math.pow(0.08, dt); }
        if (Math.random() < 0.6) P({ x: this.x + rand(-16, 16), y: this.y + rand(-16, 16), vx: 0, vy: 0, life: 0.4, size: rand(3, 6), color: pick(['#7a3aff', '#c86bff', '#1a0a3a']), glow: true });
      },
      onHit(e) {
        const o = this.owner;
        hurt(e, 12, o, Math.sign(e.x - o.x || 1) * 480, -280, { melee: true });
        if (!o.dead) { o.hp = Math.min(100, o.hp + 5); for (let i = 0; i < 6; i++) P({ x: e.x, y: e.y, vx: (o.x - e.x) * rand(1.5, 2.5), vy: (o.y - e.y) * rand(1.5, 2.5), life: 0.5, size: 3, color: '#c86bff', glow: true }); }
      },
      draw(ctx) { glow(ctx, this.x, this.y, 50, '#7a3aff', 0.6); drawIcon(ctx, 'scythe', this.x, this.y, 56, this.rot); },
    });
    return true;
  },
});

defItem('halo', {
  name: 'Divine Halo', rarity: 'M', uses: 2, cd: 1, desc: 'Ascend for 5s: you are INVULNERABLE, heal 20 HP, and holy light smites nearby enemies.', ai: { t: 'heal', hp: 60 },
  use(p) {
    addEffect(p, 'divine', 5); p.hp = Math.min(100, p.hp + 20);
    sfx('heal'); sfx('power'); G.flash = 0.25; G.flashColor = '#fff6d0';
    floatText(p.x, p.y - p.r - 30, 'DIVINE!', '#fff27a', 30);
    addObj({
      owner: p, t: 5, cd: 0.4, beams: [], layer: 2,
      update(dt) {
        const o = this.owner; if (o.dead || !hasEff(o, 'divine')) return false;
        this.t -= dt; this.cd -= dt; this.beams = this.beams.filter(b => (b.t -= dt) > 0);
        if (Math.random() < 0.5) P({ type: 'star', x: o.x + rand(-30, 30), y: o.y + rand(-30, 30), vx: 0, vy: -50, life: 0.6, size: rand(2, 4), color: pick(['#fff6b0', '#ffffff']), glow: true });
        if (this.cd <= 0) {
          this.cd = 0.6;
          const e = nearestFoe(o, 380);
          if (e) { this.beams.push({ x: e.x, y: e.y, t: 0.3 }); hurt(e, 6, o, Math.sign(e.x - o.x || 1) * 300, -260); sfx('zap'); burst(e.x, e.y, 12, { type: 'star', speed: [80, 260], color: ['#fff6b0', '#ffffff'], glow: true }); }
        }
        return this.t > 0;
      },
      draw(ctx) {
        const o = this.owner;
        glow(ctx, o.x, o.y, 90, '#fff2a0', 0.5);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const b of this.beams) {
          const k = b.t / 0.3, gr = ctx.createLinearGradient(0, b.y - 600, 0, b.y);
          gr.addColorStop(0, 'rgba(255,246,176,0)'); gr.addColorStop(1, `rgba(255,246,176,${0.8 * k})`);
          ctx.fillStyle = gr; ctx.fillRect(b.x - 18 * k, b.y - 600, 36 * k, 600);
        }
        ctx.restore();
        drawIcon(ctx, 'halo', o.x, o.y - o.r - 14 + Math.sin(G.time * 4) * 3, 40);
      },
    });
    return true;
  },
});

// ======================= 20 MORE WEAPONS =======================
defItem('crossbow', {
  name: 'Crossbow', rarity: 'C', uses: 5, cd: 0.45, desc: 'Fires heavy bolts that fly fast and straight and pierce through the first enemy.', ai: { t: 'shoot', range: 900, dy: 30 },
  use(p) {
    sfx('whip'); const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 1500, vy: -20, grav: 150, r: 5, owner: p, life: 1.5, pierce: true,
      onHit(e) { hurt(e, 9, this.owner, Math.sign(this.vx) * 400, -180); if ((this.hits = (this.hits || 0) + 1) >= 2) this.dead = true; },
      onTile() { this.dead = true; burst(this.x, this.y, 4, { type: 'spark', speed: [60, 200], color: '#ffffff' }); },
      draw(ctx) { const a = Math.atan2(this.vy, this.vx); ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(4, 0); ctx.stroke(); ctx.fillStyle = '#c8ccd6'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(2, -4); ctx.lineTo(2, 4); ctx.fill(); ctx.fillStyle = '#e8283a'; ctx.fillRect(-18, -3, 5, 6); ctx.restore(); },
    });
    return true;
  },
});

defItem('nailgun', {
  name: 'Nail Gun', rarity: 'C', uses: 3, cd: 0.5, desc: 'Rattles out a burst of 6 nails. Small hits that add up fast.', ai: { t: 'shoot', range: 650, dy: 40 },
  use(p) {
    burstFire(p, 6, 0.05, () => {
      const h = aimOrigin(p), a = aimAng(p) + rand(-0.06, 0.06);
      sfx('click');
      proj({
        x: h.x, y: h.y, vx: Math.cos(a) * 1250, vy: Math.sin(a) * 1250, r: 4, owner: p, life: 0.8, noAim: true,
        onHit(e) { hurt(e, 3, this.owner, Math.cos(a) * 150, -80); },
        onTile() { this.dead = true; burst(this.x, this.y, 2, { type: 'spark', speed: [60, 160], color: '#c8ccd6' }); },
        draw(ctx) { ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - Math.cos(a) * 12, this.y - Math.sin(a) * 12); ctx.stroke(); },
      });
    });
    return true;
  },
});

defItem('spear', {
  name: 'Spear', rarity: 'C', cd: 0.5, desc: 'Infinite. A long-reach thrust that keeps enemies at a distance.', ai: { t: 'melee', range: 130 },
  use(p) {
    p.swing = { t: 0, dur: 0.18, kind: 'sword' }; sfx('whoosh');
    meleeHit(p, 140, 26, e => { hurt(e, 9, p, p.facing * 560, -220, { melee: true }); burst(e.x - p.facing * e.r, e.y, 8, { type: 'spark', speed: [100, 300], color: '#ffffff', glow: true }); });
    return true;
  },
});

defItem('throwaxe', {
  name: 'Throwing Axe', rarity: 'R', uses: 3, cd: 0.5, desc: 'Hurl a spinning axe in an arc. Makes the target bleed.', ai: { t: 'lob', range: 600, dy: 120 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    proj({
      x: h.x, y: h.y - 6, vx: p.facing * 780, vy: -300, grav: 1000, r: 10, owner: p, life: 2, hitPlats: true,
      preUpdate(dt) { this.rot += dt * 18 * Math.sign(this.vx || 1); },
      onHit(e) { hurt(e, 13, this.owner, Math.sign(this.vx) * 480, -260); addEffect(e, 'bleed', 3, { src: this.owner }); sfx('hit'); },
      onTile() { this.dead = true; const sx = this.x, sy = this.y, r = this.rot; sfx('click'); addObj({ t: 1.5, layer: 0, update(dt) { this.t -= dt; return this.t > 0; }, draw(ctx) { ctx.globalAlpha = Math.min(1, this.t); drawIcon(ctx, 'throwaxe', sx, sy, 26, r); ctx.globalAlpha = 1; } }); },
      draw(ctx) { drawIcon(ctx, 'throwaxe', this.x, this.y, 28, this.rot); },
    });
    return true;
  },
});

defItem('pan', {
  name: 'Frying Pan', rarity: 'C', cd: 0.45, desc: 'Infinite. BONK! A trusty pan that stuns for half a second.', ai: { t: 'melee', range: 70 },
  use(p) {
    p.swing = { t: 0, dur: 0.18, kind: 'hammer' }; sfx('whoosh');
    meleeHit(p, 75, 35, e => { hurt(e, 8, p, p.facing * 480, -300, { melee: true }); addEffect(e, 'stun', 0.5); sfx('bonk'); floatText(e.x, e.y - e.r - 24, 'BONK!', '#ffe14a', 22); burst(e.x, e.y - e.r, 8, { type: 'star', speed: [80, 220], color: '#ffe080', glow: true }); });
    return true;
  },
});

defItem('plasma', {
  name: 'Plasma Rifle', rarity: 'R', uses: 4, cd: 0.55, desc: 'Fires a 3-shot burst of hot green plasma.', ai: { t: 'shoot', range: 800, dy: 40 },
  use(p) {
    burstFire(p, 3, 0.08, () => {
      const h = aimOrigin(p), a = aimAng(p);
      sfx('laser'); muzzle(p, '#7aff6a', 20);
      proj({
        x: h.x, y: h.y, vx: Math.cos(a) * 1100, vy: Math.sin(a) * 1100, r: 7, owner: p, life: 1, noAim: true,
        onHit(e) { hurt(e, 6, this.owner, Math.cos(a) * 280, -140); burst(this.x, this.y, 8, { speed: [80, 240], color: ['#7aff6a', '#ffffff'], glow: true }); },
        onTile() { this.dead = true; burst(this.x, this.y, 8, { speed: [80, 240], color: ['#7aff6a', '#ffffff'], glow: true }); },
        draw(ctx) { glow(ctx, this.x, this.y, 22, '#4aff6a', 0.9); ball(ctx, this.x, this.y, 6, '#eaffea', '#3ac84a'); },
      });
    });
    return true;
  },
});

defItem('glacier', {
  name: 'Glacier Lance', rarity: 'R', uses: 3, cd: 0.5, desc: 'Launch a jagged ice shard that freezes the enemy solid for 1.2s.', ai: { t: 'shoot', range: 800, dy: 40 },
  use(p) {
    sfx('freeze'); const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 1200, vy: 0, r: 8, owner: p, life: 1.2,
      onHit(e) { hurt(e, 8, this.owner, Math.sign(this.vx) * 300, -150); addEffect(e, 'frozen', 1.2); snowPoof(this.x, this.y); },
      onTile() { this.dead = true; snowPoof(this.x, this.y); },
      trail() { P({ type: 'square', x: this.x, y: this.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.3, size: 3, color: '#bff0ff' }); },
      draw(ctx) { drawIcon(ctx, 'glacier', this.x, this.y, 30, Math.atan2(this.vy, this.vx)); },
    });
    return true;
  },
});

defItem('rocketfist', {
  name: 'Rocket Fist', rarity: 'E', uses: 3, cd: 0.6, desc: 'Your fist blasts off, speeds up, and explodes on impact with huge knockback.', ai: { t: 'shoot', range: 800, dy: 40 },
  use(p) {
    sfx('shoot'); sfx('whoosh'); const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 500, vy: 0, r: 11, owner: p, life: 1.6,
      preUpdate(dt) { const s = Math.hypot(this.vx, this.vy) || 1, ns = Math.min(1500, s + 2200 * dt); this.vx *= ns / s; this.vy *= ns / s; },
      onHit() { explode(this.x, this.y, 70, 16, this.owner, { destroy: false, force: 1350 }); },
      onTile() { this.dead = true; explode(this.x, this.y, 70, 16, this.owner, { force: 1350 }); },
      trail() { P({ x: this.x - Math.sign(this.vx) * 12, y: this.y, vx: -this.vx * 0.2, vy: rand(-40, 40), life: 0.25, size: rand(4, 7), color: pick(['#ffdd55', '#ff8a2a']), glow: true }); },
      draw(ctx) { drawIcon(ctx, 'rocketfist', this.x, this.y, 30, Math.atan2(this.vy, this.vx)); },
    });
    return true;
  },
});

defItem('acid', {
  name: 'Acid Sprayer', rarity: 'R', uses: 1, desc: 'Spray corrosive acid for 1.3s. Poisons everything in the stream.', ai: { t: 'shoot', range: 280, dy: 70 },
  use(p) {
    p.channel = 1.3; sfx('slip');
    addObj({
      owner: p, t: 1.3, tick: 0, layer: 1,
      update(dt) {
        const o = this.owner; if (o.dead) return false;
        this.t -= dt; this.tick -= dt; o.channel = Math.max(o.channel, 0.02);
        const h = aimOrigin(o), A = aimAng(o);
        for (let i = 0; i < 3; i++) { const a = A + rand(-0.18, 0.18), sp = rand(450, 650); P({ x: h.x, y: h.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 700, life: rand(0.35, 0.5), size: rand(3, 6), color: pick(['#b8ff4a', '#7ae83a', '#e8ff7a']), glow: true }); }
        if (this.tick <= 0) {
          this.tick = 0.15; sfx('jet');
          const vx = Math.cos(A), vy = Math.sin(A);
          for (const e of foes(o)) { const rx = e.x - o.x, ry = e.y - o.y, al = rx * vx + ry * vy, pe = Math.abs(rx * vy - ry * vx); if (al > 0 && al < 290 && pe < 30 + al * 0.25) { hurt(e, 1.5, o, vx * 120, -60); addEffect(e, 'poison', 3, { src: o }); } }
        }
        return this.t > 0;
      },
      draw() { },
    });
    return true;
  },
});

function grenadeObj(owner, x, y, vx, vy, fuse, rad, dmg, small) {
  return addObj({
    x, y, vx, vy, r: small ? 6 : 8, owner, fuse, layer: 1, rot: 0,
    update(dt) {
      this.fuse -= dt; this.rot += this.vx * dt * 0.05;
      const by = this.vy; rollerStep(this, dt, true);
      if (this.grounded && by > 200) { this.vy = -by * 0.45; this.grounded = false; }
      this.vx *= Math.pow(this.grounded ? 0.2 : 0.8, dt);
      if (this.fuse <= 0) { explode(this.x, this.y, rad, dmg, this.owner, { destroy: !small }); return false; }
      return this.y < WORLD_H + 100;
    },
    draw(ctx) { const blink = this.fuse < 0.5 && Math.floor(this.fuse * 14) % 2 === 0; drawIcon(ctx, small ? 'cluster' : 'grenade', this.x, this.y, small ? 16 : 22, this.rot); if (blink) glow(ctx, this.x, this.y, 18, '#ff3030', 0.9); },
  });
}
defItem('grenade', {
  name: 'Grenade', rarity: 'C', uses: 3, cd: 0.4, desc: 'A bouncy frag grenade. Explodes 1.4 seconds after you throw it.', ai: { t: 'lob', range: 520, dy: 140 },
  use(p) {
    sfx('throw'); const v = aimVec(p), h = aimOrigin(p);
    const ang = aimOn(p) ? Math.atan2(v.y, v.x) : (p.facing > 0 ? -0.45 : Math.PI + 0.45);
    grenadeObj(p, h.x, h.y - 6, Math.cos(ang) * 700, Math.sin(ang) * 700, 1.4, 95, 18, false);
    return true;
  },
});

defItem('cluster', {
  name: 'Cluster Bomb', rarity: 'E', uses: 2, cd: 0.8, desc: 'Lob a bomb that bursts into 6 bomblets, carpeting the area in explosions.', ai: { t: 'lob', range: 600, dy: 160 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    const split = (x, y, o) => { sfx('pop'); for (let i = 0; i < 6; i++) grenadeObj(o, x, y - 6, rand(-380, 380), rand(-620, -300), rand(0.6, 1.1), 58, 9, true); };
    proj({
      x: h.x, y: h.y - 8, vx: p.facing * 560, vy: -480, grav: 1200, r: 10, owner: p, life: 2.5, hitPlats: true,
      onHit() { split(this.x, this.y, this.owner); },
      onTile() { this.dead = true; split(this.x, this.y, this.owner); },
      draw(ctx) { drawIcon(ctx, 'cluster', this.x, this.y, 26, this.age * 5); },
    });
    return true;
  },
});

defItem('sonic', {
  name: 'Sonic Blaster', rarity: 'R', uses: 3, cd: 0.5, desc: 'Blasts a soundwave that passes through walls and sends enemies FLYING.', ai: { t: 'shoot', range: 600, dy: 70 },
  use(p) {
    sfx('buzz'); sfx('whoosh'); const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 760, vy: 0, r: 22, owner: p, life: 0.8, pierce: true, hitTiles: false,
      onHit(e) { hurt(e, 5, this.owner, Math.sign(this.vx) * 1150, -420); },
      draw(ctx) {
        const a = Math.atan2(this.vy, this.vx), k = Math.min(1, this.life * 2);
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a);
        for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(150,220,255,${(0.8 - i * 0.22) * k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-i * 14, 0, 18 + this.age * 30 + i * 4, -0.9, 0.9); ctx.stroke(); }
        ctx.restore();
      },
    });
    return true;
  },
});

defItem('bouncy', {
  name: 'Bouncy Ball Launcher', rarity: 'C', uses: 3, cd: 0.45, desc: 'Fires 3 super bouncy balls that ricochet off every wall.', ai: { t: 'shoot', range: 600, dy: 80 },
  use(p) {
    sfx('pop'); const h = p.handPos();
    for (let i = 0; i < 3; i++) {
      const col = pick(['#ff4a6a', '#4ad8ff', '#ffe14a', '#7aff6a']);
      proj({
        x: h.x, y: h.y, vx: p.facing * rand(650, 850), vy: rand(-420, -120), grav: 900, r: 7, owner: p, life: 3.5, bounces: 0, col, hitPlats: true,
        onHit(e) { hurt(e, 5, this.owner, Math.sign(this.vx || 1) * 320, -240); sfx('pop'); },
        onTile(tx, ty, nx, ny) {
          if (++this.bounces > 6) { this.dead = true; return; }
          if (solidPx(nx, this.y)) this.vx = -this.vx * 0.95; else this.vy = -this.vy * 0.85;
          if (Math.abs(this.vy) < 120 && this.vy < 0) this.vy = -380;
        },
        draw(ctx) { ball(ctx, this.x, this.y, 7, '#ffffff', this.col); },
      });
    }
    return true;
  },
});

defItem('pie', {
  name: 'Cream Pie', rarity: 'C', uses: 2, cd: 0.5, desc: 'SPLAT! A pie to the face stuns and slows the enemy.', ai: { t: 'lob', range: 480, dy: 120 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    proj({
      x: h.x, y: h.y - 6, vx: p.facing * 620, vy: -320, grav: 1100, r: 10, owner: p, life: 2, hitPlats: true,
      onHit(e) { hurt(e, 3, this.owner, Math.sign(this.vx) * 200, -150); addEffect(e, 'stun', 1.2); addEffect(e, 'slow', 2); floatText(e.x, e.y - e.r - 24, 'SPLAT!', '#ffffff', 24); sfx('slip'); burst(e.x, e.y, 22, { speed: [80, 300], size: [3, 7], color: ['#ffffff', '#fff0d8', '#ffd2e8'], grav: 700 }); },
      onTile() { this.dead = true; burst(this.x, this.y, 14, { speed: [60, 220], size: [3, 6], color: ['#ffffff', '#fff0d8'], grav: 700 }); sfx('slip'); },
      draw(ctx) { drawIcon(ctx, 'pie', this.x, this.y, 26, Math.sin(this.age * 8) * 0.3); },
    });
    return true;
  },
});

defItem('gravhammer', {
  name: 'Gravity Hammer', rarity: 'E', cd: 1.1, desc: 'Infinite. An uppercut smash that launches the enemy straight into the sky.', ai: { t: 'melee', range: 90 },
  use(p) {
    p.swing = { t: 0, dur: 0.3, kind: 'hammer' }; sfx('whoosh');
    meleeHit(p, 95, 45, e => { hurt(e, 15, p, p.facing * 180, -1350, { melee: true }); sfx('bighit'); shake(10); P({ type: 'ring', x: e.x, y: e.y, size: 10, grow: 90, lw: 6, life: 0.35, color: '#c86bff', glow: true }); burst(e.x, e.y, 16, { type: 'star', speed: [100, 300], color: ['#c86bff', '#ffffff'], glow: true }); });
    burst(p.x + p.facing * 50, p.y + p.r, 10, { type: 'smoke', speed: [60, 200], angle: -Math.PI / 2, spread: 1.4, life: [0.3, 0.6], size: [5, 9], color: '#cccccc', shrink: false });
    return true;
  },
});

defItem('shockglove', {
  name: 'Shock Gauntlet', rarity: 'R', uses: 6, cd: 0.4, desc: 'An electrified punch that stuns for 0.7s.', ai: { t: 'melee', range: 80 },
  use(p) {
    p.swing = { t: 0, dur: 0.16, kind: 'punch' }; sfx('zap');
    const h = p.handPos();
    meleeHit(p, 85, 35, e => { hurt(e, 10, p, p.facing * 520, -260, { melee: true }); addEffect(e, 'stun', 0.7); const pts = boltPts(h.x, h.y, e.x, e.y, 6, 10); fxObj(0.18, function (ctx) { drawBolt(ctx, pts, this.t / this.t0); }); burst(e.x, e.y, 12, { type: 'spark', speed: [150, 400], color: ['#9ae8ff', '#ffffff'], glow: true }); });
    burst(h.x, h.y, 6, { type: 'spark', speed: [100, 300], color: '#9ae8ff', glow: true });
    return true;
  },
});

defItem('vines', {
  name: 'Thorn Vines', rarity: 'R', uses: 2, cd: 0.8, desc: 'Thorny vines burst from the ground in a line in front of you, launching anyone they catch.', ai: { t: 'shoot', range: 560, dy: 60 },
  use(p) {
    sfx('snap');
    addObj({
      owner: p, x: p.x, y: p.y + p.r, f: p.facing, step: 0, tick: 0, spikes: [], hits: [], layer: 1,
      update(dt) {
        this.tick -= dt; this.spikes = this.spikes.filter(s => (s.t -= dt) > 0);
        if (this.tick <= 0 && this.step < 14) {
          this.tick = 0.06; this.step++;
          const x = this.x + this.f * this.step * 40, gy = groundBelow(x, this.y - 40, 140);
          if (gy === null || solidPx(x, gy - 20)) { this.step = 99; return this.spikes.length > 0; }
          this.y = gy; this.spikes.push({ x, y: gy, t: 0.5 }); sfx('pop');
          burst(x, gy, 6, { type: 'square', speed: [60, 200], angle: -Math.PI / 2, spread: 1, size: [3, 5], color: ['#3aa83a', '#7a5a32'], grav: 800 });
          for (const e of foes(this.owner)) if (!this.hits.includes(e) && Math.abs(e.x - x) < 34 && e.y > gy - 80 && e.y < gy + 10) { this.hits.push(e); hurt(e, 10, this.owner, this.f * 200, -780); addEffect(e, 'bleed', 2, { src: this.owner }); }
        }
        return this.step < 14 || this.spikes.length > 0;
      },
      draw(ctx) {
        for (const s of this.spikes) {
          const k = Math.min(1, (0.5 - s.t) * 10) * Math.min(1, s.t * 5);
          ctx.fillStyle = '#2a8a3a'; ctx.strokeStyle = '#145a2a'; ctx.lineWidth = 2;
          for (const [dx, h] of [[-10, 34], [0, 50], [10, 30]]) { ctx.beginPath(); ctx.moveTo(s.x + dx - 7, s.y); ctx.lineTo(s.x + dx, s.y - h * k); ctx.lineTo(s.x + dx + 7, s.y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        }
      },
    });
    return true;
  },
});

defItem('lovebow', {
  name: 'Love Bow', rarity: 'R', uses: 4, cd: 0.4, desc: 'Heart arrows slow the enemy and heal YOU 6 HP on every hit.', ai: { t: 'shoot', range: 800, dy: 40 },
  use(p) {
    sfx('whip'); const h = p.handPos();
    proj({
      x: h.x, y: h.y, vx: p.facing * 1100, vy: -60, grav: 300, r: 7, owner: p, life: 1.5,
      onHit(e) { hurt(e, 7, this.owner, Math.sign(this.vx) * 260, -140); addEffect(e, 'slow', 2); const o = this.owner; if (!o.dead) { o.hp = Math.min(100, o.hp + 6); floatText(o.x, o.y - o.r - 20, '+6', '#ff7ab8', 18); } burst(this.x, this.y, 10, { type: 'star', speed: [80, 240], color: ['#ff7ab8', '#ffffff'], glow: true }); },
      onTile() { this.dead = true; burst(this.x, this.y, 6, { type: 'star', speed: [60, 160], color: '#ff7ab8', glow: true }); },
      trail() { if (Math.random() < 0.4) P({ type: 'icon', icon: 'heart', x: this.x, y: this.y, vx: 0, vy: -30, life: 0.5, size: 5, shrink: true }); },
      draw(ctx) { const a = Math.atan2(this.vy, this.vx); ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(a); ctx.strokeStyle = '#ffb0d0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(2, 0); ctx.stroke(); ctx.restore(); drawIcon(ctx, 'heart', this.x, this.y, 14); },
    });
    return true;
  },
});

defItem('sniper', {
  name: 'Sniper Rifle', rarity: 'E', uses: 2, cd: 1.2, desc: 'A laser-sighted rifle. One precise shot: 34 damage from across the whole map.', ai: { t: 'shoot', range: 1400, dy: 24 },
  use(p) {
    const { h, ex, ey, hit, v } = hitscan(p, 1700);
    sfx('shoot'); sfx('bighit'); shake(8);
    if (hit) {
      hurt(hit, 34, p, v.x * 900, -300 + v.y * 300); G.hitstop = 0.08;
      floatText(hit.x, hit.y - hit.r - 30, 'SNIPED!', '#ff5a5a', 28);
      burst(ex, ey, 16, { type: 'spark', speed: [150, 450], color: ['#ffffff', '#ffe08a'], glow: true });
    } else burst(ex, ey, 8, { type: 'spark', speed: [100, 300], color: '#ffe08a', glow: true });
    fxObj(0.3, function (ctx) { beam(ctx, h.x, h.y, ex, ey, '#ffe08a', 4 * this.t / this.t0 + 0.5); });
    muzzle(p, '#ffe08a', 36); p.vx -= v.x * 200;
    return true;
  },
});

defItem('firecracker', {
  name: 'Firecracker String', rarity: 'C', uses: 2, cd: 0.6, desc: 'Toss a string of firecrackers that go POP-POP-POP all over the place.', ai: { t: 'lob', range: 500, dy: 130 },
  use(p) {
    sfx('throw'); const h = p.handPos();
    const pops = (x, y, o) => addObj({
      x, y, owner: o, n: 7, t: 0.1, layer: 1,
      update(dt) {
        this.t -= dt;
        if (this.t <= 0) {
          this.t = rand(0.1, 0.2); this.n--;
          const px = this.x + rand(-60, 60), py = this.y - rand(0, 30);
          sfx('pop'); P({ type: 'flash', x: px, y: py, size: 50, life: 0.12, color: pick(RB), glow: true });
          burst(px, py, 8, { type: 'spark', speed: [100, 300], color: RB, glow: true });
          for (const e of foes(this.owner)) if (dist(e.x, e.y, px, py) < 50 + e.r) hurt(e, 4, this.owner, Math.sign(e.x - px || 1) * 300, -250);
        }
        return this.n > 0;
      },
      draw() { },
    });
    proj({
      x: h.x, y: h.y - 6, vx: p.facing * 560, vy: -360, grav: 1200, r: 8, owner: p, life: 2.5, hitPlats: true,
      onHit() { pops(this.x, this.y, this.owner); },
      onTile() { this.dead = true; pops(this.x, this.y, this.owner); },
      trail() { P({ type: 'spark', x: this.x, y: this.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.15, size: 2, color: '#ffdd55', glow: true }); },
      draw(ctx) { drawIcon(ctx, 'firecracker', this.x, this.y, 24, this.age * 6); },
    });
    return true;
  },
});

Object.assign(HOLD, {
  excalibur: { rot: -0.15, swing: Math.PI / 4, s: 1.25 }, thunder: { rot: 0.4, s: 1.2, swing: Math.PI / 2 + 0.55 }, dragonstaff: { rot: -0.3, s: 1.2 },
  galaxy: { s: 0.95 }, infinity: { dx: 6, s: 1.1, gun: 1 }, scythe: { rot: -0.2, s: 1.2 }, halo: { s: 0.8 }, phoenix: { rot: 0.3 },
  crossbow: { dx: 4, s: 1.1, gun: 1 }, nailgun: { dx: 6, gun: 1 }, spear: { rot: Math.PI / 4, s: 1.3, swing: Math.PI / 4 }, throwaxe: { rot: -0.2 },
  pan: { rot: -0.3, swing: Math.PI / 4 }, plasma: { dx: 8, s: 1.2, gun: 1 }, glacier: { rot: Math.PI / 4, s: 1.1 }, rocketfist: { s: 0.9, gun: 1 },
  acid: { dx: 6, s: 1.1, gun: 1 }, grenade: { s: 0.8 }, cluster: { s: 0.85 }, sonic: { dx: 6, s: 1.1, gun: 1 }, bouncy: { dx: 6, s: 1.1, gun: 1 },
  pie: { s: 0.85 }, gravhammer: { rot: 0.4, s: 1.2, swing: Math.PI / 2 + 0.55 }, shockglove: { s: 0.85 }, vines: { s: 0.9 }, lovebow: { s: 1.1, gun: 1 },
  sniper: { dx: 10, s: 1.4, gun: 1, sight: 1 }, firecracker: { s: 0.85 },
});
