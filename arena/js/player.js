'use strict';
// ============================================================
//  PLAYER: physics, effects, damage, rendering
// ============================================================
const EFFECTS = {
  stun: { icon: 'star', name: 'Stunned', bad: true, color: '#ffd84a' },
  slow: { icon: 'snowflake', name: 'Slowed', bad: true, color: '#8fd3ff' },
  burn: { icon: 'flame', name: 'Burning', bad: true, color: '#ff7a2a', dot: 4 },
  poison: { icon: 'poison', name: 'Poisoned', bad: true, color: '#8be04a', dot: 3 },
  bleed: { icon: 'drop', name: 'Bleeding', bad: true, color: '#e0304a', dot: 4 },
  frozen: { icon: 'icecube', name: 'Frozen', bad: true, color: '#9ee8ff' },
  bubble: { icon: 'bubblegun', name: 'Bubbled', bad: true, color: '#a8e6ff', onEnd(p, e) { sfx('pop'); burst(p.x, p.y, 14, { speed: [80, 220], color: ['#d8f6ff', '#a8e6ff'], size: [2, 4] }); hurt(p, 5, e.src, 0, -200, { melee: false }); } },
  timestop: { icon: 'timestop', name: 'Time Stop', bad: true, color: '#c9b6ff', onEnd(p) { p.vx += p.tsVx || 0; p.vy += p.tsVy || 0; p.tsVx = p.tsVy = 0; if (Math.abs(p.vx) + Math.abs(p.vy) > 200) p.knockT = 0.4; } },
  trapped: { icon: 'beartrap', name: 'Bear Trapped', bad: true, color: '#c0c0c0' },
  tiny: { icon: 'shrink', name: 'Tiny', bad: true, color: '#ff9de2' },
  gravflip: { icon: 'gravflip', name: 'Gravity Flip', bad: true, color: '#c86bff' },
  magnet: { icon: 'magnet', name: 'Magnetized', bad: true, color: '#ff4a4a' },
  bees: { icon: 'bees', name: 'Bee Swarm', bad: true, color: '#ffcc00', dot: 3 },
  slimed: { icon: 'slime', name: 'Slimed', bad: true, color: '#5fe05f' },
  shield: { icon: 'shield', name: 'Shield', color: '#4ad8ff' },
  speed: { icon: 'speed', name: 'Speed', color: '#7affd4' },
  invis: { icon: 'cloak', name: 'Invisible', color: '#d8d8ff' },
  giant: { icon: 'mushroom', name: 'Giant', color: '#ff5a5a' },
  lowgrav: { icon: 'feather', name: 'Feather Fall', color: '#ffffff' },
  rage: { icon: 'rage', name: 'Rage', color: '#ff3030' },
  regen: { icon: 'plus', name: 'Regen', color: '#4aff7a' },
  vamp: { icon: 'vampire', name: 'Lifesteal', color: '#ff2a55' },
  spikes: { icon: 'spikes', name: 'Spike Armor', color: '#6ccf4a' },
  mirror: { icon: 'mirror', name: 'Mirror', color: '#e0f4ff' },
  invuln: { icon: 'sparkle', name: 'Spawn Shield', color: '#fff27a' },
  dance: { icon: 'disco', name: 'Dancing', bad: true, color: '#ff9ad0' },
  chicken: { icon: 'chicken', name: 'Chicken', bad: true, color: '#ffffff' },
  phoenix: { icon: 'phoenix', name: 'Phoenix', color: '#ff8a2a' },
  divine: { icon: 'halo', name: 'Divine', color: '#fff27a' },
};
function hasEff(p, n) { return !!(p && p.effects && p.effects[n]); }
function addEffect(p, name, dur, data = {}) {
  if (!p || p.dead || G.net === 'client') return false;
  if (p.isMob) return mobEffect(p, name, dur);
  const def = EFFECTS[name];
  if (def.bad && (p.invuln > 0 || hasEff(p, 'shield') || hasEff(p, 'divine'))) {
    if (hasEff(p, 'shield')) { shieldPing(p); }
    return false;
  }
  if (name === 'giant') delete p.effects.tiny;
  if (name === 'tiny') delete p.effects.giant;
  const e = p.effects[name];
  if (e) { e.t = Math.max(e.t, dur); e.max = Math.max(e.max, dur); Object.assign(e, data); }
  else {
    p.effects[name] = { t: dur, max: dur, acc: 0, ...data };
    if (dur > 0.6) { floatText(p.x, p.y - p.r - 26, def.name, def.bad ? '#ff8a8a' : '#8affb0', 15, { vy: -60, life: 1.1 }); netEvent({ t: 'eff', i: p.i, n: name }); }
  }
  return true;
}
function removeEffect(p, name) { const e = p.effects[name]; if (!e) return; delete p.effects[name]; const d = EFFECTS[name]; if (d.onEnd) d.onEnd(p, e); }
function shieldPing(p) {
  sfx('shield');
  burst(p.x, p.y, 10, { type: 'spark', speed: [150, 350], life: [0.15, 0.35], color: ['#9af0ff', '#ffffff'], glow: true });
  P({ type: 'ring', x: p.x, y: p.y, size: p.r + 6, grow: 14, lw: 4, life: 0.25, color: '#7ae8ff', glow: true });
}

// ---------- damage ----------
function hitFx(t, amt, o = {}) {
  t.hitFlash = o.dot ? 0.05 : 0.13;
  const shown = amt < 1 ? (+amt).toFixed(1) : Math.round(amt);
  floatText(t.x + rand(-12, 12), t.y - t.r - 8, '' + shown, o.dot ? (o.color || '#ff9a6a') : (amt >= 15 ? '#ffdd44' : '#ffffff'), o.dot ? 14 : 18 + Math.min(20, amt * 0.7));
  if (!o.dot) {
    burst(t.x, t.y, 6 + Math.min(14, amt), { type: 'spark', speed: [150, 500], life: [0.15, 0.4], size: [2, 4], color: ['#ffffff', '#fff2a8', t.color], glow: true });
    burst(t.x, t.y, 4, { speed: [60, 200], life: [0.3, 0.6], size: [2, 5], color: t.color, grav: 600 });
    sfx(amt >= 15 ? 'bighit' : 'hit');
    shake(Math.min(16, 2 + amt * 0.45));
    if (amt >= 15) G.hitstop = Math.max(G.hitstop, 0.07);
    t.sqx = 1.3; t.sqy = 0.75;
  }
}
function hurt(t, amt, src, kx = 0, ky = 0, o = {}) {
  if (!t || t.dead || G.net === 'client') return false;
  if (t.isMob) return mobHurt(t, amt, src && src.stats ? src : null, kx, ky);
  if (t.invuln > 0 || hasEff(t, 'divine')) return false;
  if (hasEff(t, 'shield') && !o.dot) { shieldPing(t); t.vx += kx * 0.12; t.vy += ky * 0.12; return false; }
  if (src && src !== t && src.effects) {
    if (hasEff(src, 'rage')) amt *= 1.7;
    if (hasEff(src, 'giant')) amt *= 1.35;
    if (hasEff(src, 'tiny')) amt *= 0.6;
  }
  let kbm = 1 + (1 - t.hp / 100) * 0.9;
  if (hasEff(t, 'giant')) kbm *= 0.5;
  if (hasEff(t, 'tiny')) kbm *= 1.5;
  amt = Math.round(amt * 10) / 10;
  if (amt > 0) {
    t.hp -= amt;
    t.stats.taken += amt;
    hitFx(t, amt, o);
    netEvent({ t: 'hit', i: t.i, a: amt, d: o.dot ? 1 : 0, c: o.color });
    if (src && src !== t && src.stats) {
      src.stats.dmg += amt;
      if (hasEff(src, 'vamp')) {
        src.hp = Math.min(100, src.hp + amt * 0.5);
        for (let i = 0; i < 5; i++) P({ x: t.x, y: t.y, vx: (src.x - t.x) * rand(1.5, 2.5), vy: (src.y - t.y) * rand(1.5, 2.5) - 100, life: 0.5, size: 3, color: '#ff2a55', glow: true });
      }
    }
    if (src && src !== t) { t.lastHitBy = src; t.lastHitT = 5; }
    if (hasEff(t, 'spikes') && src && src !== t && o.melee && !src.dead) hurt(src, 7, t, Math.sign(src.x - t.x || 1) * 450, -250);
  }
  if (kx || ky) {
    if (hasEff(t, 'timestop')) { t.tsVx = (t.tsVx || 0) + kx * kbm; t.tsVy = (t.tsVy || 0) + ky * kbm; }
    else {
      t.vx = kx * kbm; t.vy = ky * kbm;
      t.knockT = Math.max(t.knockT, 0.12 + Math.hypot(kx, ky) * kbm / 3800);
      t.onGround = false;
    }
  }
  if (t.hp <= 0) { t.hp = 0; ko(t, src && src !== t ? src : t.lastHitBy, false); }
  return true;
}

function ko(p, killer, fell) {
  if (p.dead || G.net === 'client') return;
  p.dead = true; if (!G.ffa) p.lives--; p.respawnT = 2.0; p.stats.deaths++;
  // free-for-all: dying costs you everything you were carrying
  if (G.ffa && p.slots.some(Boolean)) { p.slots = [null, null, null, null, null]; p.sel = 0; floatText(p.x, p.y - 40, 'ALL ITEMS LOST!', '#ff8a8a', 20); }
  if (killer && killer !== p && killer.stats) killer.stats.kos++;
  koFx(p, fell);
  netEvent({ t: 'ko', i: p.i, x: Math.round(p.x), y: Math.round(p.y), fell: fell ? 1 : 0 });
  const who = p.name;
  let msg;
  if (killer && killer !== p) msg = fell ? `${killer.name} knocked ${who} out!` : `${killer.name} destroyed ${who}!`;
  else msg = fell ? `${who} fell into the void!` : `${who} was KO'd!`;
  G.feed.unshift({ text: msg, color: killer && killer !== p ? killer.color : '#ffffff', t: 4 });
  if (G.feed.length > 4) G.feed.pop();
  p.effects = {}; p.dash = null; p.grapple = null; p.slam = false; p.channel = 0; p.whip = null; p.swing = null;
}
function koFx(p, fell) {
  const bx = clamp(p.x, 10, WORLD_W - 10), by = clamp(p.y, -100, WORLD_H - 10);
  sfx('ko'); shake(22); G.hitstop = 0.12;
  // big blast
  const ang = fell ? Math.atan2(G.cam.y - by, G.cam.x - bx) : 0;
  burst(bx, by, 50, { type: 'spark', speed: [300, 1300], life: [0.4, 1.0], size: [3, 7], color: [p.color, '#ffffff', '#fff27a'], glow: true, angle: fell ? ang : undefined, spread: fell ? 0.7 : 0, drag: 2 });
  burst(bx, by, 30, { speed: [100, 700], life: [0.5, 1.2], size: [4, 10], color: [p.color, shade(p.color, 0.3)], glow: true, drag: 2.5 });
  P({ type: 'ring', x: bx, y: by, size: 10, grow: 260, lw: 14, life: 0.5, color: p.color, glow: true, important: true });
  P({ type: 'flash', x: bx, y: by, size: 380, life: 0.35, color: p.color, glow: true, important: true });
}

// ---------- player ----------
class Player {
  constructor(i, o) {
    this.i = i; this.name = o.name; this.color = o.color; this.ctrl = o.ctrl; this.isBot = !!o.bot; this.hat = o.hat || ''; this.pat = o.pat || '';
    this.lives = o.lives; this.maxLives = o.lives;
    this.slots = [null, null, null, null, null]; this.sel = 0; this.sel2 = -1;
    this.stats = { dmg: 0, taken: 0, kos: 0, deaths: 0, lucky: 0, used: 0 };
    this.effects = {};
    this.inp = {};
    this.spawn(true);
  }
  spawn(first) {
    let sp = world.map.spawns[this.i % 2];
    // arena: appear on the free spot farthest from everyone else
    if (G.ffa && world.spots.length) {
      let best = null, bd = -1;
      for (let k = 0; k < 14; k++) {
        const s = pick(world.spots), tx = Math.floor(s.x / TILE), ty = Math.floor(s.y / TILE);
        if (tileAt(tx, ty) || tileAt(tx, ty - 1)) continue;
        let d = 1e9; for (const o of G.players) if (o !== this && !o.dead) d = Math.min(d, dist(o.x, o.y, s.x, s.y));
        if (d > bd) { bd = d; best = [tx, ty + 1]; }
      }
      if (best) sp = best;
    }
    this.x = sp[0] * TILE + 16; this.y = sp[1] * TILE - 22 - (first ? 0 : 500);
    if (!first) {
      // find a safe spot above spawn
      this.y = Math.max(-60, sp[1] * TILE - 420);
    }
    this.vx = 0; this.vy = 0; this.hp = 100; this.hpLag = 100; this.dead = false;
    this.facing = this.i === 0 ? 1 : -1; this.onGround = false; this.jumpsUsed = 0; this.coyote = 0; this.jumpBuf = 0;
    this.knockT = 0; this.hitFlash = 0; this.invuln = first ? 0 : 2.2; this.dropT = 0;
    this.sqx = 1; this.sqy = 1; this.blinkT = rand(1, 4); this.blink = 0; this.lookX = this.facing; this.lookY = 0;
    this.punchCd = 0; this.swing = null; this.whip = null; this.dash = null; this.grapple = null; this.slam = false; this.channel = 0;
    this.effects = {}; this.lastHitBy = null; this.lastHitT = 0; this.jetSnd = 0; this.pendingGifts = 0; this.spin = 0; this.rs = 20;
    this.wasGround = false; this.jumping = false; this.selT = 0; this.hist = []; this.histT = 0; this.recoil = 0; this.portalCd = 0;
    if (!first) this.spawnFx();
  }
  spawnFx() {
    burst(this.x, this.y, 24, { type: 'star', speed: [60, 260], life: [0.5, 1], size: [3, 6], color: ['#ffffff', '#fff27a', this.color], glow: true });
    P({ type: 'ring', x: this.x, y: this.y, size: 6, grow: 80, lw: 6, life: 0.45, color: this.color, glow: true });
  }
  // guest-side animation only (no physics): the host's snapshots drive position and state
  animate(dt) {
    this.recoil = Math.max(0, (this.recoil || 0) - dt);
    this.hitFlash -= dt; this.selT -= dt;
    if (this.slotPop) for (let i = 0; i < 5; i++) this.slotPop[i] = Math.max(0, this.slotPop[i] - dt * 3);
    this.hpLag = this.hpLag > this.hp ? Math.max(this.hp, this.hpLag - dt * 40) : this.hp;
    this.rs = approach(this.rs, this.targetR(), dt * 40);
    if (this.dead) return;
    if (this.spin > 0) this.spin = Math.max(0, this.spin - dt * 3);
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 0.12; this.blinkT = rand(2, 5); } this.blink -= dt;
    const foe = this.enemy();
    let lx = this.facing, ly = 0;
    if (aimOn(this)) { lx = Math.cos(this.aimA); ly = Math.sin(this.aimA); }
    if (foe && !hasEff(foe, 'invis')) { const dx = foe.x - this.x, dy = foe.y - this.y, d = Math.hypot(dx, dy) || 1; if (Math.sign(dx) === this.facing || d < 200) { lx = dx / d; ly = dy / d; } }
    this.lookX = lerp(this.lookX, lx, 0.15); this.lookY = lerp(this.lookY, ly, 0.15);
    if (this.swing) { this.swing.t += dt; if (this.swing.t >= this.swing.dur) this.swing = null; }
    if (this.whip) { this.whip.t += dt; if (this.whip.t >= this.whip.dur) this.whip = null; }
    const it = this.item();
    if (it && it.def.id === 'jetpack' && !this.onGround && this.vy < -100 && Math.random() < 0.8) {
      const fx = this.x - this.facing * this.r * 0.7, fy = this.y + this.r * 0.4;
      P({ x: fx + rand(-3, 3), y: fy + 6, vx: rand(-40, 40), vy: rand(250, 420), life: rand(0.15, 0.3), size: rand(4, 7), color: pick(['#ffdd55', '#ff9a2a', '#ff5a1a']), glow: true });
    }
    if (this.dash && Math.random() < 0.7) P({ type: 'dot', x: this.x, y: this.y, size: this.r, color: this.color, life: 0.22, alpha: 0.35, shrink: false });
    this.effectParticles(dt);
  }
  get r() { return this.rs; }
  targetR() { let r = 20; if (hasEff(this, 'giant')) r *= 1.6; if (hasEff(this, 'tiny')) r *= 0.6; if (hasEff(this, 'chicken')) r *= 0.85; return r; }
  item() { return this.slots[this.sel]; }
  enemy() {
    let best = null, bd = 1e9;
    for (const o of G.players) { if (o === this || o.dead) continue; const d = dist(this.x, this.y, o.x, o.y); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  locked() { const e = this.effects; return !!(e.stun || e.frozen || e.bubble || e.timestop || e.trapped || e.dance); }
  maxJumps() { const it = this.item(); return (hasEff(this, 'lowgrav') ? 4 : 2) + (it && it.def.id === 'wings' ? 4 : 0); }
  freeSlot() { for (let i = 0; i < 5; i++) if (!this.slots[i]) return i; return -1; }
  give(def, silent, diamond) {
    const i = this.freeSlot(); if (i < 0) return false;
    this.slots[i] = newInst(def);
    if (diamond) makeDiamond(this.slots[i]);
    this.slotPop = this.slotPop || [0, 0, 0, 0, 0]; this.slotPop[i] = 1;
    if (!silent) toast(this, def.id, def.name, RARITY[def.rarity].color);
    return true;
  }
  // the 2nd hand holds another item: keep it pointing at a real item that isn't in the main hand
  fixOff() {
    if (this.sel2 >= 0 && this.sel2 !== this.sel && this.slots[this.sel2]) return;
    this.sel2 = -1;
    for (let k = 1; k < 5; k++) { const j = (this.sel + k) % 5; if (this.slots[j]) { this.sel2 = j; return; } }
  }
  cycleOff() {
    const cand = [1, 2, 3, 4].map(k => (Math.max(this.sel2, this.sel) + k) % 5).filter(j => j !== this.sel && this.slots[j]);
    if (cand.length) { this.sel2 = cand[0]; sfx('select'); }
  }
  setOff(k) {
    if (k === this.sel) { if (this.sel2 >= 0) { const s = this.sel; this.sel = this.sel2; this.sel2 = s; sfx('select'); } return; }
    if (this.slots[k]) { this.sel2 = k; sfx('select'); }
  }
  // use the 2nd-hand item (fists if the 2nd hand is empty)
  useOff(alt) {
    this.fixOff();
    if (this.sel2 < 0) { if (!hasEff(this, 'chicken')) this.punch(); return; }
    const main = this.sel; this.sel = this.sel2; this.offUse = true;
    try { this.useItem(alt); } finally { this.sel = main; this.offUse = false; this.fixOff(); }
  }
  removeSlot(i) {
    const inst = this.slots[i]; if (!inst) return;
    this.slots[i] = null;
    const h = this.handPos();
    burst(h.x, h.y, 10, { type: 'square', speed: [60, 200], life: [0.3, 0.6], size: [2, 4], color: ['#ffffff', '#cccccc', RARITY[inst.def.rarity].color], grav: 500 });
  }
  handPos() { return { x: this.x + this.facing * (this.r + 6), y: this.y + 4 }; }
  cycle(d) { this.sel = (this.sel + d + 5) % 5; this.selT = 0.25; sfx('select'); }

  useItem(alt) {
    const inst = this.item();
    if (hasEff(this, 'chicken')) { if (this.punchCd <= 0) { this.punchCd = 0.4; floatText(this.x, this.y - this.r - 24, 'Bawk!', '#ffffff', 16); sfx('pop'); } return; }
    if (!inst) { this.punch(); return; }
    const def = inst.def;
    if (alt && def.alt) return this.useSpecial(inst);
    if (inst.cd > 0) return;
    if (!def.use) { if (def.hint) floatText(this.x, this.y - this.r - 30, def.hint, '#ffffff', 14); return; }
    if (aimOn(this)) { const c = Math.cos(this.aimA); if (Math.abs(c) > 0.02) this.facing = c > 0 ? 1 : -1; AIM = { p: this, a: this.aimA }; }
    const pre = { t: 'use', i: this.i, id: def.id, x: Math.round(this.x), y: Math.round(this.y), f: this.facing, vx: Math.round(this.vx), vy: Math.round(this.vy), en: inst.data.energy, a: aimOn(this) ? Math.round(this.aimA * 100) / 100 : null };
    let ok;
    try { ok = def.use(this, inst); } finally { AIM = null; }
    if (ok) {
      netEvent(pre);
      this.stats.used++;
      inst.cd = def.cd * (inst.diamond && inst.uses === Infinity ? 0.65 : 1);
      if (HOLD[def.id] && HOLD[def.id].gun) this.recoil = 0.16;
      if (inst.uses !== Infinity) {
        inst.uses--;
        if (inst.uses <= 0) { const idx = this.slots.indexOf(inst); if (idx >= 0) this.removeSlot(idx); }
      }
    } else {
      inst.cd = 0.15;
    }
  }
  // SPECIAL move of a strong item: its own cooldown, and it costs 2 uses on items with limited uses
  useSpecial(inst) {
    const def = inst.def, sp = def.alt;
    if ((inst.altCd || 0) > 0) { if ((this.spMsgT || 0) <= 0) { this.spMsgT = 0.5; floatText(this.x, this.y - this.r - 30, sp.name + ': ' + inst.altCd.toFixed(1) + 's', '#bbbbbb', 13); sfx('empty'); } return; }
    if (aimOn(this)) { const c = Math.cos(this.aimA); if (Math.abs(c) > 0.02) this.facing = c > 0 ? 1 : -1; AIM = { p: this, a: this.aimA, tgt: aimTarget(this) }; }
    const pre = { t: 'use', al: 1, i: this.i, id: def.id, x: Math.round(this.x), y: Math.round(this.y), f: this.facing, vx: Math.round(this.vx), vy: Math.round(this.vy), a: aimOn(this) ? Math.round(this.aimA * 100) / 100 : null };
    let ok;
    const dash0 = this.dash, aimA = aimOn(this) ? this.aimA : null;
    try { ok = sp.use(this, inst); } finally { AIM = null; }
    if (ok) {
      netEvent(pre); this.stats.used++;
      inst.altCd = sp.cd; inst.cd = Math.max(inst.cd, 0.25);
      // aimed dash specials fly along the aim, not only sideways
      if (this.dash && this.dash !== dash0 && aimA !== null && this.dash.ang === undefined) this.dash.ang = aimA;
      if (inst.uses !== Infinity) {
        inst.uses -= Math.min(2, inst.uses);
        if (inst.uses <= 0) { const idx = this.slots.indexOf(inst); if (idx >= 0) this.removeSlot(idx); }
      }
      floatText(this.x, this.y - this.r - 34, '★ ' + sp.name.toUpperCase() + '!', '#ffd24a', 20);
      P({ type: 'ring', x: this.x, y: this.y, size: this.r, grow: 60, lw: 5, life: 0.35, color: '#ffd24a', glow: true });
    } else inst.altCd = 0.3;
  }
  punch() {
    if (this.punchCd > 0) return;
    this.punchCd = 0.32; this.swing = { t: 0, dur: 0.16, kind: 'punch' };
    sfx('whoosh');
    netEvent({ t: 'punch', i: this.i, f: this.facing });
    meleeHit(this, 50, 30, e => { hurt(e, 5, this, this.facing * 420, -240, { melee: true }); burst(e.x - this.facing * e.r, e.y, 6, { type: 'star', speed: [80, 200], life: [0.2, 0.4], size: [3, 5], color: '#ffffff', glow: true }); });
  }

  update(dt) {
    if (this.dead) {
      this.respawnT -= dt;
      if (this.respawnT <= 0 && this.lives > 0) this.spawn(false);
      return;
    }
    const inp = this.inp;
    this.aimA = inp && inp.aim !== undefined && inp.aim !== null && (!this.isBot || inp.botAim) ? inp.aim : null;
    // timers
    this.punchCd -= dt; this.hitFlash -= dt; this.invuln -= dt; this.dropT -= dt; this.knockT -= dt; this.lastHitT -= dt; this.selT -= dt; this.portalCd -= dt; this.recoil = Math.max(0, this.recoil - dt);
    this.histT -= dt; if (this.histT <= 0) { this.histT = 0.1; this.hist.push({ x: this.x, y: this.y, hp: this.hp }); if (this.hist.length > 30) this.hist.shift(); }
    if (this.lastHitT <= 0) this.lastHitBy = null;
    for (const s of this.slots) if (s) { if (s.cd > 0) s.cd -= dt; if (s.altCd > 0) s.altCd -= dt; }
    if (this.slotPop) for (let i = 0; i < 5; i++) this.slotPop[i] = Math.max(0, this.slotPop[i] - dt * 3);
    this.hpLag = this.hpLag > this.hp ? Math.max(this.hp, this.hpLag - dt * 40) : this.hp;
    this.rs = approach(this.rs, this.targetR(), dt * 40);

    this.tickEffects(dt);
    if (this.dead) return;
    const locked = this.locked();
    const e = this.effects;

    // slot selection
    if (!locked) {
      if (inp.offNext) this.cycleOff();
      if (inp.offSlot >= 0) this.setOff(inp.offSlot);
      if (inp.drop && this.item()) { const it = this.item(); this.removeSlot(this.sel); floatText(this.x, this.y - this.r - 30, 'Dropped ' + it.def.name, '#bbbbbb', 13, { vy: -50 }); sfx('throw'); }
      if (inp.prev) this.cycle(-1);
      if (inp.next) this.cycle(1);
      if (inp.slot >= 0 && inp.slot !== this.sel) { this.sel = inp.slot; this.selT = 0.25; sfx('select'); }
    }

    // passive item behaviour (charger energy)
    for (const s of this.slots) {
      if (s && s.def.id === 'charger') {
        const still = this.onGround && Math.abs(this.vx) < 20 && !locked;
        if (still && s.data.energy < 100) {
          s.data.energy = Math.min(100, s.data.energy + dt * 32);
          if (s === this.item() && Math.random() < dt * 25) {
            const a = rand(TAU);
            P({ type: 'spark', x: this.x + Math.cos(a) * (this.r + 14), y: this.y + Math.sin(a) * (this.r + 14), vx: -Math.cos(a) * 160, vy: -Math.sin(a) * 160, life: 0.15, size: 2, color: '#7af0ff', glow: true });
          }
        }
      }
    }

    const it = this.item();
    const jet = it && it.def.id === 'jetpack';
    if (jet && this.onGround) it.data.fuel = Math.min(1, it.data.fuel + dt * 0.7);

    // gifts from dice
    if (this.pendingGifts > 0 && this.freeSlot() >= 0) { this.pendingGifts--; this.give(randomItem()); }
    else if (this.pendingGifts > 0 && this.freeSlot() < 0) this.pendingGifts = 0;

    // ---- special movement states ----
    if (this.channel > 0) {
      this.channel -= dt;
      this.vx *= 0.8; this.vy = Math.min(this.vy, 60) * 0.85;
      this.moveCollide(dt);
      this.checkBounds();
      return;
    }
    if (this.dash) {
      const d = this.dash;
      d.t -= dt;
      if (d.ang !== undefined) { this.vx = Math.cos(d.ang) * d.speed; this.vy = Math.sin(d.ang) * d.speed; }
      else { this.vx = this.facing * d.speed; this.vy = d.grav ? this.vy + GRAV * dt : 0; }
      if (Math.random() < 0.7) P({ type: 'dot', x: this.x, y: this.y, size: this.r, color: this.color, life: 0.22, alpha: 0.35, shrink: false });
      if (d.kind === 'cannon') { P({ x: this.x - this.facing * this.r, y: this.y + rand(-8, 8), vx: -this.facing * 200, vy: rand(-40, 40), life: 0.3, size: rand(4, 7), color: pick(['#ffdd55', '#ff8a2a']), glow: true }); P({ type: 'smoke', x: this.x, y: this.y, vx: 0, vy: -20, life: 0.6, size: 7, color: '#999999', shrink: false }); }
      if (d.kind === 'charger') P({ type: 'spark', x: this.x + rand(-10, 10), y: this.y + rand(-this.r, this.r), vx: -this.facing * 600, vy: rand(-40, 40), life: 0.2, size: 3, color: '#7af0ff', glow: true });
      for (const o of G.players) {
        if (o === this || o.dead || d.hits.includes(o)) continue;
        if (dist(this.x, this.y, o.x, o.y) < this.r + o.r + 4) {
          d.hits.push(o);
          hurt(o, d.dmg, this, this.facing * d.kb, -420, { melee: true }); if (d.onHit) d.onHit(o);
          burst(o.x, o.y, 16, { type: 'spark', speed: [200, 600], color: d.kind === 'charger' ? ['#7af0ff', '#ffffff'] : ['#ffffff', '#ffe08a'], glow: true });
        }
      }
      for (const m of G.mobs) {
        if (m.dead || d.hits.includes(m) || !mobHostileTo(m, this)) continue;
        if (dist(this.x, this.y, m.x, m.y) < this.r + m.r + 4) { d.hits.push(m); mobHurt(m, d.dmg, this, this.facing * d.kb, -420); }
      }
      const bx = this.vx;
      this.moveCollide(dt);
      if (this.vx === 0 && bx !== 0) d.t = 0; // hit wall
      if (d.t <= 0) { this.dash = null; this.vx *= 0.35; }
      this.checkBounds();
      return;
    }
    if (this.grapple) {
      const g = this.grapple;
      g.t -= dt;
      const dx = g.x - this.x, dy = g.y - this.y, d = Math.hypot(dx, dy);
      if (d < 28 || g.t <= 0 || inp.jumpP || locked) {
        this.grapple = null; this.vy = Math.min(this.vy, -380); this.jumpsUsed = 1;
      } else {
        this.vx = dx / d * 1150; this.vy = dy / d * 1150;
        const bx = this.vx, by = this.vy;
        this.moveCollide(dt);
        if ((this.vx === 0 && Math.abs(bx) > 100) && (this.vy === 0 && Math.abs(by) > 100)) this.grapple = null;
        this.checkBounds();
        return;
      }
    }

    // ---- horizontal movement ----
    let move = locked ? 0 : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let mult = 1;
    if (e.chicken) mult *= 0.75; if (e.slow) mult *= 0.5; if (e.speed) mult *= 1.6; if (e.slimed) mult *= 0.42; if (e.tiny) mult *= 1.12; if (e.giant) mult *= 0.92;
    const maxS = 330 * mult;
    let accel = (this.onGround ? 2900 : 1800) * Math.max(0.6, mult);
    if (this.knockT > 0) accel *= 0.22;
    if (move) {
      if (Math.abs(this.vx) <= maxS || Math.sign(this.vx) !== move) this.vx = approach(this.vx, move * maxS, accel * dt);
      this.facing = move;
    } else if (this.onGround && this.knockT <= 0) this.vx = approach(this.vx, 0, 2700 * dt);
    else this.vx = approach(this.vx, 0, 280 * dt);
    if (Math.abs(this.vx) > maxS && this.knockT <= 0) this.vx = approach(this.vx, Math.sign(this.vx) * maxS, (this.onGround ? 2600 : 700) * dt);

    // aiming turns you toward the aim
    if (aimOn(this) && !locked && !this.dash) { const c = Math.cos(this.aimA); if (Math.abs(c) > 0.05) this.facing = c > 0 ? 1 : -1; }
    // ---- jumping ----
    if (this.onGround) { this.coyote = 0.1; this.jumpsUsed = 0; } else this.coyote -= dt;
    if (inp.jumpP) this.jumpBuf = 0.13; else this.jumpBuf -= dt;
    const jumpMul = (e.slimed ? 0.65 : e.lowgrav ? 0.9 : 1) * (e.chicken ? 0.85 : 1);
    if (this.jumpBuf > 0 && !locked) {
      if (this.onGround || this.coyote > 0) {
        this.vy = -720 * jumpMul; this.jumpsUsed = 1; this.coyote = 0; this.jumpBuf = 0; this.onGround = false; this.jumping = true;
        this.sqx = 0.7; this.sqy = 1.35; sfx('jump'); netEvent({ t: 'jump', i: this.i, d: 0 });
        burst(this.x, this.y + this.r, 6, { type: 'smoke', speed: [30, 90], angle: -Math.PI / 2, spread: 1.4, life: [0.3, 0.5], size: [5, 8], color: '#e8e8e8', shrink: false });
        if (e.gravflip) this.vy = 600;
      } else if (!jet && this.jumpsUsed < this.maxJumps()) {
        this.vy = -640 * jumpMul; this.jumpsUsed = Math.max(2, this.jumpsUsed + 1); this.jumpBuf = 0; this.jumping = true;
        if (e.gravflip) this.vy = 560;
        this.sqx = 0.75; this.sqy = 1.3; this.spin = 1; sfx('djump'); netEvent({ t: 'jump', i: this.i, d: 1 });
        P({ type: 'ring', x: this.x, y: this.y + this.r, size: 6, grow: 30, lw: 4, life: 0.3, color: '#ffffff' });
        burst(this.x, this.y + this.r, 8, { speed: [60, 160], angle: Math.PI / 2, spread: 1, life: [0.2, 0.4], size: [2, 4], color: ['#ffffff', this.color] });
      }
    }
    if (this.jumping && !inp.jump && this.vy < -260 && !e.gravflip) { this.vy = -260; this.jumping = false; }
    if (this.vy >= 0) this.jumping = false;

    // jetpack thrust
    if (jet && inp.jump && !this.onGround && !locked && it.data.fuel > 0 && this.vy > -420) {
      it.data.fuel -= dt / 2.4;
      this.vy = approach(this.vy, -430, 4200 * dt);
      this.jumping = false;
      const fx = this.x - this.facing * this.r * 0.7, fy = this.y + this.r * 0.4;
      P({ x: fx + rand(-3, 3), y: fy + 6, vx: rand(-40, 40), vy: rand(250, 420), life: rand(0.15, 0.3), size: rand(4, 7), color: pick(['#ffdd55', '#ff9a2a', '#ff5a1a']), glow: true });
      if (Math.random() < 0.4) P({ type: 'smoke', x: fx, y: fy + 14, vx: rand(-30, 30), vy: rand(100, 200), life: 0.6, size: 6, color: '#9a9aa8', shrink: false });
      this.jetSnd -= dt; if (this.jetSnd <= 0) { this.jetSnd = 0.08; sfx('jet'); }
    }

    // drop through planks
    if (inp.down && this.onGround && !locked && this.standingOnPlank()) { this.dropT = 0.25; this.onGround = false; this.y += 2; }

    // ---- gravity ----
    let g = GRAV;
    if (e.lowgrav) g *= 0.42;
    if (e.gravflip) { g *= -0.75; if (this.vy < -430) this.vy = -430; }
    if (e.phoenix) { g *= 0.3; if (inp.jump && !locked) { this.vy = approach(this.vy, -480, 3800 * dt); this.jumping = false; } }
    if (inp.down && !this.onGround && !e.lowgrav && !e.gravflip) g *= 1.5;
    if (e.bubble) { this.vy = approach(this.vy, -100, 1500 * dt); this.vx *= 0.94; }
    else if (e.timestop) { this.vx = 0; this.vy = 0; }
    else this.vy += g * dt;
    if (it && it.def.id === 'wings' && inp.jump && !locked && this.vy > 140 && !e.gravflip) { this.vy = approach(this.vy, 140, 3000 * dt); if (Math.random() < 0.2) P({ type: 'dot', x: this.x + rand(-20, 20), y: this.y, vx: 0, vy: 40, life: 0.4, size: 3, color: '#ffffff', alpha: 0.6 }); }
    const term = inp.down ? 1500 : 1250;
    this.vy = clamp(this.vy, -1800, term);
    if (e.trapped) { this.x = e.trapped.x; this.vx = 0; if (this.vy < 0) this.vy = 0; }
    if (e.frozen) this.vx *= 0.96;

    // ---- use item ----
    this.spMsgT = (this.spMsgT || 0) - dt;
    this.fixOff();
    if (inp.altP && !locked) this.useItem(true);
    else if (inp.useP && !locked) this.useItem(!!inp.down);
    // the 2nd hand works on its own button, also at the same time as the main hand
    if (inp.offP && !locked) this.useOff(!!inp.down);

    // ---- physics ----
    const impactVy = this.vy;
    this.moveCollide(dt);
    if (this.onGround && !this.wasGround) {
      const imp = Math.abs(impactVy);
      if (imp > 300) {
        this.sqx = 1 + Math.min(0.45, imp / 2200); this.sqy = 1 - Math.min(0.35, imp / 2800);
        burst(this.x, this.y + this.r, Math.min(12, imp / 90), { type: 'smoke', speed: [40, 140], angle: -Math.PI / 2, spread: 1.5, life: [0.25, 0.5], size: [4, 8], color: '#dddddd', shrink: false });
        if (imp > 500) sfx('land');
      }
      if (this.slam) this.slamLand();
      const pit = this.item();
      if (pit && pit.def.id === 'pogo' && !locked && !inp.down) { this.vy = -920 * jumpMul; this.onGround = false; this.jumpsUsed = 1; this.sqx = 1.35; this.sqy = 0.7; sfx('spring'); }
    }
    const pogo = this.item();
    if (pogo && pogo.def.id === 'pogo' && !locked) {
      if (this.onGround && !inp.down) { this.vy = -920 * jumpMul; this.onGround = false; this.jumpsUsed = 1; this.sqx = 1.35; this.sqy = 0.7; sfx('spring'); }
      if (this.vy > 150) for (const o of G.players) {
        if (o === this || o.dead) continue;
        if (Math.abs(o.x - this.x) < o.r + 8 && this.y < o.y && o.y - this.y < this.r + o.r + 10) {
          hurt(o, 14, this, this.facing * 250, 380, { melee: true }); this.vy = -1050; sfx('bonk');
          floatText(o.x, o.y - o.r - 24, 'STOMP!', '#ffe14a', 24);
          burst(o.x, o.y - o.r, 10, { type: 'star', speed: [80, 240], color: '#ffe080', glow: true });
        }
      }
    }
    // phoenix: burning aura
    if (e.phoenix) {
      P({ x: this.x + rand(-this.r, this.r), y: this.y + rand(-this.r, this.r), vx: rand(-40, 40), vy: rand(-160, -60), life: rand(0.3, 0.6), size: rand(4, 8), color: pick(['#fff07a', '#ffb02a', '#ff6a1a']), glow: true });
      this.phxT = (this.phxT || 0) - dt;
      if (this.phxT <= 0) { this.phxT = 0.3; for (const o of G.players) if (o !== this && !o.dead && dist(o.x, o.y, this.x, this.y) < o.r + this.r + 30) { hurt(o, 5, this, Math.sign(o.x - this.x || 1) * 420, -300); addEffect(o, 'burn', 2, { src: this }); } }
    }
    this.wasGround = this.onGround;

    // animation
    this.sqx = lerp(this.sqx, 1, 1 - Math.exp(-14 * dt)); this.sqy = lerp(this.sqy, 1, 1 - Math.exp(-14 * dt));
    if (this.spin > 0) this.spin = Math.max(0, this.spin - dt * 3);
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 0.12; this.blinkT = rand(2, 5); } this.blink -= dt;
    const foe = this.enemy();
    let lx = this.facing, ly = 0;
    if (foe && !hasEff(foe, 'invis')) { const dx = foe.x - this.x, dy = foe.y - this.y, d = Math.hypot(dx, dy) || 1; if (Math.sign(dx) === this.facing || d < 200) { lx = dx / d; ly = dy / d; } }
    this.lookX = lerp(this.lookX, lx, 0.15); this.lookY = lerp(this.lookY, ly, 0.15);
    if (this.swing) { this.swing.t += dt; if (this.swing.t >= this.swing.dur) this.swing = null; }
    if (this.whip) { this.whip.t += dt; if (this.whip.t >= this.whip.dur) this.whip = null; }

    // effect particles
    this.effectParticles(dt);
    this.checkBounds();
  }
  standingOnPlank() {
    const hw = this.r * 0.85, ty = Math.floor((this.y + hw + 2) / TILE);
    const l = Math.floor((this.x - hw) / TILE), r = Math.floor((this.x + hw) / TILE);
    let plank = false;
    for (let tx = l; tx <= r; tx++) { const t = tileAt(tx, ty); if (isSolidT(t)) return false; if (t === T.PLANK) plank = true; }
    return plank;
  }
  moveCollide(dt) {
    const hw = this.r * 0.85;
    const flip = hasEff(this, 'gravflip');
    // X axis
    this.x += this.vx * dt;
    let t = Math.floor((this.y - hw) / TILE), b = Math.floor((this.y + hw - 0.01) / TILE);
    let l = Math.floor((this.x - hw) / TILE), r = Math.floor((this.x + hw - 0.01) / TILE);
    let hitX = false;
    for (let ty = t; ty <= b && !hitX; ty++) for (let tx = l; tx <= r; tx++) {
      if (!solidAt(tx, ty)) continue;
      if (this.vx > 0) this.x = tx * TILE - hw;
      else if (this.vx < 0) this.x = (tx + 1) * TILE + hw;
      else continue;
      hitX = true; break;
    }
    if (hitX) {
      if (this.knockT > 0 && Math.abs(this.vx) > 550) {
        this.vx *= -0.45; this.sqx = 0.7; this.sqy = 1.25;
        burst(this.x - Math.sign(this.vx) * this.r, this.y, 8, { type: 'smoke', speed: [40, 120], life: [0.3, 0.5], size: [4, 8], color: '#dddddd', shrink: false });
      } else this.vx = 0;
    }
    // Y axis
    const prevBottom = this.y + hw, prevTop = this.y - hw;
    this.y += this.vy * dt;
    this.onGround = false;
    l = Math.floor((this.x - hw) / TILE); r = Math.floor((this.x + hw - 0.01) / TILE);
    if (this.vy >= 0) {
      const ty0 = Math.floor(prevBottom / TILE), ty1 = Math.floor((this.y + hw) / TILE);
      outer: for (let ty = ty0; ty <= ty1; ty++) for (let tx = l; tx <= r; tx++) {
        const k = tileAt(tx, ty);
        const top = ty * TILE;
        if (isSolidT(k) || (k === T.PLANK && this.dropT <= 0 && prevBottom <= top + 1)) {
          this.y = top - hw;
          if (this.knockT > 0 && this.vy > 750) { this.vy *= -0.4; this.sqx = 1.35; this.sqy = 0.7; }
          else { this.vy = 0; if (!flip) this.onGround = true; }
          break outer;
        }
      }
    } else {
      const ty0 = Math.floor(prevTop / TILE), ty1 = Math.floor((this.y - hw) / TILE);
      outer2: for (let ty = ty0; ty >= ty1; ty--) for (let tx = l; tx <= r; tx++) {
        if (!solidAt(tx, ty)) continue;
        const bot = (ty + 1) * TILE;
        if (bot > prevTop + 1) continue;
        this.y = bot + hw; this.vy = 0;
        if (flip) this.onGround = true;
        break outer2;
      }
    }
    // unstuck (e.g. after growing)
    if (solidPx(this.x, this.y)) {
      for (let k = 1; k <= 6; k++) { if (!solidPx(this.x, this.y - k * 8)) { this.y -= k * 8; break; } }
    }
  }
  checkBounds() {
    if (this.y > WORLD_H + 160 || this.x < -260 || this.x > WORLD_W + 260 || this.y < -700) ko(this, this.lastHitBy, true);
  }
  slamLand() {
    this.slam = false;
    sfx('boom'); shake(14);
    const x = this.x, y = this.y + this.r;
    P({ type: 'ring', x, y, size: 10, grow: 150, lw: 10, life: 0.4, color: '#ffe8a8', glow: true });
    burst(x, y, 24, { type: 'smoke', speed: [100, 400], angle: -Math.PI / 2, spread: 1.6, life: [0.4, 0.8], size: [6, 12], color: '#cfc6b8', shrink: false, drag: 3 });
    burst(x, y, 16, { type: 'square', speed: [200, 500], angle: -Math.PI / 2, spread: 1.0, life: [0.5, 1], size: [3, 7], color: TILE_COLORS(T.STONE), grav: 1400 });
    const tx = Math.floor(x / TILE), ty = Math.floor((y + 4) / TILE);
    for (let dx = -1; dx <= 1; dx++) breakTile(tx + dx, ty);
    for (const o of G.players) {
      if (o === this || o.dead) continue;
      const d = dist(x, y, o.x, o.y);
      if (d < 170 + o.r) hurt(o, 16, this, Math.sign(o.x - x || 1) * 600, -650, { melee: true });
    }
  }
  tickEffects(dt) {
    for (const n in this.effects) {
      const e = this.effects[n]; const def = EFFECTS[n];
      e.t -= dt;
      if (def.dot) {
        e.acc += dt;
        while (e.acc >= 0.5) { e.acc -= 0.5; hurt(this, def.dot * 0.5, e.src, 0, 0, { dot: true, color: def.color }); if (this.dead) return; }
      }
      if (n === 'regen') this.hp = Math.min(100, this.hp + dt * 5);
      if (n === 'magnet' && e.src && !e.src.dead) {
        const dx = e.src.x - this.x, dy = e.src.y - this.y, d = Math.hypot(dx, dy) || 1;
        if (d > 50) { this.vx += dx / d * 3200 * dt; this.vy += dy / d * 3200 * dt - GRAV * 0.6 * dt; this.vx = clamp(this.vx, -700, 700); this.knockT = 0.1; }
        if (Math.random() < dt * 30) P({ type: 'spark', x: this.x + rand(-20, 20), y: this.y + rand(-20, 20), vx: dx / d * 300, vy: dy / d * 300, life: 0.2, size: 2, color: pick(['#ff4a4a', '#4a8aff']), glow: true });
      }
      if (e.t <= 0) { delete this.effects[n]; if (def.onEnd) def.onEnd(this, e); if (this.dead) return; }
    }
  }
  effectParticles(dt) {
    const e = this.effects, x = this.x, y = this.y, r = this.r;
    const ch = k => Math.random() < dt * k;
    if (e.burn && ch(30)) P({ x: x + rand(-r, r), y: y + rand(-r * 0.5, r), vx: rand(-20, 20), vy: rand(-160, -60), life: rand(0.3, 0.6), size: rand(3, 6), color: pick(['#ffdd55', '#ff8a2a', '#ff4a1a']), glow: true });
    if (e.poison && ch(10)) P({ x: x + rand(-r, r), y: y + rand(-r, r), vx: 0, vy: -50, life: 0.7, size: rand(2, 4), color: '#8be04a', glow: true });
    if (e.bleed && ch(10)) P({ x: x + rand(-r, r) * 0.6, y: y + r * 0.3, vx: rand(-30, 30), vy: rand(-40, 0), grav: 900, life: 0.6, size: rand(2, 3.5), color: '#c81a2a' });
    if (e.slow && ch(8)) P({ type: 'star', x: x + rand(-r, r), y: y - r, vx: 0, vy: 40, life: 0.8, size: 3, color: '#dff6ff', glow: true });
    if (e.regen && ch(6)) floatText(x + rand(-r, r), y - r * 0.5, '+', '#4aff7a', 16, { vy: -60, life: 0.7 });
    if (e.rage && ch(20)) P({ x: x + rand(-r, r), y: y + r * 0.6, vx: 0, vy: rand(-180, -80), life: 0.4, size: rand(3, 6), color: '#ff2a2a', glow: true });
    if (e.speed && ch(40)) P({ type: 'dot', x, y, size: r, color: this.color, life: 0.18, alpha: 0.25, shrink: false });
    if (e.dance && ch(6)) P({ type: 'text', text: pick(['♪', '♫']), x: x + rand(-r, r), y: y - r, vx: rand(-30, 30), vy: -70, life: 0.9, size: 18, color: pick(['#ff9ad0', '#9ae8ff', '#fff27a']), grav: 0, shrink: false });
    if (e.chicken && ch(3)) P({ type: 'square', x, y, vx: rand(-60, 60), vy: rand(-60, 0), life: 0.8, size: 4, color: '#ffffff', grav: 300, vr: 6 });
    if (e.lowgrav && ch(4)) P({ type: 'icon', icon: 'feather', x: x + rand(-r, r), y: y + rand(-r, r), vx: rand(-20, 20), vy: 30, life: 1.2, size: 12, shrink: false });
    if (e.slimed && ch(10)) P({ x: x + rand(-r, r), y: y + r * 0.6, vx: 0, vy: 30, grav: 400, life: 0.6, size: rand(2, 4), color: '#5fe05f' });
    if (e.vamp && ch(6)) P({ x: x + rand(-r, r), y: y + rand(-r, r), vx: 0, vy: -40, life: 0.6, size: 2.5, color: '#ff2a55', glow: true });
    if (e.invis && ch(6) && Math.random() < 0.4) P({ type: 'star', x: x + rand(-r, r), y: y + rand(-r, r), vx: 0, vy: -10, life: 0.4, size: 2, color: '#ffffff', glow: true, alpha: 0.4 });
  }

  // ---------- rendering ----------
  draw(ctx) {
    if (this.dead) return;
    const e = this.effects, r = this.r;
    let x = this.x, y = this.y;
    if (e.frozen || e.trapped) x += rand(-1, 1);
    let alpha = 1;
    if (e.invis) alpha = 0.07 + Math.max(0, Math.sin(G.time * 3)) * 0.05;
    if (this.invuln > 0 && Math.floor(G.time * 14) % 2 === 0) alpha *= 0.45;
    // ground shadow
    const gy = hasEff(this, 'gravflip') ? null : groundBelow(x, y + r * 0.5, 400);
    if (gy !== null && alpha > 0.3) {
      const h = gy - (y + r), s = clamp(1 - h / 400, 0.2, 1);
      ctx.fillStyle = `rgba(0,0,0,${0.28 * s})`; ctx.beginPath(); ctx.ellipse(x, gy + 2, r * s * 1.05, r * 0.25 * s, 0, 0, TAU); ctx.fill();
    }
    // auras
    if (e.rage) glow(ctx, x, y, r * 3, '#ff2020', 0.45 + Math.sin(G.time * 10) * 0.1);
    if (e.giant) glow(ctx, x, y, r * 2.2, '#ff8a5a', 0.25);
    if (this.dash && this.dash.kind === 'charger') glow(ctx, x, y, r * 3, '#3ad8ff', 0.8);
    if (e.timestop) glow(ctx, x, y, r * 2.5, '#9a7aff', 0.4);
    if (e.phoenix) { glow(ctx, x, y, r * 3.4, '#ff6a1a', 0.6 + Math.sin(G.time * 12) * 0.1); drawIcon(ctx, 'phoenix', x - this.facing * r * 0.9, y - 4, r * 2.2, -this.facing * 0.6, -this.facing); }
    if (e.divine) glow(ctx, x, y, r * 3, '#fff2a0', 0.55 + Math.sin(G.time * 6) * 0.1);
    const wi = this.item();
    if (wi && wi.def.id === 'wings' && alpha > 0.2) {
      const flap = Math.sin(G.time * (this.onGround ? 3 : 16)) * 0.2;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x - this.facing * r * 0.2, y - r * 0.35); ctx.scale(this.facing, 1 + flap);
      drawIcon(ctx, 'wings', 0, 0, r * 3.4); ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (e.gravflip) ctx.scale(1, -1);
    // spikes
    if (e.spikes) {
      ctx.fillStyle = '#4aa83a'; ctx.strokeStyle = '#1f5a1a'; ctx.lineWidth = 2;
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * TAU + G.time * 0.5;
        ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.18) * r * 0.95, Math.sin(a - 0.18) * r * 0.95); ctx.lineTo(Math.cos(a) * (r + 11), Math.sin(a) * (r + 11)); ctx.lineTo(Math.cos(a + 0.18) * r * 0.95, Math.sin(a + 0.18) * r * 0.95); ctx.fill(); ctx.stroke();
      }
    }
    const spinA = this.spin > 0 ? (1 - this.spin) * TAU * this.facing : 0;
    const trapSpin = e.stun && this.knockT > 0 ? G.time * 15 : 0;
    ctx.rotate(spinA + trapSpin + clamp(this.vx / 3000, -0.15, 0.15));
    ctx.scale(this.sqx, this.sqy);
    if (e.dance) { ctx.rotate(Math.sin(G.time * 12) * 0.45); ctx.translate(0, -Math.abs(Math.sin(G.time * 12)) * 6); }
    if (e.chicken) {
      // cursed: a chicken (wearing the player's color on its comb)
      ctx.scale(this.facing, 1);
      drawIcon(ctx, 'chicken', 0, -2, r * 2.6);
      ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(-r * 0.2, r * 0.35, r * 0.22, 0, TAU); ctx.fill();
    } else {
      // body
      const col = e.timestop ? '#8a8a9a' : this.color;
      const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05);
      gr.addColorStop(0, shade(col, 0.45)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, -0.35));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = shade(col, -0.6); ctx.stroke();
      if (this.pat && !e.timestop) drawPattern(ctx, this.pat, r, col);
      // shine
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.5, r * 0.22, r * 0.13, -0.6, 0, TAU); ctx.fill();
      // face
      this.drawFace(ctx, r);
      if (this.hat) drawHat(ctx, this.hat, r, this.facing);
    }
    // hit flash
    if (this.hitFlash > 0) { ctx.globalAlpha = alpha * Math.min(1, this.hitFlash * 8); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.globalAlpha = alpha; }
    if (e.slimed) { ctx.fillStyle = 'rgba(80,220,80,0.45)'; ctx.beginPath(); ctx.arc(0, r * 0.3, r * 0.9, 0, Math.PI); ctx.fill(); }
    if (e.poison) { ctx.fillStyle = 'rgba(120,230,60,0.18)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); }
    if (e.slow) { ctx.fillStyle = 'rgba(150,210,255,0.22)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); }
    ctx.restore();

    // held item
    if (alpha > 0.2) this.drawHeld(ctx);
    // overlays
    if (e.frozen) {
      ctx.save(); ctx.translate(x, y);
      const s = r * 1.35;
      ctx.fillStyle = 'rgba(170,230,255,0.45)'; ctx.strokeStyle = 'rgba(230,250,255,0.9)'; ctx.lineWidth = 2.5;
      roundRect(ctx, -s, -s, s * 2, s * 2, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.moveTo(-s + 6, -s + 6); ctx.lineTo(-s + 20, -s + 6); ctx.lineTo(-s + 6, -s + 20); ctx.fill();
      ctx.restore();
    }
    if (e.bubble) {
      ctx.save(); ctx.strokeStyle = 'rgba(200,240,255,0.9)'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(160,220,255,0.2)';
      ctx.beginPath(); ctx.arc(x, y, r * 1.5 + Math.sin(G.time * 8) * 2, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(x - r * 0.6, y - r * 0.8, 6, 3, -0.7, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (e.shield) {
      const pul = 1 + Math.sin(G.time * 6) * 0.04;
      glow(ctx, x, y, r * 2.4, '#3ab8ff', 0.35);
      ctx.save(); ctx.strokeStyle = 'rgba(120,220,255,0.85)'; ctx.lineWidth = 2.5; ctx.fillStyle = 'rgba(80,180,255,0.15)';
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + G.time; ctx.lineTo(x + Math.cos(a) * r * 1.55 * pul, y + Math.sin(a) * r * 1.55 * pul); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (e.mirror) {
      ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.5 + Math.sin(G.time * 10) * 0.3})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, G.time * 3, G.time * 3 + 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, G.time * 3 + Math.PI, G.time * 3 + Math.PI + 2); ctx.stroke(); ctx.restore();
    }
    if (e.stun || e.trapped) {
      for (let k = 0; k < 3; k++) {
        const a = G.time * 5 + k * TAU / 3;
        drawIcon(ctx, 'star', x + Math.cos(a) * r * 1.1, y - r - 8 + Math.sin(a) * 5, 13, a);
      }
    }
    if (e.bees) {
      for (let k = 0; k < 6; k++) {
        const a = G.time * (4 + k * 0.7) + k * 2;
        const bx = x + Math.cos(a) * (r + 12 + k * 2), by = y + Math.sin(a * 1.3) * (r + 6);
        ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.ellipse(bx, by, 4, 3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(bx - 1, by - 3, 1.5, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(bx, by - 4, 2.5, 1.5, 0, 0, TAU); ctx.fill();
      }
    }
    if (e.timestop) {
      drawIcon(ctx, 'timestop', x, y - r - 18, 22);
    }
    // charger bar
    const it = this.item();
    if (it && it.def.id === 'charger' && alpha > 0.3) {
      const en = it.data.energy / 100;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; roundRect(ctx, x - 22, y + r + 8, 44, 6, 3); ctx.fill();
      ctx.fillStyle = en >= 0.35 ? '#3ae0ff' : '#5a7a8a'; roundRect(ctx, x - 22, y + r + 8, 44 * en, 6, 3); ctx.fill();
      if (en >= 1) glow(ctx, x, y + r + 11, 20, '#3ae0ff', 0.6);
    }
    if (it && it.def.id === 'jetpack' && alpha > 0.3) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; roundRect(ctx, x - 22, y + r + 8, 44, 6, 3); ctx.fill();
      ctx.fillStyle = '#ffa23a'; roundRect(ctx, x - 22, y + r + 8, 44 * Math.max(0, it.data.fuel), 6, 3); ctx.fill();
    }
    // grapple rope
    if (this.grapple) {
      const h = this.handPos();
      ctx.strokeStyle = '#c8b090'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(this.grapple.x, this.grapple.y); ctx.stroke();
      ctx.fillStyle = '#9aa0a8'; ctx.beginPath(); ctx.arc(this.grapple.x, this.grapple.y, 5, 0, TAU); ctx.fill();
    }
    // whip
    if (this.whip) this.drawWhip(ctx);
    // name tag
    if (alpha > 0.3 && !this.noTag) {
      const ty = y - r - 18 - (e.stun || e.trapped ? 12 : 0);
      ctx.font = F(13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(this.tag, x, ty); ctx.fillStyle = this.color; ctx.fillText(this.tag, x, ty);
      ctx.fillStyle = this.color; ctx.beginPath(); ctx.moveTo(x - 4, ty + 8); ctx.lineTo(x + 4, ty + 8); ctx.lineTo(x, ty + 12); ctx.fill();
    }
  }
  drawFace(ctx, r) {
    const e = this.effects;
    const fx = this.lookX * r * 0.28, fy = this.lookY * r * 0.18 - r * 0.1;
    const sep = r * 0.36;
    const dizzy = e.stun || e.trapped || this.knockT > 0.25;
    const angry = e.rage || this.swing || this.dash || this.whip || this.channel > 0;
    const blink = this.blink > 0 && !dizzy;
    for (const s of [-1, 1]) {
      const ex = fx + s * sep, ey = fy;
      if (dizzy) {
        ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        const k = r * 0.14;
        ctx.beginPath(); ctx.moveTo(ex - k, ey - k); ctx.lineTo(ex + k, ey + k); ctx.moveTo(ex + k, ey - k); ctx.lineTo(ex - k, ey + k); ctx.stroke();
        continue;
      }
      if (blink) { ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - r * 0.15, ey); ctx.lineTo(ex + r * 0.15, ey); ctx.stroke(); continue; }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.22, r * 0.28, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.stroke();
      const px = ex + this.lookX * r * 0.08, py = ey + this.lookY * r * 0.1;
      ctx.fillStyle = e.vamp ? '#c00020' : '#1a1a2a';
      ctx.beginPath(); ctx.arc(px, py, r * 0.12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px - r * 0.04, py - r * 0.05, r * 0.04, 0, TAU); ctx.fill();
      if (angry) {
        ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ex - s * r * 0.2, ey - r * 0.36); ctx.lineTo(ex + s * r * 0.18, ey - r * 0.24); ctx.stroke();
      }
    }
    // mouth
    ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    const mx = fx * 0.8, my = fy + r * 0.42;
    if (this.hitFlash > 0 || dizzy) { ctx.fillStyle = '#3a0a10'; ctx.beginPath(); ctx.ellipse(mx, my, r * 0.1, r * 0.12, 0, 0, TAU); ctx.fill(); }
    else if (angry) { ctx.beginPath(); ctx.moveTo(mx - r * 0.14, my + 2); ctx.lineTo(mx + r * 0.14, my + 2); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(mx, my - r * 0.06, r * 0.13, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
  }
  drawHeld(ctx) {
    const it = this.item();
    const h = this.handPos();
    const sw = this.swing;
    if (sw) {
      const k = sw.t / sw.dur;
      if (sw.kind === 'punch') {
        const ext = Math.sin(k * Math.PI) * 22;
        ctx.fillStyle = shade(this.color, -0.1); ctx.strokeStyle = shade(this.color, -0.6); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(h.x + this.facing * ext, h.y, 7, 0, TAU); ctx.fill(); ctx.stroke();
        return;
      }
      // slash arc: the weapon sweeps from overhead down to the front, blade pointing outward
      const id = it ? it.def.id : 'sword';
      const hold = HOLD[id] || {};
      const rad = sw.kind === 'hammer' ? 70 : sw.kind === 'saber' ? 88 : 78;
      const a0 = -1.3, a1 = 1.1;
      const cur = lerp(a0, a1, easeOut(k));
      ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.facing, 1);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const aa = cur - i * 0.14;
        if (aa < a0) break;
        ctx.strokeStyle = sw.kind === 'hammer' ? `rgba(255,210,140,${0.5 - i * 0.08})` : sw.kind === 'saber' ? `rgba(90,220,255,${0.75 - i * 0.11})` : `rgba(200,240,255,${0.6 - i * 0.09})`;
        ctx.lineWidth = (sw.kind === 'saber' ? 14 : 10) - i * 1.4;
        ctx.beginPath(); ctx.arc(0, 0, rad, aa - 0.14, aa); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.rotate(cur);
      ctx.translate(rad * 0.6, 0); ctx.rotate(hold.swing !== undefined ? hold.swing : Math.PI / 4);
      drawIcon(ctx, id, 0, 0, (sw.kind === 'hammer' ? 42 : 36) * (hold.s || 1));
      ctx.restore();
      return;
    }
    this.drawOff(ctx);
    if (!it) return;
    const id = it.def.id;
    ctx.save();
    if (it.cd > 0 || (it.data && it.data.out)) ctx.globalAlpha = 0.5;
    if (id === 'wings') {
      // drawn behind the body in draw()
    } else if (id === 'jetpack') {
      // worn on the back
      ctx.translate(this.x - this.facing * this.r * 0.75, this.y + 2); ctx.scale(this.facing, 1);
      drawIcon(ctx, id, 0, 0, 24);
    } else if (id === 'pogo') {
      // stands under the player
      ctx.translate(this.x, this.y + this.r + 6); ctx.rotate(clamp(this.vx / 1500, -0.3, 0.3));
      drawIcon(ctx, id, 0, 0, 42);
    } else {
      const hold = HOLD[id] || {};
      let dev = 0;
      if (aimOn(this)) { const v = aimVec(this); dev = aimDev(this, this.aimA); ctx.translate(this.x + v.x * (this.r + 6), this.y + 4 + v.y * (this.r + 6) + Math.sin(G.time * 4) * 1.2); }
      else ctx.translate(h.x, h.y + Math.sin(G.time * 4) * 1.2);
      ctx.scale(this.facing, 1);
      ctx.rotate((hold.rot || 0) * (dev ? 0.4 : 1) + dev * this.facing - (this.recoil || 0) * 2.2);
      drawIcon(ctx, id, (hold.dx || 0) - (this.recoil || 0) * 20, 0, 26 * (hold.s || 1));
      if (hold.sight) { ctx.globalAlpha *= 0.55; ctx.strokeStyle = '#ff3a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(26, -2); ctx.lineTo(760, -2); ctx.stroke(); }
    }
    ctx.restore();
  }
  drawOff(ctx) {
    const off = this.sel2 >= 0 && this.sel2 !== this.sel ? this.slots[this.sel2] : null;
    if (!off || ['wings', 'jetpack', 'pogo'].includes(off.def.id)) return;
    const hold = HOLD[off.def.id] || {};
    ctx.save();
    if (off.cd > 0) ctx.globalAlpha *= 0.5;
    ctx.translate(this.x - this.facing * (this.r * 0.55), this.y + 9 + Math.sin(G.time * 4 + 1) * 1.2);
    ctx.scale(this.facing, 1);
    ctx.rotate((hold.rot || 0) + 0.35 - (this.recoil2 || 0) * 2);
    drawIcon(ctx, off.def.id, (hold.dx || 0) * 0.6, 0, 21 * (hold.s || 1));
    ctx.restore();
  }
  drawWhip(ctx) {
    const w = this.whip, k = w.t / w.dur;
    const h = this.handPos();
    const ex = w.ex, ey = w.ey;
    const reach = Math.sin(Math.min(1, k * 1.6) * Math.PI / 2);
    const tx = lerp(h.x, ex, reach), ty = lerp(h.y, ey, reach);
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(h.x, h.y);
    const n = 14;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const wave = Math.sin(u * Math.PI * 2.5 - k * 20) * 14 * (1 - k) * Math.sin(u * Math.PI);
      ctx.lineTo(lerp(h.x, tx, u), lerp(h.y, ty, u) + wave - Math.sin(u * Math.PI) * 18 * (1 - reach));
    }
    ctx.stroke();
    ctx.strokeStyle = '#c08a4a'; ctx.lineWidth = 1.5; ctx.stroke();
    if (k > 0.4 && k < 0.7) glow(ctx, tx, ty, 26, '#fff0a0', 0.9);
  }
  get tag() { if (G.ffa) { const n = this.name || ''; return n.length > 12 ? n.slice(0, 11) + '…' : n; } return this.isBot ? 'BOT' : 'P' + (this.i + 1); }
}
