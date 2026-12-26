'use strict';
// ============================================================
//  ICONS: mythic items + item set 4
// ============================================================
const RBS = ['#ff4a4a', '#ffa23a', '#ffe14a', '#4aff7a', '#4ad8ff', '#7a6aff', '#e86aff'];
ip('excalibur', g => {
  g.save(); g.rotate(-Math.PI / 4);
  g.globalCompositeOperation = 'lighter';
  for (const [w, a] of [[20, 0.18], [12, 0.3]]) { g.strokeStyle = `rgba(255,220,120,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, -56); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
  poly(g, lg(g, -6, 0, 6, 0, ['#ffffff', '#e8f0ff', '#9aa8c8']), [[-6, -8], [-6, -46], [0, -58], [6, -46], [6, -8]]);
  line(g, [[0, -50], [0, -10]], 'rgba(120,140,190,0.6)', 1.5, false);
  rr(g, -20, -10, 40, 8, 4, lg(g, 0, -10, 0, -2, ['#fff6b0', '#ffc23a', '#a86a0a']));
  circ(g, 0, -6, 5, rg(g, 0, -6, 5, ['#ffffff', '#4ad8ff', '#1a5ad8']), false);
  rr(g, -5, -2, 10, 32, 4, '#3a2a6a');
  for (let k = 0; k < 4; k++) rr(g, -6, 2 + k * 7, 12, 3, 1.5, '#ffd24a', false);
  circ(g, 0, 34, 6, lg(g, 0, 28, 0, 40, ['#fff6b0', '#ffc23a', '#a86a0a']));
  g.restore();
  starPath(g, 30, -32, 9, 3, 4, 0); paintPath(g, '#ffffff', false);
});
ip('thunder', g => {
  g.save(); g.rotate(0.35);
  rr(g, -5, -6, 10, 52, 4, lg(g, -5, 0, 5, 0, ['#8a5a2a', '#c8884a', '#6a3a1a']));
  for (let k = 0; k < 4; k++) line(g, [[-5, 10 + k * 8], [5, 14 + k * 8]], '#3a2a1a', 2, false);
  rr(g, -30, -36, 60, 32, 6, metal(g, -30, -36, 30, -4));
  rr(g, -30, -30, 60, 6, 2, 'rgba(255,255,255,0.3)', false);
  for (const x of [-22, 22]) circ(g, x, -20, 4, '#4ad8ff', false);
  g.restore();
  strokeShape(g, c => { c.moveTo(18, -48); c.lineTo(8, -30); c.lineTo(18, -30); c.lineTo(6, -10); }, '#9ae8ff', 4, false);
  strokeShape(g, c => { c.moveTo(-34, -40); c.lineTo(-40, -28); c.lineTo(-32, -28); c.lineTo(-40, -14); }, '#9ae8ff', 3, false);
});
ip('dragonstaff', g => {
  g.save(); g.rotate(-0.5);
  rr(g, -4, -20, 8, 68, 4, lg(g, -4, 0, 4, 0, ['#6a3a1a', '#a86a3a', '#4a2a10']));
  g.restore();
  circ(g, 14, -26, 20, rg(g, 14, -26, 20, ['#fff07a', '#ff6a1a', '#8a1a0a']));
  for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.6; poly(g, '#e8e4c8', [[14 + Math.cos(a) * 16, -26 + Math.sin(a) * 16], [14 + Math.cos(a) * 30, -26 + Math.sin(a) * 30], [14 + Math.cos(a + 0.25) * 18, -26 + Math.sin(a + 0.25) * 18]]); }
  ell(g, 10, -28, 4, 6, '#1b1030', 0, false); ell(g, 20, -28, 4, 6, '#1b1030', 0, false);
  for (const [x, y, r] of [[-20, 30, 6], [32, 10, 5], [-30, -10, 4]]) circ(g, x, y, r, rg(g, x, y, r, ['#ffffff', '#ffb02a', '#ff4a1a']), false);
});
ip('galaxy', g => {
  g.beginPath(); g.moveTo(-26, 40); g.lineTo(-30, 0); g.quadraticCurveTo(-30, -26, -12, -30); g.lineTo(16, -30); g.quadraticCurveTo(34, -26, 32, 0); g.lineTo(26, 40); g.closePath();
  paintPath(g, lg(g, -30, 0, 32, 0, ['#c8ccd6', '#ffe8a0', '#c8a030', '#8a6a1a']), true, 7, [-30, -30, 62, 70]);
  for (let k = 0; k < 4; k++) rr(g, -24 + k * 13, -40, 11, 16, 5, lg(g, 0, -40, 0, -24, ['#fff6b0', '#d8a030']));
  const cols = ['#ff4a4a', '#ffa23a', '#4aff7a', '#4ad8ff', '#c86bff'];
  [[-18, -32], [-6, -32], [7, -32], [20, -32], [0, 8]].forEach(([x, y], i) => circ(g, x, y, i === 4 ? 10 : 4.5, rg(g, x, y, i === 4 ? 10 : 4.5, ['#ffffff', cols[i], shade(cols[i], -0.4)]), false));
});
ip('phoenix', g => {
  g.beginPath(); g.moveTo(-6, 46); g.bezierCurveTo(-30, 10, -20, -30, 10, -48); g.bezierCurveTo(8, -20, 30, -6, 20, 20); g.bezierCurveTo(14, 34, 4, 40, -6, 46); g.closePath();
  paintPath(g, lg(g, 0, -48, 0, 46, ['#fff07a', '#ffb02a', '#ff5a1a', '#c81a0a']), true, 7, [-30, -48, 60, 94]);
  for (let k = 0; k < 6; k++) line(g, [[-2 + k * 2, 40 - k * 12], [-18 + k * 4, 28 - k * 14]], 'rgba(200,40,10,0.6)', 2, false);
  line(g, [[-6, 46], [6, -36]], '#fff6b0', 2.5, false);
  for (const [x, y, r] of [[26, -30, 5], [-26, -14, 4], [30, 20, 4]]) circ(g, x, y, r, rg(g, x, y, r, ['#ffffff', '#ffe14a', '#ff6a1a']), false);
});
ip('infinity', g => {
  rr(g, -40, -16, 58, 26, 10, lg(g, 0, -16, 0, 10, ['#ffffff', '#c8ccd6', '#6a7080']));
  const gr = g.createLinearGradient(-36, 0, 14, 0); RBS.forEach((c, i) => gr.addColorStop(i / (RBS.length - 1), c));
  rr(g, -34, -6, 46, 7, 3, gr, false);
  poly(g, '#3a3e4a', [[-28, 8], [-12, 8], [-18, 38], [-34, 38]]);
  rr(g, 14, -12, 26, 14, 5, metal(g, 14, -12, 14, 2));
  circ(g, 42, -5, 9, rg(g, 42, -5, 9, ['#ffffff', '#e86aff', '#7a3aff']));
  strokeShape(g, c => { c.moveTo(-14, -30); c.bezierCurveTo(-4, -44, 6, -16, 16, -30); c.bezierCurveTo(6, -44, -4, -16, -14, -30); }, '#ffe14a', 3, false);
});
ip('scythe', g => {
  g.save(); g.rotate(-0.4);
  rr(g, -4, -38, 8, 84, 4, lg(g, -4, 0, 4, 0, ['#2a1a4a', '#5a3a8a', '#1a0a2a']));
  g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(30, -56, 56, -40, 60, -10); g.bezierCurveTo(44, -32, 22, -36, 0, -28); g.closePath();
  paintPath(g, lg(g, 0, -56, 60, -10, ['#e8d8ff', '#9a6aff', '#3a1a7a']), true, 6, [0, -56, 60, 46]);
  circ(g, 0, -34, 6, rg(g, 0, -34, 6, ['#ffffff', '#c86bff', '#5a1aa8']));
  g.restore();
});
ip('halo', g => {
  g.save(); g.scale(1, 0.38);
  for (const [w, c] of [[22, 'rgba(255,240,150,0.3)'], [12, '#ffe14a'], [5, '#fffbe0']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke(); }
  g.restore();
  for (const [x, y, s] of [[-30, -18, 9], [30, -16, 7], [0, -30, 10]]) { starPath(g, x, y, s, s * 0.3, 4, 0); paintPath(g, '#ffffff', false); }
});
ip('crossbow', g => {
  rr(g, -40, -6, 72, 12, 4, lg(g, 0, -6, 0, 6, ['#c8884a', '#8a5a2a', '#5a3a1a']));
  strokeShape(g, c => { c.moveTo(18, -40); c.quadraticCurveTo(6, 0, 18, 40); }, '#5a6070', 6);
  line(g, [[18, -38], [-10, 0], [18, 38]], '#e8e4d8', 1.5, false);
  poly(g, '#3a2a1a', [[-34, 6], [-22, 6], [-26, 30], [-38, 30]]);
  line(g, [[-10, 0], [44, 0]], '#c8ccd6', 3, false); poly(g, metal(g, 40, -5, 50, 5), [[50, 0], [42, -5], [42, 5]], false);
});
ip('nailgun', g => {
  rr(g, -38, -18, 60, 26, 8, '#ffb02a');
  rr(g, -38, -18, 60, 8, 4, 'rgba(255,255,255,0.3)', false);
  rr(g, 18, -12, 24, 12, 3, metal(g, 18, -12, 18, 0));
  poly(g, '#2a2e3a', [[-26, 8], [-10, 8], [-14, 38], [-30, 38]]);
  rr(g, -4, 8, 18, 22, 3, '#5a6070');
  for (let k = 0; k < 4; k++) line(g, [[0 + k * 4, 12], [0 + k * 4, 26]], '#c8ccd6', 2, false);
});
ip('spear', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -3.5, -30, 7, 80, 3, lg(g, -4, 0, 4, 0, ['#a86a3a', '#d8a06a', '#7a4a1a']));
  poly(g, metal(g, -10, -60, 10, -26), [[0, -62], [10, -36], [0, -28], [-10, -36]]);
  rr(g, -6, -30, 12, 6, 2, '#e8283a');
  g.restore();
});
ip('throwaxe', g => {
  g.save(); g.rotate(-0.3);
  rr(g, -4, -24, 8, 66, 4, lg(g, -4, 0, 4, 0, ['#a86a3a', '#d8a06a', '#7a4a1a']));
  g.beginPath(); g.moveTo(2, -26); g.bezierCurveTo(30, -42, 44, -18, 38, 6); g.bezierCurveTo(26, -6, 14, -6, 2, -2); g.closePath();
  paintPath(g, metal(g, 2, -40, 44, 6), true, 7, [2, -42, 42, 48]);
  line(g, [[36, -14], [38, 2]], '#ffffff', 2, false);
  g.restore();
});
ip('pan', g => {
  g.save(); g.rotate(-0.5);
  rr(g, -5, 8, 10, 40, 4, '#2a2a30');
  circ(g, 0, -16, 30, lg(g, -30, -46, 30, 14, ['#6a6a76', '#2a2a32', '#4a4a56']));
  circ(g, 0, -16, 22, rg(g, -6, -22, 24, ['#5a5a66', '#1a1a20']), false);
  strokeShape(g, c => c.arc(0, -16, 18, -2.6, -1.4), 'rgba(255,255,255,0.3)', 3, false);
  g.restore();
});
ip('plasma', g => {
  rr(g, -42, -16, 62, 24, 8, lg(g, 0, -16, 0, 8, ['#e8ecf4', '#9aa0b0', '#5a6070']));
  rr(g, -30, -10, 38, 6, 3, '#4aff6a', false);
  rr(g, 18, -10, 24, 12, 4, '#3a3e4a');
  circ(g, 44, -4, 7, rg(g, 44, -4, 7, ['#ffffff', '#7aff6a', '#2a8a3a']));
  poly(g, '#2a2e3a', [[-30, 8], [-14, 8], [-18, 36], [-34, 36]]);
  rr(g, -10, -26, 22, 10, 3, '#3a3e4a');
});
ip('glacier', g => {
  g.save(); g.rotate(-Math.PI / 4);
  poly(g, lg(g, -12, 0, 12, 0, ['#ffffff', '#9ae8ff', '#3a9ad8']), [[0, -58], [12, -20], [8, 30], [0, 50], [-8, 30], [-12, -20]]);
  line(g, [[0, -50], [0, 40]], 'rgba(255,255,255,0.6)', 2, false);
  poly(g, '#bff0ff', [[-12, -10], [-24, -22], [-10, -24]]); poly(g, '#bff0ff', [[12, 6], [24, -4], [10, -8]]);
  g.restore();
});
ip('rocketfist', g => {
  for (const [x, y, r, c] of [[-40, 0, 9, '#ff6a1a'], [-32, 0, 7, '#ffb02a'], [-26, 0, 5, '#fff07a']]) circ(g, x, y, r, c, false);
  rr(g, -26, -14, 18, 28, 5, metal(g, -26, -14, -26, 14));
  g.beginPath(); g.moveTo(-10, -22); g.bezierCurveTo(0, -36, 40, -32, 42, -6); g.bezierCurveTo(44, 20, 20, 28, 0, 24); g.bezierCurveTo(-12, 20, -14, -12, -10, -22); g.closePath();
  paintPath(g, rg(g, 16, -6, 32, ['#ff8a8a', '#d81a2a', '#6a0a14']), true, 7, [-14, -34, 58, 62]);
  for (let k = 0; k < 3; k++) line(g, [[20 + k * 7, -26], [22 + k * 7, -12]], 'rgba(100,0,10,0.6)', 2, false);
});
ip('acid', g => {
  rr(g, -36, -10, 50, 22, 8, '#5a6070');
  rr(g, -30, -40, 26, 32, 8, lg(g, -30, 0, -4, 0, ['#d8ff8a', '#7ae83a', '#3a8a1a']));
  rr(g, -30, -32, 26, 5, 2, 'rgba(255,255,255,0.4)', false);
  rr(g, 14, -6, 26, 10, 3, metal(g, 14, -6, 14, 4));
  poly(g, '#2a2e3a', [[-24, 12], [-10, 12], [-14, 36], [-28, 36]]);
  for (const [x, y, r] of [[46, -2, 5], [40, 12, 4], [48, 18, 3]]) circ(g, x, y, r, '#b8ff4a', false);
});
ip('grenade', g => {
  ell(g, 0, 8, 28, 34, rg(g, 0, 8, 32, ['#9ab86a', '#4a6a2a', '#1e2e10']));
  for (let k = -1; k <= 1; k++) line(g, [[-26, 8 + k * 14], [26, 8 + k * 14]], 'rgba(0,0,0,0.3)', 3, false);
  rr(g, -10, -34, 20, 12, 3, metal(g, -10, -34, 10, -22));
  strokeShape(g, c => { c.moveTo(10, -30); c.quadraticCurveTo(30, -34, 26, -10); }, '#c8ccd6', 4);
  circ(g, -14, -40, 6, 'rgba(0,0,0,0)', false); strokeShape(g, c => c.arc(-14, -40, 6, 0, TAU), '#c8ccd6', 3, false);
});
ip('cluster', g => {
  for (const [x, y, r] of [[-20, 16, 14], [20, 16, 14], [0, -4, 18]]) { circ(g, x, y, r, rg(g, x, y, r, ['#ff8a5a', '#c81a2a', '#4a0a10'])); line(g, [[x - r * 0.8, y], [x + r * 0.8, y]], '#ffe14a', 3, false); }
  rr(g, -5, -28, 10, 8, 3, '#3a3e4a');
  strokeShape(g, c => { c.moveTo(0, -28); c.quadraticCurveTo(8, -40, 4, -46); }, '#a08050', 3, false);
  circ(g, 4, -46, 5, rg(g, 4, -46, 5, ['#ffffff', '#ffd24a', '#ff6a1a']), false);
});
ip('sonic', g => {
  rr(g, -40, -16, 44, 28, 10, lg(g, 0, -16, 0, 12, ['#7ad8ff', '#2a8ac8', '#1a4a8a']));
  poly(g, '#3a3e4a', [[4, -18], [30, -32], [30, 28], [4, 14]]);
  ell(g, 30, -2, 6, 30, '#1b1030');
  poly(g, '#2a2e3a', [[-30, 10], [-16, 10], [-20, 36], [-34, 36]]);
  for (const r of [12, 22]) strokeShape(g, c => c.arc(34, -2, r, -0.8, 0.8), '#9ae8ff', 3, false);
});
ip('bouncy', g => {
  rr(g, -42, -14, 54, 26, 10, '#ff7ab8');
  rr(g, 8, -18, 18, 34, 6, '#c84a8a');
  poly(g, '#3a3e4a', [[-30, 10], [-16, 10], [-20, 36], [-34, 36]]);
  for (const [x, y, r, c] of [[38, -24, 9, '#ffe14a'], [42, 6, 8, '#4ad8ff'], [30, 28, 7, '#7aff6a']]) circ(g, x, y, r, rg(g, x, y, r, ['#ffffff', c, shade(c, -0.4)]));
});
ip('pie', g => {
  ell(g, 0, 18, 42, 14, lg(g, 0, 6, 0, 32, ['#e8b06a', '#a8682a']));
  g.beginPath(); g.moveTo(-40, 14); g.bezierCurveTo(-40, -20, 40, -20, 40, 14); g.closePath();
  paintPath(g, lg(g, 0, -20, 0, 14, ['#ffffff', '#fff4e8', '#f0e0d0']), true, 7, [-40, -20, 80, 34]);
  for (let k = -3; k <= 3; k++) circ(g, k * 11, 12 + Math.abs(k) * -1, 6, '#ffffff', false);
  circ(g, 0, -16, 8, rg(g, 0, -16, 8, ['#ff8a8a', '#d81a2a']));
  line(g, [[0, -24], [4, -32]], '#3a8a3a', 2, false);
});
ip('gravhammer', g => {
  g.save(); g.rotate(0.35);
  rr(g, -5, -6, 10, 52, 4, lg(g, -5, 0, 5, 0, ['#5a5a70', '#9a9ab0', '#3a3a4a']));
  rr(g, -32, -36, 64, 32, 8, lg(g, -32, -36, 32, -4, ['#e8c8ff', '#8a4ad8', '#3a1a6a']));
  circ(g, 0, -20, 10, rg(g, 0, -20, 10, ['#ffffff', '#c86bff', '#5a1aa8']), false);
  g.restore();
  for (const k of [0, 1, 2]) line(g, [[-30 + k * 14, 44], [-30 + k * 14, 30]], 'rgba(200,107,255,0.7)', 3, false);
});
ip('shockglove', g => {
  rr(g, -28, 6, 40, 26, 8, '#3a3e4a');
  g.beginPath(); g.moveTo(-24, 8); g.bezierCurveTo(-30, -30, 20, -40, 34, -16); g.bezierCurveTo(44, 4, 30, 14, 12, 10); g.closePath();
  paintPath(g, lg(g, 0, -36, 0, 12, ['#9ae8ff', '#2a8ac8', '#1a3a6a']), true, 7, [-30, -38, 74, 50]);
  for (let k = 0; k < 3; k++) circ(g, -8 + k * 14, -18, 4, '#ffe14a', false);
  strokeShape(g, c => { c.moveTo(36, -40); c.lineTo(28, -26); c.lineTo(38, -26); c.lineTo(28, -10); }, '#ffe14a', 3, false);
});
ip('vines', g => {
  rr(g, -44, 30, 88, 16, 5, '#7a5a32'); rr(g, -44, 30, 88, 5, 2, '#4ac84a', false);
  for (const [x, h] of [[-26, 40], [0, 62], [26, 46]]) {
    strokeShape(g, c => { c.moveTo(x, 32); c.bezierCurveTo(x - 10, 32 - h * 0.4, x + 10, 32 - h * 0.7, x, 32 - h); }, '#2a8a3a', 7);
    for (let k = 1; k < 4; k++) poly(g, '#e8e4c8', [[x + (k % 2 ? 4 : -4), 32 - h * k / 4], [x + (k % 2 ? 12 : -12), 28 - h * k / 4], [x + (k % 2 ? 4 : -4), 26 - h * k / 4]], false);
  }
});
ip('lovebow', g => {
  strokeShape(g, c => { c.moveTo(-6, -44); c.quadraticCurveTo(30, 0, -6, 44); }, '#ff7ab8', 7);
  line(g, [[-6, -42], [-6, 42]], '#ffe8f4', 1.5, false);
  line(g, [[-30, 0], [30, 0]], '#e8d8c8', 3, false);
  g.save(); g.translate(36, 0); g.scale(0.5, 0.5); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-30, -6, -14, -30, 0, -14); g.bezierCurveTo(14, -30, 30, -6, 0, 14); g.closePath(); paintPath(g, rg(g, 0, -6, 20, ['#ffb0d0', '#ff3a7a']), true, 9, [-30, -30, 60, 44]); g.restore();
  poly(g, '#ff7ab8', [[-30, 0], [-40, -7], [-36, 0], [-40, 7]], false);
});
ip('sniper', g => {
  rr(g, -46, -8, 92, 14, 5, lg(g, 0, -8, 0, 6, ['#6a7a5a', '#3a4a2a', '#1a2a10']));
  rr(g, 30, -5, 18, 7, 3, '#2a2e3a');
  rr(g, -14, -22, 34, 12, 6, metal(g, -14, -22, -14, -10));
  circ(g, 22, -16, 6, rg(g, 22, -16, 6, ['#ffffff', '#ff4a4a', '#8a0a0a']), false);
  poly(g, '#3a4a2a', [[-46, -6], [-28, -6], [-30, 24], [-48, 16]]);
  poly(g, '#2a2e3a', [[-8, 6], [4, 6], [0, 24], [-10, 24]]);
  line(g, [[48, -2], [60, -2]], 'rgba(255,60,60,0.8)', 2, false);
});
ip('firecracker', g => {
  strokeShape(g, c => { c.moveTo(-40, 30); c.bezierCurveTo(-10, 10, 10, 40, 40, -20); }, '#8a6a4a', 2.5, false);
  for (let k = 0; k < 5; k++) { const t = k / 4, x = -34 + t * 68, y = 26 - t * 42 + Math.sin(t * 6) * 6; g.save(); g.translate(x, y); g.rotate(0.6); rr(g, -5, -12, 10, 24, 3, lg(g, -5, 0, 5, 0, ['#ff6a6a', '#d81a2a', '#8a0a14'])); rr(g, -5, -6, 10, 3, 1, '#ffe14a', false); g.restore(); }
  circ(g, 42, -24, 6, rg(g, 42, -24, 6, ['#ffffff', '#ffe14a', '#ff6a1a']), false);
});
