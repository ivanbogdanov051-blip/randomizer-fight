'use strict';
// ============================================================
//  BOT AI
// ============================================================
// ---------- navigation graph: walkable platform segments + reachability links ----------
const NAV = { segs: [], cellSeg: null, ver: -1 };
function standable(tx, ty) {
  const t = tileAt(tx, ty), above = tileAt(tx, ty - 1), u = tileAt(tx, ty + 1);
  return !isSolidT(t) && t !== T.PLANK && !isSolidT(above) && (isSolidT(u) || u === T.PLANK);
}
function canReach(A, B) {
  const gap = B.x0 > A.x1 ? B.x0 - A.x1 - 1 : A.x0 > B.x1 ? A.x0 - B.x1 - 1 : -1;
  const up = A.row - B.row;
  if (up > 0) {
    if (up > 5) return false;
    const maxGap = up <= 2 ? 6 : up <= 4 ? 4 : 2;
    if (gap > maxGap) return false;
    if (gap < 0 && !B.plank) {
      // need room to jump past the overhead platform's edge
      return (A.x0 < B.x0 - 1) || (A.x1 > B.x1 + 1);
    }
    return true;
  }
  if (up === 0) return gap >= 0 && gap <= 6;
  if (gap < 0) return A.plank || B.x0 < A.x0 || B.x1 > A.x1;
  return gap <= 7 + (-up) * 0.4;
}
function getNav() {
  if (NAV.ver === world.navVer) return NAV;
  NAV.ver = world.navVer;
  NAV.segs = []; NAV.cellSeg = new Int16Array(COLS * ROWS).fill(-1);
  for (let ty = 1; ty < ROWS - 1; ty++) {
    let start = -1;
    for (let tx = 0; tx <= COLS; tx++) {
      const ok = tx < COLS && standable(tx, ty);
      if (ok && start < 0) start = tx;
      if (!ok && start >= 0) {
        const id = NAV.segs.length;
        let plank = true;
        for (let k = start; k < tx; k++) { NAV.cellSeg[ty * COLS + k] = id; if (tileAt(k, ty + 1) !== T.PLANK) plank = false; }
        NAV.segs.push({ id, row: ty, x0: start, x1: tx - 1, plank, links: [] });
        start = -1;
      }
    }
  }
  for (const A of NAV.segs) for (const B of NAV.segs) if (A !== B && canReach(A, B)) A.links.push(B.id);
  return NAV;
}
function segAt(x, y) {
  const nav = getNav();
  const gy = groundBelow(x, y - 8, 1800);
  if (gy === null) return -1;
  const ty = gy / TILE - 1, tx = Math.floor(x / TILE);
  if (ty < 0) return -1;
  for (const d of [0, -1, 1]) { const s = nav.cellSeg[ty * COLS + clamp(tx + d, 0, COLS - 1)]; if (s >= 0) return s; }
  return -1;
}
function navNext(from, to) {
  const nav = getNav();
  const prev = new Int16Array(nav.segs.length).fill(-1);
  prev[from] = from;
  const q = [from];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi];
    if (c === to) break;
    for (const n of nav.segs[c].links) if (prev[n] < 0) { prev[n] = c; q.push(n); }
  }
  if (prev[to] < 0) return -1;
  let c = to;
  while (prev[c] !== from) c = prev[c];
  return c;
}

const BOT_DIFF = [
  { name: 'Easy', think: 0.45, miss: 0.45, dodge: 0, luckyBias: 0.4 },
  { name: 'Normal', think: 0.24, miss: 0.15, dodge: 0.35, luckyBias: 0.7 },
  { name: 'Hard', think: 0.11, miss: 0.0, dodge: 0.8, luckyBias: 1 },
  { name: 'Insane', think: 0.05, miss: 0.0, dodge: 1, luckyBias: 1 },
];
class BotCtrl {
  constructor(diff = 1) {
    this.d = BOT_DIFF[diff]; this.diff = diff;
    this.thinkT = rand(0.3); this.goal = null; this.fire = null; this.jumpHoldT = 0;
    this.stuckT = 0; this.lastX = 0; this.mem = { x: 0, y: 0 }; this.dodgeT = 0; this.wander = 0;
  }
  read(p, ev, dt) {
    const inp = { left: false, right: false, jump: false, down: false, jumpP: false, useP: false, use: false, prev: false, next: false, slot: -1 };
    if (p.dead) return inp;
    if (G.state !== 'play' && !G.demo) return inp;
    this.thinkT -= dt;
    if (this.thinkT <= 0) { this.thinkT = this.d.think * rand(0.7, 1.3); this.think(p); }
    this.drive(p, inp, dt);
    // pending item use
    if (this.fire) {
      const f = this.fire;
      f.t -= dt;
      if (f.t <= 0 || (f.slot >= 0 && !p.slots[f.slot] && !f.punch)) this.fire = null;
      else {
        inp.slot = f.slot;
        if (f.face && p.facing !== f.face) { inp.left = f.face < 0; inp.right = f.face > 0; }
        else if (p.sel === f.slot) { inp.useP = true; this.fire = null; }
      }
    }
    if (inp.jumpP) inp.jump = true;
    return inp;
  }
  targetOf(p) {
    const foe = p.enemy();
    const dec = G.objs.find(o => o.isDecoy && !o.dead && o.owner !== p);
    if (dec) return { x: dec.x, y: dec.y, r: 20, isDecoy: true, vx: 0, vy: 0 };
    if (!foe) return null;
    if (hasEff(foe, 'invis')) {
      if (Math.random() < 0.08) this.mem = { x: foe.x + rand(-160, 160), y: foe.y + rand(-60, 60) };
      return { x: this.mem.x, y: this.mem.y, r: foe.r, vx: 0, vy: 0, ghost: true };
    }
    this.mem = { x: foe.x, y: foe.y };
    return foe;
  }
  think(p) {
    const tgt = this.targetOf(p);
    const nItems = p.slots.filter(Boolean).length;
    let lb = null, lbd = 1e9;
    for (const b of G.lucky) {
      if (b.opened) continue;
      const d = (Math.abs(b.x - p.x) + Math.abs(b.y - p.y) * 1.6) * (b.dia ? 0.55 : 1);
      if (d < lbd && !b.vy && groundBelow(b.x, b.y, 600) !== null) { lbd = d; lb = b; }
    }
    const fd = tgt ? dist(p.x, p.y, tgt.x, tgt.y) : 1e9;

    // nuke danger: run away
    const nuke = G.objs.find(o => o.isNuke && !o.dead && dist(o.x, o.y, p.x, p.y) < 420);
    if (nuke) {
      const dir = Math.sign(p.x - nuke.x) || 1;
      let tx = p.x + dir * 500;
      if (!columnHasGround(tx)) tx = p.x - dir * 500;
      this.goal = { x: tx, y: p.y, stop: 10 };
      // use any movement item to flee
      return;
    }

    // dodge incoming projectiles
    if (this.d.dodge > 0 && p.onGround) {
      for (const o of G.objs) {
        if (!o.isProj || o.owner === p) continue;
        const dx = p.x - o.x, dy = p.y - o.y;
        if (Math.abs(dx) < 260 && Math.abs(dy) < 60 && Math.sign(o.vx) === Math.sign(dx) && Math.random() < this.d.dodge) { this.dodgeT = 0.25; break; }
      }
    }

    this.chooseUse(p, tgt, fd);

    const wantItems = lb && nItems < 5 && (nItems === 0 || lbd < fd * 0.75 * this.d.luckyBias + 60 || (nItems < 3 && lbd < 700 && Math.random() < this.d.luckyBias));
    if (wantItems) this.goal = { x: lb.x, y: lb.y, stop: 4 };
    else if (tgt && !this.overGround(tgt)) {
      // target is flying off-stage: hold position near the edge instead of following them into the void
      this.goal = { x: p.x + Math.sign(tgt.x - p.x) * 30, y: p.y, stop: 40 };
    } else if (tgt) {
      const style = this.style(p);
      this.goal = { x: tgt.x, y: tgt.y, stop: style === 'melee' ? 16 : 30, keep: style === 'ranged' ? 280 : 0 };
    } else this.goal = { x: WORLD_W / 2, y: WORLD_H / 2, stop: 50 };
    if (this.diff === 0 && Math.random() < 0.12) this.goal = { x: p.x + rand(-250, 250), y: p.y, stop: 10 };
  }
  style(p) {
    let melee = false, ranged = false;
    for (const s of p.slots) {
      if (!s) continue;
      const t = s.def.ai && s.def.ai.t;
      if (t === 'shoot' || t === 'lob') ranged = true;
      if (t === 'melee' || t === 'move') melee = true;
    }
    if (ranged && this.diff > 0 && !melee) return 'ranged';
    if (ranged && melee) return Math.random() < 0.5 ? 'ranged' : 'melee';
    return 'melee';
  }
  chooseUse(p, tgt, fd) {
    if (!tgt || this.fire) return;
    let best = -1, bs = 0;
    const dx = tgt.x - p.x, dy = tgt.y - p.y, ad = Math.abs(dx), ady = Math.abs(dy);
    const tr = tgt.r || 20;
    for (let i = 0; i < 5; i++) {
      const inst = p.slots[i];
      if (!inst || inst.cd > 0) continue;
      const def = inst.def, a = def.ai || { t: 'none' };
      let s = 0;
      switch (a.t) {
        case 'melee': if (ad < (a.range || 70) + tr && ady < 45 + tr * 0.5) s = 3; break;
        case 'shoot': if (ad < (a.range || 800) && ady < (a.dy || 45) && ad > 40) s = 2.5; break;
        case 'lob': if (ad < (a.range || 600) && ady < (a.dy || 140) && ad > 80) s = 2; break;
        case 'auto': if (fd < (a.range || 900) && !tgt.ghost) s = 2.2; break;
        case 'buff': if (!hasEff(p, a.eff) && fd < (a.range || 500)) s = 1.6; break;
        case 'heal': if (p.hp < (a.hp || 55)) s = 4; break;
        case 'trap': if (p.onGround && fd > 100 && fd < 550 && Math.random() < 0.3) s = 1.2; break;
        case 'move': if (ady < 40 && ad < (a.range || 400) && ad > 50 && (def.id !== 'charger' || inst.data.energy > 55)) s = 2.6; break;
        case 'now': s = 1; break;
        case 'special':
          if (def.id === 'earthquake' && onGroundNear(tgt) && fd < 900 && !tgt.isDecoy) s = 2.3;
          if (def.id === 'nuke' && fd < 250 && p.onGround) s = 2.4;
          break;
      }
      if (def.id === 'boomerang' && inst.data.out) s = 0;
      if (s > bs) { bs = s; best = i; }
    }
    if (best >= 0) {
      if (Math.random() < this.d.miss) return;
      const t = p.slots[best].def.ai.t;
      const needFace = t === 'melee' || t === 'shoot' || t === 'lob' || t === 'move';
      this.fire = { slot: best, face: needFace ? (Math.sign(dx) || 1) : 0, t: 0.5 };
    } else if (ad < 60 && ady < 40) {
      // punch with an empty slot
      const e = p.freeSlot();
      if (e >= 0) this.fire = { slot: e, face: Math.sign(dx) || 1, t: 0.4, punch: true };
    }
  }
  safeX(p) {
    // nearest column with ground we can still reach (at or below our reachable height)
    const jet = p.slots.some(s => s && s.def.id === 'jetpack' && s.data.fuel > 0.1);
    const reach = (p.jumpsUsed < p.maxJumps() ? 110 : 10) + (jet ? 350 : 0);
    let best = null, bd = 1e9, any = null, ad = 1e9;
    for (let x = 16; x < WORLD_W; x += 32) {
      const gy = groundBelow(x, p.y - reach, 2500);
      const d = Math.abs(x - p.x);
      if (gy !== null) { if (d < bd) { bd = d; best = x; } }
      else if (columnHasGround(x)) { const g2 = groundBelow(x, -200); const dd = d + Math.max(0, p.y - g2); if (dd < ad) { ad = dd; any = x; } }
    }
    if (best !== null) return best + Math.sign(best - p.x) * 40;
    return any === null ? WORLD_W / 2 : any;
  }
  overGround(o) { return groundBelow(o.x, o.y, 1800) !== null; }
  // is there walkable ground ahead in direction dir that we could land on?
  landingAhead(p, dir, from = 60, to = 320) {
    for (let d = from; d <= to; d += 20) { const gb = groundBelow(p.x + dir * d, p.y - 140, 360); if (gb !== null) return true; }
    return false;
  }
  slotOf(p, id) { return p.slots.findIndex(s => s && s.def.id === id); }
  drive(p, inp, dt) {
    const g = this.goal;
    if (!g || p.locked()) return;
    const onG = p.onGround;
    const below = groundBelow(p.x, p.y, 1800);
    const press = dir => { if (dir > 0) inp.right = true; else if (dir < 0) inp.left = true; };

    // ---- recovery ----
    if (below === null && !p.dash && !p.grapple) {
      const sx = this.safeX(p);
      const dir = Math.sign(sx - p.x);
      press(dir);
      const jet = this.slotOf(p, 'jetpack');
      const orb = this.slotOf(p, 'warporb');
      const hook = this.slotOf(p, 'grapple');
      this.air = null;
      if (jet >= 0 && p.slots[jet].data.fuel > 0.05) {
        inp.slot = jet; this.fire = null;
        if (p.sel === jet) inp.jump = true;
        return;
      }
      if (p.jumpsUsed >= p.maxJumps() && p.vy > 100) {
        if (hook >= 0 && Math.abs(sx - p.x) < 400) this.fire = { slot: hook, face: dir || 1, t: 0.3 };
        else if (orb >= 0) this.fire = { slot: orb, face: dir || 1, t: 0.3 };
      }
      inp.jump = true;
      return this.finish(p, inp, dir, dt);
    }

    let dx = g.x - p.x, dy = g.y - p.y;
    let dir = 0;
    if (Math.abs(dx) > (g.stop || 20)) dir = Math.sign(dx);
    if (g.keep) {
      const ad = Math.abs(dx);
      if (ad < g.keep - 80) dir = -Math.sign(dx) || 1;
      else if (ad < g.keep + 60 && Math.abs(dy) < 80) dir = 0;
    }
    if (this.dodgeT > 0) { this.dodgeT -= dt; if (onG) { inp.jumpP = true; this.jumpHoldT = 0.3; } }

    // ---- platform-graph navigation ----
    if (onG) this.air = null;
    if (this.air && !onG && !p.dash) {
      const a = this.air;
      a.t -= dt;
      const ddx = a.landing - p.x;
      let d2 = Math.abs(ddx) > 6 ? Math.sign(ddx) : 0;
      const fallH = a.landY - (p.y + p.r);
      const tFall = fallH <= 0 ? 0 : (-p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * GRAV * fallH))) / GRAV;
      if (p.vy > -40 && p.jumpsUsed < p.maxJumps() && (p.y + p.r > a.landY - 6 || Math.abs(ddx) > 330 * tFall + 12)) inp.jumpP = true;
      if (p.vy < 0 && p.y + p.r > a.landY - 30) inp.jump = true;
      const it = p.item();
      if (it && it.def.id === 'jetpack' && p.y + p.r > a.landY - 30) inp.jump = true;
      if (a.t <= 0) this.air = null;
      return this.finish(p, inp, d2, dt);
    }
    const step = onG && this.dodgeT <= 0 ? this.navStep(p, g) : null;
    if (step) {
      let d2 = 0;
      if (step.mode === 'up' || step.mode === 'gap') {
        const ddx = step.takeoff - p.x;
        const toward = Math.sign(step.landing - p.x) || 1;
        if (Math.abs(ddx) > 14 && !(step.mode === 'gap' && Math.sign(ddx) !== toward)) d2 = Math.sign(ddx);
        else {
          d2 = toward;
          inp.jumpP = true; this.jumpHoldT = 0.45;
          this.air = { landing: step.landing, landY: step.landY, t: 1.6 };
        }
      } else if (step.mode === 'drop') {
        inp.down = true; d2 = Math.abs(step.landing - p.x) > 10 ? Math.sign(step.landing - p.x) : 0;
      } else { // walk off an edge down to a lower platform
        const ddx = step.landing - p.x;
        d2 = Math.abs(ddx) > 8 ? Math.sign(ddx) : 0;
        if (Math.abs(ddx) > 40 && groundBelow(p.x + d2 * (p.r + 20), p.y, 40) === null) this.air = { landing: step.landing, landY: step.landY, t: 1.6 };
      }
      return this.finish(p, inp, d2, dt);
    }

    // ceiling overhead while the goal is above: walk around the platform instead of bonking into it
    let ceiling = false;
    if (dy < -60) {
      for (let k = 1; k <= 4; k++) if (solidPx(p.x, p.y - p.r - k * 24)) { ceiling = true; break; }
      if (ceiling) {
        let best = 0;
        for (let d = 32; d <= 300 && !best; d += 16) for (const s of [Math.sign(dx) || 1, -(Math.sign(dx) || 1)]) {
          const x = p.x + s * d;
          let clear = true;
          for (let k = 1; k <= 4; k++) if (solidPx(x, p.y - p.r - k * 24)) { clear = false; break; }
          if (clear && groundBelow(x, p.y - 10, 200) !== null) { best = s; break; }
        }
        if (best) dir = best;
      }
    }

    // edge avoidance
    if (dir !== 0 && onG) {
      const ax = p.x + dir * (p.r + 20);
      if (groundBelow(ax, p.y, 300) === null) {
        const far = this.landingAhead(p, dir);
        const deepOk = dy > 80 && groundBelow(ax, p.y, 1200) !== null;
        if (deepOk) { /* drop down */ }
        else if (far && (Math.abs(dx) > 70 || dy < -40)) { inp.jumpP = true; this.jumpHoldT = 0.4; }
        else dir = 0;
      }
    }
    // in air: predict the landing spot and avoid gaps
    if (!onG && !p.dash) {
      const vx = p.vx || dir * 200;
      const lx = p.x + vx * 0.35;
      if (groundBelow(lx, p.y, 1800) === null) {
        const sdir = Math.sign(vx) || dir;
        const ahead = sdir && this.landingAhead(p, sdir, 40, 300);
        if (ahead && Math.abs(dx) > 40 && Math.sign(dx) === sdir) {
          dir = sdir;
          if (p.vy > 0 && p.jumpsUsed < p.maxJumps()) inp.jumpP = true;
        } else if (groundBelow(p.x, p.y, 1800) !== null || this.landingAhead(p, -sdir, 0, 200)) dir = -sdir;
      }
    }
    // walls
    if (dir !== 0) {
      const wx = p.x + dir * (p.r + 8);
      if (solidPx(wx, p.y) || solidPx(wx, p.y + p.r * 0.6)) {
        if (onG) { inp.jumpP = true; this.jumpHoldT = 0.35; }
        else if (p.vy > -60 && p.jumpsUsed < p.maxJumps()) inp.jumpP = true;
      }
    }
    // vertical goal
    if (dy < -70 && Math.abs(dx) < 340 && !ceiling) {
      if (onG) { inp.jumpP = true; this.jumpHoldT = 0.4; }
      else if (p.vy > -60 && p.jumpsUsed < p.maxJumps()) inp.jumpP = true;
      const jet = p.item() && p.item().def.id === 'jetpack';
      if (jet && !onG) inp.jump = true;
    }
    if (dy > 70 && onG && p.standingOnPlank() && Math.abs(dx) < 260) inp.down = true;
    this.finish(p, inp, dir, dt);
  }
  // simulate a ballistic fall with steering `dir`; true if we land on something
  simLand(p, dir, dj) {
    let x = p.x, y = p.y, vx = p.vx, vy = dj ? -640 : p.vy;
    const r = p.r * 0.85, g = GRAV * (hasEff(p, 'lowgrav') ? 0.42 : 1);
    const max = 330 * (hasEff(p, 'speed') ? 1.6 : 1) * (hasEff(p, 'slow') ? 0.5 : 1) * (hasEff(p, 'slimed') ? 0.42 : 1);
    const h = 1 / 30;
    for (let i = 0; i < 80; i++) {
      vx = approach(vx, dir * max, 1800 * h);
      const py = y; vy = Math.min(1250, vy + g * h); x += vx * h; y += vy * h;
      if (y > WORLD_H + 60 || x < -60 || x > WORLD_W + 60) return false;
      if (solidPx(x + Math.sign(vx) * r, y)) { x -= vx * h; vx = 0; }
      if (vy > 0) {
        const b0 = py + r, b1 = y + r;
        for (let ty = Math.floor(b0 / TILE); ty <= Math.floor(b1 / TILE); ty++) for (const xx of [x - r * 0.7, x + r * 0.7]) {
          const t = tileAt(Math.floor(xx / TILE), ty);
          if ((isSolidT(t) || t === T.PLANK) && b0 <= ty * TILE + 2) return true;
        }
      }
    }
    return true;
  }
  airSafe(p, inp, dir) {
    if (inp.jumpP) return dir;
    if (this.simLand(p, dir, false)) return dir;
    const canDJ = p.jumpsUsed < p.maxJumps() && p.vy > -150;
    if (canDJ && this.simLand(p, dir, true)) { inp.jumpP = true; return dir; }
    for (const d of [-dir || -1, 0, dir || 1]) {
      if (this.simLand(p, d, false)) return d;
      if (canDJ && this.simLand(p, d, true)) { inp.jumpP = true; return d; }
    }
    const sx = this.safeX(p);
    if (canDJ && p.vy > 0) inp.jumpP = true;
    return Math.sign(sx - p.x);
  }
  finish(p, inp, dir, dt) {
    if (!p.onGround && !p.dash && !p.grapple && !hasEff(p, 'gravflip') && !(p.item() && p.item().def.id === 'jetpack')) dir = this.airSafe(p, inp, dir);
    // walls
    if (dir !== 0) {
      const wx = p.x + dir * (p.r + 8);
      if (solidPx(wx, p.y) || solidPx(wx, p.y + p.r * 0.6)) {
        if (p.onGround) { inp.jumpP = true; this.jumpHoldT = 0.35; }
        else if (p.vy > -60 && p.jumpsUsed < p.maxJumps()) inp.jumpP = true;
      }
    }
    // stuck
    if (dir !== 0 && Math.abs(p.x - this.lastX) < 0.4) this.stuckT += dt; else this.stuckT = 0;
    this.lastX = p.x;
    if (this.stuckT > 0.45) { inp.jumpP = true; this.jumpHoldT = 0.35; this.stuckT = 0; }
    if (this.jumpHoldT > 0) { this.jumpHoldT -= dt; inp.jump = true; }
    if (dir > 0) inp.right = true; else if (dir < 0) inp.left = true;
  }
  navStep(p, g) {
    const nav = getNav();
    const S = segAt(p.x, p.y), Gs = segAt(g.x, g.y);
    if (S < 0 || Gs < 0 || S === Gs) return null;
    const next = navNext(S, Gs);
    if (next < 0) return null;
    const A = nav.segs[S], B = nav.segs[next];
    const aMin = A.x0 * TILE + 14, aMax = (A.x1 + 1) * TILE - 14;
    const bMin = B.x0 * TILE + 14, bMax = (B.x1 + 1) * TILE - 14;
    const landY = (B.row + 1) * TILE;
    const up = A.row - B.row;
    const overlap = !(B.x0 > A.x1 || A.x0 > B.x1);
    if (up > 0) {
      if (overlap && !B.plank) {
        // jump around the overhead platform's edge
        const l = B.x0 * TILE - 26, r = (B.x1 + 1) * TILE + 26;
        const cands = [];
        if (l >= aMin && l <= aMax) cands.push([l, B.x0 * TILE + 30]);
        if (r >= aMin && r <= aMax) cands.push([r, (B.x1 + 1) * TILE - 30]);
        if (!cands.length) return null;
        cands.sort((u, v) => Math.abs(u[0] - p.x) - Math.abs(v[0] - p.x));
        return { mode: 'up', takeoff: cands[0][0], landing: cands[0][1], landY };
      }
      const landing = clamp(p.x, bMin, bMax);
      const takeoff = overlap ? clamp(landing, aMin, aMax) : clamp(landing, aMin, aMax) - Math.sign(landing - p.x) * Math.min(60, up * 14);
      return { mode: 'up', takeoff: clamp(takeoff, aMin, aMax), landing, landY };
    }
    if (up === 0) {
      const toRight = B.x0 > A.x1;
      return { mode: 'gap', takeoff: toRight ? aMax : aMin, landing: toRight ? bMin + 20 : bMax - 20, landY };
    }
    // going down
    if (overlap && A.plank) {
      const lo = Math.max(aMin, bMin), hi = Math.min(aMax, bMax);
      if (lo <= hi) {
        if (p.x >= lo && p.x <= hi) return { mode: 'drop', landing: p.x, landY };
        return { mode: 'walk', landing: clamp(p.x, lo, hi), landY };
      }
    }
    let landing;
    if (overlap) {
      const landing = B.x0 < A.x0 && (p.x - aMin < aMax - p.x || B.x1 <= A.x1) ? A.x0 * TILE - 26 : (A.x1 + 1) * TILE + 26;
      return { mode: 'fall', landing, landY };
    }
    const toRight = B.x0 > A.x1;
    const gapT = toRight ? B.x0 - A.x1 - 1 : A.x0 - B.x1 - 1;
    if (gapT >= 2) return { mode: 'gap', takeoff: toRight ? aMax : aMin, landing: toRight ? bMin + 20 : bMax - 20, landY };
    return { mode: 'fall', landing: toRight ? bMin + 16 : bMax - 16, landY };
  }
}
