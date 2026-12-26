'use strict';
// ============================================================
//  ICONS: hand-drawn vector icons (sticker style), cached to canvases.
//  Every painter draws inside a box from -50 to 50, centered on 0,0.
// ============================================================
const ICON_OL = '#1e1428';
const ICON_PAINT = {};
const _iconCache = new Map();
function ip(id, fn) { ICON_PAINT[id] = fn; }
function iconCanvas(id) {
  let c = _iconCache.get(id); if (c) return c;
  // paint at 2x on a scratch canvas, then composite with a soft drop shadow
  const [tmp, g] = makeCanvas(256, 256);
  g.translate(128, 128); g.scale(2.1, 2.1); g.lineJoin = 'round'; g.lineCap = 'round';
  const f = ICON_PAINT[id] || ICON_PAINT.unknown;
  try { f(g); } catch (e) { }
  const [cv, o] = makeCanvas(128, 128);
  o.shadowColor = 'rgba(0,0,0,0.45)'; o.shadowBlur = 6; o.shadowOffsetY = 3;
  o.drawImage(tmp, 0, 0, 128, 128);
  o.shadowColor = 'transparent';
  _iconCache.set(id, cv); return cv;
}
function drawIcon(ctx, id, x, y, size, rot = 0, flip = 1) {
  const c = iconCanvas(id);
  if (!rot && flip === 1) { ctx.drawImage(c, x - size / 2, y - size / 2, size, size); return; }
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip !== 1) ctx.scale(flip, 1);
  ctx.drawImage(c, -size / 2, -size / 2, size, size); ctx.restore();
}

// ---------- primitives ----------
const isHex = c => typeof c === 'string' && c[0] === '#';
// material shading: a lit gradient across the shape's own bounds
function shadeFill(g, fill, bb) {
  if (!isHex(fill)) return fill;
  const [x, y, w, h] = bb || [-50, -50, 100, 100];
  const gr = g.createLinearGradient(x, y, x + w * 0.55, y + h);
  gr.addColorStop(0, shade(fill, 0.34)); gr.addColorStop(0.45, fill); gr.addColorStop(1, shade(fill, -0.38));
  return gr;
}
function paintPath(g, fill, ol = true, lw = 7, bb = null) {
  const base = isHex(fill) ? fill : null;
  if (ol) { g.strokeStyle = base ? shade(base, -0.65) : ICON_OL; g.lineWidth = lw * 0.8; g.stroke(); }
  if (!fill) return;
  g.fillStyle = shadeFill(g, fill, bb); g.fill();
  const opaque = !(typeof fill === 'string' && fill.startsWith('rgba'));
  if (bb && opaque) {
    // ambient occlusion toward the bottom-right edge + a soft specular hotspot top-left
    const [x, y, w, h] = bb, r = Math.max(w, h);
    g.save(); g.clip();
    const sh = g.createRadialGradient(x + w * 0.32, y + h * 0.26, r * 0.04, x + w * 0.5, y + h * 0.5, r * 0.78);
    sh.addColorStop(0, 'rgba(255,255,255,0.42)'); sh.addColorStop(0.28, 'rgba(255,255,255,0.06)');
    sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.38)');
    g.fillStyle = sh; g.fillRect(x - 4, y - 4, w + 8, h + 8);
    // thin inner rim light
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2.2; g.stroke();
    g.restore();
  }
}
function poly(g, fill, pts, ol = true) {
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  paintPath(g, fill, ol, 7, [x0, y0, Math.max(...xs) - x0 || 1, Math.max(...ys) - y0 || 1]);
}
function circ(g, x, y, r, fill, ol = true) { g.beginPath(); g.arc(x, y, r, 0, TAU); paintPath(g, fill, ol, 7, [x - r, y - r, r * 2, r * 2]); }
function ell(g, x, y, rx, ry, fill, rot = 0, ol = true) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); const m = Math.max(rx, ry); paintPath(g, fill, ol, 7, rot ? [x - m, y - m, m * 2, m * 2] : [x - rx, y - ry, rx * 2, ry * 2]); }
function rr(g, x, y, w, h, r, fill, ol = true) { roundRect(g, x, y, w, h, Math.min(r, w / 2, h / 2)); paintPath(g, fill, ol, 7, [x, y, w, h]); }
function tubeStroke(g, build, color, w, ol) {
  g.beginPath(); build(g);
  if (ol) { g.strokeStyle = isHex(color) ? shade(color, -0.65) : ICON_OL; g.lineWidth = w + 5; g.stroke(); }
  g.strokeStyle = isHex(color) ? shade(color, -0.18) : color; g.lineWidth = w; g.stroke();
  if (isHex(color) && w >= 4) {
    // rounded-tube highlight: rebuild the path slightly up-left and stroke thinner, lighter
    g.save(); g.translate(-w * 0.13, -w * 0.15); g.beginPath(); build(g);
    g.strokeStyle = shade(color, 0.3); g.lineWidth = w * 0.42; g.stroke();
    g.translate(-w * 0.05, -w * 0.06); g.beginPath(); build(g);
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = Math.max(1, w * 0.13); g.stroke();
    g.restore();
  }
}
function line(g, pts, color, w, ol = true) {
  tubeStroke(g, c => pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)), color, w, ol);
}
function strokeShape(g, build, color, w, ol = true) { tubeStroke(g, build, color, w, ol); }
// brushed-metal and wood-grain fills for realistic materials
function metal(g, x0, y0, x1, y1) { return lg(g, x0, y0, x1, y1, ['#f4f7fb', '#aab3c2', '#e2e7ef', '#7c8596', '#c9d0dc']); }
function woodGrain(g, x, y, w, h) {
  g.save(); g.clip(); g.strokeStyle = 'rgba(60,30,10,0.35)'; g.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) { g.beginPath(); const yy = y + (i + 0.5) * h / 5; g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy - 3, x + w * 0.6, yy + 3, x + w, yy - 1); g.stroke(); }
  g.restore();
}
function shine(g, x, y, rx, ry, rot = -0.6, a = 0.5) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
function lg(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
function rg(g, x, y, r, stops) { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
function starPath(g, x, y, R, r, n = 5, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rad = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  g.closePath();
}
function flame(g, x, y, s, outer = '#ff8a2a', inner = '#ffe14a') {
  const f = (k, c, ol) => { g.beginPath(); g.moveTo(x, y - 42 * s * k); g.bezierCurveTo(x + 30 * s * k, y - 10 * s * k, x + 26 * s * k, y + 24 * s * k, x, y + 26 * s * k); g.bezierCurveTo(x - 26 * s * k, y + 24 * s * k, x - 30 * s * k, y - 10 * s * k, x, y - 42 * s * k); paintPath(g, c, ol); };
  f(1, outer, true); f(0.55, inner, false);
}
function heartPath(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y + 36 * s);
  g.bezierCurveTo(x - 50 * s, y + 2 * s, x - 40 * s, y - 40 * s, x, y - 18 * s);
  g.bezierCurveTo(x + 40 * s, y - 40 * s, x + 50 * s, y + 2 * s, x, y + 36 * s); g.closePath();
}
function gunBody(g, body, accent) {
  poly(g, shade(body, -0.25), [[-30, 2], [-16, 2], [-20, 34], [-36, 34]]);
  rr(g, -40, -16, 58, 24, 8, body);
  rr(g, 14, -10, 26, 12, 4, '#c8ccd6');
  rr(g, -32, -12, 34, 6, 3, accent, false);
  shine(g, -20, -11, 12, 3, 0, 0.35);
}

// ============================================================
//  ITEM ICONS
// ============================================================
ip('jetpack', g => {
  flame(g, -24, 38, 0.34); flame(g, 24, 38, 0.34);
  rr(g, -38, -38, 26, 64, 12, lg(g, -38, 0, -12, 0, ['#e8ecf4', '#9aa0b0']));
  rr(g, 12, -38, 26, 64, 12, lg(g, 12, 0, 38, 0, ['#e8ecf4', '#9aa0b0']));
  rr(g, -14, -26, 28, 42, 6, '#e0484a');
  rr(g, -32, 18, 14, 10, 3, '#555c6a'); rr(g, 18, 18, 14, 10, 3, '#555c6a');
  shine(g, -30, -22, 4, 12, 0); shine(g, 20, -22, 4, 12, 0);
  rr(g, -8, -18, 16, 10, 3, '#ffe14a', false);
});
ip('whip', g => {
  strokeShape(g, c => { c.moveTo(-12, 6); c.bezierCurveTo(-4, -44, 44, -44, 38, -4); c.bezierCurveTo(34, 26, 8, 22, 18, 44); }, '#b0702e', 8);
  line(g, [[-36, 40], [-12, 6]], '#5a3016', 13);
  line(g, [[-30, 32], [-26, 26]], '#c89a5a', 4, false);
  starPath(g, 20, 44, 10, 4, 4); paintPath(g, '#fff2a0');
});
ip('boostbomb', g => {
  strokeShape(g, c => { c.moveTo(10, -24); c.quadraticCurveTo(22, -40, 34, -36); }, '#c8a070', 4);
  rr(g, 2, -30, 16, 10, 3, '#555c6a');
  circ(g, -2, 10, 32, rg(g, -2, 10, 32, ['#6a6a7a', '#1a1a24']));
  shine(g, -14, -4, 9, 5);
  starPath(g, 36, -37, 13, 5, 6); paintPath(g, '#ffd24a');
  starPath(g, 36, -37, 6, 2.5, 6); paintPath(g, '#ffffff', false);
});
ip('beartrap', g => {
  rr(g, -44, 24, 88, 10, 4, '#555c6a');
  for (const s of [-1, 1]) {
    strokeShape(g, c => { c.arc(0, 26, 38, s < 0 ? Math.PI : -Math.PI / 2, s < 0 ? -Math.PI / 2 : 0); }, '#8a909e', 9);
    for (let k = 0; k < 4; k++) {
      const a = (s < 0 ? Math.PI : -Math.PI / 2) + (k + 0.5) * (Math.PI / 2) / 4;
      const bx = Math.cos(a) * 34, by = 26 + Math.sin(a) * 34;
      poly(g, '#f0f2f6', [[bx - Math.sin(a) * 5, by + Math.cos(a) * 5], [bx + Math.sin(a) * 5, by - Math.cos(a) * 5], [bx * 0.72, 26 + (by - 26) * 0.72]], false);
    }
  }
  circ(g, 0, 26, 8, '#c0c4ce');
});
ip('snowball', g => {
  const sb = (x, y, r) => { circ(g, x, y, r, rg(g, x, y, r, ['#ffffff', '#ffffff', '#a8cce8'])); shine(g, x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.15); };
  sb(-20, 18, 21); sb(20, 18, 21); sb(0, -16, 21);
});
ip('bow', g => {
  strokeShape(g, c => { c.arc(-34, 0, 46, -1.05, 1.05); }, '#8a5a2a', 9);
  line(g, [[-10, -40], [-10, 40]], '#f0f0f0', 2.5, false);
  line(g, [[-30, 0], [38, 0]], '#c8a070', 5);
  poly(g, '#ff4a2a', [[48, 0], [34, -9], [34, 9]]);
  poly(g, '#f0f0f0', [[-30, 0], [-40, -10], [-24, -2]]); poly(g, '#f0f0f0', [[-30, 0], [-40, 10], [-24, 2]]);
});
ip('charger', g => {
  rr(g, -11, -48, 22, 12, 3, '#c8ccd6');
  rr(g, -24, -40, 48, 86, 10, lg(g, -24, 0, 24, 0, ['#5aff8a', '#1f9a4a']));
  rr(g, -18, -6, 36, 46, 5, 'rgba(0,0,0,0.25)', false);
  poly(g, '#ffe14a', [[6, -30], [-14, 6], [-2, 6], [-8, 32], [14, -6], [2, -6]]);
  shine(g, -14, -26, 4, 10, 0);
});
ip('grapple', g => {
  line(g, [[0, -48], [0, -24]], '#c8a070', 5);
  strokeShape(g, c => { c.moveTo(0, -26); c.lineTo(0, 14); c.arc(-18, 14, 18, 0, Math.PI); c.lineTo(-36, 0); }, '#9aa0b0', 9);
  strokeShape(g, c => { c.moveTo(0, 14); c.arc(18, 14, 18, Math.PI, 0, true); c.lineTo(36, 0); }, '#9aa0b0', 9);
  poly(g, '#d8dce6', [[-36, -8], [-44, 4], [-28, 4]]); poly(g, '#d8dce6', [[36, -8], [28, 4], [44, 4]]);
  rr(g, -7, -32, 14, 10, 3, '#6a7080');
});
ip('laser', g => {
  gunBody(g, '#5a6070', '#ff3a6a');
  rr(g, 36, -12, 10, 16, 4, '#ff3a6a');
  starPath(g, 50, -4, 9, 3, 4, 0); paintPath(g, '#ffb0c8', false);
});
ip('shotgun', g => {
  g.save(); g.rotate(-0.32);
  poly(g, '#8a5a2a', [[-48, 4], [-24, -6], [-20, 10], [-46, 22]]);
  rr(g, -26, -10, 28, 18, 4, '#5a6070');
  rr(g, -2, -12, 52, 9, 3, '#3a3e4a');
  rr(g, 4, -2, 30, 9, 3, '#b07a3e');
  shine(g, 20, -10, 14, 1.5, 0, 0.4);
  g.restore();
});
ip('freezeray', g => {
  gunBody(g, '#4aa8e8', '#dff6ff');
  poly(g, '#9ee8ff', [[40, -16], [52, -4], [40, 8]]);
  g.save(); g.translate(22, -32);
  for (let k = 0; k < 3; k++) { g.rotate(Math.PI / 3); line(g, [[-14, 0], [14, 0]], '#e8fbff', 4); }
  g.restore();
});
ip('lightning', g => {
  poly(g, lg(g, 0, -50, 0, 50, ['#fff6a0', '#ffc21a']), [[10, -50], [-28, 6], [-4, 6], [-14, 50], [28, -10], [4, -10], [16, -50]]);
  shine(g, 2, -30, 3, 10, 0.6, 0.6);
});
ip('blackhole', g => {
  circ(g, 0, 0, 44, rg(g, 0, 0, 44, ['#c86bff', '#5a2aa8', '#1a0a3a']));
  strokeShape(g, c => { c.ellipse(0, 0, 46, 15, -0.4, 0, TAU); }, '#e8c8ff', 4, false);
  circ(g, 0, 0, 17, '#000000');
  strokeShape(g, c => { c.arc(0, 0, 28, 0.3, 2.2); }, 'rgba(255,255,255,0.6)', 3, false);
});
ip('boomerang', g => {
  strokeShape(g, c => { c.moveTo(-38, 30); c.quadraticCurveTo(-24, -34, 0, -34); c.quadraticCurveTo(24, -34, 38, 30); }, '#ff9a3a', 16);
  strokeShape(g, c => { c.moveTo(-32, 18); c.quadraticCurveTo(-20, -26, 0, -26); }, '#ffd08a', 4, false);
});
ip('sword', g => {
  g.save(); g.rotate(Math.PI / 4);
  poly(g, metal(g, -8, -50, 8, 14), [[-8, 14], [-8, -38], [0, -52], [8, -38], [8, 14]]);
  line(g, [[0, -40], [0, 10]], '#8a96a8', 2, false);
  rr(g, -22, 12, 44, 9, 4, '#ffc23a');
  rr(g, -5, 20, 10, 22, 4, '#7a4a22');
  circ(g, 0, 46, 6, '#ffc23a');
  g.restore();
});
ip('hammer', g => {
  g.save(); g.rotate(-0.55);
  rr(g, -6, -12, 12, 62, 5, '#a8743d'); woodGrain(g, -6, -12, 12, 62);
  rr(g, -36, -44, 72, 34, 7, metal(g, -36, -44, 30, -10));
  rr(g, -36, -44, 12, 34, 4, '#ff5a5f', false); rr(g, 24, -44, 12, 34, 4, '#ff5a5f', false);
  shine(g, -6, -38, 16, 3, 0, 0.5);
  g.restore();
});
ip('shield', g => {
  const sh = c => { c.moveTo(0, -46); c.quadraticCurveTo(26, -34, 40, -36); c.lineTo(38, 0); c.quadraticCurveTo(32, 32, 0, 48); c.quadraticCurveTo(-32, 32, -38, 0); c.lineTo(-40, -36); c.quadraticCurveTo(-26, -34, 0, -46); c.closePath(); };
  g.beginPath(); sh(g); paintPath(g, lg(g, 0, -46, 0, 48, ['#6ad8ff', '#2a78d8']));
  g.save(); g.scale(0.62, 0.62); g.beginPath(); sh(g); paintPath(g, 'rgba(255,255,255,0.25)', false); g.restore();
  starPath(g, 0, 2, 16, 7); paintPath(g, '#ffd24a');
});
ip('healpotion', g => {
  rr(g, -9, -40, 18, 22, 4, '#dff2ff');
  g.beginPath(); g.arc(0, 12, 33, 0, TAU); paintPath(g, '#dff2ff');
  g.save(); g.beginPath(); g.arc(0, 12, 30, 0, TAU); g.clip(); g.fillStyle = lg(g, 0, 0, 0, 44, ['#ff6a8a', '#c81a3a']); g.fillRect(-40, 4, 80, 50); g.restore();
  rr(g, -12, -48, 24, 11, 3, '#a8743d');
  shine(g, -14, 0, 6, 11, 0.4, 0.6);
  rr(g, -4, 12, 8, 22, 1, '#ffffff', false); rr(g, -11, 19, 22, 8, 1, '#ffffff', false);
});
ip('speedpotion', g => {
  line(g, [[6, -30], [16, -50]], '#ff4a6a', 5);
  poly(g, lg(g, -26, 0, 26, 0, ['#7affe8', '#2ab8c8']), [[-26, -26], [26, -26], [20, 46], [-20, 46]]);
  rr(g, -30, -34, 60, 12, 5, '#ffffff');
  poly(g, '#ffffff', [[-23, 0], [23, 0], [22, 12], [-22, 12]], false);
  poly(g, '#ff4a6a', [[-8, 2], [4, 2], [-2, 10]], false);
  shine(g, -14, 22, 3, 12, 0.1);
});
ip('cloak', g => {
  g.beginPath(); g.moveTo(-34, 44); g.lineTo(-34, -6); g.arc(0, -6, 34, Math.PI, 0); g.lineTo(34, 44);
  g.lineTo(22, 34); g.lineTo(11, 44); g.lineTo(0, 34); g.lineTo(-11, 44); g.lineTo(-22, 34); g.closePath();
  paintPath(g, lg(g, 0, -40, 0, 44, ['#ffffff', '#c8c0f0']));
  ell(g, -12, -6, 6, 9, '#1b1030', 0, false); ell(g, 12, -6, 6, 9, '#1b1030', 0, false);
  ell(g, 0, 12, 7, 5, '#1b1030', 0, false);
});
ip('mushroom', g => {
  rr(g, -15, -2, 30, 44, 12, '#f6e6c8');
  g.beginPath(); g.ellipse(0, 2, 48, 42, 0, Math.PI, 0); g.closePath(); paintPath(g, lg(g, 0, -40, 0, 2, ['#ff6a6a', '#d82a2a']));
  circ(g, -20, -16, 8, '#ffffff', false); circ(g, 12, -26, 10, '#ffffff', false); circ(g, 28, -6, 6, '#ffffff', false); circ(g, -36, -2, 4, '#ffffff', false);
  ell(g, -6, 18, 4, 6, '#1b1030', 0, false); ell(g, 6, 18, 4, 6, '#1b1030', 0, false);
});
ip('feather', g => {
  g.save(); g.rotate(0.55);
  g.beginPath(); g.moveTo(0, -50); g.quadraticCurveTo(30, -8, 2, 40); g.quadraticCurveTo(-28, -8, 0, -50); paintPath(g, lg(g, -20, 0, 20, 0, ['#ffffff', '#d8e0f0']));
  line(g, [[0, -42], [0, 52]], '#8a90a0', 3, false);
  for (let k = 0; k < 5; k++) { const y = -30 + k * 13; line(g, [[0, y], [-14 + k, y + 8]], '#c0c8d8', 2, false); line(g, [[0, y], [14 - k, y + 8]], '#c0c8d8', 2, false); }
  g.restore();
});
ip('rage', g => {
  g.beginPath(); g.moveTo(-16, -26); g.bezierCurveTo(-34, 10, -12, 40, 26, 48); g.bezierCurveTo(10, 22, 18, -6, 14, -26); g.closePath();
  paintPath(g, lg(g, -20, 0, 20, 0, ['#ff5a3a', '#c8101a']));
  strokeShape(g, c => { c.moveTo(-2, -28); c.quadraticCurveTo(-4, -44, 12, -46); }, '#3aa83a', 6);
  rr(g, -18, -32, 34, 10, 5, '#3aa83a');
  shine(g, -12, -4, 4, 14, 0.2);
});
ip('apple', g => {
  g.beginPath(); g.arc(-13, 10, 27, 0, TAU); g.arc(13, 10, 27, 0, TAU);
  g.strokeStyle = ICON_OL; g.lineWidth = 7; g.stroke();
  g.fillStyle = lg(g, 0, -20, 0, 40, ['#ffe27a', '#e89a10']); g.beginPath(); g.arc(-13, 10, 27, 0, TAU); g.fill(); g.beginPath(); g.arc(13, 10, 27, 0, TAU); g.fill();
  line(g, [[0, -14], [4, -36]], '#6a3a18', 5);
  ell(g, 18, -30, 14, 7, '#4ad84a', -0.4);
  shine(g, -20, -2, 6, 11, 0.4, 0.6);
});
ip('spikes', g => {
  starPath(g, 0, 0, 48, 30, 12, 0); paintPath(g, '#2a8a2a');
  circ(g, 0, 0, 32, rg(g, 0, 0, 32, ['#8af07a', '#3ab83a']));
  for (const [x, y] of [[-12, -10], [10, -16], [14, 10], [-8, 14]]) line(g, [[x - 3, y], [x + 3, y]], '#d8ffd0', 2, false);
});
ip('vampire', g => {
  ell(g, 0, 0, 46, 28, '#7a0a1a');
  g.beginPath(); g.moveTo(-40, -6); g.quadraticCurveTo(0, -24, 40, -6); g.lineTo(40, -14); g.quadraticCurveTo(0, -36, -40, -14); g.closePath(); paintPath(g, '#c8283a');
  rr(g, -30, -12, 60, 9, 3, '#ffffff', false);
  poly(g, '#ffffff', [[-22, -6], [-12, -6], [-17, 18]]); poly(g, '#ffffff', [[12, -6], [22, -6], [17, 18]]);
  g.beginPath(); g.moveTo(17, 24); g.quadraticCurveTo(24, 36, 17, 40); g.quadraticCurveTo(10, 36, 17, 24); paintPath(g, '#ff2a3a', false);
});
ip('mirror', g => {
  ell(g, 0, 0, 34, 46, '#ffc23a');
  ell(g, 0, 0, 25, 37, lg(g, -20, -30, 20, 30, ['#e8f8ff', '#8ac8f0', '#c8e8ff']), 0, false);
  line(g, [[-12, -16], [4, -30]], '#ffffff', 4, false); line(g, [[-14, -2], [10, -24]], '#ffffff', 3, false);
  circ(g, 0, -46, 5, '#ffc23a');
});
ip('shrinkray', g => {
  gunBody(g, '#e85ab8', '#ffd0f0');
  for (let k = 0; k < 3; k++) strokeShape(g, c => c.ellipse(44 + k * 4, -4, 4 + k * 2, 10 + k * 4, 0, 0, TAU), '#ff9de2', 3, false);
  poly(g, '#ffffff', [[-10, -36], [4, -36], [-3, -26]], false);
});
ip('firewand', g => {
  line(g, [[-34, 40], [8, -6]], '#7a4a22', 9);
  line(g, [[-24, 29], [-18, 22]], '#ffc23a', 6, false);
  flame(g, 16, -16, 0.72);
});
ip('dart', g => {
  g.save(); g.rotate(-0.75);
  line(g, [[-30, 0], [26, 0]], '#c8ccd6', 5);
  poly(g, '#e8ecf4', [[46, 0], [26, -6], [26, 6]]);
  poly(g, '#5ad84a', [[-26, 0], [-46, -16], [-38, 0]]); poly(g, '#5ad84a', [[-26, 0], [-46, 16], [-38, 0]]);
  g.restore();
  circ(g, 24, -28, 6, '#8be04a', false); circ(g, 34, -18, 4, '#8be04a', false);
});
ip('mine', g => {
  ell(g, 0, 22, 44, 14, '#3a3a44');
  g.beginPath(); g.ellipse(0, 16, 36, 30, 0, Math.PI, 0); g.closePath(); paintPath(g, lg(g, 0, -14, 0, 16, ['#7a808e', '#3a3e4a']));
  circ(g, 0, -14, 10, '#ff2a2a'); shine(g, -3, -17, 3, 2, 0, 0.8);
  for (const x of [-22, 22]) rr(g, x - 4, 4, 8, 6, 2, '#ffd24a', false);
});
ip('warporb', g => {
  circ(g, 0, 0, 38, rg(g, 0, 0, 38, ['#ffd8ff', '#b04aff', '#4a0a8a']));
  strokeShape(g, c => c.arc(0, 0, 26, 0.5, 3.6), 'rgba(255,220,255,0.7)', 3, false);
  starPath(g, 30, -30, 10, 3, 4, 0); paintPath(g, '#ffffff', false);
  starPath(g, -30, 30, 7, 2.5, 4, 0); paintPath(g, '#ffffff', false);
  shine(g, -12, -14, 9, 6);
});
ip('banana', g => {
  g.beginPath(); g.arc(0, -26, 56, 0.35, Math.PI - 0.35); g.arc(0, -48, 50, Math.PI - 0.55, 0.55, true); g.closePath();
  paintPath(g, lg(g, 0, 0, 0, 30, ['#fff07a', '#e8b81a']));
  circ(g, -50, -4, 5, '#6a4a1a'); circ(g, 50, -4, 5, '#6a4a1a');
});
ip('spring', g => {
  rr(g, -36, 34, 72, 12, 4, '#555c6a');
  strokeShape(g, c => { c.moveTo(-20, 34); for (let k = 1; k <= 6; k++) c.lineTo(k % 2 ? 20 : -20, 34 - k * 10); }, '#c8ccd6', 6);
  rr(g, -36, -36, 72, 12, 6, '#ff4a6a');
});
ip('rocket', g => {
  g.save(); g.rotate(Math.PI / 4);
  flame(g, 0, 44, 0.32);
  poly(g, '#ff4a4a', [[-14, 10], [-28, 30], [-12, 26]]); poly(g, '#ff4a4a', [[14, 10], [28, 30], [12, 26]]);
  g.beginPath(); g.moveTo(0, -50); g.quadraticCurveTo(20, -24, 15, 28); g.lineTo(-15, 28); g.quadraticCurveTo(-20, -24, 0, -50); g.closePath();
  paintPath(g, lg(g, -16, 0, 16, 0, ['#ffffff', '#c8ccd6']));
  circ(g, 0, -12, 8, '#4ad8ff'); shine(g, -2, -15, 3, 2, 0, 0.8);
  g.restore();
});
ip('fireworks', g => {
  const cols = ['#ff4a6a', '#4ad8ff', '#ffe14a', '#7aff6a', '#c86bff'];
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; line(g, [[14 + Math.cos(a) * 12, -26 + Math.sin(a) * 12], [14 + Math.cos(a) * 26, -26 + Math.sin(a) * 26]], cols[k % 5], 4, false); }
  g.save(); g.translate(-14, 18); g.rotate(0.5);
  rr(g, -10, -24, 20, 48, 4, '#ff4a6a');
  rr(g, -10, -10, 20, 6, 0, '#ffffff', false); rr(g, -10, 4, 20, 6, 0, '#ffffff', false);
  poly(g, '#ffd24a', [[-12, -24], [12, -24], [0, -40]]);
  g.restore();
});
ip('tornado', g => {
  const rows = [[-36, 44], [-20, 36], [-4, 28], [12, 20], [28, 12], [42, 6]];
  rows.forEach(([y, w], i) => strokeShape(g, c => c.ellipse(Math.sin(i * 1.2) * 6, y, w, 7, 0, 0, TAU), i % 2 ? '#c8ccd8' : '#9aa0b0', 6));
});
ip('decoy', g => {
  circ(g, -12, 4, 30, rg(g, -12, 4, 30, ['#ff9a9e', '#ff5a5f', '#b8282e']));
  ell(g, -20, 0, 6, 8, '#ffffff', 0, false); ell(g, -4, 0, 6, 8, '#ffffff', 0, false);
  circ(g, -18, 1, 3, '#1b1030', false); circ(g, -2, 1, 3, '#1b1030', false);
  g.setLineDash([7, 6]); strokeShape(g, c => c.arc(18, -6, 26, 0, TAU), '#ffffff', 4, false); g.setLineDash([]);
  g.font = F(30); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('?', 18, -4);
});
ip('turret', g => {
  poly(g, '#4a5060', [[-36, 44], [-24, 14], [24, 14], [36, 44]]);
  g.save(); g.translate(0, -2); g.rotate(-0.35); rr(g, 0, -8, 48, 16, 5, '#7a8090'); g.restore();
  circ(g, 0, -2, 22, rg(g, 0, -2, 22, ['#d8dce6', '#5a6070']));
  circ(g, 0, -2, 8, '#ff4a4a', false);
});
ip('meteor', g => {
  poly(g, '#ff8a2a', [[48, -48], [14, -10], [-10, 14], [-2, -12], [16, -30]]);
  poly(g, '#ffe14a', [[40, -42], [10, -12], [6, -24]], false);
  circ(g, -12, 14, 26, rg(g, -12, 14, 26, ['#b8988a', '#5a3a2a']));
  circ(g, -20, 10, 5, 'rgba(0,0,0,0.3)', false); circ(g, -4, 24, 4, 'rgba(0,0,0,0.3)', false);
});
ip('gravflip', g => {
  circ(g, 0, 0, 44, lg(g, 0, -44, 0, 44, ['#d88aff', '#7a2ad0']));
  poly(g, '#ffffff', [[-16, -30], [-30, -10], [-21, -10], [-21, 24], [-11, 24], [-11, -10], [-2, -10]], false);
  poly(g, '#ffffff', [[16, 30], [30, 10], [21, 10], [21, -24], [11, -24], [11, 10], [2, 10]], false);
});
ip('timestop', g => {
  rr(g, -32, -46, 64, 10, 4, '#a8743d'); rr(g, -32, 36, 64, 10, 4, '#a8743d');
  g.beginPath(); g.moveTo(-26, -36); g.lineTo(26, -36); g.lineTo(4, 0); g.lineTo(26, 36); g.lineTo(-26, 36); g.lineTo(-4, 0); g.closePath(); paintPath(g, 'rgba(220,240,255,0.9)');
  poly(g, '#ffd24a', [[-14, -20], [14, -20], [0, -4]], false);
  poly(g, '#ffd24a', [[-20, 34], [20, 34], [0, 16]], false);
  line(g, [[0, -2], [0, 18]], '#ffd24a', 2, false);
});
ip('bubblegun', g => {
  const b = (x, y, r) => { circ(g, x, y, r, 'rgba(190,235,255,0.55)'); strokeShape(g, c => c.arc(x, y, r - 1, 0, TAU), '#e8faff', 2, false); shine(g, x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.16, -0.6, 0.9); };
  b(-14, 12, 26); b(20, -16, 18); b(22, 26, 12);
});
ip('earthquake', g => {
  rr(g, -46, 4, 92, 40, 6, '#a8784a');
  rr(g, -46, 4, 92, 10, 4, '#5fd35a', false);
  strokeShape(g, c => { c.moveTo(-6, 4); c.lineTo(6, 16); c.lineTo(-4, 26); c.lineTo(8, 44); }, '#3a2010', 5, false);
  for (const [x, y, s] of [[-26, -18, 12], [20, -28, 10], [36, -6, 8], [-38, -36, 7]]) rr(g, x - s / 2, y - s / 2, s, s, 2, '#8a6a4a');
  line(g, [[-14, -6], [-20, -14]], '#ffffff', 3, false); line(g, [[14, -6], [20, -14]], '#ffffff', 3, false);
});
ip('dashboots', g => {
  line(g, [[-48, -10], [-26, -10]], '#ffffff', 4, false); line(g, [[-48, 6], [-30, 6]], '#ffffff', 4, false); line(g, [[-44, 22], [-26, 22]], '#ffffff', 4, false);
  g.beginPath(); g.moveTo(-14, -36); g.lineTo(12, -36); g.lineTo(14, 6); g.quadraticCurveTo(44, 8, 46, 26); g.lineTo(46, 34); g.lineTo(-22, 34); g.lineTo(-22, 0); g.closePath();
  paintPath(g, lg(g, 0, -36, 0, 34, ['#ff6a6a', '#c8202a']));
  rr(g, -24, 30, 72, 10, 4, '#ffffff');
  line(g, [[-8, -16], [8, -16]], '#ffffff', 3, false); line(g, [[-8, -4], [8, -4]], '#ffffff', 3, false);
});
ip('saw', g => {
  g.beginPath();
  for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r = i % 2 ? 46 : 36; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); paintPath(g, metal(g, -40, -40, 40, 40), true, 7, [-46, -46, 92, 92]);
  circ(g, 0, 0, 14, '#5a5e6a');
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; circ(g, Math.cos(a) * 24, Math.sin(a) * 24, 4, '#7a808e', false); }
});
ip('bees', g => {
  ell(g, -10, -22, 16, 22, 'rgba(230,245,255,0.85)', -0.5); ell(g, 12, -24, 14, 20, 'rgba(230,245,255,0.85)', 0.4);
  g.beginPath(); g.ellipse(0, 10, 34, 26, 0, 0, TAU); paintPath(g, '#ffcc22');
  g.save(); g.beginPath(); g.ellipse(0, 10, 34, 26, 0, 0, TAU); g.clip(); g.fillStyle = '#1b1030'; g.fillRect(-10, -20, 10, 60); g.fillRect(12, -20, 10, 60); g.restore();
  poly(g, '#1b1030', [[34, 8], [48, 12], [34, 16]], false);
  circ(g, -24, 4, 5, '#1b1030', false); shine(g, -12, -2, 8, 4);
});
ip('slime', g => {
  g.beginPath(); g.moveTo(-44, 38); g.quadraticCurveTo(-46, -36, 0, -38); g.quadraticCurveTo(46, -36, 44, 38); g.closePath();
  paintPath(g, lg(g, 0, -38, 0, 38, ['#9aff9a', '#2a9a2a']));
  ell(g, -14, 2, 7, 10, '#1b1030', 0, false); ell(g, 14, 2, 7, 10, '#1b1030', 0, false);
  circ(g, -12, -1, 3, '#ffffff', false); circ(g, 16, -1, 3, '#ffffff', false);
  shine(g, -22, -22, 10, 5);
});
ip('boulder', g => {
  poly(g, lg(g, -40, -40, 40, 40, ['#c8b8a8', '#6a5a4a']), [[-40, 10], [-30, -28], [0, -42], [32, -30], [44, 4], [30, 36], [-8, 42], [-36, 32]]);
  strokeShape(g, c => { c.moveTo(-10, -20); c.lineTo(0, -4); c.lineTo(16, 0); }, 'rgba(0,0,0,0.35)', 3, false);
  shine(g, -16, -20, 10, 5, -0.4, 0.4);
});
ip('wall', g => {
  for (let r = 0; r < 3; r++) for (let c = -1; c < 3; c++) {
    const x = -46 + c * 34 + (r % 2 ? 17 : 0), y = -42 + r * 28;
    const x0 = Math.max(-46, x), x1 = Math.min(46, x + 32);
    if (x1 - x0 > 6) rr(g, x0, y, x1 - x0, 25, 4, r % 2 ? '#c8584a' : '#d86a5a');
  }
});
ip('dice', g => {
  g.save(); g.rotate(-0.18);
  rr(g, -38, -38, 76, 76, 14, lg(g, -38, -38, 38, 38, ['#ffffff', '#d8dce8']));
  for (const [x, y] of [[-18, -18], [18, -18], [0, 0], [-18, 18], [18, 18]]) circ(g, x, y, 7, x === 0 ? '#e8283a' : '#1b1030', false);
  g.restore();
});
ip('extralife', g => {
  heartPath(g, 0, 2, 1.15); paintPath(g, lg(g, 0, -40, 0, 44, ['#ff9ad0', '#e8287a']));
  rr(g, -5, -12, 10, 32, 2, '#ffffff', false); rr(g, -16, -1, 32, 10, 2, '#ffffff', false);
  shine(g, -22, -16, 8, 5);
});
ip('magnet', g => {
  strokeShape(g, c => { c.moveTo(-26, 36); c.lineTo(-26, -4); c.arc(0, -4, 26, Math.PI, 0); c.lineTo(26, 36); }, '#e8283a', 20);
  rr(g, -36, 26, 20, 18, 3, '#d8dce6'); rr(g, 16, 26, 20, 18, 3, '#d8dce6');
  line(g, [[-40, -36], [-48, -44]], '#4ad8ff', 3, false); line(g, [[40, -36], [48, -44]], '#4ad8ff', 3, false);
});
ip('nuke', g => {
  circ(g, 0, 0, 46, lg(g, 0, -46, 0, 46, ['#ffe96a', '#e8b81a']));
  g.fillStyle = '#1b1030';
  for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * TAU / 3; g.beginPath(); g.moveTo(Math.cos(a - 0.5) * 12, Math.sin(a - 0.5) * 12); g.arc(0, 0, 38, a - 0.5, a + 0.5); g.arc(0, 0, 12, a + 0.5, a - 0.5, true); g.closePath(); g.fill(); }
  circ(g, 0, 0, 7, '#1b1030', false);
});
ip('megalaser', g => {
  const cols = ['#ff4a4a', '#ffa23a', '#ffe14a', '#4aff7a', '#4ad8ff', '#c86bff'];
  strokeShape(g, c => c.arc(0, 26, 44, Math.PI, 0), '#1b1030', 40, false);
  cols.forEach((c, i) => strokeShape(g, cc => cc.arc(0, 26, 44 - i * 6, Math.PI, 0), c, 6, false));
  for (const x of [-38, 38]) { circ(g, x - 8, 30, 10, '#ffffff'); circ(g, x + 6, 28, 12, '#ffffff'); }
});

// ============================================================
//  EFFECT + UI ICONS
// ============================================================
ip('star', g => { starPath(g, 0, 2, 46, 20); paintPath(g, lg(g, 0, -46, 0, 46, ['#fff6a0', '#ffc21a'])); shine(g, -8, -10, 6, 4); });
ip('sparkle', g => { starPath(g, 0, 0, 48, 12, 4, 0); paintPath(g, '#fff27a'); starPath(g, 28, -28, 14, 4, 4, 0); paintPath(g, '#ffffff'); });
ip('snowflake', g => { for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * Math.PI / 3); line(g, [[0, -44], [0, 44]], '#bfe8ff', 7); line(g, [[0, -28], [-12, -40]], '#bfe8ff', 5); line(g, [[0, -28], [12, -40]], '#bfe8ff', 5); line(g, [[0, 28], [-12, 40]], '#bfe8ff', 5); line(g, [[0, 28], [12, 40]], '#bfe8ff', 5); g.restore(); } });
ip('flame', g => flame(g, 0, 6, 1));
ip('poison', g => {
  g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(36, 0, 30, 18); g.arc(0, 18, 30, 0, Math.PI); g.quadraticCurveTo(-36, 0, 0, -46); g.closePath();
  paintPath(g, lg(g, 0, -46, 0, 48, ['#c8ff7a', '#4ab82a']));
  ell(g, -10, 16, 6, 8, '#1b1030', 0, false); ell(g, 10, 16, 6, 8, '#1b1030', 0, false); rr(g, -8, 30, 16, 5, 2, '#1b1030', false);
});
ip('drop', g => { g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(36, 0, 30, 18); g.arc(0, 18, 30, 0, Math.PI); g.quadraticCurveTo(-36, 0, 0, -46); g.closePath(); paintPath(g, lg(g, 0, -46, 0, 48, ['#ff6a6a', '#b8101a'])); shine(g, -12, 8, 5, 10, 0.3); });
ip('icecube', g => { rr(g, -38, -38, 76, 76, 12, lg(g, -38, -38, 38, 38, ['#f0fcff', '#8ad8ff'])); line(g, [[-24, -20], [-10, -30]], '#ffffff', 5, false); line(g, [[-24, -6], [4, -28]], '#ffffff', 3, false); });
ip('shrink', g => {
  circ(g, 0, 0, 14, '#ff9de2');
  for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2 + Math.PI / 4); poly(g, '#ffffff', [[0, -22], [-10, -36], [-4, -36], [-4, -46], [4, -46], [4, -36], [10, -36]]); g.restore(); }
});
ip('speed', g => { for (const x of [-18, 12]) poly(g, '#7affd4', [[x - 14, -36], [x + 2, -36], [x + 26, 0], [x + 2, 36], [x - 14, 36], [x + 10, 0]]); });
ip('plus', g => { rr(g, -12, -42, 24, 84, 6, '#4aff7a'); rr(g, -42, -12, 84, 24, 6, '#4aff7a'); g.fillStyle = '#4aff7a'; g.fillRect(-9, -9, 18, 18); });
ip('heart', g => { heartPath(g, 0, 2, 1.2); paintPath(g, lg(g, 0, -40, 0, 44, ['#ff7a7a', '#e81a3a'])); shine(g, -22, -16, 9, 5); });
ip('heartEmpty', g => { heartPath(g, 0, 2, 1.2); paintPath(g, 'rgba(255,255,255,0.15)'); });
ip('fist', g => {
  rr(g, -30, -20, 56, 50, 16, '#ffc89a');
  for (let k = 0; k < 4; k++) rr(g, -30 + k * 14, -34, 14, 24, 7, '#ffd8b0');
  rr(g, -40, -2, 24, 18, 9, '#ffd8b0');
  rr(g, -26, 30, 48, 14, 4, '#3fa7ff');
});
ip('crown', g => {
  poly(g, lg(g, 0, -40, 0, 36, ['#fff07a', '#e8a21a']), [[-44, 34], [-48, -26], [-24, 0], [0, -40], [24, 0], [48, -26], [44, 34]]);
  for (const [x, c] of [[-24, '#ff4a6a'], [0, '#4ad8ff'], [24, '#7aff6a']]) circ(g, x, 18, 7, c);
});
ip('swords', g => {
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(Math.PI / 4); g.scale(0.85, 0.85);
    poly(g, '#e8eef6', [[-7, 14], [-7, -38], [0, -50], [7, -38], [7, 14]]); rr(g, -20, 12, 40, 8, 4, '#ffc23a'); rr(g, -5, 20, 10, 22, 4, '#7a4a22'); g.restore(); }
});
ip('people', g => {
  const face = (x, y, r, col) => { circ(g, x, y, r, rg(g, x, y, r, [shade(col, 0.4), col, shade(col, -0.35)])); ell(g, x - r * 0.3, y - 3, r * 0.2, r * 0.26, '#ffffff', 0, false); ell(g, x + r * 0.3, y - 3, r * 0.2, r * 0.26, '#ffffff', 0, false); circ(g, x - r * 0.25, y - 2, r * 0.1, '#1b1030', false); circ(g, x + r * 0.35, y - 2, r * 0.1, '#1b1030', false); };
  face(-18, 6, 28, '#ff5a5f'); face(20, 2, 28, '#3fa7ff');
});
ip('globe', g => {
  circ(g, 0, 0, 44, rg(g, 0, 0, 44, ['#8ae0ff', '#2a8ad8']));
  g.save(); g.beginPath(); g.arc(0, 0, 41, 0, TAU); g.clip();
  g.fillStyle = '#5fd35a'; g.beginPath(); g.ellipse(-12, -10, 18, 14, 0.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(18, 18, 14, 10, -0.3, 0, TAU); g.fill();
  g.restore();
  strokeShape(g, c => c.ellipse(0, 0, 18, 44, 0, 0, TAU), 'rgba(255,255,255,0.6)', 2, false);
  line(g, [[-44, 0], [44, 0]], 'rgba(255,255,255,0.6)', 2, false);
});
ip('book', g => {
  rr(g, -40, -40, 80, 80, 8, '#c86bff');
  rr(g, -30, -40, 70, 80, 6, '#e8b8ff', false);
  rr(g, -22, -24, 44, 8, 3, '#ffffff', false); rr(g, -22, -8, 30, 6, 3, '#ffffff', false);
  starPath(g, 8, 18, 14, 6); paintPath(g, '#ffd24a');
});
ip('gamepad', g => {
  g.beginPath(); g.moveTo(-28, -22); g.lineTo(28, -22); g.quadraticCurveTo(48, -22, 48, 6); g.quadraticCurveTo(48, 34, 30, 30); g.quadraticCurveTo(18, 14, 0, 14); g.quadraticCurveTo(-18, 14, -30, 30); g.quadraticCurveTo(-48, 34, -48, 6); g.quadraticCurveTo(-48, -22, -28, -22); g.closePath();
  paintPath(g, lg(g, 0, -22, 0, 30, ['#9aff7a', '#3aa83a']));
  rr(g, -32, -6, 22, 8, 2, '#1b1030', false); rr(g, -25, -13, 8, 22, 2, '#1b1030', false);
  circ(g, 22, -8, 5, '#ff4a6a', false); circ(g, 32, 2, 5, '#4ad8ff', false);
});
ip('soundOn', g => {
  poly(g, '#ffffff', [[-40, -14], [-20, -14], [4, -36], [4, 36], [-20, 14], [-40, 14]]);
  strokeShape(g, c => c.arc(8, 0, 18, -0.9, 0.9), '#ffffff', 5); strokeShape(g, c => c.arc(8, 0, 34, -0.9, 0.9), '#ffffff', 5);
});
ip('soundOff', g => {
  poly(g, '#9aa0b0', [[-40, -14], [-20, -14], [4, -36], [4, 36], [-20, 14], [-40, 14]]);
  line(g, [[16, -16], [44, 16]], '#ff4a4a', 6); line(g, [[44, -16], [16, 16]], '#ff4a4a', 6);
});
ip('unknown', g => { rr(g, -40, -40, 80, 80, 14, '#5a5e6a'); g.font = F(64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('?', 0, 4); });
