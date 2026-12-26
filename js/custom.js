'use strict';
// ============================================================
//  CUSTOMIZE: nickname, main color, hat and body pattern (saved on this device)
// ============================================================
const PROFILE = { name: 'PLAYER', color: '#ff5a5f', hat: '', pat: '' };
const SKIN_COLORS = ['#ff5a5f', '#ff8a3a', '#ffc23a', '#ffe14a', '#a8e84a', '#4ae86a', '#2ac8a0', '#3ad8ff', '#3fa7ff', '#4a6aff',
  '#7a5aff', '#b06aff', '#ff6ad8', '#ff7ab8', '#f4f4f8', '#9aa0b0', '#4a4e5a', '#8a5a3a'];
const HATS = [
  { id: '', name: 'None' }, { id: 'crown', name: 'Crown' }, { id: 'cap', name: 'Cap' }, { id: 'wizard', name: 'Wizard' }, { id: 'tophat', name: 'Top Hat' },
  { id: 'horns', name: 'Devil Horns' }, { id: 'halo', name: 'Halo' }, { id: 'cat', name: 'Cat Ears' }, { id: 'headphones', name: 'Headphones' },
  { id: 'ninja', name: 'Ninja Band' }, { id: 'viking', name: 'Viking' }, { id: 'shades', name: 'Shades' }, { id: 'party', name: 'Party Hat' },
  { id: 'flower', name: 'Flower' }, { id: 'mustache', name: 'Mustache' }, { id: 'pirate', name: 'Pirate' }, { id: 'antenna', name: 'Alien' }, { id: 'chef', name: 'Chef' },
];
const PATTERNS = [
  { id: '', name: 'Plain' }, { id: 'stripes', name: 'Stripes' }, { id: 'spots', name: 'Spots' }, { id: 'stars', name: 'Stars' }, { id: 'checker', name: 'Checker' },
  { id: 'camo', name: 'Camo' }, { id: 'gold', name: 'Gold' }, { id: 'galaxy', name: 'Galaxy' }, { id: 'rainbow', name: 'Rainbow' },
];
const CUST = { preview: null, nameFocus: false, input: null };
const NAME_BOX = { x: 470, y: 132, w: 360, h: 46 };
// where the look is kept: IU Arena's storage inside the Arena, this browser's localStorage everywhere else
const STORE = { last: null, touched: false, timer: null };
const iuStorage = () => (globalThis.IUArena && globalThis.IUArena.storage) || null;
(function loadProfile() {
  const use = text => {
    try { const s = JSON.parse(text || 'null'); if (s && !STORE.touched) { Object.assign(PROFILE, cleanProfile(s)); STORE.last = profileJson(); } } catch (e) { }
  };
  try {
    const iu = iuStorage(), v = iu ? iu.getItem('progress.v1') : localStorage.getItem('rf_profile');
    STORE.last = profileJson();
    if (v && typeof v.then === 'function') v.then(use, () => { }); else use(v);
  } catch (e) { }
})();
function cleanProfile(s) {
  const o = {};
  if (s && typeof s.name === 'string') { const n = s.name.toUpperCase().replace(/[^A-Z0-9 _\-!?.]/g, '').trim().slice(0, 12); if (n) o.name = n; }
  if (s && /^#[0-9a-fA-F]{6}$/.test(s.color || '')) o.color = s.color.toLowerCase();
  if (s && HATS.some(h => h.id === s.hat)) o.hat = s.hat;
  if (s && PATTERNS.some(h => h.id === s.pat)) o.pat = s.pat;
  return o;
}
function profileJson() { return JSON.stringify(iuStorage() ? Object.assign({ v: 1 }, PROFILE) : PROFILE); }
function profileText() { const c = cleanProfile(PROFILE); return [c.name || 'PLAYER', c.color, c.hat, c.pat].join('|'); }
// only real changes are written, so an old tab that is just looking never overwrites a newer look
function saveProfile() {
  if (profileJson() === STORE.last) return;
  STORE.touched = true;
  if (!iuStorage()) { storeProfile(); return; }
  if (!STORE.timer) STORE.timer = setTimeout(storeProfile, 400); // dragging the color slider changes it every frame
}
async function storeProfile(force) {
  clearTimeout(STORE.timer); STORE.timer = null;
  const json = profileJson(), iu = iuStorage();
  if (json === STORE.last && force !== true) return true;
  STORE.last = json;
  try { if (iu) await iu.setItem('progress.v1', json); else localStorage.setItem('rf_profile', json); return true; } catch (e) { STORE.last = null; return false; }
}
window.addEventListener('pagehide', () => { if (STORE.timer) storeProfile(); });
function hslHex(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return '#' + f(0) + f(8) + f(4);
}
function colorDist(a, b) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }
// apply the saved look to a player (or another player's received profile)
function applyLook(p, prof) { if (!p || !prof) return; if (prof.name) p.name = prof.name; if (prof.color) p.color = prof.color; p.hat = prof.hat || ''; p.pat = prof.pat || ''; }
function rivalColor(c) { return colorDist(c, PCOL[1]) < 110 ? PCOL[0] : PCOL[1]; }

// ---------- drawing: body patterns (inside the body circle) ----------
function drawPattern(ctx, id, r, col) {
  if (!id) return;
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, TAU); ctx.clip();
  const dark = shade(col, -0.45), light = shade(col, 0.45);
  switch (id) {
    case 'stripes': ctx.fillStyle = rgba(dark, 0.45); for (let i = -4; i <= 4; i++) { ctx.save(); ctx.rotate(-0.6); ctx.fillRect(i * r * 0.5 - r * 0.12, -r * 2, r * 0.24, r * 4); ctx.restore(); } break;
    case 'spots': ctx.fillStyle = rgba(light, 0.6); for (const [x, y, s] of [[-0.4, -0.2, 0.22], [0.35, 0.3, 0.26], [0.1, -0.55, 0.15], [-0.25, 0.55, 0.17], [0.6, -0.25, 0.13]]) { ctx.beginPath(); ctx.arc(x * r, y * r, s * r, 0, TAU); ctx.fill(); } break;
    case 'stars': for (const [x, y, s] of [[-0.45, -0.35, 0.16], [0.4, 0.35, 0.18], [0.1, -0.62, 0.12], [-0.3, 0.55, 0.13], [0.62, -0.2, 0.1]]) { starPath(ctx, x * r, y * r, s * r, s * r * 0.45, 5); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill(); } break;
    case 'checker': ctx.fillStyle = rgba(dark, 0.35); { const c = r * 0.42; for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) if ((i + j) % 2 === 0) ctx.fillRect(i * c, j * c, c, c); } break;
    case 'camo': for (const [x, y, s, k] of [[-0.4, -0.3, 0.35, 0], [0.4, 0.25, 0.4, 1], [0.05, -0.65, 0.28, 2], [-0.3, 0.55, 0.3, 1], [0.55, -0.45, 0.22, 0]]) { ctx.fillStyle = rgba(k === 0 ? dark : k === 1 ? shade(col, -0.2) : light, 0.55); ctx.beginPath(); ctx.ellipse(x * r, y * r, s * r, s * r * 0.7, x * 3, 0, TAU); ctx.fill(); } break;
    case 'gold': { const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.35, '#ffc23a'); g.addColorStop(0.6, '#fff0a0'); g.addColorStop(1, '#a86a0a'); ctx.globalAlpha *= 0.85; ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); } break;
    case 'galaxy': { ctx.fillStyle = 'rgba(20,8,50,0.6)'; ctx.fillRect(-r, -r, r * 2, r * 2); const t = (typeof G !== 'undefined' ? G.time : 0); for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 0.4, d = (i % 4 + 1) * r * 0.2; ctx.fillStyle = i % 3 ? '#ffffff' : '#c8a8ff'; ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 2 + i)); ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.05 + (i % 2) * r * 0.03, 0, TAU); ctx.fill(); } } break;
    case 'rainbow': { const t = (typeof G !== 'undefined' ? G.time : 0); const cols = ['#ff4a4a', '#ffa23a', '#ffe14a', '#4aff7a', '#4ad8ff', '#7a6aff']; ctx.globalAlpha *= 0.5; for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[(i + Math.floor(t * 4)) % 6]; ctx.fillRect(-r, -r + i * r / 3, r * 2, r / 3 + 1); } } break;
  }
  ctx.restore();
}
// ---------- drawing: hats (body space: centre 0,0, radius r) ----------
function drawHat(ctx, id, r, f) {
  if (!id) return;
  ctx.save(); ctx.scale(f || 1, 1);
  const ol = (c, w = 2) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
  const lgr = (y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  switch (id) {
    case 'crown': {
      ctx.beginPath(); ctx.moveTo(-r * 0.62, -r * 0.72); ctx.lineTo(-r * 0.7, -r * 1.38); ctx.lineTo(-r * 0.32, -r * 1.05); ctx.lineTo(0, -r * 1.5); ctx.lineTo(r * 0.32, -r * 1.05); ctx.lineTo(r * 0.7, -r * 1.38); ctx.lineTo(r * 0.62, -r * 0.72); ctx.closePath();
      ctx.fillStyle = lgr(-r * 1.5, -r * 0.7, '#fff6b0', '#d89a1a'); ctx.fill(); ol('#8a5a0a');
      for (const [x, c] of [[-0.35, '#ff3a5a'], [0, '#3ad8ff'], [0.35, '#7aff6a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * r, -r * 0.88, r * 0.09, 0, TAU); ctx.fill(); }
      break;
    }
    case 'cap': {
      ctx.beginPath(); ctx.arc(0, -r * 0.55, r * 0.78, Math.PI, 0); ctx.closePath(); ctx.fillStyle = lgr(-r * 1.35, -r * 0.55, '#ff6a6a', '#c81a2a'); ctx.fill(); ol('#6a0a14');
      ctx.beginPath(); ctx.ellipse(r * 0.75, -r * 0.55, r * 0.55, r * 0.14, 0, 0, TAU); ctx.fillStyle = '#a8101e'; ctx.fill(); ol('#6a0a14');
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -r * 1.32, r * 0.1, 0, TAU); ctx.fill();
      break;
    }
    case 'wizard': {
      ctx.beginPath(); ctx.moveTo(-r * 0.85, -r * 0.62); ctx.quadraticCurveTo(-r * 0.2, -r * 1.2, -r * 0.35, -r * 2.2); ctx.quadraticCurveTo(r * 0.3, -r * 1.2, r * 0.85, -r * 0.62); ctx.closePath();
      ctx.fillStyle = lgr(-r * 2.2, -r * 0.6, '#8a6aff', '#3a1a8a'); ctx.fill(); ol('#1a0a4a');
      ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 1.05, r * 0.2, 0, 0, TAU); ctx.fillStyle = '#4a2aa8'; ctx.fill(); ol('#1a0a4a');
      starPath(ctx, -r * 0.1, -r * 1.25, r * 0.16, r * 0.07, 5); ctx.fillStyle = '#ffe14a'; ctx.fill();
      break;
    }
    case 'tophat': {
      ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 0.95, r * 0.18, 0, 0, TAU); ctx.fillStyle = '#1a1a22'; ctx.fill(); ol('#000');
      ctx.fillStyle = lgr(-r * 1.8, -r * 0.7, '#3a3a4a', '#121218'); ctx.fillRect(-r * 0.58, -r * 1.8, r * 1.16, r * 1.08); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(-r * 0.58, -r * 1.8, r * 1.16, r * 1.08);
      ctx.fillStyle = '#c81a2a'; ctx.fillRect(-r * 0.58, -r * 1.0, r * 1.16, r * 0.2);
      break;
    }
    case 'horns': {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.35, -r * 0.8); ctx.quadraticCurveTo(s * r * 0.55, -r * 1.5, s * r * 0.95, -r * 1.55); ctx.quadraticCurveTo(s * r * 0.75, -r * 1.2, s * r * 0.72, -r * 0.6); ctx.closePath(); ctx.fillStyle = lgr(-r * 1.5, -r * 0.6, '#ff6a4a', '#8a0a0a'); ctx.fill(); ol('#4a0505'); }
      break;
    }
    case 'halo': {
      const y = -r * 1.35 + Math.sin((typeof G !== 'undefined' ? G.time : 0) * 3) * r * 0.06;
      ctx.save(); ctx.scale(1, 0.32); ctx.strokeStyle = 'rgba(255,240,150,0.45)'; ctx.lineWidth = r * 0.35; ctx.beginPath(); ctx.arc(0, y / 0.32, r * 0.62, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = r * 0.16; ctx.stroke(); ctx.restore();
      break;
    }
    case 'cat': {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.25, -r * 0.92); ctx.lineTo(s * r * 0.72, -r * 1.5); ctx.lineTo(s * r * 0.85, -r * 0.55); ctx.closePath(); ctx.fillStyle = '#2a2a32'; ctx.fill(); ol('#000'); ctx.beginPath(); ctx.moveTo(s * r * 0.42, -r * 0.88); ctx.lineTo(s * r * 0.68, -r * 1.28); ctx.lineTo(s * r * 0.74, -r * 0.72); ctx.closePath(); ctx.fillStyle = '#ff9ac8'; ctx.fill(); }
      break;
    }
    case 'headphones': {
      ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.08, Math.PI * 1.08, Math.PI * 1.92); ctx.strokeStyle = '#2a2a32'; ctx.lineWidth = r * 0.2; ctx.stroke();
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.98, -r * 0.1, r * 0.24, r * 0.36, 0, 0, TAU); ctx.fillStyle = lgr(-r * 0.4, r * 0.2, '#ff5a8a', '#a81a4a'); ctx.fill(); ol('#3a0a1a'); }
      break;
    }
    case 'ninja': {
      ctx.fillStyle = lgr(-r * 0.7, -r * 0.42, '#ff4a4a', '#a81a1a'); ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.98, r * 0.2, 0, 0, TAU); ctx.fill(); ol('#5a0a0a');
      const t = (typeof G !== 'undefined' ? G.time : 0);
      for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.55); ctx.quadraticCurveTo(-r * 1.3, -r * (0.5 - k * 0.2) + Math.sin(t * 8 + k) * r * 0.12, -r * 1.65, -r * (0.35 - k * 0.3)); ctx.strokeStyle = '#d82a2a'; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round'; ctx.stroke(); }
      ctx.fillStyle = '#c8ccd6'; ctx.fillRect(-r * 0.18, -r * 0.66, r * 0.36, r * 0.22);
      break;
    }
    case 'viking': {
      ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.85, Math.PI, 0); ctx.closePath(); ctx.fillStyle = lgr(-r * 1.35, -r * 0.5, '#e2e7ef', '#7c8596'); ctx.fill(); ol('#3a3e4a');
      ctx.fillStyle = '#a8743d'; ctx.fillRect(-r * 0.88, -r * 0.62, r * 1.76, r * 0.16);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.7, -r * 0.8); ctx.quadraticCurveTo(s * r * 1.3, -r * 1.0, s * r * 1.25, -r * 1.65); ctx.quadraticCurveTo(s * r * 1.1, -r * 1.15, s * r * 0.75, -r * 1.05); ctx.closePath(); ctx.fillStyle = '#f4eed8'; ctx.fill(); ol('#8a7a5a'); }
      break;
    }
    case 'shades': {
      ctx.fillStyle = '#111118';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.36 + r * 0.1, -r * 0.12, r * 0.3, r * 0.2, 0, 0, TAU); ctx.fill(); }
      ctx.fillRect(-r * 0.2, -r * 0.2, r * 0.6, r * 0.07);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.36 + r * 0.02, -r * 0.18, r * 0.1, r * 0.05, -0.4, 0, TAU); ctx.fill(); }
      break;
    }
    case 'party': {
      ctx.save(); ctx.rotate(-0.25);
      ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.8); ctx.lineTo(0, -r * 2.0); ctx.lineTo(r * 0.5, -r * 0.8); ctx.closePath(); ctx.fillStyle = '#4ad8ff'; ctx.fill(); ol('#1a5a8a');
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ff6ad8'; for (let i = 0; i < 4; i++) ctx.fillRect(-r, -r * (0.95 + i * 0.32), r * 2, r * 0.13); ctx.restore();
      ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(0, -r * 2.02, r * 0.16, 0, TAU); ctx.fill();
      ctx.restore();
      break;
    }
    case 'flower': {
      const cx = -r * 0.55, cy = -r * 0.78;
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2, r * 0.17, r * 0.1, a, 0, TAU); ctx.fillStyle = '#ff9ad0'; ctx.fill(); }
      ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.12, 0, TAU); ctx.fill();
      break;
    }
    case 'mustache': {
      ctx.fillStyle = '#2a1a10';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(r * 0.12, r * 0.28); ctx.quadraticCurveTo(r * 0.12 + s * r * 0.3, r * 0.14, r * 0.12 + s * r * 0.55, r * 0.34); ctx.quadraticCurveTo(r * 0.12 + s * r * 0.28, r * 0.42, r * 0.12, r * 0.36); ctx.closePath(); ctx.fill(); }
      break;
    }
    case 'pirate': {
      ctx.beginPath(); ctx.moveTo(-r * 1.05, -r * 0.62); ctx.quadraticCurveTo(0, -r * 1.0, r * 1.05, -r * 0.62); ctx.quadraticCurveTo(r * 0.7, -r * 1.65, 0, -r * 1.5); ctx.quadraticCurveTo(-r * 0.7, -r * 1.65, -r * 1.05, -r * 0.62); ctx.closePath();
      ctx.fillStyle = lgr(-r * 1.6, -r * 0.6, '#3a3a44', '#111118'); ctx.fill(); ol('#000');
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -r * 1.12, r * 0.14, 0, TAU); ctx.fill(); ctx.fillRect(-r * 0.2, -r * 0.96, r * 0.4, r * 0.06);
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-r * 0.95, -r * 0.68); ctx.quadraticCurveTo(0, -r * 1.05, r * 0.95, -r * 0.68); ctx.stroke();
      break;
    }
    case 'antenna': {
      const t = (typeof G !== 'undefined' ? G.time : 0);
      for (const s of [-1, 1]) {
        const tx = s * r * 0.55 + Math.sin(t * 4 + s) * r * 0.08, ty = -r * 1.65;
        ctx.strokeStyle = '#2a2a32'; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(s * r * 0.3, -r * 0.88); ctx.quadraticCurveTo(s * r * 0.4, -r * 1.3, tx, ty); ctx.stroke();
        glow(ctx, tx, ty, r * 0.5, '#7aff6a', 0.7); ctx.fillStyle = '#b8ff8a'; ctx.beginPath(); ctx.arc(tx, ty, r * 0.15, 0, TAU); ctx.fill(); ol('#2a6a1a', 1.5);
      }
      break;
    }
    case 'chef': {
      ctx.fillStyle = '#f8f8f8'; ctx.fillRect(-r * 0.6, -r * 1.15, r * 1.2, r * 0.45); ctx.strokeStyle = '#9aa0b0'; ctx.lineWidth = 1.5; ctx.strokeRect(-r * 0.6, -r * 1.15, r * 1.2, r * 0.45);
      for (const [x, y, s] of [[-0.42, -1.35, 0.36], [0.0, -1.55, 0.42], [0.42, -1.35, 0.36]]) { ctx.beginPath(); ctx.arc(x * r, y * r, s * r, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); ol('#9aa0b0', 1.5); }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.58, -r * 1.3, r * 1.16, r * 0.3);
      break;
    }
  }
  ctx.restore();
}

// ---------- the CUSTOMIZE screen ----------
// phones: a see-through text field lies on the nickname box, so tapping it opens the phone's keyboard
// (a browser dialog would be blocked when the game runs inside another page)
function placeNameInput() {
  const show = G.state === 'custom' && TOUCH.on;
  let el = CUST.input;
  if (!show) { if (el && el.style.display !== 'none') { el.blur(); el.style.display = 'none'; } return; }
  if (!el) {
    el = CUST.input = document.createElement('input');
    el.type = 'text'; el.maxLength = 12; el.autocomplete = 'off'; el.spellcheck = false; el.setAttribute('aria-label', 'Nickname');
    el.style.cssText = 'position:fixed;margin:0;padding:0;border:0;opacity:0.01;font-size:16px;background:transparent;color:transparent;';
    for (const t of ['keydown', 'keyup']) el.addEventListener(t, e => { e.stopPropagation(); if (e.key === 'Enter') el.blur(); });
    el.addEventListener('input', () => { PROFILE.name = el.value.toUpperCase().replace(/[^A-Z0-9 _\-!?.]/g, '').slice(0, 12); saveProfile(); });
    el.addEventListener('blur', () => { el.value = PROFILE.name; });
    document.body.appendChild(el);
  }
  if (el.style.display !== 'block') { el.style.display = 'block'; el.value = PROFILE.name; }
  const r = canvas.getBoundingClientRect(), k = r.width / canvas.width, b = NAME_BOX;
  el.style.left = r.left + (VX + b.x * VS) * k + 'px'; el.style.top = r.top + (VY + b.y * VS) * k + 'px';
  el.style.width = b.w * VS * k + 'px'; el.style.height = b.h * VS * k + 'px';
}
function previewPlayer() {
  if (!CUST.preview) { CUST.preview = new Player(0, { name: PROFILE.name, color: PROFILE.color, ctrl: new NullCtrl(), lives: 1 }); CUST.preview.noTag = true; }
  const p = CUST.preview;
  p.x = -9000; p.y = -9000; p.dead = false; p.effects = {}; p.invuln = 0; p.slots = [null, null, null, null, null]; p.hitFlash = 0; p.blink = -1;
  applyLook(p, PROFILE);
  return p;
}
function drawMini(x, y, r, look, look2) {
  const p = previewPlayer();
  applyLook(p, Object.assign({}, PROFILE, look));
  p.facing = 1; p.lookX = 0.6; p.lookY = 0.1; p.sqx = 1; p.sqy = 1; p.spin = 0; p.vx = 0; p.rs = 20;
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 20, r / 20); ctx.translate(-p.x, -p.y); p.draw(ctx); ctx.restore();
  applyLook(p, PROFILE);
}
function screenCustom(ev) {
  ctx.fillStyle = 'rgba(8,6,24,0.84)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  bigText('CUSTOMIZE', W / 2, 52, 52, '#ffd24a');
  // name typing
  let typed = false;
  for (const k in ev) {
    if (!ev[k]) continue;
    let ch = null;
    if (/^Key[A-Z]$/.test(k)) ch = k[3]; else if (/^Digit[0-9]$/.test(k)) ch = k[5]; else if (k === 'Space') ch = ' ';
    if (ch && PROFILE.name.length < 12) { PROFILE.name += ch; typed = true; }
    if (k === 'Backspace') { PROFILE.name = PROFILE.name.slice(0, -1); typed = true; }
  }
  if (typed) { sfx('select'); saveProfile(); }
  const click = ev.Mouse0, mx = mouse.x, my = mouse.y, inR = (x, y, w, h) => mx > x && mx < x + w && my > y && my < y + h;
  // preview
  panel(50, 100, 380, 520);
  const t = G.time;
  glow(ctx, 240, 330, 160, PROFILE.color, 0.35);
  drawMini(240, 330 + Math.sin(t * 2.5) * 6, 92, {});
  ctx.font = F(34); ctx.textAlign = 'center'; ctx.fillStyle = PROFILE.color; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(PROFILE.name || '...', 240, 506); ctx.fillText(PROFILE.name || '...', 240, 506);
  ctx.font = '15px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#9aa4c0';
  ctx.fillText((HATS.find(h => h.id === PROFILE.hat) || HATS[0]).name + '  •  ' + (PATTERNS.find(h => h.id === PROFILE.pat) || PATTERNS[0]).name, 240, 540);
  // right side
  const X = 470;
  ctx.textAlign = 'left'; ctx.font = F(20); ctx.fillStyle = '#ffffff';
  ctx.fillText('NICKNAME', X, 120);
  ctx.fillStyle = 'rgba(255,255,255,0.1)'; roundRect(ctx, NAME_BOX.x, NAME_BOX.y, NAME_BOX.w, NAME_BOX.h, 10); ctx.fill();
  ctx.strokeStyle = PROFILE.color; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = F(26); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
  const cur = Math.floor(t * 2) % 2 === 0 ? '|' : '';
  ctx.fillText(PROFILE.name + cur, X + 14, 156); ctx.textBaseline = 'alphabetic';
  ctx.font = '13px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#9aa4c0';
  ctx.fillText(typeof TOUCH !== 'undefined' && TOUCH.on ? 'Tap the box to type a name (max 12)' : 'Type to change it  •  Backspace to erase  (max 12)', X + 372, 160);
  // colors
  ctx.font = F(20); ctx.fillStyle = '#ffffff'; ctx.fillText('MAIN COLOR', X, 214);
  SKIN_COLORS.forEach((c, i) => {
    const x = X + (i % 9) * 46, y = 226 + Math.floor(i / 9) * 46;
    const sel = PROFILE.color === c;
    const g = ctx.createRadialGradient(x + 14, y + 12, 2, x + 20, y + 20, 22); g.addColorStop(0, shade(c, 0.4)); g.addColorStop(1, shade(c, -0.3));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 20, y + 20, 17, 0, TAU); ctx.fill();
    ctx.lineWidth = sel ? 4 : 2; ctx.strokeStyle = sel ? '#ffffff' : 'rgba(0,0,0,0.5)'; ctx.stroke();
    if (click && inR(x, y, 40, 40)) { PROFILE.color = c; saveProfile(); sfx('select'); }
  });
  // any color: rainbow slider
  const sx = X + 420, sy = 230, sw = 300, sh = 32;
  const hg = ctx.createLinearGradient(sx, 0, sx + sw, 0); for (let i = 0; i <= 12; i++) hg.addColorStop(i / 12, hslHex(i * 30, 85, 58));
  ctx.fillStyle = hg; roundRect(ctx, sx, sy, sw, sh, 10); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  const lg2 = ctx.createLinearGradient(sx, 0, sx + sw, 0); lg2.addColorStop(0, '#1a1a22'); lg2.addColorStop(0.5, '#888890'); lg2.addColorStop(1, '#ffffff');
  ctx.fillStyle = lg2; roundRect(ctx, sx, sy + 46, sw, 24, 8); ctx.fill(); ctx.stroke();
  ctx.font = '13px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#9aa4c0'; ctx.fillText('Pick ANY color', sx, sy - 6);
  if ((click || (mouse.down && keys.Mouse0)) && inR(sx, sy, sw, sh)) { PROFILE.color = hslHex(clamp((mx - sx) / sw, 0, 1) * 360, 85, 58); saveProfile(); }
  if ((click || (mouse.down && keys.Mouse0)) && inR(sx, sy + 46, sw, 24)) { PROFILE.color = hslHex(0, 0, Math.round(clamp((mx - sx) / sw, 0, 1) * 90 + 6)); saveProfile(); }
  // hats
  ctx.font = F(20); ctx.fillStyle = '#ffffff'; ctx.fillText('HAT', X, 340);
  HATS.forEach((h, i) => {
    const x = X + (i % 9) * 82, y = 350 + Math.floor(i / 9) * 92;
    const sel = PROFILE.hat === h.id, hov = inR(x, y, 74, 84);
    ctx.fillStyle = sel ? 'rgba(255,255,255,0.2)' : hov ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)'; roundRect(ctx, x, y, 74, 84, 10); ctx.fill();
    if (sel) { ctx.strokeStyle = PROFILE.color; ctx.lineWidth = 3; ctx.stroke(); }
    drawMini(x + 37, y + 44, 19, { hat: h.id });
    ctx.font = '11px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#c8d0e8'; ctx.textAlign = 'center'; ctx.fillText(h.name, x + 37, y + 79); ctx.textAlign = 'left';
    if (click && hov) { PROFILE.hat = h.id; saveProfile(); sfx('select'); }
  });
  // patterns
  ctx.font = F(20); ctx.fillStyle = '#ffffff'; ctx.fillText('SKIN PATTERN', X, 556);
  PATTERNS.forEach((h, i) => {
    const x = X + i * 82, y = 566;
    const sel = PROFILE.pat === h.id, hov = inR(x, y, 74, 84);
    ctx.fillStyle = sel ? 'rgba(255,255,255,0.2)' : hov ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)'; roundRect(ctx, x, y, 74, 84, 10); ctx.fill();
    if (sel) { ctx.strokeStyle = PROFILE.color; ctx.lineWidth = 3; ctx.stroke(); }
    drawMini(x + 37, y + 40, 22, { pat: h.id, hat: '' });
    ctx.font = '11px Segoe UI, Arial, sans-serif'; ctx.fillStyle = '#c8d0e8'; ctx.textAlign = 'center'; ctx.fillText(h.name, x + 37, y + 79); ctx.textAlign = 'left';
    if (click && hov) { PROFILE.pat = h.id; saveProfile(); sfx('select'); }
  });
  // buttons
  uiBegin({ Enter: ev.Enter, NumpadEnter: ev.NumpadEnter, Mouse0: ev.Mouse0 });
  if (button(110, 640, 120, 50, 'RANDOM', { color: '#c86bff', size: 18 }).click) {
    PROFILE.color = Math.random() < 0.5 ? pick(SKIN_COLORS) : hslHex(rand(360), 85, 58); PROFILE.hat = pick(HATS).id; PROFILE.pat = pick(PATTERNS).id; saveProfile(); sfx('lucky');
  }
  if (button(250, 640, 130, 50, 'DONE', { color: '#7aff6a', size: 22 }).click) { saveProfile(); G.state = 'menu'; UI.sel = 0; }
  uiEnd();
}
