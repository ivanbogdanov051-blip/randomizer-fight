'use strict';
// ============================================================
//  ICONS: wild weapons
// ============================================================
ip('nunchucks', g => {
  rr(g, -36, -40, 14, 44, 6, lg(g, -36, 0, -22, 0, ['#e8c890', '#a8743d', '#6a4a2a']));
  rr(g, 18, -4, 14, 44, 6, lg(g, 18, 0, 32, 0, ['#e8c890', '#a8743d', '#6a4a2a']));
  for (const y of [-34, -22]) line(g, [[-36, y], [-22, y]], '#1a1a1a', 2, false);
  for (const y of [28, 16]) line(g, [[18, y], [32, y]], '#1a1a1a', 2, false);
  strokeShape(g, c => { c.moveTo(-29, -40); c.quadraticCurveTo(0, -60, 25, -4); }, '#c8ccd6', 3);
});
ip('beachball', g => {
  circ(g, 0, 0, 42, '#ffffff');
  const cols = ['#ff4a4a', '#ffe14a', '#4a9aff', '#ffffff', '#4ac84a', '#ffffff'];
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 40, k * Math.PI / 3, (k + 1) * Math.PI / 3); g.closePath(); g.fillStyle = cols[k]; g.fill(); }
  circ(g, 0, 0, 9, '#ffffff', false);
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-14, -18, 12, 7, -0.6, 0, TAU); g.fill();
  g.strokeStyle = '#1a1a2a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 42, 0, TAU); g.stroke();
});
ip('gluegun', g => {
  rr(g, -42, -16, 62, 22, 8, lg(g, 0, -16, 0, 6, ['#ffb0d8', '#e85aa8', '#a83a78']));
  rr(g, 18, -10, 26, 10, 4, metal(g, 18, -10, 18, 0));
  poly(g, lg(g, 0, 4, 0, 38, ['#e85aa8', '#7a1a5a']), [[-30, 4], [-14, 4], [-18, 36], [-34, 36]]);
  rr(g, -40, -30, 26, 14, 5, lg(g, 0, -30, 0, -16, ['#ffffff', '#e8e8d0']));
  circ(g, 46, -5, 5, '#ffffff', false);
});
ip('tennis', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -4, 4, 8, 46, 3, lg(g, -4, 0, 4, 0, ['#3a3a4a', '#1a1a2a']));
  g.beginPath(); g.ellipse(0, -22, 24, 30, 0, 0, TAU); paintPath(g, 'rgba(0,0,0,0)', true, 6);
  g.strokeStyle = '#c8ff4a'; g.lineWidth = 6; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * 6, -48); g.lineTo(k * 6, 4); g.stroke(); g.beginPath(); g.moveTo(-22, -22 + k * 7); g.lineTo(22, -22 + k * 7); g.stroke(); }
  g.restore();
  circ(g, 30, 28, 10, rg(g, 30, 28, 10, ['#f8ffb0', '#c8ff4a', '#8ab81a']));
});
ip('coconut', g => {
  circ(g, 0, 4, 38, rg(g, -10, -6, 40, ['#a87a4a', '#6a4a2a', '#3a2a1a']));
  for (const [x, y] of [[-10, -12], [6, -16], [-2, -2]]) circ(g, x, y, 4.5, '#1a0e06', false);
  for (let k = 0; k < 8; k++) { const a = k * 0.8; line(g, [[Math.cos(a) * 20, 4 + Math.sin(a) * 20], [Math.cos(a) * 32, 4 + Math.sin(a) * 32]], 'rgba(30,20,10,0.5)', 2, false); }
});
ip('airhorn', g => {
  poly(g, lg(g, 0, -30, 0, 30, ['#ff8a8a', '#e83a3a', '#8a1a1a']), [[-4, -12], [40, -34], [40, 34], [-4, 12]]);
  g.beginPath(); g.ellipse(40, 0, 8, 34, 0, 0, TAU); paintPath(g, '#5a0a0a', true, 5);
  rr(g, -42, -18, 40, 36, 10, metal(g, -42, -18, -42, 18));
  rr(g, -36, -30, 18, 12, 4, lg(g, 0, -30, 0, -18, ['#3a3a4a', '#1a1a2a']));
});
ip('chainsaw', g => {
  rr(g, -46, -20, 44, 36, 10, lg(g, 0, -20, 0, 16, ['#ffb03a', '#e8741a', '#8a3a0a']));
  rr(g, -4, -10, 50, 18, 9, metal(g, 0, -10, 0, 8));
  for (let k = 0; k < 9; k++) poly(g, '#3a3a4a', [[-2 + k * 6, -10], [1 + k * 6, -16], [4 + k * 6, -10]], false);
  for (let k = 0; k < 9; k++) poly(g, '#3a3a4a', [[-2 + k * 6, 8], [1 + k * 6, 14], [4 + k * 6, 8]], false);
  strokeShape(g, c => { c.moveTo(-40, -20); c.quadraticCurveTo(-24, -40, -8, -20); }, '#2a2a3a', 5);
});
ip('doublebarrel', g => {
  rr(g, -10, -16, 60, 9, 3, metal(g, 0, -16, 0, -7)); rr(g, -10, -7, 60, 9, 3, metal(g, 0, -7, 0, 2));
  poly(g, lg(g, -48, 0, -6, 0, ['#8a5a2a', '#c8864a', '#6a3a1a']), [[-48, -8], [-8, -16], [-8, 4], [-20, 8], [-48, 22]]);
  rr(g, -16, 2, 6, 14, 2, '#3a3a4a');
});
ip('frostbow', g => {
  strokeShape(g, c => { c.moveTo(-8, -46); c.quadraticCurveTo(34, 0, -8, 46); }, '#6ad8ff', 7);
  strokeShape(g, c => { c.moveTo(-8, -46); c.quadraticCurveTo(26, 0, -8, 46); }, '#e8fbff', 2, false);
  line(g, [[-8, -44], [-8, 44]], '#e8f4ff', 1.5, false);
  line(g, [[-34, 0], [30, 0]], '#c8ccd6', 3, false);
  poly(g, lg(g, 28, -8, 44, 8, ['#ffffff', '#9ae8ff']), [[44, 0], [28, -8], [28, 8]]);
  for (let k = 0; k < 6; k++) { g.save(); g.translate(-28, -30); g.rotate(k * Math.PI / 3); line(g, [[0, 0], [0, -9]], '#ffffff', 2, false); g.restore(); }
});
ip('balllightning', g => {
  circ(g, 0, 0, 30, rg(g, 0, 0, 30, ['#ffffff', '#9ae8ff', '#2a6ad8']));
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.3; line(g, [[Math.cos(a) * 28, Math.sin(a) * 28], [Math.cos(a + 0.15) * 40, Math.sin(a + 0.15) * 40], [Math.cos(a - 0.05) * 48, Math.sin(a - 0.05) * 48]], '#ffe14a', 3, false); }
  circ(g, -8, -8, 7, 'rgba(255,255,255,0.8)', false);
});
ip('spikeball', g => {
  for (let k = 0; k < 10; k++) { g.save(); g.rotate(k * TAU / 10); poly(g, metal(g, -6, -46, 6, -30), [[-7, -28], [0, -48], [7, -28]]); g.restore(); }
  circ(g, 0, 0, 30, rg(g, -8, -8, 32, ['#8a8a9a', '#4a4a5a', '#1a1a2a']));
  circ(g, -10, -10, 6, 'rgba(255,255,255,0.4)', false);
});
ip('warhorn', g => {
  g.beginPath(); g.moveTo(-40, 24); g.quadraticCurveTo(-30, -30, 30, -34); g.lineTo(42, -12); g.quadraticCurveTo(-6, -10, -26, 32); g.closePath();
  paintPath(g, lg(g, -40, 30, 40, -30, ['#6a4a2a', '#e8d0a0', '#fff6d8']), true, 7, [-40, -34, 82, 66]);
  g.beginPath(); g.ellipse(36, -23, 8, 13, 0.4, 0, TAU); paintPath(g, '#3a2a1a', true, 5);
  for (const t of [0.3, 0.55]) line(g, [[-40 + 70 * t, 24 - 56 * t], [-30 + 70 * t, 30 - 56 * t]], '#c8964a', 4, false);
});
ip('voidbow', g => {
  strokeShape(g, c => { c.moveTo(-8, -46); c.quadraticCurveTo(34, 0, -8, 46); }, '#4a1a8a', 7);
  strokeShape(g, c => { c.moveTo(-8, -46); c.quadraticCurveTo(26, 0, -8, 46); }, '#c86bff', 2, false);
  line(g, [[-8, -44], [-8, 44]], '#e8c8ff', 1.5, false);
  line(g, [[-34, 0], [28, 0]], '#2a0a4a', 3, false);
  circ(g, 36, 0, 10, rg(g, 36, 0, 10, ['#000000', '#4a1a8a', '#c86bff']));
  g.strokeStyle = '#e8c8ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(36, 0, 15, 5, 0.5, 0, TAU); g.stroke();
});
ip('sandstorm', g => {
  rr(g, -26, -20, 52, 58, 16, lg(g, -26, 0, 26, 0, ['rgba(200,230,255,0.75)', 'rgba(255,255,255,0.85)', 'rgba(170,200,230,0.75)']));
  rr(g, -20, -4, 40, 38, 12, lg(g, 0, -4, 0, 34, ['#f0d8a8', '#c8a060']), false);
  rr(g, -16, -34, 32, 16, 5, lg(g, 0, -34, 0, -18, ['#a8743d', '#6a4a2a']));
  for (let k = 0; k < 3; k++) strokeShape(g, c => { c.moveTo(-16 + k * 4, 8 + k * 8); c.quadraticCurveTo(0, 2 + k * 8, 16 - k * 4, 8 + k * 8); }, '#8a6a3a', 2, false);
});
ip('cryocannon', g => {
  rr(g, -46, -16, 66, 30, 10, lg(g, 0, -16, 0, 14, ['#e8fbff', '#6ad8ff', '#1a6aa8']));
  rr(g, 16, -12, 30, 22, 6, metal(g, 16, -12, 16, 10));
  circ(g, -18, 0, 11, rg(g, -18, 0, 11, ['#ffffff', '#bff0ff', '#4ab8e8']));
  poly(g, lg(g, 0, 12, 0, 40, ['#3a6a8a', '#1a2a3a']), [[-36, 12], [-20, 12], [-24, 38], [-40, 38]]);
  for (let k = 0; k < 3; k++) poly(g, '#ffffff', [[-40 + k * 18, -16], [-34 + k * 18, -26], [-28 + k * 18, -16]], false);
});
ip('dragonegg', g => {
  g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(32, -46, 36, 10, 30, 24); g.bezierCurveTo(24, 46, -24, 46, -30, 24); g.bezierCurveTo(-36, 10, -32, -46, 0, -46); g.closePath();
  paintPath(g, rg(g, -8, -16, 46, ['#d8ffb0', '#6ac84a', '#2a6a1a']), true, 7, [-36, -46, 72, 92]);
  for (const [x, y, r] of [[-12, -20, 6], [10, -4, 8], [-6, 18, 7], [16, 22, 5]]) circ(g, x, y, r, 'rgba(255,200,60,0.85)', false);
  strokeShape(g, c => { c.moveTo(-20, -10); c.lineTo(-10, -2); c.lineTo(-16, 8); c.lineTo(-4, 14); }, '#1a3a0a', 2, false);
});
ip('babydragon', g => {
  for (const s of [-1]) { g.beginPath(); g.moveTo(-6, -8); g.quadraticCurveTo(-34, -44, -40, -10); g.quadraticCurveTo(-26, -14, -6, 4); g.closePath(); paintPath(g, lg(g, -40, -40, 0, 0, ['#ffb03a', '#e86a1a']), true, 5); }
  g.beginPath(); g.ellipse(-4, 8, 24, 20, 0, 0, TAU); paintPath(g, rg(g, -10, 0, 26, ['#a8ff7a', '#4ac84a', '#1a6a1a']), true, 6, [-28, -12, 48, 40]);
  circ(g, 22, -10, 17, rg(g, 18, -16, 18, ['#a8ff7a', '#4ac84a', '#1a6a1a']));
  poly(g, '#fff6d8', [[14, -24], [18, -40], [22, -26]]);
  circ(g, 27, -13, 4.5, '#ffffff', false); circ(g, 28.5, -13, 2.3, '#1a1a1a', false);
  g.beginPath(); g.ellipse(-4, 14, 14, 10, 0, 0, TAU); g.fillStyle = 'rgba(255,240,180,0.8)'; g.fill();
  strokeShape(g, c => { c.moveTo(-26, 16); c.quadraticCurveTo(-44, 20, -44, 6); }, '#4ac84a', 6);
});
// ---------- mythic set 4 ----------
ip('midas', g => {
  rr(g, -30, -20, 56, 46, 14, lg(g, -30, -20, 26, 26, ['#fff6b0', '#ffd24a', '#a8741a']));
  for (let k = 0; k < 4; k++) rr(g, -28 + k * 14, -40, 12, 26, 6, lg(g, 0, -40, 0, -14, ['#fff6b0', '#e8a81a']));
  rr(g, -42, -6, 16, 26, 7, lg(g, -42, 0, -26, 0, ['#ffd24a', '#a8741a']));
  rr(g, -24, 24, 44, 14, 5, lg(g, 0, 24, 0, 38, ['#c8961a', '#7a5010']));
  circ(g, 30, -30, 13, rg(g, 30, -30, 13, ['#ffffff', '#ffd24a', '#c8961a']));
  g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8a5a0a'; g.fillText('$', 30, -29);
  circ(g, -2, 4, 7, rg(g, -2, 4, 7, ['#ffffff', '#ff4a6a', '#8a0a2a']), false);
});
ip('necro', g => {
  g.save(); g.rotate(-0.35);
  rr(g, -4, -14, 8, 66, 4, lg(g, -4, 0, 4, 0, ['#5a4a3a', '#2a1a0a']));
  g.restore();
  g.beginPath(); g.arc(10, -30, 20, 0, TAU); paintPath(g, rg(g, 6, -36, 22, ['#ffffff', '#e8f0e0', '#a8b8a0']), true, 6);
  rr(g, 0, -16, 20, 12, 3, '#d8e0d0');
  circ(g, 3, -31, 5.5, '#1a3a1a', false); circ(g, 17, -31, 5.5, '#1a3a1a', false);
  circ(g, 3, -31, 2.5, '#6aff6a', false); circ(g, 17, -31, 2.5, '#6aff6a', false);
  for (let k = 0; k < 4; k++) line(g, [[3 + k * 5, -16], [3 + k * 5, -10]], '#5a6a5a', 1.5, false);
  for (const [x, y] of [[-26, -40], [36, -2]]) circ(g, x, y, 5, rgba('#6aff6a', 0.8), false);
});
ip('glaive', g => {
  for (let k = 0; k < 2; k++) {
    g.save(); g.rotate(k * Math.PI);
    g.beginPath(); g.moveTo(8, -8); g.quadraticCurveTo(46, -40, 30, 10); g.quadraticCurveTo(28, -10, 8, 8); g.closePath();
    paintPath(g, lg(g, 8, -40, 46, 10, ['#ffffff', '#6af0ff', '#2a6ad8']), true, 6);
    g.restore();
  }
  circ(g, 0, 0, 13, rg(g, 0, 0, 13, ['#ffffff', '#c86bff', '#4a1a8a']));
  circ(g, 0, 0, 5, '#ffffff', false);
});
ip('aegis', g => {
  g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(38, -40, 38, -12); g.quadraticCurveTo(36, 26, 0, 46); g.quadraticCurveTo(-36, 26, -38, -12); g.quadraticCurveTo(-38, -40, 0, -46); g.closePath();
  paintPath(g, lg(g, -38, -46, 38, 46, ['#fff6b0', '#ffd24a', '#a8741a']), true, 7, [-38, -46, 76, 92]);
  g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(26, -30, 26, -10); g.quadraticCurveTo(24, 18, 0, 34); g.quadraticCurveTo(-24, 18, -26, -10); g.quadraticCurveTo(-26, -30, 0, -34); g.closePath();
  paintPath(g, lg(g, 0, -34, 0, 34, ['#ffffff', '#c8d8ff', '#6a7ad8']), false);
  starPath(g, 0, 0, 16, 6, 5); paintPath(g, rg(g, 0, 0, 16, ['#ffffff', '#fff6b0', '#ffd24a']), false);
});
ip('chaosdice', g => {
  rr(g, -34, -34, 68, 68, 14, lg(g, -34, -34, 34, 34, ['#ff6a9a', '#ffd24a', '#6ad8ff', '#c86bff']));
  rr(g, -26, -26, 52, 52, 10, 'rgba(255,255,255,0.18)', false);
  for (const [x, y] of [[-16, -16], [16, -16], [0, 0], [-16, 16], [16, 16]]) circ(g, x, y, 6, '#ffffff', false);
  for (const [x, y] of [[-40, -42], [40, 38]]) { starPath(g, x, y, 7, 2.5, 4, 0); paintPath(g, '#ffffff', false); }
});
ip('abyss', g => {
  rr(g, -36, -42, 66, 84, 8, lg(g, -36, 0, 30, 0, ['#3a1a5a', '#1a0a2a', '#2a0a3a']));
  rr(g, 24, -38, 12, 76, 4, lg(g, 24, 0, 36, 0, ['#e8e0d0', '#b8b0a0']));
  g.beginPath(); g.ellipse(-4, 0, 18, 12, 0, 0, TAU); paintPath(g, rg(g, -4, 0, 18, ['#ffffff', '#c86bff', '#4a1a8a']), false);
  circ(g, -4, 0, 6, '#0a0010', false); circ(g, -2, -2, 2, '#ffffff', false);
  for (const [x, y, a] of [[-30, -36, 0.5], [-30, 36, -0.5]]) strokeShape(g, c => { c.moveTo(x, y); c.quadraticCurveTo(x - 14, y - 14 * Math.sign(a), x - 6, y - 26 * Math.sign(a)); }, '#c86bff', 4, false);
});
