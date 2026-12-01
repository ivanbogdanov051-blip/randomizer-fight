'use strict';
// ============================================================
//  ICONS: mythic set 2 + item set 5
// ============================================================
ip('starbow', g => {
  strokeShape(g, c => { c.moveTo(-8, -46); c.quadraticCurveTo(34, 0, -8, 46); }, '#7a6aff', 7);
  strokeShape(g, c => { c.moveTo(-8, -46); c.quadraticCurveTo(26, 0, -8, 46); }, '#c8b8ff', 2, false);
  line(g, [[-8, -44], [-8, 44]], '#e8f4ff', 1.5, false);
  line(g, [[-34, 0], [30, 0]], '#e8e4ff', 3, false);
  starPath(g, 36, 0, 13, 5, 5); paintPath(g, rg(g, 36, 0, 13, ['#ffffff', '#9ae8ff', '#4a6aff']));
  for (const [x, y] of [[-30, -32], [18, -36], [22, 34]]) { starPath(g, x, y, 6, 2, 4, 0); paintPath(g, '#ffffff', false); }
});
ip('trident', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -3.5, -24, 7, 74, 3, lg(g, -4, 0, 4, 0, ['#2a8a8a', '#5ad0c8', '#1a5a5a']));
  for (const x of [-14, 0, 14]) poly(g, lg(g, 0, -60, 0, -26, ['#fff6b0', '#ffc23a', '#a86a0a']), [[x - 4, -30], [x, -58 + Math.abs(x) * 0.6], [x + 4, -30]]);
  rr(g, -18, -32, 36, 8, 4, lg(g, 0, -32, 0, -24, ['#fff6b0', '#d89a1a']));
  circ(g, 0, -20, 5, rg(g, 0, -20, 5, ['#ffffff', '#4ad8ff', '#1a5ad8']), false);
  g.restore();
});
ip('froststaff', g => {
  g.save(); g.rotate(-0.4);
  rr(g, -4, -16, 8, 66, 4, lg(g, -4, 0, 4, 0, ['#e8f4ff', '#9ab8d8', '#5a7a9a']));
  g.restore();
  for (let k = 0; k < 6; k++) { g.save(); g.translate(12, -28); g.rotate(k * Math.PI / 3); poly(g, k % 2 ? '#bff0ff' : '#ffffff', [[0, -22], [5, -6], [0, 0], [-5, -6]]); g.restore(); }
  circ(g, 12, -28, 8, rg(g, 12, -28, 8, ['#ffffff', '#6ad8ff', '#1a7ad8']));
});
ip('chrono', g => {
  circ(g, 0, 4, 38, lg(g, -38, -34, 38, 42, ['#fff6b0', '#ffc23a', '#a86a0a']));
  circ(g, 0, 4, 30, rg(g, -6, -4, 32, ['#ffffff', '#e8e0ff', '#b8a8e8']), false);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; line(g, [[Math.cos(a) * 24, 4 + Math.sin(a) * 24], [Math.cos(a) * 28, 4 + Math.sin(a) * 28]], '#5a4a8a', 2, false); }
  line(g, [[0, 4], [0, -18]], '#2a1a4a', 4, false); line(g, [[0, 4], [14, 10]], '#2a1a4a', 3, false);
  circ(g, 0, 4, 3.5, '#c86bff', false);
  rr(g, -7, -44, 14, 10, 3, lg(g, 0, -44, 0, -34, ['#fff6b0', '#d89a1a']));
});
ip('shadow', g => {
  g.beginPath(); g.moveTo(-36, -10); g.bezierCurveTo(-36, -44, 36, -44, 36, -10); g.bezierCurveTo(36, 28, 14, 42, 0, 44); g.bezierCurveTo(-14, 42, -36, 28, -36, -10); g.closePath();
  paintPath(g, lg(g, 0, -40, 0, 44, ['#5a4a7a', '#2a1a3a', '#0a0414']), true, 7, [-36, -40, 72, 84]);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 6, -6); g.quadraticCurveTo(s * 22, -16, s * 28, -2); g.quadraticCurveTo(s * 18, 4, s * 6, -6); g.closePath(); paintPath(g, rg(g, s * 16, -6, 12, ['#ffffff', '#ff4a6a', '#a80a2a']), false); }
  strokeShape(g, c => { c.moveTo(-12, 22); c.quadraticCurveTo(0, 16, 12, 22); }, '#7a3aff', 2.5, false);
  line(g, [[-30, -28], [-40, -40]], '#7a3aff', 3, false); line(g, [[30, -28], [40, -40]], '#7a3aff', 3, false);
});
ip('solar', g => {
  rr(g, -40, -14, 54, 28, 10, lg(g, 0, -14, 0, 14, ['#fff6b0', '#ffb02a', '#a8500a']));
  rr(g, 10, -10, 18, 20, 4, '#5a3a1a');
  poly(g, '#3a2a1a', [[-30, 12], [-14, 12], [-18, 38], [-34, 38]]);
  circ(g, 36, 0, 14, rg(g, 36, 0, 14, ['#ffffff', '#ffe14a', '#ff6a1a']));
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(g, [[36 + Math.cos(a) * 17, Math.sin(a) * 17], [36 + Math.cos(a) * 24, Math.sin(a) * 24]], '#ffb02a', 3, false); }
});
ip('slingshot', g => {
  rr(g, -5, 0, 10, 46, 4, lg(g, -5, 0, 5, 0, ['#a86a3a', '#d8a06a', '#7a4a1a']));
  strokeShape(g, c => { c.moveTo(0, 4); c.lineTo(-22, -34); }, '#a86a3a', 8); strokeShape(g, c => { c.moveTo(0, 4); c.lineTo(22, -34); }, '#a86a3a', 8);
  strokeShape(g, c => { c.moveTo(-22, -32); c.quadraticCurveTo(0, -6, 22, -32); }, '#c84a3a', 3, false);
  circ(g, 0, -16, 7, rg(g, 0, -16, 7, ['#e8e8f0', '#8a909e', '#4a4e5a']));
});
ip('daggers', g => {
  for (const s of [-1, 1]) {
    g.save(); g.rotate(s * 0.5);
    poly(g, metal(g, -5, -50, 5, -8), [[0, -52], [6, -12], [-6, -12]]);
    rr(g, -10, -12, 20, 5, 2, '#c8a030'); rr(g, -3.5, -7, 7, 22, 3, '#3a1a4a');
    g.restore();
  }
});
ip('mace', g => {
  g.save(); g.rotate(0.35);
  rr(g, -4, -6, 8, 52, 4, lg(g, -4, 0, 4, 0, ['#5a3a1a', '#8a5a2a', '#3a2a10']));
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; poly(g, metal(g, -30, -50, 30, 0), [[Math.cos(a - 0.3) * 16, -24 + Math.sin(a - 0.3) * 16], [Math.cos(a) * 30, -24 + Math.sin(a) * 30], [Math.cos(a + 0.3) * 16, -24 + Math.sin(a + 0.3) * 16]]); }
  circ(g, 0, -24, 18, rg(g, 0, -24, 18, ['#c8ccd6', '#5a6070', '#2a2e3a']));
  g.restore();
});
ip('paintgun', g => {
  rr(g, -40, -14, 50, 26, 10, '#4ad8ff');
  rr(g, -28, -38, 22, 24, 6, '#ff4a8a'); rr(g, -24, -42, 14, 6, 2, '#3a3e4a');
  rr(g, 10, -8, 26, 12, 4, '#ffe14a');
  poly(g, '#3a3e4a', [[-30, 10], [-16, 10], [-20, 36], [-34, 36]]);
  for (const [x, y, r, c] of [[42, -16, 6, '#ff4a8a'], [44, 6, 5, '#7aff6a'], [36, 18, 4, '#c86bff']]) circ(g, x, y, r, c, false);
});
ip('icebomb', g => {
  circ(g, 0, 6, 34, rg(g, -6, -2, 36, ['#ffffff', '#9ae8ff', '#2a7ac8']));
  for (const [x1, y1, x2, y2] of [[-20, -10, -4, 10], [6, 22, 22, 0], [-10, 26, 4, 14]]) line(g, [[x1, y1], [x2, y2]], 'rgba(255,255,255,0.7)', 2, false);
  rr(g, -6, -34, 12, 10, 3, '#3a3e4a');
  strokeShape(g, c => { c.moveTo(0, -34); c.quadraticCurveTo(10, -44, 6, -50); }, '#a08050', 3, false);
  circ(g, 6, -50, 5, rg(g, 6, -50, 5, ['#ffffff', '#9ae8ff', '#2a7ac8']), false);
});
ip('lightningrod', g => {
  rr(g, -16, 32, 32, 12, 4, '#3a3e4a');
  rr(g, -3, -40, 6, 74, 3, metal(g, -3, 0, 3, 0));
  poly(g, metal(g, -6, -56, 6, -36), [[0, -56], [6, -38], [-6, -38]]);
  circ(g, 0, -30, 6, '#c8783a');
  strokeShape(g, c => { c.moveTo(-22, -54); c.lineTo(-12, -40); c.lineTo(-20, -40); c.lineTo(-10, -26); }, '#9ae8ff', 3, false);
  strokeShape(g, c => { c.moveTo(24, -50); c.lineTo(14, -36); c.lineTo(22, -36); c.lineTo(12, -22); }, '#9ae8ff', 3, false);
});
ip('tranq', g => {
  rr(g, -40, -12, 70, 18, 7, lg(g, 0, -12, 0, 6, ['#e8ecf4', '#9aa0b0', '#5a6070']));
  rr(g, -20, -24, 26, 10, 4, '#ff7ab8');
  poly(g, '#2a2e3a', [[-30, 6], [-16, 6], [-20, 34], [-34, 34]]);
  rr(g, 30, -8, 14, 10, 3, '#3a3e4a');
  ell(g, 34, -30, 12, 8, '#c8d8ff', 0, false); g.font = 'bold 14px sans-serif'; g.fillStyle = '#4a5a9a'; g.textAlign = 'center'; g.fillText('z', 34, -25);
});
ip('molotov', g => {
  g.beginPath(); g.moveTo(-8, -22); g.lineTo(-8, -8); g.bezierCurveTo(-26, 0, -26, 40, 0, 44); g.bezierCurveTo(26, 40, 26, 0, 8, -8); g.lineTo(8, -22); g.closePath();
  paintPath(g, lg(g, -22, 0, 22, 0, ['#9ad8a8', '#3a8a5a', '#1a4a2a']), true, 7, [-24, -22, 48, 66]);
  rr(g, -20, 14, 40, 26, 10, 'rgba(255,140,40,0.55)', false);
  rr(g, -6, -36, 12, 16, 3, '#e8e0c8');
  for (const [x, y, r, c] of [[0, -44, 9, '#ff6a1a'], [-4, -48, 6, '#ffb02a'], [2, -52, 4, '#fff07a']]) circ(g, x, y, r, c, false);
});
ip('shieldbash', g => {
  g.beginPath(); g.moveTo(-32, -38); g.lineTo(32, -38); g.lineTo(32, 0); g.quadraticCurveTo(30, 34, 0, 46); g.quadraticCurveTo(-30, 34, -32, 0); g.closePath();
  paintPath(g, metal(g, -32, -38, 32, 46), true, 7, [-32, -38, 64, 84]);
  g.beginPath(); g.moveTo(-22, -28); g.lineTo(22, -28); g.lineTo(22, 0); g.quadraticCurveTo(20, 24, 0, 34); g.quadraticCurveTo(-20, 24, -22, 0); g.closePath(); paintPath(g, lg(g, 0, -28, 0, 34, ['#4a8aff', '#1a3a9a']), false);
  starPath(g, 0, 0, 12, 5, 5); paintPath(g, '#ffe14a', false);
});
ip('balloonbomb', g => {
  circ(g, 0, -16, 28, rg(g, -8, -24, 30, ['#ffd0e0', '#ff4a6a', '#a81a3a']));
  ell(g, -10, -26, 6, 10, 'rgba(255,255,255,0.6)', 0.4, false);
  line(g, [[0, 12], [0, 22]], '#ffffff', 1.5, false);
  circ(g, 0, 32, 13, rg(g, -4, 28, 14, ['#6a6a7a', '#111118']));
  rr(g, -3, 16, 6, 5, 2, '#444');
});
ip('magnetmine', g => {
  ell(g, 0, 16, 40, 16, lg(g, 0, 0, 0, 32, ['#8a909e', '#3a3e4a']));
  g.save(); g.translate(0, -4);
  strokeShape(g, c => c.arc(0, 0, 20, Math.PI, 0), '#e8283a', 12);
  rr(g, -26, -2, 12, 10, 2, '#e8ecf4'); rr(g, 14, -2, 12, 10, 2, '#e8ecf4');
  g.restore();
  circ(g, 0, 18, 5, '#ff3030', false);
});
ip('confetti', g => {
  g.save(); g.rotate(-0.35);
  rr(g, -36, -14, 58, 28, 8, lg(g, 0, -14, 0, 14, ['#ff7ab8', '#c83a8a']));
  for (let k = 0; k < 4; k++) rr(g, -30 + k * 13, -14, 6, 28, 2, '#ffe14a', false);
  ell(g, 24, 0, 6, 15, '#3a1a3a');
  g.restore();
  for (const [x, y, c, r] of [[34, -34, '#4ad8ff', 0.4], [42, -16, '#ffe14a', 1.2], [28, -46, '#7aff6a', 2], [44, -40, '#c86bff', 0.8]]) { g.save(); g.translate(x, y); g.rotate(r); rr(g, -4, -2.5, 8, 5, 1, c, false); g.restore(); }
});
ip('caltrops', g => {
  for (const [x, y, s] of [[-18, 12, 1], [18, 16, 0.9], [0, -14, 1.1]]) {
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; poly(g, metal(g, x - 20, y - 20, x + 20, y + 20), [[x + Math.cos(a - 0.4) * 5 * s, y + Math.sin(a - 0.4) * 5 * s], [x + Math.cos(a) * 20 * s, y + Math.sin(a) * 20 * s], [x + Math.cos(a + 0.4) * 5 * s, y + Math.sin(a + 0.4) * 5 * s]]); }
    circ(g, x, y, 5 * s, '#5a6070', false);
  }
});
ip('flamefist', g => {
  for (const [x, y, r, c] of [[28, -30, 12, '#ff6a1a'], [36, -18, 10, '#ffb02a'], [20, -40, 8, '#fff07a'], [-30, -20, 9, '#ff6a1a']]) circ(g, x, y, r, c, false);
  rr(g, -26, 8, 34, 26, 7, '#5a3a2a');
  g.beginPath(); g.moveTo(-24, 10); g.bezierCurveTo(-30, -26, 24, -36, 34, -10); g.bezierCurveTo(42, 8, 26, 16, 8, 12); g.closePath();
  paintPath(g, lg(g, 0, -32, 0, 14, ['#ffb02a', '#ff4a1a', '#8a1a0a']), true, 7, [-30, -34, 72, 50]);
  for (let k = 0; k < 3; k++) line(g, [[-6 + k * 12, -22], [-4 + k * 12, -8]], 'rgba(100,20,0,0.6)', 2, false);
});
ip('cards', g => {
  for (const [r, c, s] of [[-0.4, '#ffffff', '♠'], [0, '#ffffff', '♥'], [0.4, '#ffffff', 'A']]) {
    g.save(); g.rotate(r); rr(g, -16, -40, 32, 46, 5, c);
    g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillStyle = s === '♥' || s === 'A' ? '#e8283a' : '#1b1030'; g.fillText(s, 0, -10);
    g.restore();
  }
});
ip('jackhammer', g => {
  rr(g, -26, -44, 52, 10, 5, '#3a3e4a');
  rr(g, -16, -36, 32, 44, 8, lg(g, -16, 0, 16, 0, ['#ffd24a', '#e8a01a', '#a86a0a']));
  for (let k = 0; k < 3; k++) rr(g, -16, -26 + k * 12, 32, 4, 2, 'rgba(0,0,0,0.25)', false);
  rr(g, -6, 8, 12, 14, 3, '#5a6070');
  poly(g, metal(g, -4, 20, 4, 48), [[-4, 20], [4, 20], [0, 48]]);
  for (const s of [-1, 1]) line(g, [[s * 12, 42], [s * 22, 48]], '#c8a070', 2, false);
});
ip('holywater', g => {
  g.beginPath(); g.moveTo(-8, -26); g.lineTo(-8, -10); g.bezierCurveTo(-28, -2, -28, 40, 0, 44); g.bezierCurveTo(28, 40, 28, -2, 8, -10); g.lineTo(8, -26); g.closePath();
  paintPath(g, lg(g, -24, 0, 24, 0, ['#e8f8ff', '#9ad8ff', '#4a9ad8']), true, 7, [-26, -26, 52, 70]);
  line(g, [[0, 4], [0, 32]], '#fff6b0', 4, false); line(g, [[-10, 14], [10, 14]], '#fff6b0', 4, false);
  rr(g, -9, -36, 18, 12, 4, lg(g, 0, -36, 0, -24, ['#fff6b0', '#c8a030']));
  ell(g, -10, 0, 4, 9, 'rgba(255,255,255,0.6)', 0.3, false);
});
ip('handcannon', g => {
  rr(g, -32, -18, 66, 30, 12, lg(g, 0, -18, 0, 12, ['#6a6a7a', '#2a2a32', '#101014']));
  rr(g, 30, -22, 12, 38, 5, '#3a3a44');
  rr(g, -20, -18, 6, 30, 2, '#c8a030', false); rr(g, 10, -18, 6, 30, 2, '#c8a030', false);
  poly(g, '#6a3a1a', [[-30, 8], [-14, 8], [-22, 38], [-38, 34]]);
  circ(g, -36, -4, 6, '#c8a030');
});
ip('pepper', g => {
  g.beginPath(); g.moveTo(-6, -24); g.bezierCurveTo(30, -26, 34, 10, 14, 30); g.bezierCurveTo(4, 40, -16, 46, -26, 40); g.bezierCurveTo(-8, 30, -4, 6, -6, -24); g.closePath();
  paintPath(g, lg(g, -20, -20, 30, 40, ['#ff8a5a', '#e8180a', '#8a0a0a']), true, 7, [-26, -26, 60, 72]);
  strokeShape(g, c => { c.moveTo(-4, -24); c.quadraticCurveTo(-6, -38, 6, -44); }, '#3a8a2a', 5);
  ell(g, 6, -18, 10, 5, '#4ac83a', -0.3);
  ell(g, 10, -4, 4, 8, 'rgba(255,255,255,0.5)', -0.5, false);
  for (const [x, y, r, c] of [[30, -36, 7, '#ff6a1a'], [38, -26, 5, '#ffb02a']]) circ(g, x, y, r, c, false);
});
ip('electronet', g => {
  g.save(); g.rotate(0.15);
  for (let k = -3; k <= 3; k++) { line(g, [[k * 12, -40], [k * 12, 40]], '#c8ccd6', 2.5, false); line(g, [[-40, k * 12], [40, k * 12]], '#c8ccd6', 2.5, false); }
  for (const [x, y] of [[-40, -40], [40, -40], [-40, 40], [40, 40]]) circ(g, x, y, 6, metal(g, x - 6, y - 6, x + 6, y + 6));
  g.restore();
  strokeShape(g, c => { c.moveTo(-30, -10); c.lineTo(-14, 6); c.lineTo(-4, -6); c.lineTo(10, 10); c.lineTo(28, -4); }, '#9ae8ff', 3, false);
});
