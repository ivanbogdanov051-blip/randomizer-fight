'use strict';
// ============================================================
//  CORE: constants, math, particles, glow, audio, input
// ============================================================
const W = 1280, H = 720;
// visible area in logical units (wider/taller than W x H on screens that aren't 16:9)
let VL = 0, VR = W, VT = 0, VB = H;
const IS_TOUCH = typeof window !== 'undefined' && (('ontouchstart' in window) || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
// graphics quality: every device starts at full quality with all effects.
// If the frame rate is too low it only lowers resolution / particle amount a bit — effects are never switched off.
const Q = { lvl: 2, auto: true, dpr: [1.4, 1.7, 2], parts: [1500, 2000, 2600], skip: [0.2, 0.08, 0] };
const TILE = 32, COLS = 60, ROWS = 34;
const WORLD_W = COLS * TILE, WORLD_H = ROWS * TILE;
const GRAV = 1900;
const TAU = Math.PI * 2;
const DT = 1 / 120;
const FONT = "'Lilita One','Arial Black',Impact,sans-serif";
const F = s => `${s}px ${FONT}`;
const EMOJI = s => `${s}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;

// global game state (filled in game.js)
const G = {
  state: 'menu', players: [], objs: [], lucky: [], feed: [],
  time: 0, shake: 0, hitstop: 0, flash: 0, flashColor: '#ffffff', slowmo: 1,
  demo: true, cam: { x: WORLD_W / 2, y: WORLD_H / 2, z: 0.7 }, tsFx: 0,
};

// ---------- math ----------
function rand(a, b) { if (a === undefined) return Math.random(); if (b === undefined) return Math.random() * a; return a + Math.random() * (b - a); }
function randi(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
function approach(v, t, d) { return v < t ? Math.min(v + d, t) : Math.max(v - d, t); }
function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function easeOut(t) { return 1 - (1 - t) * (1 - t); }
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function hexRgb(hex) { const n = parseInt(hex.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgba(hex, a) { const c = hexRgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
function shade(hex, amt) {
  const c = hexRgb(hex);
  const f = v => clamp(Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt), 0, 255);
  return '#' + ((1 << 24) | (f(c[0]) << 16) | (f(c[1]) << 8) | f(c[2])).toString(16).slice(1);
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

// ---------- glow sprites ----------
const _glow = new Map();
function glowSprite(hex) {
  let s = _glow.get(hex); if (s) return s;
  const [c, g] = makeCanvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, rgba(hex, 1)); gr.addColorStop(0.22, rgba(hex, 0.6)); gr.addColorStop(0.55, rgba(hex, 0.18)); gr.addColorStop(1, rgba(hex, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _glow.set(hex, c); return c;
}
function glow(ctx, x, y, r, hex, a = 1) {
  const pa = ctx.globalAlpha, pc = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  ctx.drawImage(glowSprite(hex), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = pa; ctx.globalCompositeOperation = pc;
}

// ---------- particles ----------
const parts = [];
const MAX_PARTS = 2600;
function P(o) {
  if (!o.important && (parts.length >= Q.parts[Q.lvl] || (Q.skip[Q.lvl] && Math.random() < Q.skip[Q.lvl]))) return null;
  const p = {
    x: 0, y: 0, vx: 0, vy: 0, life: 0.5, size: 4, color: '#ffffff', type: 'dot', grav: 0, drag: 0,
    rot: 0, vr: 0, glow: false, fade: true, shrink: true, alpha: 1, ...o,
  };
  p.max = p.life; parts.push(p); return p;
}
function burst(x, y, n, o = {}) {
  const sp = o.speed || [50, 200], lf = o.life || [0.3, 0.7], sz = o.size || [2, 5];
  for (let i = 0; i < n; i++) {
    const a = o.angle !== undefined ? o.angle + rand(-(o.spread || 0), o.spread || 0) : rand(TAU);
    const s = rand(sp[0], sp[1]);
    const j = o.jit || 0;
    P({
      ...o, x: x + rand(-j, j), y: y + rand(-j, j),
      vx: Math.cos(a) * s + (o.bvx || 0), vy: Math.sin(a) * s + (o.bvy || 0),
      life: rand(lf[0], lf[1]), size: rand(sz[0], sz[1]),
      color: Array.isArray(o.color) ? pick(o.color) : (o.color || '#ffffff'),
      rot: rand(TAU), vr: rand(-12, 12),
    });
  }
}
function floatText(x, y, text, color = '#ffffff', size = 22, o = {}) {
  return P({ type: 'text', x, y, vx: rand(-25, 25), vy: -110, life: 0.9, text, color, size, grav: 160, shrink: false, important: true, ...o });
}
function toast(p, icon, text, color) {
  return P({ type: 'toast', follow: p, x: p.x, y: p.y, life: 1.8, icon, text, color, size: 20, shrink: false, important: true });
}
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    if (p.follow) { const t = 1 - p.life / p.max; p.x = p.follow.x; p.y = p.follow.y - p.follow.r - 34 - easeOut(Math.min(1, t * 2)) * 26; continue; }
    p.vy += p.grav * dt;
    if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.collide && typeof solidPx === 'function' && solidPx(p.x, p.y)) { p.y -= p.vy * dt; p.vy *= -0.35; p.vx *= 0.7; p.vr *= 0.5; }
  }
}
function drawParts(ctx, glowPass) {
  if (glowPass) ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!!p.glow !== glowPass) continue;
    const t = p.life / p.max;
    const a = (p.fade ? Math.min(1, t * 1.6) : 1) * p.alpha;
    const s = p.shrink ? p.size * (0.25 + 0.75 * t) : p.size;
    ctx.globalAlpha = a;
    switch (p.type) {
      case 'dot':
        if (glowPass) { ctx.drawImage(glowSprite(p.color), p.x - s * 2.2, p.y - s * 2.2, s * 4.4, s * 4.4); }
        else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill(); }
        break;
      case 'spark':
        ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, s * 0.7); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke();
        break;
      case 'smoke': {
        const ss = p.size * (0.6 + (1 - t) * 1.6);
        ctx.globalAlpha = a * 0.45; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, ss, 0, TAU); ctx.fill();
        break;
      }
      case 'square':
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        ctx.fillRect(-s / 2, -s / 2, s, s); ctx.rotate(-p.rot); ctx.translate(-p.x, -p.y);
        break;
      case 'ring':
        ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(0.5, (p.lw || 4) * t);
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.1, p.size + (1 - t) * (p.grow || 60)), 0, TAU); ctx.stroke();
        break;
      case 'star': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) { const r = k % 2 ? s * 0.35 : s; const an = k * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
        ctx.closePath(); ctx.fill(); ctx.restore();
        break;
      }
      case 'flash':
        ctx.drawImage(glowSprite(p.color), p.x - p.size * t, p.y - p.size * t, p.size * 2 * t, p.size * 2 * t);
        break;
      case 'icon':
        drawIcon(ctx, p.icon, p.x, p.y, s * 2, p.rot * 0.2);
        break;
      case 'text': {
        const age = 1 - t;
        const sc = age < 0.12 ? 0.4 + (age / 0.12) * 0.9 : age < 0.22 ? 1.3 - (age - 0.12) * 3 : 1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
        ctx.font = F(p.size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(3, p.size / 5); ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineJoin = 'round';
        ctx.strokeText(p.text, 0, 0); ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0);
        ctx.restore();
        break;
      }
      case 'toast': {
        const age = 1 - t;
        const sc = age < 0.15 ? easeOutBack(age / 0.15) : 1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
        ctx.font = F(p.size); const tw = ctx.measureText(p.text).width;
        const bw = tw + 46, bh = 34;
        ctx.fillStyle = 'rgba(10,12,30,0.82)'; roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = p.color; ctx.lineWidth = 2.5; ctx.stroke();
        drawIcon(ctx, p.icon, -bw / 2 + 20, 1, 24); ctx.textBaseline = 'middle';
        ctx.font = F(p.size); ctx.fillStyle = p.color; ctx.textAlign = 'left';
        ctx.fillText(p.text, -bw / 2 + 36, 1);
        ctx.restore();
        break;
      }
    }
  }
  ctx.globalAlpha = 1;
  if (glowPass) ctx.globalCompositeOperation = 'source-over';
}

function shake(a) { G.shake = Math.max(G.shake, a); }

// ---------- audio (synthesized) ----------
const AudioSys = {
  ctx: null, master: null, muted: false, noiseBuf: null, last: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.32; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  tone(f, dur, type = 'square', vol = 0.15, f2 = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.3, freq = 1200, ftype = 'lowpass', delay = 0, f2 = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const fl = this.ctx.createBiquadFilter(); fl.type = ftype; fl.frequency.setValueAtTime(freq, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t, rand(0.5)); s.stop(t + dur + 0.02);
  },
};
const SFX = {
  jump: a => a.tone(280, 0.12, 'square', 0.06, 560),
  djump: a => { a.tone(420, 0.12, 'square', 0.06, 820); a.noise(0.1, 0.06, 3000, 'highpass'); },
  land: a => a.noise(0.08, 0.1, 500),
  hit: a => { a.noise(0.09, 0.25, 2200); a.tone(180, 0.08, 'square', 0.08, 90); },
  bighit: a => { a.noise(0.2, 0.4, 1600, 'lowpass', 0, 300); a.tone(140, 0.2, 'sawtooth', 0.12, 50); },
  boom: a => { a.noise(0.6, 0.55, 900, 'lowpass', 0, 80); a.tone(90, 0.4, 'sine', 0.35, 30); },
  nuke: a => { a.noise(1.8, 0.7, 700, 'lowpass', 0, 40); a.tone(60, 1.5, 'sine', 0.5, 20); },
  shoot: a => { a.noise(0.12, 0.3, 3000, 'lowpass', 0, 600); a.tone(400, 0.08, 'square', 0.05, 100); },
  laser: a => a.tone(1400, 0.18, 'sawtooth', 0.08, 200),
  zap: a => { a.noise(0.4, 0.4, 4000, 'highpass'); a.tone(70, 0.3, 'sawtooth', 0.15, 40); },
  pickup: a => { a.tone(660, 0.08, 'square', 0.07); a.tone(990, 0.12, 'square', 0.07, null, 0.07); },
  lucky: a => { [523, 659, 784, 1047].forEach((f, i) => a.tone(f, 0.14, 'triangle', 0.12, null, i * 0.06)); a.noise(0.2, 0.08, 6000, 'highpass'); },
  whoosh: a => a.noise(0.14, 0.12, 1800, 'bandpass', 0, 500),
  slash: a => { a.noise(0.12, 0.18, 4000, 'highpass', 0, 1500); },
  whip: a => { a.noise(0.05, 0.4, 6000, 'highpass', 0.12); a.tone(1800, 0.05, 'square', 0.06, 900, 0.12); },
  freeze: a => { a.tone(1800, 0.3, 'sine', 0.08, 600); a.noise(0.3, 0.12, 6000, 'highpass'); },
  snap: a => { a.noise(0.08, 0.6, 3000); a.tone(220, 0.15, 'square', 0.15, 60); },
  pop: a => a.tone(600, 0.08, 'sine', 0.15, 1200),
  heal: a => { [440, 554, 659, 880].forEach((f, i) => a.tone(f, 0.2, 'sine', 0.1, null, i * 0.07)); },
  power: a => { a.tone(200, 0.35, 'sawtooth', 0.08, 900); },
  death: a => { a.tone(500, 0.5, 'square', 0.12, 60); a.noise(0.5, 0.3, 1200, 'lowpass', 0, 100); },
  ko: a => { a.noise(0.8, 0.5, 2000, 'lowpass', 0, 80); a.tone(300, 0.6, 'sawtooth', 0.15, 40); },
  select: a => a.tone(880, 0.04, 'square', 0.04),
  click: a => a.tone(520, 0.06, 'square', 0.07, 780),
  throw: a => a.noise(0.12, 0.12, 1200, 'bandpass', 0, 2500),
  empty: a => a.tone(160, 0.1, 'square', 0.06, 120),
  spring: a => a.tone(200, 0.3, 'sine', 0.2, 900),
  slip: a => { a.tone(900, 0.3, 'sine', 0.12, 200); },
  tele: a => { a.tone(300, 0.25, 'sine', 0.12, 1500); a.tone(1500, 0.25, 'sine', 0.06, 300); },
  beep: a => a.tone(1200, 0.06, 'square', 0.06),
  jet: a => a.noise(0.09, 0.07, 700),
  count: a => a.tone(440, 0.18, 'square', 0.1),
  fight: a => { a.tone(660, 0.5, 'square', 0.12); a.tone(880, 0.5, 'square', 0.08, null, 0.05); },
  win: a => { [523, 659, 784, 1047, 1319].forEach((f, i) => a.tone(f, 0.3, 'triangle', 0.13, null, i * 0.11)); },
  buzz: a => a.tone(220, 0.25, 'sawtooth', 0.04, 240),
  shield: a => a.tone(1200, 0.12, 'triangle', 0.1, 1600),
  bonk: a => { a.tone(900, 0.06, 'square', 0.15); a.tone(300, 0.25, 'triangle', 0.15, 280, 0.04); },
};
function sfx(name) {
  if (G.demo || !AudioSys.ctx || AudioSys.muted) return;
  const now = performance.now();
  if (AudioSys.last[name] && now - AudioSys.last[name] < 35) return;
  AudioSys.last[name] = now;
  const f = SFX[name]; if (f) f(AudioSys);
}

// ---------- input ----------
const keys = {};
const edges = {};
const mouse = { x: 0, y: 0, down: false, click: false, wheel: 0, moved: false };
const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Slash', 'Enter']);
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('keydown', e => {
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) edges[e.code] = true;
    keys[e.code] = true;
    AudioSys.init();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}

const KEYMAPS = {
  // off = use the 2nd-hand item, offNext = change which item is in the 2nd hand (Shift + number also puts that slot there)
  p1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], down: ['KeyS'], use: ['KeyF'], off: ['KeyH'], offNext: ['KeyT'], alt: ['KeyG'], prev: ['KeyQ'], next: ['KeyE'], drop: ['KeyR'], slots: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'] },
  p2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'], use: ['Enter', 'NumpadEnter', 'Numpad0', 'Slash'], off: ['Numpad6', 'Semicolon'], offNext: ['Numpad9', 'BracketRight'], alt: ['ShiftRight', 'Numpad5'], prev: ['Comma', 'Numpad1'], next: ['Period', 'Numpad2'], drop: ['Quote', 'Numpad3'], slots: [] },
  solo: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp', 'Space'], down: ['KeyS', 'ArrowDown'], use: ['KeyF', 'KeyJ', 'Enter', 'Mouse0'], off: ['KeyH', 'KeyL', 'Mouse2'], offNext: ['KeyC'], alt: ['KeyG', 'KeyK', 'Mouse1'], prev: ['KeyQ', 'WheelUp'], next: ['KeyE', 'WheelDown'], drop: ['KeyR', 'KeyX'], slots: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'] },
};
class HumanCtrl {
  constructor(map) { this.map = KEYMAPS[map]; }
  read(p, ev) {
    const m = this.map;
    const any = list => list.some(k => keys[k]);
    const anyE = list => list.some(k => ev[k]);
    let slot = -1, offSlot = -1;
    const shift = keys.ShiftLeft && m !== KEYMAPS.p2;
    m.slots.forEach((k, i) => { if (ev[k]) { if (shift) offSlot = i; else slot = i; } });
    if (m.touch) for (let i = 0; i < 5; i++) if (ev['TSlot' + (i + 1)]) slot = i;
    // aim: mouse on computer (single-player / online keymap), drag/joystick on touch screens
    let aim = null;
    if (m.touch && typeof TOUCH !== 'undefined' && TOUCH.on) aim = touchAim();
    else if (m === KEYMAPS.solo && mouse.aim && typeof G !== 'undefined' && G.cam && p) {
      const wx = (mouse.x - W / 2) / G.cam.z + G.cam.x, wy = (mouse.y - H / 2) / G.cam.z + G.cam.y;
      aim = Math.atan2(wy - p.y, wx - p.x);
    }
    if (m === KEYMAPS.solo && (ev.KeyF || ev.KeyJ || ev.Enter || ev.KeyH || ev.KeyL)) mouse.aim = false;
    return {
      aim,
      left: any(m.left), right: any(m.right), jump: any(m.jump), down: any(m.down),
      jumpP: anyE(m.jump), downP: anyE(m.down), useP: anyE(m.use), use: any(m.use), altP: anyE(m.alt || []),
      prev: anyE(m.prev), next: anyE(m.next), drop: anyE(m.drop), slot,
      offP: anyE(m.off || []), offNext: anyE(m.offNext || []), offSlot,
    };
  }
}
