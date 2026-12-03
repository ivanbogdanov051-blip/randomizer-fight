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
  { name: 'Easy', think: 0.55, miss: 0.55, dodge: 0, luckyBias: 0.35 },
  { name: 'Normal', think: 0.3, miss: 0.28, dodge: 0.22, luckyBias: 0.6 },
  { name: 'Hard', think: 0.15, miss: 0.1, dodge: 0.6, luckyBias: 0.9 },
  { name: 'Insane', think: 0.08, miss: 0.04, dodge: 0.85, luckyBias: 1 },
];
// every bot gets a random personality: how it moves and which attacks it likes
const BOT_PERS = [
  { name: 'Brawler', keep: 0, lucky: 0.8, hop: 0.15, wander: 0.02, mult: { melee: 1.5, move: 1.4, shoot: 0.8, lob: 0.7, trap: 0.5 } },
  { name: 'Sniper', keep: 380, lucky: 1, hop: 0.1, wander: 0.03, cautious: true, mult: { shoot: 1.5, lob: 1.3, melee: 0.7, move: 0.6 } },
  { name: 'Trickster', keep: 200, lucky: 1, hop: 0.35, wander: 0.12, mult: { trap: 2.2, auto: 1.4, special: 1.3, melee: 0.8 } },
  { name: 'Collector', keep: 240, lucky: 1.5, hop: 0.2, wander: 0.04, cautious: true, mult: { heal: 1.4, buff: 1.5, auto: 1.2 } },
  { name: 'Hopper', keep: 120, lucky: 0.9, hop: 0.9, wander: 0.06, mult: { lob: 1.4, move: 1.3, shoot: 1.1 } },
];
class BotCtrl {
  constructor(diff = 1) {
    this.d = BOT_DIFF[diff]; this.diff = diff;
    this.thinkT = rand(0.3); this.goal = null; this.fire = null; this.jumpHoldT = 0;
    this.stuckT = 0; this.lastX = 0; this.mem = { x: 0, y: 0 }; this.dodgeT = 0; this.wander = 0;
    this.pers = pick(BOT_PERS);
    this.prog = { best: 1e9, t: 0, gx: 0, gy: 0 }; this.unstuck = 0; this.unDir = 1; this.stuckN = 0; this.alt = null; this.altT = 0;
  }
  // progress watchdog: if we stop getting closer to the goal, try an escape move, then a different destination
  watch(p, dt) {
    const g = this.goal;
    if (this.altT > 0) this.altT -= dt;
    if (!g || p.dead || p.locked() || p.dash || p.grapple) { this.prog.t = 0; return; }
    if (Math.abs(g.x - this.prog.gx) + Math.abs(g.y - this.prog.gy) > 120) { this.prog = { best: 1e9, t: 0, gx: g.x, gy: g.y }; }
    const d = Math.abs(g.x - p.x) + Math.abs(g.y - p.y) * 0.8;
    if (d < (g.stop || 20) + 50 || (g.keep && d < g.keep + 120)) { this.prog.t = 0; this.prog.best = d; this.stuckN = 0; return; }
    if (d < this.prog.best - 24) { this.prog.best = d; this.prog.t = 0; this.stuckN = Math.max(0, this.stuckN - 0.02); }
    else this.prog.t += dt;
    if (this.prog.t > 1.6) {
      this.prog.t = 0; this.prog.best = 1e9; this.stuckN++;
      const l = groundBelow(p.x - 90, p.y, 300) !== null, r = groundBelow(p.x + 90, p.y, 300) !== null;
      this.unDir = l && r ? (Math.random() < 0.5 ? -1 : 1) * (this.stuckN % 2 ? -1 : 1) : l ? -1 : r ? 1 : -Math.sign(g.x - p.x) || 1;
      this.unstuck = rand(0.6, 1.0);
      if (this.stuckN >= 2 && world.spots.length) {
        // give up on that goal for a bit: go somewhere else on the map
        const s = pick(world.spots.filter(s => Math.abs(s.x - p.x) < 700) .concat([pick(world.spots)]));
        this.alt = { x: s.x, y: s.y, stop: 20 }; this.altT = 2.5; this.stuckN = 0;
      }
    }
  }
  read(p, ev, dt) {
    const inp = { left: false, right: false, jump: false, down: false, jumpP: false, useP: false, use: false, prev: false, next: false, slot: -1 };
    if (p.dead) return inp;
    if (G.state !== 'play' && !G.demo) return inp;
    this.thinkT -= dt;
    if (this.thinkT <= 0) { this.thinkT = this.d.think * rand(0.7, 1.3); this.think(p); }
    this.watch(p, dt);
    if (this.unstuck > 0) {
      this.unstuck -= dt;
      const ahead = groundBelow(p.x + this.unDir * (p.r + 24), p.y, 300) !== null;
      if (p.onGround && !ahead) this.unDir = -this.unDir;
      if (p.onGround && Math.random() < 0.25) { inp.jumpP = true; this.jumpHoldT = 0.4; }
      if (p.onGround && p.standingOnPlank() && Math.random() < 0.3) inp.down = true;
      this.finish(p, inp, this.unDir, dt);
    } else this.drive(p, inp, dt);
    if (p.onGround && !inp.jumpP && Math.random() < this.pers.hop * dt && groundBelow(p.x - 70, p.y, 200) !== null && groundBelow(p.x + 70, p.y, 200) !== null) { inp.jumpP = true; this.jumpHoldT = rand(0.1, 0.4); }
    // pending item use
    if (this.fire) {
      const f = this.fire;
      f.t -= dt;
      if (f.t <= 0 || (f.slot >= 0 && !p.slots[f.slot] && !f.punch)) this.fire = null;
      else {
        if (!(f.slot === p.sel2 && f.slot !== p.sel)) inp.slot = f.slot;
        if (f.face && p.facing !== f.face) { inp.left = f.face < 0; inp.right = f.face > 0; }
        else if (f.slot === p.sel2 && f.slot !== p.sel && !f.punch) {
          // the item is already in the 2nd hand: no need to switch
          inp.offP = true; inp.down = !!f.alt;
          if (f.alt) { const t = this.targetOf(p); if (t) { inp.aim = Math.atan2(t.y - p.y, t.x - p.x) + rand(-1, 1) * this.d.miss * 0.45; inp.botAim = true; } }
          this.fire = null;
        }
        else if (p.sel === f.slot) {
          if (f.alt) {
            inp.altP = true;
            // aim the special at the enemy (leading a moving target); worse bots aim worse
            const t = this.targetOf(p);
            if (t) { const lead = Math.min(0.35, dist(p.x, p.y, t.x, t.y) / 1400); inp.aim = Math.atan2(t.y + (t.vy || 0) * lead * 0.5 - p.y, t.x + (t.vx || 0) * lead - p.x) + rand(-1, 1) * this.d.miss * 0.45; inp.botAim = true; }
          } else { inp.useP = true; inp.down = false; }
          this.fire = null;
        }
      }
    }
    if (inp.jumpP) inp.jump = true;
    return inp;
  }
  targetOf(p) {
    const foe = p.enemy();
    const dec = G.objs.find(o => o.isDecoy && !o.dead && o.owner !== p);
    if (dec) return { x: dec.x, y: dec.y, r: 20, isDecoy: true, vx: 0, vy: 0 };
    // a monster right next to the bot gets beaten up first
    if (G.mobs && G.mobs.length) { const m = G.mobs.find(q => !q.dead && mobHostileTo(q, p) && dist(q.x, q.y, p.x, p.y) < 150); if (m && (!foe || dist(foe.x, foe.y, p.x, p.y) > 260)) return m; }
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
      const d = (Math.abs(b.x - p.x) + Math.abs(b.y - p.y) * 1.6) * (b.rb ? 0.4 : b.dia ? 0.55 : 1);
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

    const bias = this.d.luckyBias * this.pers.lucky;
    const wantItems = lb && nItems < 5 && (nItems === 0 || lbd < fd * 0.75 * bias + 60 || (nItems < 3 && lbd < 700 && Math.random() < bias));
    if (this.altT > 0 && this.alt) { this.goal = this.alt; return; }
    if (this.wanderT > 0) { this.wanderT -= this.d.think; return; }
    if (tgt && Math.random() < this.pers.wander && world.spots.length) {
      const s = pick(world.spots.filter(s => Math.abs(s.x - p.x) < 450 && Math.abs(s.y - p.y) < 250).concat([{ x: p.x, y: p.y }]));
      this.goal = { x: s.x, y: s.y, stop: 20 }; this.wanderT = rand(0.6, 1.4); return;
    }
    if (wantItems) this.goal = { x: lb.x, y: lb.y, stop: 4 };
    else if (tgt && this.pers.cautious && p.hp < 35 && tgt.hp > p.hp) {
      // low on health: back off and keep distance
      this.goal = { x: tgt.x, y: tgt.y, stop: 30, keep: 460 };
    }
    else if (tgt && !this.overGround(tgt)) {
      // target is flying off-stage: hold position near the edge instead of following them into the void
      this.goal = { x: p.x + Math.sign(tgt.x - p.x) * 30, y: p.y, stop: 40 };
    } else if (tgt) {
      const style = this.style(p);
      this.goal = { x: tgt.x, y: tgt.y, stop: style === 'melee' ? 16 : 30, keep: style === 'ranged' ? Math.max(280, this.pers.keep) : this.pers.keep > 300 ? 0 : 0 };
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
    let best = -1, bs = 0, bestAlt = false;
    const dx = tgt.x - p.x, dy = tgt.y - p.y, ad = Math.abs(dx), ady = Math.abs(dy);
    const tr = tgt.r || 20;
    const scoreAi = (a, def, inst) => {
      switch (a.t) {
        case 'melee': return ad < (a.range || 70) + tr && ady < 45 + tr * 0.5 ? 3 : 0;
        case 'shoot': return ad < (a.range || 800) && ady < (a.dy || 45) && ad > 40 ? 2.5 : 0;
        case 'lob': return ad < (a.range || 600) && ady < (a.dy || 140) && ad > 80 ? 2 : 0;
        case 'auto': return fd < (a.range || 900) && !tgt.ghost ? 2.2 : 0;
        case 'move': return ady < 40 && ad < (a.range || 400) && ad > 50 ? 2.6 : 0;
        case 'heal': return p.hp < (a.hp || 55) ? 4 : 0;
        default: return 0;
      }
    };
    // specials are aimed at the enemy, so they work up, down and diagonally too (when the bot can see them)
    const los = !raycast(p.x, p.y - 4, tgt.x, tgt.y - 4, 12);
    const scoreSpecial = (a, inst) => {
      let s = 0;
      switch (a.t) {
        case 'melee': s = fd < (a.range || 80) + tr + 20 ? 3.2 : 0; break;
        case 'shoot': s = fd > 40 && fd < (a.range || 800) && los ? 2.8 : 0; break;
        case 'lob': s = fd > 80 && fd < (a.range || 600) ? 2.3 : 0; break;
        case 'auto': s = fd < (a.range || 900) && !tgt.ghost ? 2.6 : 0; break;
        case 'move': s = fd > 50 && fd < (a.range || 400) && los ? 2.8 : 0; break;
        case 'buff': s = !hasEff(p, a.eff) && fd < (a.range || 500) ? 2 : 0; break;
        case 'heal': s = p.hp < (a.hp || 55) ? 4 : 0; break;
      }
      if (tgt.isDecoy) s *= 0.3;
      // on items with limited uses a special costs 2 uses: worth it, but not on the very last use
      return s * (inst.uses === Infinity ? 1.5 : inst.uses >= 2 ? 1.25 : 0.9);
    };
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
      s *= (this.pers.mult[a.t] || 1) * rand(0.75, 1.25);
      if (s > bs) { bs = s; best = i; bestAlt = false; }
      if (def.alt && !(inst.altCd > 0)) {
        const sa = scoreSpecial(def.alt.ai || { t: 'none' }, inst) * (this.pers.mult[(def.alt.ai || {}).t] || 1) * rand(0.85, 1.2);
        if (sa > bs) { bs = sa; best = i; bestAlt = true; }
      }
    }
    if (best >= 0) {
      if (Math.random() < this.d.miss) return;
      const bd = p.slots[best].def, t = (bestAlt ? bd.alt.ai : bd.ai).t;
      const needFace = !bestAlt && (t === 'melee' || t === 'shoot' || t === 'lob' || t === 'move');
      this.fire = { slot: best, face: needFace ? (Math.sign(dx) || 1) : 0, t: 0.5, alt: bestAlt };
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
