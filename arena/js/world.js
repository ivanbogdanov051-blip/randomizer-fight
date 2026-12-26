'use strict';
// ============================================================
//  WORLD: tiles, maps, themes, background
// ============================================================
const T = { E: 0, STONE: 1, BRICK: 2, CRATE: 3, PLANK: 4 };
const world = {
  tiles: new Uint8Array(COLS * ROWS), base: new Uint8Array(COLS * ROWS), regen: [], dirty: true,
  canvas: null, g: null, theme: null, map: null, spots: [], layers: [], clouds: [], stars: [],
};

function tileAt(tx, ty) { if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return 0; return world.tiles[ty * COLS + tx]; }
function setTile(tx, ty, t) { if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return; world.tiles[ty * COLS + tx] = t; world.dirty = true; world.navVer = (world.navVer || 0) + 1; }
function isSolidT(t) { return t === 1 || t === 2 || t === 3; }
// weapons that break blocks break EVERY kind of block; map blocks grow back after ~20-28 s
function isBreakT(t) { return t === 1 || t === 2 || t === 3 || t === 4; }
function solidAt(tx, ty) { return isSolidT(tileAt(tx, ty)); }
function solidPx(x, y) { return solidAt(Math.floor(x / TILE), Math.floor(y / TILE)); }
function platPx(x, y) { const ty = Math.floor(y / TILE); return tileAt(Math.floor(x / TILE), ty) === T.PLANK && (y - ty * TILE) < 12; }
// y of first walkable surface at or below y (null if none within max)
function groundBelow(x, y, max = 3000) {
  const tx = Math.floor(x / TILE);
  if (tx < 0 || tx >= COLS) return null;
  let j = Math.max(0, Math.floor(y / TILE));
  for (; j < ROWS; j++) {
    const top = j * TILE;
    if (top - y > max) return null;
    if (top < y - 2) continue;
    const t = tileAt(tx, j);
    if (isSolidT(t) || t === T.PLANK) return top;
  }
  return null;
}
function columnHasGround(x) { return groundBelow(x, -200) !== null; }
// raycast; returns {x,y,tx,ty} of first solid hit or null
function raycast(x0, y0, x1, y1, step = 6) {
  const d = dist(x0, y0, x1, y1), n = Math.max(1, Math.ceil(d / step));
  for (let i = 1; i <= n; i++) {
    const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
    if (solidPx(x, y)) return { x, y, tx: Math.floor(x / TILE), ty: Math.floor(y / TILE) };
  }
  return null;
}

const TILE_COLORS = t => {
  const th = world.theme;
  if (t === T.BRICK) return [th.brick, shade(th.brick, -0.3), shade(th.brick, 0.2)];
  if (t === T.CRATE) return [th.crate, shade(th.crate, -0.35), '#e8c38a'];
  if (t === T.PLANK) return [th.plank, shade(th.plank, -0.3), shade(th.plank, 0.2)];
  return [th.stone, shade(th.stone, -0.3)];
};
function breakTile(tx, ty, quiet) {
  const t = tileAt(tx, ty);
  if (!isBreakT(t)) return false;
  setTile(tx, ty, 0);
  const i = ty * COLS + tx;
  if (world.base[i] === t) world.regen.push({ tx, ty, t, time: rand(20, 28) });
  if (!quiet) {
    const cx = tx * TILE + 16, cy = ty * TILE + 16;
    burst(cx, cy, 9, { type: 'square', speed: [120, 420], life: [0.6, 1.3], size: [4, 9], color: TILE_COLORS(t), grav: 1400, collide: true, bvy: -150 });
    burst(cx, cy, 4, { type: 'smoke', speed: [10, 60], life: [0.5, 0.9], size: [8, 14], color: '#8a8070', shrink: false });
  }
  return true;
}
function updateWorld(dt) {
  for (let i = world.regen.length - 1; i >= 0; i--) {
    const r = world.regen[i];
    r.time -= dt;
    if (r.time > 0) continue;
    if (tileAt(r.tx, r.ty) !== 0) { world.regen.splice(i, 1); continue; }
    const x0 = r.tx * TILE, y0 = r.ty * TILE;
    const blocked = G.players.some(p => !p.dead && p.x + p.r > x0 && p.x - p.r < x0 + TILE && p.y + p.r > y0 && p.y - p.r < y0 + TILE)
      || G.lucky.some(b => Math.abs(b.x - (x0 + 16)) < 30 && Math.abs(b.y - (y0 + 16)) < 30);
    if (blocked) { r.time = 1; continue; }
    setTile(r.tx, r.ty, r.t);
    burst(x0 + 16, y0 + 16, 8, { type: 'star', speed: [20, 80], life: [0.4, 0.8], size: [3, 5], color: '#fff6c0', glow: true });
    world.regen.splice(i, 1);
  }
}

// ---------- themes ----------
const THEMES = {
  day: {
    sky: ['#3fa9f5', '#9fdcff', '#d9f3ff'], stone: '#7d8a99', top: '#5fd35a', topDark: '#3c9e3f', brick: '#c25b4c', crate: '#b07a3e', plank: '#a8743d',
    m1: '#9cc4e4', m2: '#78a9d2', m3: '#5c9a6a', sun: '#fff3b0', cloud: '#ffffff', cloudA: 0.85, ambient: 'pollen', fog: '#1a3c6a',
  },
  sunset: {
    sky: ['#3b1f5c', '#d1567a', '#ffb36b'], stone: '#c49a63', top: '#e8c98a', topDark: '#a8834f', brick: '#b06a45', crate: '#9a6a3a', plank: '#8f5e32',
    m1: '#b0577a', m2: '#7e3d68', m3: '#4d2a50', sun: '#ffd27a', cloud: '#ffc0a8', cloudA: 0.55, ambient: 'dust', fog: '#2a0f30',
  },
  night: {
    sky: ['#050818', '#141a44', '#2c2a6a'], stone: '#4e5878', top: '#7a8cc0', topDark: '#4b5a8c', brick: '#6e4a66', crate: '#7a5a3a', plank: '#6b4c2e',
    m1: '#252a5a', m2: '#1a1d44', m3: '#10122e', moon: true, cloud: '#3a3f7a', cloudA: 0.35, stars: true, ambient: 'fireflies', fog: '#02030a',
  },
  snow: {
    sky: ['#6fa4dc', '#c4def4', '#f2f9ff'], stone: '#9fb4ca', top: '#ffffff', topDark: '#cfe3f2', brick: '#86b8de', crate: '#a77a4a', plank: '#8a6a4a',
    m1: '#d4e4f2', m2: '#a9c2dc', m3: '#7f9fbf', sun: '#fffbe8', cloud: '#ffffff', cloudA: 0.9, ambient: 'snow', fog: '#24446e',
  },
  volcano: {
    sky: ['#120404', '#4a1008', '#b8401a'], stone: '#4a3c3c', top: '#ff7a2a', topDark: '#b8401a', brick: '#6a2a22', crate: '#7a4a2a', plank: '#5a3a2a',
    m1: '#5a1a12', m2: '#3a0f0c', m3: '#220806', sun: '#ff8a3a', cloud: '#3a2020', cloudA: 0.5, ambient: 'embers', fog: '#c8300a',
  },
  jungle: {
    sky: ['#2a8a7a', '#8ad8a8', '#eaf8d0'], stone: '#6a7a5a', top: '#4ac84a', topDark: '#2a8a3a', brick: '#8a9a6a', crate: '#9a6a3a', plank: '#7a5a32',
    m1: '#5aa87a', m2: '#3a8a5a', m3: '#22603a', sun: '#fff6c0', cloud: '#e8ffe8', cloudA: 0.6, ambient: 'leaves', fog: '#0a2a1a',
  },
  neon: {
    sky: ['#07031a', '#24084a', '#5a1a6a'], stone: '#2c2c4e', top: '#3af0ff', topDark: '#1a8aa8', brick: '#3a2a5e', crate: '#c84aa0', plank: '#5a4a7a',
    m1: '#2a1a4a', m2: '#1a1036', m3: '#0e0820', moon: true, stars: true, cloud: '#5a2a8a', cloudA: 0.3, ambient: 'neon', fog: '#c81ab8',
  },
  desert: {
    sky: ['#e88a3a', '#f8c87a', '#fff0c8'], stone: '#c8a06a', top: '#f0d090', topDark: '#c8a060', brick: '#d88a4a', crate: '#a8743d', plank: '#8a5a2a',
    m1: '#e8b878', m2: '#d09858', m3: '#a87040', sun: '#fff8d0', cloud: '#fff0d8', cloudA: 0.5, ambient: 'dust', fog: '#5a2a0a',
  },
  space: {
    sky: ['#02010a', '#0a0a2a', '#1a1040'], stone: '#5a6078', top: '#9ab8d8', topDark: '#5a7898', brick: '#4a4a6a', crate: '#6a7a9a', plank: '#7a8aa8',
    m1: '#2a2050', m2: '#1a1438', m3: '#100c24', moon: true, stars: true, cloud: '#4a3a8a', cloudA: 0.2, ambient: 'space', fog: '#4a1a8a',
  },
  autumn: {
    sky: ['#f08a5a', '#f8c09a', '#fff0d8'], stone: '#8a7a6a', top: '#e8783a', topDark: '#a8481a', brick: '#a85a3a', crate: '#b07a3e', plank: '#8a5a2a',
    m1: '#e0986a', m2: '#c0704a', m3: '#8a4a2a', sun: '#fff0c0', cloud: '#ffffff', cloudA: 0.7, ambient: 'leaves', leaves: ['#e8783a', '#c8481a', '#f0b03a', '#a8381a'], fog: '#3a1a0a',
  },
  beach: {
    sky: ['#2a9ad8', '#8ad8f8', '#e8fbff'], stone: '#d8c08a', top: '#f8e8b0', topDark: '#d8c088', brick: '#8a5a3a', crate: '#a8743d', plank: '#8a5a32',
    m1: '#6ac8e8', m2: '#3aa8d8', m3: '#1a88b8', sun: '#fffbe0', cloud: '#ffffff', cloudA: 0.9, ambient: 'bubbles', fog: '#0a4a7a',
  },
  spooky: {
    sky: ['#0a0614', '#2a1440', '#4a2a5a'], stone: '#5a5a6a', top: '#5a7a4a', topDark: '#3a5a2a', brick: '#6a6a7a', crate: '#5a4030', plank: '#4a3a2a',
    m1: '#2a1a3a', m2: '#1a1028', m3: '#0e0818', moon: true, stars: true, cloud: '#3a2a4a', cloudA: 0.4, ambient: 'fireflies', fog: '#2a0a3a',
  },
  reef: {
    sky: ['#0a3a6a', '#1a7ab0', '#4ac0d8'], stone: '#c89a7a', top: '#ff7a9a', topDark: '#c84a6a', brick: '#ff8a5a', crate: '#a8743d', plank: '#8a6a4a',
    m1: '#2a8ab8', m2: '#1a6a98', m3: '#0a4a78', sun: '#e8fbff', cloud: '#bff0ff', cloudA: 0.3, ambient: 'bubbles', fog: '#02203a',
  },
  clouds: {
    sky: ['#8ac8ff', '#c8e4ff', '#fff6fb'], stone: '#dcdcf0', top: '#ffffff', topDark: '#d8d8ec', brick: '#f0c8e8', crate: '#ffd8a8', plank: '#e8c890',
    m1: '#ffffff', m2: '#e8f0ff', m3: '#c8d8f0', sun: '#fff8d0', cloud: '#ffffff', cloudA: 1, ambient: 'sparkle', fog: '#6a8ac8',
  },
  crystal: {
    sky: ['#0a0418', '#1a0a3a', '#3a1a5a'], stone: '#3a3050', top: '#c86bff', topDark: '#7a3aaa', brick: '#5a4a8a', crate: '#ff6ad8', plank: '#6a5a8a',
    m1: '#2a1a4a', m2: '#1a1036', m3: '#0e0820', stars: true, cloud: '#4a2a6a', cloudA: 0.2, ambient: 'neon', fog: '#6a1aa8',
  },
  candy: {
    sky: ['#ff8fcf', '#ffc6e6', '#fff0f8'], stone: '#9b7fd0', top: '#7ff0c8', topDark: '#3fc49a', brick: '#ff7aa8', crate: '#ffb26b', plank: '#e48a5a',
    m1: '#ffb0dc', m2: '#e690c9', m3: '#c070b0', sun: '#fffbe0', cloud: '#ffffff', cloudA: 0.9, ambient: 'sparkle', fog: '#5a2a6a',
  },
};

// ---------- maps ----------
function builder() {
  const t = world.tiles; t.fill(0);
  const fill = (x, y, w, h, k) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < COLS && j >= 0 && j < ROWS) t[j * COLS + i] = k; };
  const mfill = (x, y, w, h, k) => { fill(x, y, w, h, k); fill(COLS - x - w, y, w, h, k); };
  return { fill, mfill, plat: (x, y, w) => fill(x, y, w, 1, T.PLANK), mplat: (x, y, w) => mfill(x, y, w, 1, T.PLANK) };
}
const MAPS = [
  {
    name: 'Sky Fortress', theme: 'day', spawns: [[9, 20], [50, 20]],
    build(b) {
      b.fill(20, 23, 20, 2, T.STONE); b.fill(22, 25, 16, 1, T.STONE); b.fill(24, 26, 12, 1, T.STONE); b.fill(27, 27, 6, 1, T.STONE);
      b.fill(29, 21, 2, 2, T.CRATE);
      b.mfill(4, 20, 10, 2, T.STONE); b.mfill(6, 22, 6, 1, T.STONE); b.mfill(7, 23, 4, 1, T.STONE);
      b.mfill(4, 17, 2, 3, T.BRICK); b.mfill(12, 19, 1, 1, T.CRATE);
      b.mplat(15, 19, 4); b.plat(26, 18, 8);
      b.mplat(8, 15, 5); b.mplat(19, 14, 5); b.plat(27, 12, 6);
      b.mplat(13, 10, 4); b.plat(28, 7, 4);
      b.mfill(21, 13, 1, 1, T.CRATE);
    },
  },
  {
    name: 'Ancient Ruins', theme: 'sunset', spawns: [[10, 25], [49, 25]],
    build(b) {
      b.mfill(3, 25, 14, 3, T.STONE); b.mfill(5, 28, 10, 1, T.STONE); b.mfill(7, 29, 6, 1, T.STONE);
      b.fill(22, 26, 16, 3, T.STONE); b.fill(24, 29, 12, 1, T.STONE);
      b.mfill(6, 19, 2, 6, T.BRICK); b.mfill(14, 19, 2, 2, T.BRICK); b.mfill(5, 18, 12, 1, T.STONE);
      b.fill(25, 20, 2, 2, T.BRICK); b.fill(33, 20, 2, 2, T.BRICK); b.fill(24, 19, 12, 1, T.STONE);
      b.fill(29, 24, 2, 2, T.CRATE);
      b.mplat(18, 22, 3); b.mplat(18, 14, 4); b.plat(27, 14, 6);
      b.mplat(8, 13, 4); b.plat(28, 9, 4); b.mfill(2, 24, 1, 1, T.CRATE);
    },
  },
  {
    name: 'Twin Castles', theme: 'night', spawns: [[8, 22], [51, 22]],
    build(b) {
      b.mfill(2, 22, 14, 3, T.STONE); b.mfill(4, 25, 10, 2, T.STONE); b.mfill(6, 27, 6, 1, T.STONE);
      b.mfill(2, 14, 2, 8, T.BRICK); b.mfill(14, 19, 2, 3, T.BRICK);
      b.mfill(2, 13, 1, 1, T.BRICK);
      b.mplat(4, 18, 10); b.mplat(6, 13, 6);
      b.plat(18, 21, 6); b.plat(27, 20, 6); b.plat(36, 21, 6);
      b.fill(29, 18, 2, 2, T.CRATE);
      b.mfill(17, 16, 2, 1, T.STONE);
      b.plat(24, 14, 12); b.plat(28, 9, 4);
    },
  },
  {
    name: 'Floating Islands', theme: 'candy', spawns: [[16, 21], [43, 21]],
    build(b) {
      const isl = (x, y, w) => { b.fill(x, y, w, 2, T.STONE); b.fill(x + 1, y + 2, w - 2, 1, T.STONE); if (w > 4) b.fill(x + 2, y + 3, w - 4, 1, T.STONE); };
      const misl = (x, y, w) => { isl(x, y, w); isl(COLS - x - w, y, w); };
      isl(25, 23, 10); misl(13, 21, 7); misl(3, 18, 7); misl(20, 15, 5); isl(28, 11, 4); misl(9, 11, 5);
      b.fill(29, 21, 2, 2, T.CRATE); b.mfill(19, 20, 1, 1, T.CRATE);
      b.mplat(1, 13, 3); b.plat(26, 18, 8); b.mplat(15, 7, 4);
    },
  },
  {
    name: 'Frozen Peaks', theme: 'snow', spawns: [[7, 24], [52, 24]],
    build(b) {
      b.fill(24, 22, 12, 3, T.STONE); b.fill(26, 25, 8, 1, T.STONE); b.fill(28, 26, 4, 1, T.STONE);
      b.mfill(3, 24, 9, 2, T.STONE); b.mfill(5, 26, 5, 1, T.STONE);
      b.mplat(13, 21, 5); b.mfill(17, 17, 4, 1, T.STONE); b.mfill(17, 18, 1, 1, T.BRICK);
      b.plat(27, 17, 6); b.mplat(7, 16, 5); b.mplat(2, 11, 4); b.mfill(12, 12, 3, 1, T.BRICK);
      b.plat(26, 11, 8); b.mplat(19, 9, 3);
      b.fill(29, 20, 2, 2, T.CRATE); b.mfill(10, 23, 1, 1, T.CRATE);
    },
  },
  {
    name: 'Lava Core', theme: 'volcano', spawns: [[5, 20], [54, 20]],
    build(b) {
      b.mfill(2, 20, 8, 3, T.STONE); b.mfill(4, 23, 4, 2, T.STONE); b.mfill(5, 25, 2, 1, T.STONE);
      b.mfill(17, 24, 6, 2, T.STONE); b.mfill(18, 26, 4, 1, T.STONE);
      b.fill(26, 18, 8, 2, T.STONE); b.fill(27, 20, 6, 1, T.STONE); b.fill(26, 16, 1, 2, T.BRICK); b.fill(33, 16, 1, 2, T.BRICK);
      b.mplat(10, 20, 6); b.mplat(12, 15, 5); b.mplat(4, 13, 5); b.plat(25, 11, 10); b.mplat(19, 7, 3);
      b.fill(29, 16, 2, 2, T.CRATE); b.mfill(8, 19, 1, 1, T.CRATE);
    },
  },
  {
    name: 'Jungle Temple', theme: 'jungle', spawns: [[6, 22], [53, 22]],
    build(b) {
      b.fill(18, 27, 24, 2, T.STONE); b.fill(20, 29, 20, 1, T.STONE);
      b.fill(21, 24, 18, 3, T.BRICK); b.fill(24, 21, 12, 3, T.BRICK); b.fill(27, 18, 6, 3, T.BRICK);
      b.mfill(2, 22, 9, 2, T.STONE); b.mfill(4, 24, 5, 2, T.STONE);
      b.mplat(11, 19, 5); b.mplat(4, 15, 5); b.mplat(14, 12, 4); b.plat(27, 12, 6); b.mplat(21, 8, 3);
      b.mfill(9, 21, 1, 1, T.CRATE); b.fill(29, 16, 2, 2, T.CRATE);
    },
  },
  {
    name: 'Neon City', theme: 'neon', spawns: [[5, 20], [54, 20]],
    build(b) {
      b.mfill(2, 20, 7, 14, T.BRICK); b.mfill(2, 20, 7, 1, T.STONE);
      b.mfill(13, 24, 6, 10, T.BRICK); b.mfill(13, 24, 6, 1, T.STONE);
      b.fill(25, 22, 10, 12, T.BRICK); b.fill(25, 22, 10, 1, T.STONE);
      b.mplat(9, 17, 4); b.mplat(19, 19, 5); b.plat(26, 15, 8); b.mplat(14, 12, 5); b.mplat(4, 12, 3); b.plat(28, 8, 4);
      b.fill(29, 20, 2, 2, T.CRATE); b.mfill(7, 19, 1, 1, T.CRATE);
    },
  },
  {
    name: 'Desert Pyramid', theme: 'desert', spawns: [[7, 23], [52, 23]],
    build(b) {
      b.fill(20, 26, 20, 2, T.STONE); b.fill(22, 28, 16, 1, T.STONE); b.fill(25, 29, 10, 1, T.STONE);
      b.fill(22, 24, 16, 2, T.BRICK); b.fill(24, 22, 12, 2, T.BRICK); b.fill(26, 20, 8, 2, T.BRICK); b.fill(28, 18, 4, 2, T.BRICK);
      b.mfill(3, 23, 9, 3, T.STONE); b.mfill(5, 26, 5, 1, T.STONE);
      b.mplat(13, 20, 5); b.mplat(6, 16, 5); b.mplat(15, 13, 4); b.plat(26, 13, 8); b.mplat(22, 9, 3); b.mplat(2, 11, 3);
      b.mfill(10, 22, 1, 1, T.CRATE); b.fill(29, 16, 2, 2, T.CRATE);
    },
  },
  {
    name: 'Space Station', theme: 'space', spawns: [[7, 21], [52, 21]],
    build(b) {
      b.fill(22, 24, 16, 2, T.STONE); b.fill(24, 26, 12, 1, T.STONE); b.fill(28, 27, 4, 1, T.STONE);
      b.mfill(3, 21, 10, 2, T.STONE); b.mfill(5, 23, 6, 1, T.STONE);
      b.mplat(14, 19, 5); b.mplat(8, 14, 5); b.mfill(19, 16, 3, 1, T.BRICK); b.plat(26, 18, 8);
      b.mplat(16, 10, 4); b.plat(27, 11, 6); b.mplat(3, 9, 3); b.plat(29, 6, 2);
      b.mfill(12, 20, 1, 1, T.CRATE); b.fill(29, 22, 2, 2, T.CRATE);
    },
  },
  {
    name: 'Autumn Village', theme: 'autumn', spawns: [[6, 23], [53, 23]],
    build(b) {
      b.fill(14, 27, 32, 2, T.STONE); b.fill(16, 29, 28, 1, T.STONE); b.fill(20, 30, 20, 1, T.STONE);
      b.mfill(17, 24, 4, 3, T.BRICK); b.mplat(16, 23, 6);
      b.mfill(2, 23, 8, 3, T.STONE); b.mfill(4, 26, 4, 1, T.STONE);
      b.mplat(9, 19, 5); b.mplat(3, 14, 4); b.mplat(13, 15, 5); b.plat(26, 20, 8); b.plat(27, 14, 6); b.mplat(21, 10, 3);
      b.mfill(23, 26, 1, 1, T.CRATE); b.fill(29, 25, 2, 2, T.CRATE);
    },
  },
  {
    name: 'Pirate Cove', theme: 'beach', spawns: [[7, 22], [52, 22]],
    build(b) {
      b.mfill(3, 22, 12, 2, T.BRICK); b.mfill(4, 24, 10, 1, T.BRICK); b.mfill(6, 25, 6, 1, T.BRICK); b.mfill(2, 20, 2, 2, T.BRICK);
      b.mplat(8, 18, 3); b.mplat(6, 14, 7);
      b.fill(25, 25, 10, 2, T.STONE); b.fill(27, 27, 6, 1, T.STONE);
      b.mplat(17, 21, 5); b.mplat(13, 17, 3); b.plat(26, 20, 8); b.plat(26, 14, 8); b.mplat(19, 10, 3); b.mplat(2, 9, 3);
      b.mfill(14, 21, 1, 1, T.CRATE); b.fill(29, 23, 2, 2, T.CRATE);
    },
  },
  {
    name: 'Haunted Graveyard', theme: 'spooky', spawns: [[6, 23], [53, 23]],
    build(b) {
      b.mfill(2, 23, 11, 3, T.STONE); b.mfill(4, 26, 7, 1, T.STONE); b.mfill(9, 21, 1, 2, T.BRICK); b.mfill(12, 22, 1, 1, T.BRICK);
      b.fill(22, 25, 16, 3, T.STONE); b.fill(24, 28, 12, 1, T.STONE);
      b.fill(23, 20, 2, 5, T.BRICK); b.fill(35, 20, 2, 5, T.BRICK); b.fill(23, 19, 14, 1, T.STONE); b.fill(29, 23, 2, 2, T.CRATE);
      b.mplat(15, 21, 5); b.mplat(6, 17, 5); b.mplat(16, 14, 4); b.plat(27, 14, 6); b.mplat(3, 12, 3); b.mplat(21, 9, 3);
    },
  },
  {
    name: 'Coral Reef', theme: 'reef', spawns: [[8, 22], [51, 22]],
    build(b) {
      b.mfill(4, 22, 9, 2, T.STONE); b.mfill(6, 24, 5, 2, T.STONE); b.mfill(7, 26, 3, 1, T.STONE);
      b.fill(25, 26, 10, 2, T.STONE); b.fill(27, 28, 6, 1, T.STONE); b.fill(29, 22, 2, 4, T.BRICK);
      b.mfill(17, 22, 2, 3, T.BRICK); b.mfill(16, 25, 4, 1, T.STONE);
      b.mplat(12, 18, 4); b.mplat(19, 16, 4); b.plat(26, 17, 8); b.mplat(5, 15, 4); b.mplat(14, 11, 4); b.plat(27, 9, 6);
      b.mfill(11, 21, 1, 1, T.CRATE);
    },
  },
  {
    name: 'Cloud Kingdom', theme: 'clouds', spawns: [[9, 21], [50, 21]],
    build(b) {
      b.mfill(5, 21, 9, 2, T.STONE); b.mfill(7, 23, 5, 1, T.STONE);
      b.fill(24, 24, 12, 2, T.STONE); b.fill(26, 26, 8, 1, T.STONE); b.fill(24, 20, 2, 4, T.BRICK); b.fill(34, 20, 2, 4, T.BRICK); b.fill(29, 22, 2, 2, T.CRATE);
      b.mplat(16, 22, 4); b.mplat(19, 18, 4); b.plat(27, 17, 6); b.mplat(10, 16, 4); b.mplat(3, 12, 4); b.mplat(14, 11, 3); b.plat(26, 11, 8); b.mplat(21, 7, 3);
    },
  },
  {
    name: 'Crystal Caves', theme: 'crystal', spawns: [[6, 24], [53, 24]],
    build(b) {
      b.mfill(2, 24, 10, 3, T.STONE); b.mfill(4, 27, 6, 1, T.STONE);
      b.fill(20, 26, 20, 2, T.STONE); b.fill(22, 28, 16, 1, T.STONE);
      b.fill(10, 3, 40, 2, T.STONE); b.mfill(10, 5, 3, 2, T.STONE); b.mfill(18, 5, 1, 3, T.BRICK); b.fill(29, 5, 2, 2, T.BRICK);
      b.mfill(9, 23, 1, 1, T.CRATE); b.fill(29, 24, 2, 2, T.CRATE);
      b.mplat(13, 21, 5); b.mplat(6, 17, 4); b.mplat(17, 15, 5); b.plat(26, 19, 8); b.plat(27, 12, 6); b.mplat(12, 10, 4);
    },
  },
];

function loadMap(idx) {
  const m = MAPS[idx];
  world.map = m; world.theme = THEMES[m.theme];
  m.build(builder());
  world.base.set(world.tiles);
  world.regen = [];
  world.dirty = true;
  world.navVer = (world.navVer || 0) + 1;
  // lucky spawn spots
  world.spots = [];
  for (let ty = 1; ty < ROWS - 1; ty++) for (let tx = 1; tx < COLS - 1; tx++) {
    const under = tileAt(tx, ty + 1);
    if (tileAt(tx, ty) === 0 && tileAt(tx, ty - 1) === 0 && (isSolidT(under) || under === T.PLANK)) world.spots.push({ x: tx * TILE + 16, y: ty * TILE + 16 });
  }
  if (!world.canvas) { const [c, g] = makeCanvas(WORLD_W, WORLD_H); world.canvas = c; world.g = g; }
  buildBackground();
}

// ---------- tile rendering ----------
function renderTiles() {
  const g = world.g, th = world.theme;
  g.clearRect(0, 0, WORLD_W, WORLD_H);
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const t = tileAt(tx, ty); if (!t) continue;
    drawTile(g, tx, ty, t, th);
  }
  if (!world.shadow) { const [c, sg] = makeCanvas(WORLD_W, WORLD_H); world.shadow = c; world.sg = sg; }
  const sg = world.sg;
  sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, WORLD_W, WORLD_H);
  sg.drawImage(world.canvas, 0, 0);
  sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#000000'; sg.fillRect(0, 0, WORLD_W, WORLD_H);
  sg.globalCompositeOperation = 'source-over';
  world.dirty = false;
}
function drawTile(g, tx, ty, t, th) {
  const x = tx * TILE, y = ty * TILE, h = hash2(tx, ty);
  const up = tileAt(tx, ty - 1), dn = tileAt(tx, ty + 1), lf = tileAt(tx - 1, ty), rt = tileAt(tx + 1, ty);
  if (t === T.STONE) {
    g.fillStyle = shade(th.stone, (h - 0.5) * 0.12); g.fillRect(x, y, TILE, TILE);
    // cracks / specks
    g.fillStyle = 'rgba(0,0,0,0.16)';
    for (let k = 0; k < 3; k++) { const a = hash2(tx * 7 + k, ty * 13 - k); g.fillRect(x + 3 + a * 24, y + 6 + hash2(tx + k, ty * 3) * 22, 3 + a * 3, 2); }
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(x + 4 + h * 18, y + 10 + h * 10, 6, 2);
    // edges
    if (!isSolidT(lf)) { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x, y, 3, TILE); }
    if (!isSolidT(rt)) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + TILE - 3, y, 3, TILE); }
    if (!isSolidT(dn)) {
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + TILE - 4, TILE, 4);
      // hanging rocks
      g.fillStyle = shade(th.stone, -0.25);
      g.beginPath(); g.moveTo(x + 4, y + TILE); g.lineTo(x + 10 + h * 8, y + TILE + 5 + h * 7); g.lineTo(x + 22 + h * 4, y + TILE); g.fill();
    }
    if (!isSolidT(up)) {
      g.fillStyle = th.topDark; g.fillRect(x, y, TILE, 10);
      g.fillStyle = th.top; g.fillRect(x, y, TILE, 7);
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y, TILE, 2);
      // drips
      g.fillStyle = th.topDark;
      for (let k = 0; k < 4; k++) { const d = hash2(tx * 3 + k, ty); g.fillRect(x + k * 8, y + 10, 8, 1 + d * 6); }
      // grass blades
      g.fillStyle = th.top;
      for (let k = 0; k < 5; k++) {
        const bx = x + 2 + k * 6 + hash2(tx + k * 11, ty) * 3, bh = 3 + hash2(tx * 5, ty + k) * 6;
        g.beginPath(); g.moveTo(bx, y + 1); g.lineTo(bx + 2, y - bh); g.lineTo(bx + 4, y + 1); g.fill();
      }
      if (h > 0.82) { g.fillStyle = ['#ffffff', '#ffe066', '#ff7ab8'][Math.floor(h * 100) % 3]; g.beginPath(); g.arc(x + 8 + h * 14, y - 4, 2.5, 0, TAU); g.fill(); }
    }
  } else if (t === T.BRICK) {
    g.fillStyle = shade(th.brick, -0.4); g.fillRect(x, y, TILE, TILE);
    for (let r = 0; r < 2; r++) {
      const off = ((ty + r) % 2) * 8;
      for (let c = -1; c < 2; c++) {
        const bx = x + c * 16 + off, by = y + r * 16;
        const sx = Math.max(bx + 1, x), ex = Math.min(bx + 15, x + TILE);
        if (ex <= sx) continue;
        g.fillStyle = shade(th.brick, (hash2(tx * 4 + c, ty * 2 + r) - 0.5) * 0.22);
        g.fillRect(sx, by + 1, ex - sx, 14);
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(sx, by + 1, ex - sx, 2);
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(sx, by + 13, ex - sx, 2);
      }
    }
    if (!isSolidT(up)) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, TILE, 2); }
  } else if (t === T.CRATE) {
    const c = th.crate;
    g.fillStyle = shade(c, -0.45); g.fillRect(x, y, TILE, TILE);
    g.fillStyle = c; g.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    g.fillStyle = shade(c, 0.12);
    for (let k = 0; k < 3; k++) g.fillRect(x + 4, y + 5 + k * 8, TILE - 8, 5);
    g.strokeStyle = shade(c, -0.4); g.lineWidth = 4;
    g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + TILE - 4, y + TILE - 4); g.stroke();
    g.strokeStyle = shade(c, -0.5); g.lineWidth = 3; g.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
    g.fillStyle = '#ddd'; [[6, 6], [26, 6], [6, 26], [26, 26]].forEach(([a, b]) => g.fillRect(x + a - 1, y + b - 1, 2, 2));
  } else if (t === T.PLANK) {
    const c = th.plank;
    g.fillStyle = shade(c, -0.4); g.fillRect(x, y + 2, TILE, 11);
    g.fillStyle = c; g.fillRect(x, y, TILE, 10);
    g.fillStyle = shade(c, 0.25); g.fillRect(x, y, TILE, 2);
    g.fillStyle = shade(c, -0.25); g.fillRect(x + 6 + h * 10, y + 4, 10, 1.5);
    g.fillStyle = shade(c, -0.5); g.fillRect(x + (tx % 2 ? 0 : 31), y, 1, 10);
    // supports
    if (lf !== T.PLANK || rt !== T.PLANK) {
      const sx = lf !== T.PLANK ? x + 4 : x + TILE - 10;
      g.fillStyle = shade(c, -0.3);
      g.beginPath(); g.moveTo(sx, y + 10); g.lineTo(sx + 6, y + 10); g.lineTo(sx + 3, y + 20); g.fill();
    }
    g.fillStyle = '#c8c8c8'; g.fillRect(x + 3, y + 4, 2, 2); g.fillRect(x + 27, y + 4, 2, 2);
  }
}

// ---------- background ----------
function buildBackground() {
  const th = world.theme;
  world.layers = [];
  const cols = [th.m1, th.m2, th.m3];
  for (let L = 0; L < 3; L++) {
    const [c, g] = makeCanvas(2400, 520);
    const ph = [rand(TAU), rand(TAU), rand(TAU), rand(TAU)];
    const pts = [];
    for (let x = 0; x <= 2400; x += 16) {
      const u = x / 2400 * TAU;
      let hgt = 0;
      if (L === 0) hgt = 230 + Math.sin(u * 3 + ph[0]) * 90 + Math.sin(u * 7 + ph[1]) * 45 + Math.abs(Math.sin(u * 13 + ph[2])) * 40;
      else if (L === 1) hgt = 160 + Math.sin(u * 4 + ph[0]) * 70 + Math.sin(u * 11 + ph[1]) * 30 + Math.sin(u * 23 + ph[3]) * 10;
      else hgt = 90 + Math.sin(u * 5 + ph[2]) * 35 + Math.sin(u * 17 + ph[0]) * 14;
      pts.push([x, 520 - hgt]);
    }
    const gr = g.createLinearGradient(0, 120, 0, 520);
    gr.addColorStop(0, cols[L]); gr.addColorStop(1, shade(cols[L], -0.35));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 520); pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(2400, 520); g.closePath(); g.fill();
    // ridge highlight
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 3; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1] + 2) : g.moveTo(p[0], p[1] + 2)); g.stroke();
    if (L === 0 && (world.map.theme === 'day' || world.map.theme === 'snow')) {
      // snowcaps
      g.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 1; i < pts.length - 1; i++) {
        if (pts[i][1] < pts[i - 1][1] && pts[i][1] < pts[i + 1][1] && pts[i][1] < 520 - 260) {
          g.beginPath(); g.moveTo(pts[i][0] - 30, pts[i][1] + 30); g.lineTo(pts[i][0], pts[i][1]); g.lineTo(pts[i][0] + 30, pts[i][1] + 30); g.fill();
        }
      }
    }
    if (L === 2) {
      // little trees / towers silhouettes
      g.fillStyle = shade(cols[L], -0.2);
      for (let i = 0; i < 40; i++) {
        const x = rand(2400), idx = Math.min(pts.length - 1, Math.round(x / 16)), y = pts[idx][1];
        const s = rand(14, 30);
        g.beginPath(); g.moveTo(x - s * 0.5, y + 4); g.lineTo(x, y - s * 1.6); g.lineTo(x + s * 0.5, y + 4); g.fill();
      }
    }
    world.layers.push(c);
  }
  world.clouds = [];
  for (let i = 0; i < 14; i++) world.clouds.push({ x: rand(-200, 2600), y: rand(20, 360), s: rand(0.5, 1.4), v: rand(6, 22), puffs: Array.from({ length: randi(4, 7) }, (_, k) => [k * 28 + rand(-6, 6), rand(-14, 6), rand(20, 36)]) });
  world.stars = [];
  for (let i = 0; i < 160; i++) world.stars.push({ x: rand(W), y: rand(H * 0.75), s: rand(0.6, 2), p: rand(TAU) });
  world.skyGrad = null;
}
function drawBackground(ctx) {
  const th = world.theme, cam = G.cam;
  // sky gradient + sun/moon glow are baked into one cached image (cheap on phones)
  const key = [VL, VR, VT, VB, th.sky].join();
  if (!world.sky || world.skyKey !== key) {
    const w = Math.ceil(VR - VL), h = Math.ceil(VB - VT);
    const [cv, g] = makeCanvas(w, h);
    g.translate(-VL, -VT);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, th.sky[0]); gr.addColorStop(0.6, th.sky[1]); gr.addColorStop(1, th.sky[2]);
    g.fillStyle = gr; g.fillRect(VL, VT, w, h);
    if (th.sun) { glow(g, W * 0.78, H * 0.2, 260, th.sun, 0.55); g.fillStyle = th.sun; g.beginPath(); g.arc(W * 0.78, H * 0.2, 46, 0, TAU); g.fill(); }
    if (th.moon) {
      const sx = W * 0.8, sy = H * 0.18;
      glow(g, sx, sy, 200, '#8fa8ff', 0.5);
      g.fillStyle = '#eef2ff'; g.beginPath(); g.arc(sx, sy, 40, 0, TAU); g.fill();
      g.fillStyle = 'rgba(150,160,210,0.5)';
      [[-12, -8, 9], [10, 6, 7], [-4, 14, 5], [14, -14, 4]].forEach(([a, b, r]) => { g.beginPath(); g.arc(sx + a, sy + b, r, 0, TAU); g.fill(); });
    }
    world.sky = cv; world.skyKey = key;
  }
  ctx.drawImage(world.sky, VL, VT);
  const t = G.time;
  if (th.stars) {
    ctx.fillStyle = '#ffffff';
    for (const s of world.stars) { ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + s.p)); ctx.fillRect(s.x, s.y, s.s, s.s); }
    ctx.globalAlpha = 1;
  }
  const px = (cam.x - WORLD_W / 2), py = (cam.y - WORLD_H / 2);
  // clouds (far)
  for (const c of world.clouds) {
    let x = ((c.x + t * c.v - px * 0.08 * c.s) % 2800 + 2800) % 2800 - 300;
    const y = c.y - py * 0.05;
    if (!c.img) {
      // pre-render each cloud once instead of drawing its puffs every frame
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of c.puffs) { x0 = Math.min(x0, (p[0] - p[2]) * c.s); x1 = Math.max(x1, (p[0] + p[2]) * c.s); y0 = Math.min(y0, (p[1] - p[2]) * c.s); y1 = Math.max(y1, (p[1] + p[2]) * c.s); }
      const [cv, g] = makeCanvas(Math.ceil(x1 - x0) + 4, Math.ceil(y1 - y0) + 4);
      g.fillStyle = th.cloud;
      for (const p of c.puffs) { g.beginPath(); g.arc(p[0] * c.s - x0 + 2, p[1] * c.s - y0 + 2, p[2] * c.s, 0, TAU); g.fill(); }
      c.img = cv; c.ox = x0 - 2; c.oy = y0 - 2;
    }
    ctx.globalAlpha = th.cloudA * (0.5 + c.s * 0.35);
    ctx.drawImage(c.img, x + c.ox, y + c.oy);
  }
  ctx.globalAlpha = 1;
  // mountain layers
  const pars = [0.08, 0.16, 0.26], ys = [H - 470, H - 400, H - 330];
  for (let L = 0; L < 3; L++) {
    const off = ((px * pars[L]) % 2400 + 2400) % 2400;
    const y = ys[L] - py * pars[L] * 0.5 + 40;
    for (let k = -1; k <= 1; k++) { const lx = k * 2400 - off; if (lx < VR && lx + 2400 > VL) ctx.drawImage(world.layers[L], lx, y); }
    if (y + 520 < VB) { ctx.fillStyle = shade([th.m1, th.m2, th.m3][L], -0.35); ctx.fillRect(VL, y + 519, VR - VL, VB - y - 519); }
  }
}
function drawWorldFog(ctx) {
  // danger void at bottom of world
  const th = world.theme;
  const gr = ctx.createLinearGradient(0, WORLD_H - 220, 0, WORLD_H + 300);
  gr.addColorStop(0, rgba(th.fog, 0)); gr.addColorStop(0.5, rgba(th.fog, 0.55)); gr.addColorStop(1, rgba(th.fog, 0.95));
  ctx.fillStyle = gr; ctx.fillRect(-1500, WORLD_H - 220, WORLD_W + 3000, 1400);
}
function spawnAmbient(dt) {
  const th = world.theme, cam = G.cam;
  const vw = W / cam.z, vh = H / cam.z;
  if (Math.random() > dt * 10) return;
  const x = cam.x + rand(-vw / 2, vw / 2), y = cam.y + rand(-vh / 2, vh / 2);
  switch (th.ambient) {
    case 'pollen': P({ x, y, vx: rand(10, 40), vy: rand(-10, 10), life: rand(3, 6), size: rand(1.5, 3), color: pick(['#ffffff', '#fff4a8']), alpha: 0.7, shrink: false }); break;
    case 'dust': P({ x, y, vx: rand(-15, 15), vy: rand(-20, -5), life: rand(3, 6), size: rand(1, 2.5), color: '#ffd9a0', glow: true, alpha: 0.6 }); break;
    case 'fireflies': P({ x, y, vx: rand(-20, 20), vy: rand(-20, 20), life: rand(2, 5), size: rand(1.5, 3), color: pick(['#c8ff6a', '#fff27a']), glow: true }); break;
    case 'snow': P({ x, y: y - vh * 0.6, vx: rand(-30, 10), vy: rand(40, 90), life: rand(5, 9), size: rand(1.5, 3.5), color: '#ffffff', alpha: 0.9, shrink: false }); break;
    case 'embers': P({ x, y: y + vh * 0.3, vx: rand(-20, 20), vy: rand(-90, -40), life: rand(2, 4), size: rand(1.5, 3), color: pick(['#ffb02a', '#ff6a1a', '#ffdd55']), glow: true }); break;
    case 'leaves': P({ type: 'square', x, y: y - vh * 0.5, vx: rand(10, 50), vy: rand(30, 70), life: rand(5, 8), size: rand(3, 5), color: pick(th.leaves || ['#4ac84a', '#2a8a3a', '#9ae05a']), vr: rand(-3, 3), alpha: 0.85, shrink: false }); break;
    case 'neon': P({ x, y, vx: 0, vy: rand(-25, -8), life: rand(2, 4), size: rand(1.5, 3), color: pick(['#3af0ff', '#ff4ad8', '#b06aff']), glow: true }); break;
    case 'bubbles': P({ x, y: y + vh * 0.4, vx: rand(-10, 10), vy: rand(-60, -25), life: rand(2, 4), size: rand(2, 4), color: pick(['#ffffff', '#bff0ff']), alpha: 0.6, shrink: false }); break;
    case 'space': if (Math.random() < 0.3) P({ type: 'star', x, y, vx: rand(-60, -20), vy: rand(-5, 5), life: rand(1.5, 3), size: rand(1.5, 3), color: pick(['#ffffff', '#c8b8ff', '#9ae8ff']), glow: true, vr: 1 }); else P({ x, y, vx: rand(-8, 8), vy: rand(-8, 8), life: rand(2, 4), size: rand(1, 2), color: '#ffffff', glow: true, alpha: 0.7 }); break;
    case 'sparkle': P({ type: 'star', x, y, vx: 0, vy: rand(-15, -4), life: rand(1, 2.5), size: rand(2, 4), color: pick(['#ffffff', '#ffe0f4', '#c8fff0']), glow: true, vr: 1 }); break;
  }
}
