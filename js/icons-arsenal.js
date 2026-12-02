'use strict';
// ============================================================
//  ICONS: arsenal (20 more weapons)
// ============================================================
ip('waterpistol', g => {
  rr(g, -40, -18, 58, 22, 10, lg(g, 0, -18, 0, 4, ['#7ae0ff', '#2a9ad8', '#1a5a9a']));
  rr(g, 14, -12, 24, 10, 4, lg(g, 0, -12, 0, -2, ['#ffe14a', '#e89a1a']));
  poly(g, lg(g, 0, 0, 0, 40, ['#ff7a3a', '#c83a1a']), [[-30, 2], [-10, 2], [-16, 38], [-36, 38]]);
  circ(g, -18, -26, 12, rg(g, -18, -26, 12, ['#ffffff', '#9ae8ff', '#3aa8e8']));
  line(g, [[-6, 4], [-2, 14]], '#1a3a5a', 3, false);
  circ(g, 42, -8, 4, '#bff0ff', false);
});
ip('rubberduck', g => {
  g.beginPath(); g.ellipse(-2, 14, 38, 26, 0, 0, TAU); paintPath(g, rg(g, -8, 6, 40, ['#fff6a0', '#ffe14a', '#e8a81a']), true, 7, [-40, -12, 78, 52]);
  circ(g, 16, -16, 20, rg(g, 12, -22, 22, ['#fff6a0', '#ffe14a', '#e8a81a']));
  poly(g, lg(g, 30, -16, 48, -8, ['#ffa23a', '#e8641a']), [[30, -16], [50, -12], [32, -4]]);
  circ(g, 20, -22, 4.5, '#1a1a1a', false); circ(g, 21.5, -23.5, 1.6, '#ffffff', false);
  strokeShape(g, c => { c.moveTo(-26, 8); c.quadraticCurveTo(-8, 0, 0, 16); }, '#e8a81a', 3, false);
});
ip('bat', g => {
  g.save(); g.rotate(-Math.PI / 4);
  g.beginPath(); g.moveTo(-5, 46); g.lineTo(5, 46); g.lineTo(11, -30); g.quadraticCurveTo(11, -50, 0, -50); g.quadraticCurveTo(-11, -50, -11, -30); g.closePath();
  paintPath(g, lg(g, -11, 0, 11, 0, ['#e8c890', '#c8964a', '#8a5a2a']), true, 7, [-11, -50, 22, 96]);
  rr(g, -6, 30, 12, 18, 3, lg(g, -6, 0, 6, 0, ['#4a4a5a', '#1a1a2a']));
  circ(g, 0, 50, 7, '#c8964a');
  line(g, [[-4, -36], [-6, 0]], 'rgba(255,255,255,0.35)', 3, false);
  g.restore();
});
ip('kunai', g => {
  g.save(); g.rotate(-Math.PI / 4);
  poly(g, metal(g, -12, 0, 12, 0), [[0, -50], [12, -14], [0, -6], [-12, -14]]);
  line(g, [[0, -46], [0, -10]], 'rgba(255,255,255,0.6)', 2, false);
  rr(g, -4, -8, 8, 36, 2, lg(g, 0, 0, 0, 30, ['#3a3a4a', '#1a1a2a']));
  for (let k = 0; k < 4; k++) line(g, [[-4, -2 + k * 8], [4, 2 + k * 8]], '#c83a3a', 2, false);
  circ(g, 0, 36, 8, 'rgba(0,0,0,0)'); circ(g, 0, 36, 5, '#1a1a2a', false);
  g.restore();
});
ip('stinkbomb', g => {
  circ(g, 0, 8, 30, rg(g, -8, 0, 32, ['#c8f08a', '#7ac83a', '#3a6a1a']));
  rr(g, -8, -30, 16, 12, 3, lg(g, 0, -30, 0, -18, ['#a8a8b8', '#5a5a6a']));
  for (const [x, y, r] of [[-26, -34, 9], [-12, -46, 11], [8, -50, 8], [22, -40, 10]]) circ(g, x, y, r, rgba('#9ae05a', 0.85), false);
  circ(g, -9, 4, 4, '#1a2a0a', false); circ(g, 9, 4, 4, '#1a2a0a', false);
  strokeShape(g, c => { c.moveTo(-10, 18); c.quadraticCurveTo(-5, 14, 0, 18); c.quadraticCurveTo(5, 22, 10, 18); }, '#1a2a0a', 2.5, false);
});
ip('plunger', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -4, -18, 8, 66, 3, lg(g, -4, 0, 4, 0, ['#e8c890', '#a8743d']));
  g.beginPath(); g.moveTo(-24, -10); g.quadraticCurveTo(-24, -42, 0, -44); g.quadraticCurveTo(24, -42, 24, -10); g.closePath();
  paintPath(g, rg(g, -6, -34, 28, ['#ff8a8a', '#e83a3a', '#8a1a1a']), true, 7, [-24, -44, 48, 34]);
  g.restore();
});
ip('chakram', g => {
  g.beginPath(); g.arc(0, 0, 42, 0, TAU); g.arc(0, 0, 26, 0, TAU, true);
  paintPath(g, lg(g, -42, -42, 42, 42, ['#fff6b0', '#ffc23a', '#a86a0a', '#ffd24a']), true, 7, [-42, -42, 84, 84]);
  for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); poly(g, metal(g, 40, -6, 52, 6), [[40, -7], [52, 0], [40, 7]], false); g.restore(); }
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 34, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
});
ip('harpoon', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -3, -30, 6, 80, 2, lg(g, -3, 0, 3, 0, ['#c8ccd6', '#5a6070']));
  poly(g, metal(g, -14, -50, 14, -30), [[0, -52], [10, -30], [3, -34], [3, -26], [-3, -26], [-3, -34], [-10, -30]]);
  poly(g, metal(g, -10, -30, 10, -20), [[-3, -26], [-12, -14], [-3, -20]], false);
  poly(g, metal(g, -10, -30, 10, -20), [[3, -26], [12, -14], [3, -20]], false);
  circ(g, 0, 50, 6, '#8a6a4a');
  g.restore();
});
ip('cactus', g => {
  rr(g, -14, -40, 28, 76, 14, lg(g, -14, 0, 14, 0, ['#2a8a3a', '#5ad85a', '#2a8a3a']));
  rr(g, -36, -14, 16, 30, 8, lg(g, -36, 0, -20, 0, ['#2a8a3a', '#5ad85a']));
  rr(g, 20, -26, 16, 28, 8, lg(g, 20, 0, 36, 0, ['#5ad85a', '#2a8a3a']));
  for (const [x, y] of [[-6, -28], [6, -14], [-6, 0], [6, 14], [-30, -4], [28, -16]]) line(g, [[x, y], [x + (x < 0 ? -6 : 6), y - 4]], '#fff6d0', 2, false);
  rr(g, -22, 32, 44, 14, 4, lg(g, 0, 32, 0, 46, ['#e8743a', '#a8441a']));
  circ(g, 0, -42, 6, '#ff7ab8', false);
});
ip('icelance', g => {
  g.save(); g.rotate(-Math.PI / 4);
  poly(g, lg(g, -12, 0, 12, 0, ['#ffffff', '#9ae8ff', '#3aa8e8']), [[0, -54], [12, -8], [6, 40], [0, 50], [-6, 40], [-12, -8]]);
  line(g, [[0, -48], [0, 40]], 'rgba(255,255,255,0.8)', 2, false);
  line(g, [[-6, -10], [-3, 30]], 'rgba(255,255,255,0.4)', 2, false);
  g.restore();
});
ip('battleaxe', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -4, -36, 8, 86, 3, lg(g, -4, 0, 4, 0, ['#a8743d', '#5a3a1a']));
  g.beginPath(); g.moveTo(4, -38); g.quadraticCurveTo(40, -48, 40, -20); g.quadraticCurveTo(40, 4, 4, -6); g.closePath();
  paintPath(g, metal(g, 4, -48, 40, 4), true, 7, [4, -48, 36, 52]);
  g.beginPath(); g.moveTo(-4, -34); g.quadraticCurveTo(-26, -36, -28, -20); g.quadraticCurveTo(-26, -6, -4, -10); g.closePath();
  paintPath(g, metal(g, -28, -36, -4, -6), true, 7, [-28, -36, 24, 30]);
  rr(g, -6, -42, 12, 10, 3, '#4a4a5a');
  g.restore();
});
ip('toxic', g => {
  rr(g, -38, -22, 42, 44, 10, lg(g, -38, 0, 4, 0, ['#4a5a3a', '#8aa86a', '#3a4a2a']));
  rr(g, 0, -10, 40, 14, 5, metal(g, 0, -10, 0, 4));
  circ(g, -17, 0, 12, rg(g, -17, 0, 12, ['#e8ff9a', '#8be04a', '#3a8a1a']));
  line(g, [[-17, -6], [-17, 6]], '#1a2a0a', 2, false); line(g, [[-23, 0], [-11, 0]], '#1a2a0a', 2, false);
  for (const [x, y, r] of [[44, -12, 5], [48, 2, 4], [42, 10, 3]]) circ(g, x, y, r, '#9ae05a', false);
});
ip('railgun', g => {
  rr(g, -44, -14, 70, 24, 6, lg(g, 0, -14, 0, 10, ['#5a6a8a', '#2a3a5a', '#1a2030']));
  rr(g, 20, -8, 28, 12, 3, metal(g, 20, -8, 20, 4));
  for (const x of [-30, -16, -2, 12]) rr(g, x, -18, 6, 32, 2, lg(g, 0, -18, 0, 14, ['#bff0ff', '#4ad8ff', '#1a7ad8']), false);
  poly(g, lg(g, 0, 10, 0, 40, ['#3a4a6a', '#1a2030']), [[-34, 8], [-16, 8], [-20, 36], [-38, 36]]);
  circ(g, 50, -2, 5, rg(g, 50, -2, 5, ['#ffffff', '#4ad8ff']), false);
});
ip('flamethrower', g => {
  rr(g, -44, -12, 64, 20, 6, metal(g, 0, -12, 0, 8));
  rr(g, -36, -36, 22, 26, 8, lg(g, -36, 0, -14, 0, ['#ff7a3a', '#c83a1a', '#8a1a0a']));
  poly(g, lg(g, 0, 8, 0, 36, ['#3a3a4a', '#1a1a2a']), [[-26, 6], [-10, 6], [-14, 32], [-30, 32]]);
  g.save(); g.translate(38, -2); g.rotate(Math.PI / 2); flame(g, 0, 0, 0.42); g.restore();
  rr(g, 18, -8, 6, 12, 2, '#4a4a5a', false);
});
ip('moonblade', g => {
  g.beginPath(); g.arc(0, 0, 44, -Math.PI * 0.62, Math.PI * 0.62); g.arc(-16, 0, 36, Math.PI * 0.55, -Math.PI * 0.55, true); g.closePath();
  paintPath(g, lg(g, -10, -44, 30, 44, ['#ffffff', '#c8d8ff', '#6a7ad8']), true, 7, [-20, -44, 64, 88]);
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 38, -Math.PI * 0.4, Math.PI * 0.2); g.stroke();
  for (const [x, y] of [[-22, -30], [-30, 22]]) { starPath(g, x, y, 6, 2, 4, 0); paintPath(g, '#ffffff', false); }
});
ip('drone', g => {
  rr(g, -26, -8, 52, 22, 9, lg(g, 0, -8, 0, 14, ['#e8ecf4', '#8a94a8', '#4a5468']));
  for (const s of [-1, 1]) { line(g, [[s * 22, -4], [s * 38, -18]], '#3a4050', 4); g.beginPath(); g.ellipse(s * 38, -22, 16, 4, 0, 0, TAU); paintPath(g, rgba('#aab4c8', 0.8), true, 5, [s * 38 - 16, -26, 32, 8]); }
  circ(g, 0, 6, 8, rg(g, 0, 6, 8, ['#ffffff', '#ff4a4a', '#8a0a0a']));
  line(g, [[-8, 18], [-14, 28]], '#3a4050', 3, false); line(g, [[8, 18], [14, 28]], '#3a4050', 3, false);
});
ip('thunderspear', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -3.5, -24, 7, 74, 3, lg(g, -4, 0, 4, 0, ['#ffe14a', '#c8961a', '#7a5a0a']));
  poly(g, lg(g, -12, -56, 12, -24, ['#ffffff', '#9ae8ff', '#3a8ad8']), [[0, -58], [12, -26], [0, -18], [-12, -26]]);
  g.restore();
  poly(g, '#ffe14a', [[20, -36], [8, -16], [16, -16], [4, 4], [26, -22], [18, -22], [28, -36]]);
});
ip('deathray', g => {
  rr(g, -14, -16, 28, 28, 6, lg(g, 0, -16, 0, 12, ['#e8ecf4', '#8a94a8', '#4a5468']));
  for (const s of [-1, 1]) { rr(g, s > 0 ? 18 : -46, -14, 28, 22, 2, lg(g, 0, -14, 0, 8, ['#4a6ad8', '#1a2a6a'])); for (let k = 0; k < 3; k++) line(g, [[s * (22 + k * 8), -12], [s * (22 + k * 8), 6]], 'rgba(150,200,255,0.6)', 1.5, false); }
  poly(g, metal(g, -8, 12, 8, 26), [[-8, 12], [8, 12], [4, 24], [-4, 24]]);
  poly(g, lg(g, 0, 24, 0, 52, ['rgba(255,80,100,0.95)', 'rgba(255,80,100,0)']), [[-4, 24], [4, 24], [12, 52], [-12, 52]], false);
  circ(g, 0, -2, 6, rg(g, 0, -2, 6, ['#ffffff', '#ff3a5a']), false);
});
ip('hellfire', g => {
  rr(g, -30, -6, 44, 40, 12, lg(g, -30, 0, 14, 0, ['#5a2a6a', '#2a0a3a', '#1a0a1a']));
  for (let k = 0; k < 4; k++) rr(g, -28 + k * 11, -24, 10, 22, 5, lg(g, 0, -24, 0, -2, ['#7a3a8a', '#3a1a4a']));
  rr(g, -38, 2, 14, 24, 6, lg(g, -38, 0, -24, 0, ['#7a3a8a', '#3a1a4a']));
  circ(g, 24, -14, 16, rg(g, 24, -14, 16, ['#ffffff', '#ff6a3a', '#a01aff']));
  flame(g, 24, -30, 0.32, '#a01aff', '#ff6a3a');
  for (const [x, y] of [[-20, 16], [-4, 16]]) circ(g, x, y, 3, '#ff3a1a', false);
});
ip('bazooka', g => {
  rr(g, -50, -12, 88, 24, 8, lg(g, 0, -12, 0, 12, ['#8aa86a', '#4a6a3a', '#2a3a1a']));
  rr(g, 34, -15, 12, 30, 4, lg(g, 0, -15, 0, 15, ['#5a6a4a', '#2a3a1a']));
  rr(g, -54, -15, 10, 30, 3, lg(g, 0, -15, 0, 15, ['#5a6a4a', '#2a3a1a']));
  poly(g, lg(g, 0, 12, 0, 36, ['#3a3a4a', '#1a1a2a']), [[-6, 10], [8, 10], [4, 32], [-10, 32]]);
  rr(g, -22, -22, 18, 10, 3, metal(g, 0, -22, 0, -12));
  line(g, [[-40, -5], [30, -5]], 'rgba(255,255,255,0.3)', 3, false);
  poly(g, '#ffd24a', [[-30, -4], [-22, -4], [-26, 4]], false);
});
// ---------- mythic set 3 ----------
ip('ragnarok', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -4, -36, 8, 86, 3, lg(g, -4, 0, 4, 0, ['#5a3a2a', '#2a1a0a']));
  g.beginPath(); g.moveTo(4, -42); g.quadraticCurveTo(46, -52, 44, -18); g.quadraticCurveTo(44, 8, 4, -4); g.closePath();
  paintPath(g, lg(g, 4, -52, 44, 8, ['#fff07a', '#ff8a1a', '#a8200a']), true, 7, [4, -52, 40, 60]);
  g.beginPath(); g.moveTo(-4, -38); g.quadraticCurveTo(-30, -40, -30, -20); g.quadraticCurveTo(-28, -4, -4, -10); g.closePath();
  paintPath(g, lg(g, -30, -40, -4, -4, ['#fff07a', '#ff8a1a', '#a8200a']), true, 7, [-30, -40, 26, 36]);
  rr(g, -7, -46, 14, 12, 4, rg(g, 0, -40, 8, ['#ffffff', '#4ad8ff', '#1a5ad8']));
  for (const y of [8, 20, 32]) line(g, [[-4, y], [4, y + 4]], '#c8964a', 2, false);
  g.restore();
  flame(g, 26, -34, 0.28);
});
ip('kitsune', g => {
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.32;
    g.beginPath(); g.moveTo(0, 30); g.lineTo(Math.cos(a - 0.15) * 52, 30 + Math.sin(a - 0.15) * 52); g.quadraticCurveTo(Math.cos(a) * 60, 30 + Math.sin(a) * 60, Math.cos(a + 0.15) * 52, 30 + Math.sin(a + 0.15) * 52); g.closePath();
    paintPath(g, k % 2 ? lg(g, 0, -30, 0, 30, ['#ffffff', '#ffc8e8']) : lg(g, 0, -30, 0, 30, ['#ff7ac8', '#c83a8a']), true, 5);
  }
  circ(g, 0, 30, 7, '#c8964a');
  for (const [x, y] of [[-34, -30], [30, -36]]) circ(g, x, y, 7, rg(g, x, y, 7, ['#ffffff', '#6ad8ff', '#1a7ad8']), false);
});
ip('singularity', g => {
  rr(g, -48, -14, 70, 28, 8, lg(g, 0, -14, 0, 14, ['#5a4a8a', '#2a1a4a', '#120820']));
  rr(g, -40, -24, 30, 10, 4, lg(g, 0, -24, 0, -14, ['#8a6ad8', '#3a2a6a']));
  poly(g, lg(g, 0, 12, 0, 40, ['#3a2a5a', '#120820']), [[-36, 10], [-20, 10], [-24, 38], [-40, 38]]);
  circ(g, 30, 0, 22, rg(g, 30, 0, 22, ['#000000', '#1a0a2a', '#7a3aff']));
  g.strokeStyle = '#e8c8ff'; g.lineWidth = 3; g.beginPath(); g.ellipse(30, 0, 30, 9, -0.35, 0, TAU); g.stroke();
  circ(g, 30, 0, 7, '#000000', false);
});
ip('lance', g => {
  g.save(); g.rotate(-Math.PI / 4);
  rr(g, -4, -20, 8, 74, 3, lg(g, -4, 0, 4, 0, ['#ffffff', '#c8d8ff', '#6a7ad8']));
  poly(g, lg(g, -12, -60, 12, -20, ['#ffffff', '#fff6b0', '#ffc23a']), [[0, -62], [12, -26], [0, -18], [-12, -26]]);
  rr(g, -16, -22, 32, 7, 3, lg(g, 0, -22, 0, -15, ['#fff6b0', '#d89a1a']));
  g.restore();
  starPath(g, 20, -20, 9, 3.5, 4, 0); paintPath(g, '#ffffff', false);
  starPath(g, -26, 26, 6, 2.5, 4, 0); paintPath(g, '#fff6b0', false);
});
ip('hydra', g => {
  for (const [x, rot, s] of [[-26, -0.35, 0.8], [26, 0.35, 0.8], [0, 0, 1]]) {
    g.save(); g.translate(x, 6); g.rotate(rot); g.scale(s, s);
    rr(g, -9, -4, 18, 46, 8, lg(g, -9, 0, 9, 0, ['#3a8a1a', '#8be04a', '#3a8a1a']));
    g.beginPath(); g.ellipse(0, -16, 17, 14, 0, 0, TAU); paintPath(g, rg(g, -4, -20, 18, ['#c8ff8a', '#5ac83a', '#2a6a1a']), true, 6);
    circ(g, -7, -20, 3.5, '#ffe14a', false); circ(g, 7, -20, 3.5, '#ffe14a', false);
    poly(g, '#ffffff', [[-6, -8], [-3, -2], [0, -8]], false); poly(g, '#ffffff', [[0, -8], [3, -2], [6, -8]], false);
    g.restore();
  }
});
ip('titan', g => {
  rr(g, -32, -20, 60, 46, 14, lg(g, -32, -20, 28, 26, ['#fff6b0', '#ffc23a', '#a86a0a']));
  for (let k = 0; k < 4; k++) rr(g, -30 + k * 15, -38, 13, 24, 6, lg(g, 0, -38, 0, -14, ['#fff6b0', '#d89a1a']));
  rr(g, -42, -8, 16, 26, 7, lg(g, -42, 0, -26, 0, ['#ffc23a', '#a86a0a']));
  rr(g, -26, 24, 48, 16, 5, lg(g, 0, 24, 0, 40, ['#5a4a6a', '#2a1a3a']));
  circ(g, -2, 4, 9, rg(g, -2, 4, 9, ['#ffffff', '#ff4a6a', '#8a0a2a']));
  line(g, [[-22, -12], [16, -12]], 'rgba(255,255,255,0.45)', 3, false);
});
