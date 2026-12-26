'use strict';
// ============================================================
//  ICONS for item set 3
// ============================================================
ip('springglove', g => {
  strokeShape(g, c => { c.moveTo(-46, 0); for (let k = 1; k <= 6; k++) c.lineTo(-46 + k * 6, k % 2 ? -10 : 10); c.lineTo(-6, 0); }, '#c8ccd6', 4);
  rr(g, -10, -14, 12, 28, 4, '#f4f4f4');
  g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(10, -38, 46, -34, 46, -6); g.bezierCurveTo(48, 22, 24, 30, 6, 24); g.bezierCurveTo(-4, 20, -4, -12, 0, -20); g.closePath();
  paintPath(g, rg(g, 24, -4, 30, ['#ff8a8a', '#e8283a', '#8a0a1a']), true, 7, [-4, -36, 52, 66]);
  g.beginPath(); g.moveTo(8, 8); g.bezierCurveTo(2, 30, 26, 34, 28, 16); g.closePath(); paintPath(g, '#c81a2a', true, 5, [2, 8, 26, 26]);
  strokeShape(g, c => c.arc(26, -10, 14, -2.6, -1.2), 'rgba(255,255,255,0.55)', 3, false);
});
ip('wings', g => {
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    g.beginPath(); g.moveTo(4, 0); g.bezierCurveTo(20, -40, 46, -46, 50, -30); g.bezierCurveTo(52, -10, 40, 10, 44, 18); g.bezierCurveTo(30, 22, 34, 34, 18, 32); g.bezierCurveTo(10, 24, 6, 14, 4, 0); g.closePath();
    paintPath(g, lg(g, 0, -40, 0, 34, ['#ffffff', '#e8eefc', '#b8c4e4']), true, 6, [4, -46, 48, 80]);
    for (const [y, l] of [[-18, 36], [-4, 34], [10, 26], [22, 16]]) line(g, [[10, y + 6], [10 + l, y - 4]], 'rgba(150,160,200,0.6)', 2, false);
    g.restore();
  }
  circ(g, 0, 2, 8, rg(g, 0, 2, 8, ['#ffffff', '#ffe58a', '#e8b02a']));
});
ip('fakeblock', g => {
  rr(g, -38, -38, 76, 76, 12, lg(g, -38, -38, 38, 38, ['#fff09a', '#ffc93a', '#d88a10']));
  rr(g, -30, -30, 60, 60, 8, 'rgba(255,255,255,0)', false);
  g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#8a4a00'; g.strokeText('?', 0, 4); g.fillStyle = '#ffffff'; g.fillText('?', 0, 4);
  rr(g, 20, 20, 26, 26, 6, '#2a2e3a');
  strokeShape(g, c => { c.moveTo(33, 20); c.quadraticCurveTo(40, 8, 46, 6); }, '#a08050', 3, false);
  circ(g, 46, 6, 5, rg(g, 46, 6, 5, ['#ffffff', '#ffd24a', '#ff6a1a']), false);
});
ip('waterballoon', g => {
  g.beginPath(); g.moveTo(0, -42); g.bezierCurveTo(34, -42, 40, 6, 12, 30); g.lineTo(-12, 30); g.bezierCurveTo(-40, 6, -34, -42, 0, -42); g.closePath();
  paintPath(g, rg(g, -6, -14, 40, ['#d8f4ff', '#4aa8ff', '#1a5ad8']), true, 7, [-38, -42, 76, 72]);
  poly(g, '#1a5ad8', [[-6, 30], [6, 30], [8, 38], [-8, 38]]);
  strokeShape(g, c => { c.moveTo(0, 38); c.quadraticCurveTo(10, 46, 0, 50); }, '#1a5ad8', 3, false);
  ell(g, -14, -20, 7, 12, 'rgba(255,255,255,0.75)', 0.4, false);
});
ip('dragon', g => {
  g.beginPath(); g.moveTo(-44, -10); g.quadraticCurveTo(-40, -36, -10, -34); g.lineTo(18, -22); g.lineTo(30, -6); g.lineTo(6, 4); g.lineTo(26, 18); g.lineTo(-10, 26); g.quadraticCurveTo(-40, 24, -44, -10); g.closePath();
  paintPath(g, lg(g, 0, -36, 0, 26, ['#7aea6a', '#2aa84a', '#145a2a']), true, 7, [-44, -36, 74, 62]);
  poly(g, '#e8e4c8', [[-30, -34], [-36, -50], [-20, -36]]); poly(g, '#e8e4c8', [[-14, -34], [-12, -48], [-4, -32]]);
  circ(g, -14, -18, 6, '#ffe14a', false); ell(g, -13, -18, 1.8, 5, '#1b1030', 0, false);
  for (const [x, y, r, c] of [[38, 4, 12, '#ff6a1a'], [32, 0, 8, '#ffb02a'], [46, -4, 7, '#ffdd55']]) circ(g, x, y, r, c, false);
  poly(g, '#ffffff', [[6, 4], [10, 10], [14, 4]], false);
});
ip('anvil', g => {
  poly(g, metal(g, -46, -30, 46, 0), [[-46, -28], [34, -28], [46, -20], [20, -8], [-24, -8], [-38, -18]]);
  rr(g, -14, -8, 28, 24, 3, '#5a6070');
  rr(g, -32, 16, 64, 16, 4, metal(g, -32, 16, 32, 32));
  rr(g, -40, -26, 60, 4, 2, 'rgba(255,255,255,0.5)', false);
});
ip('flytrap', g => {
  strokeShape(g, c => { c.moveTo(0, 48); c.quadraticCurveTo(-10, 20, 0, 0); }, '#3aa83a', 7);
  ell(g, -18, 34, 14, 6, '#4ac84a', -0.5); ell(g, 18, 36, 14, 6, '#4ac84a', 0.5);
  g.save(); g.translate(4, -4); g.rotate(-0.25);
  g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(0, -46, 34, -6); g.closePath(); paintPath(g, lg(g, 0, -40, 0, 0, ['#7aea6a', '#2a8a2a']), true, 7, [-28, -40, 62, 40]);
  g.beginPath(); g.moveTo(-28, 4); g.quadraticCurveTo(0, 46, 34, 2); g.closePath(); paintPath(g, lg(g, 0, 0, 0, 40, ['#2a8a2a', '#7aea6a']), true, 7, [-28, 0, 62, 40]);
  g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(2, -26, 30, -3); g.quadraticCurveTo(2, 22, -22, 4); g.closePath(); paintPath(g, '#e8384a', false);
  for (let k = 0; k < 6; k++) { const x = -18 + k * 9; poly(g, '#ffffff', [[x, -8 + Math.abs(k - 3)], [x + 3, -1], [x + 6, -8 + Math.abs(k - 2)]], false); poly(g, '#ffffff', [[x, 8], [x + 3, 1], [x + 6, 8]], false); }
  g.restore();
});
ip('smokebomb', g => {
  for (const [x, y, r] of [[-28, -26, 14], [26, -30, 12], [-36, 4, 10], [34, -2, 11]]) circ(g, x, y, r, rg(g, x, y, r, ['#c8ccd6', '#8a909e', '#5a6070']));
  circ(g, 0, 10, 30, rg(g, 0, 10, 30, ['#6a6a7a', '#2a2a36', '#0a0a12']));
  rr(g, -6, -26, 12, 8, 3, '#5a6070');
  strokeShape(g, c => { c.moveTo(0, -26); c.quadraticCurveTo(8, -36, 4, -44); }, '#a08050', 3, false);
  rr(g, -30, 2, 60, 9, 3, '#c81a2a', false);
  circ(g, 4, -44, 5, rg(g, 4, -44, 5, ['#ffffff', '#ffd24a', '#ff6a1a']), false);
});
ip('flail', g => {
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; poly(g, metal(g, -40, -40, 40, 40), [[Math.cos(a - 0.22) * 24, Math.sin(a - 0.22) * 24], [Math.cos(a) * 44, Math.sin(a) * 44], [Math.cos(a + 0.22) * 24, Math.sin(a + 0.22) * 24]]); }
  circ(g, 0, 0, 28, rg(g, 0, 0, 28, ['#8a909e', '#3a3e4a', '#16181e']));
  strokeShape(g, c => c.arc(0, 0, 20, -2.6, -1.4), 'rgba(255,255,255,0.4)', 3, false);
});
ip('ghost', g => {
  g.beginPath(); g.moveTo(-32, 40); g.lineTo(-32, -6); g.bezierCurveTo(-32, -52, 32, -52, 32, -6); g.lineTo(32, 40);
  for (let k = 0; k < 4; k++) g.quadraticCurveTo(24 - k * 16, 30, 16 - k * 16, 40);
  g.closePath(); paintPath(g, lg(g, 0, -44, 0, 40, ['#ffffff', '#eef2ff', '#b8c4e8']), true, 7, [-32, -44, 64, 84]);
  ell(g, -4, -8, 6, 9, '#1b1030', 0, false); ell(g, 16, -8, 6, 9, '#1b1030', 0, false);
  ell(g, 6, 14, 7, 9, '#1b1030', 0, false);
  ell(g, -18, 4, 5, 3, 'rgba(255,140,180,0.5)', 0, false);
});
ip('raincloud', g => {
  for (const [x, y] of [[-14, 28], [2, 36], [18, 28], [-26, 38]]) strokeShape(g, c => { c.moveTo(x, y); c.lineTo(x - 3, y + 10); }, '#5ab0ff', 3, false);
  g.beginPath(); g.arc(-22, 4, 18, Math.PI * 0.5, Math.PI * 1.5); g.arc(-4, -12, 22, Math.PI, Math.PI * 1.9); g.arc(22, -2, 18, Math.PI * 1.3, Math.PI * 0.5); g.closePath();
  paintPath(g, lg(g, 0, -34, 0, 22, ['#8a909e', '#5a6070', '#3a3e4a']), true, 7, [-40, -34, 80, 56]);
  poly(g, '#ffe14a', [[6, 10], [-6, 32], [2, 32], [-6, 50], [14, 24], [6, 24], [12, 10]]);
});
ip('missiles', g => {
  g.save(); g.rotate(0);
  rr(g, -34, -9, 56, 18, 8, metal(g, -34, -9, -34, 9));
  poly(g, '#e8283a', [[22, -9], [44, 0], [22, 9]]);
  poly(g, '#e8283a', [[-30, -9], [-42, -22], [-20, -9]]); poly(g, '#e8283a', [[-30, 9], [-42, 22], [-20, 9]]);
  rr(g, 0, -9, 6, 18, 2, '#e8283a', false);
  circ(g, -40, 0, 7, rg(g, -40, 0, 7, ['#ffffff', '#ffd24a', '#ff6a1a']), false);
  g.restore();
});
ip('minigun', g => {
  rr(g, -40, -18, 36, 30, 8, '#3a3e4a');
  for (const y of [-12, -4, 4]) rr(g, -6, y - 3, 52, 7, 3, metal(g, 0, y - 3, 0, y + 4));
  rr(g, 2, -18, 8, 30, 3, '#5a6070'); rr(g, 34, -18, 6, 30, 3, '#5a6070');
  poly(g, '#2a2e3a', [[-30, 10], [-16, 10], [-20, 34], [-34, 34]]);
  rr(g, -48, -8, 10, 12, 3, '#c8a030');
  for (let k = 0; k < 4; k++) rr(g, -46 + k * 7, 14, 5, 14, 2, '#ffc23a', false);
});
ip('fishingrod', g => {
  strokeShape(g, c => { c.moveTo(-40, 40); c.lineTo(40, -42); }, '#8a5a2a', 5);
  rr(g, -44, 26, 16, 20, 5, '#3a3e4a');
  circ(g, -24, 26, 9, metal(g, -33, 17, -15, 35)); circ(g, -24, 26, 3, '#2a2e3a', false);
  strokeShape(g, c => { c.moveTo(40, -42); c.quadraticCurveTo(46, 0, 40, 20); }, 'rgba(255,255,255,0.9)', 1.5, false);
  strokeShape(g, c => { c.arc(36, 26, 6, -0.2, Math.PI); }, '#c8ccd6', 3, false);
  circ(g, 40, 8, 6, rg(g, 40, 8, 6, ['#ffffff', '#ff3a3a', '#a81a1a']));
});
ip('ufo', g => {
  ell(g, 0, -8, 18, 18, rg(g, -4, -14, 18, ['#ffffff', '#9ae8ff', '#3a8ac8']));
  circ(g, -4, -10, 5, '#7aff7a', false); circ(g, -6, -12, 1.5, '#1b1030', false); circ(g, -1, -12, 1.5, '#1b1030', false);
  ell(g, 0, 6, 46, 13, metal(g, 0, -7, 0, 19));
  ell(g, 0, 10, 26, 6, '#5a6070', 0, false);
  for (let k = -2; k <= 2; k++) circ(g, k * 16, 8, 3.5, k % 2 ? '#ffe14a' : '#7aff7a', false);
});
ip('volcano', g => {
  poly(g, lg(g, 0, -30, 0, 44, ['#8a5a3a', '#5a3a2a', '#3a2418']), [[-46, 44], [-12, -28], [12, -28], [46, 44]]);
  ell(g, 0, -28, 13, 5, '#ff6a1a', 0, false);
  poly(g, '#ff8a1a', [[-10, -28], [-14, -8], [-6, -16], [-4, 4], [2, -14], [8, 0], [10, -28]], false);
  for (const [x, y, r] of [[-8, -44, 6], [10, -50, 5], [0, -38, 4]]) circ(g, x, y, r, rg(g, x, y, r, ['#ffffff', '#ffb02a', '#d8300a']), false);
});
ip('potato', g => {
  g.beginPath(); g.ellipse(0, 4, 40, 30, -0.25, 0, TAU);
  paintPath(g, rg(g, 0, 4, 40, ['#ffe2a8', '#d8a05a', '#8a5a2a']), true, 7, [-40, -26, 80, 60]);
  for (const [x, y] of [[-16, -4], [10, 14], [20, -8], [-4, 18]]) ell(g, x, y, 3, 2, '#8a5a2a', 0, false);
  for (const [x, y] of [[-10, -32], [4, -36], [18, -30]]) strokeShape(g, c => { c.moveTo(x, y + 6); c.quadraticCurveTo(x - 6, y - 4, x + 2, y - 10); }, 'rgba(255,255,255,0.7)', 3, false);
});
ip('wreckingball', g => {
  rr(g, -6, -48, 12, 16, 3, '#5a6070');
  circ(g, 0, 6, 40, rg(g, 0, 6, 40, ['#8a909e', '#3a3e4a', '#0e1014']));
  strokeShape(g, c => c.arc(0, 6, 30, -2.6, -1.5), 'rgba(255,255,255,0.35)', 4, false);
  for (const [x, y] of [[-18, 20], [14, 26], [22, -6]]) circ(g, x, y, 2.5, '#1b1d24', false);
});
ip('web', g => {
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(g, [[0, 0], [Math.cos(a) * 46, Math.sin(a) * 46]], '#f4f4ff', 2.5, false); }
  for (const r of [12, 24, 36]) { g.strokeStyle = '#f4f4ff'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 8; k++) { const a = k * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
  circ(g, 0, 0, 4, '#ffffff', false);
});
ip('katana', g => {
  g.save(); g.rotate(-Math.PI / 4);
  g.beginPath(); g.moveTo(-3, -8); g.quadraticCurveTo(-4, -40, 4, -60); g.quadraticCurveTo(5, -36, 4, -8); g.closePath();
  paintPath(g, metal(g, -4, -60, 5, -8), true, 6, [-4, -60, 9, 52]);
  ell(g, 0, -6, 12, 4, '#c8a030');
  rr(g, -4, -3, 8, 34, 3, '#1b1030');
  for (let k = 0; k < 4; k++) poly(g, '#e8283a', [[-4, 2 + k * 8], [4, 6 + k * 8], [-4, 10 + k * 8]], false);
  g.restore();
});
