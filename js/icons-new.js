'use strict';
// ============================================================
//  ICONS for the 20 newer items (+ their status effects)
// ============================================================
ip('portal', g => {
  poly(g, '#3a3e4a', [[-30, 2], [-16, 2], [-20, 34], [-36, 34]]);
  rr(g, -42, -16, 52, 24, 9, '#e8ecf4');
  rr(g, -34, -11, 30, 6, 3, '#4aa8ff', false);
  rr(g, 8, -12, 14, 16, 4, '#5a6070');
  circ(g, 34, -4, 16, rg(g, 34, -4, 16, ['#ffffff', '#ff9a2a', '#c85a00']));
  strokeShape(g, c => c.arc(34, -4, 10, 0.4, 4.4), '#fff2c0', 3, false);
  circ(g, -24, -30, 9, rg(g, -24, -30, 9, ['#ffffff', '#4aa8ff', '#1a5ad8']), false);
});
ip('minions', g => {
  const m = (x, y, r) => {
    circ(g, x, y, r, '#ff5a5f');
    ell(g, x - r * 0.32, y - r * 0.05, r * 0.2, r * 0.25, '#ffffff', 0, false); ell(g, x + r * 0.32, y - r * 0.05, r * 0.2, r * 0.25, '#ffffff', 0, false);
    circ(g, x - r * 0.26, y, r * 0.1, '#1b1030', false); circ(g, x + r * 0.38, y, r * 0.1, '#1b1030', false);
    line(g, [[x - r * 0.55, y - r * 0.42], [x - r * 0.1, y - r * 0.25]], '#1b1030', 2.5, false);
    line(g, [[x + r * 0.55, y - r * 0.42], [x + r * 0.1, y - r * 0.25]], '#1b1030', 2.5, false);
  };
  m(-24, 16, 20); m(24, 16, 20); m(0, -18, 22);
});
ip('lava', g => {
  poly(g, '#8a909e', [[-34, -18], [34, -18], [26, 42], [-26, 42]]);
  ell(g, 0, -18, 34, 10, '#4a4e5a');
  ell(g, 0, -17, 29, 7, rg(g, 0, -17, 29, ['#fff27a', '#ff8a1a', '#d8300a']), 0, false);
  poly(g, '#ff7a1a', [[18, -12], [26, -12], [24, 18], [20, 22]], false);
  circ(g, 22, 26, 5, '#ff9a2a', false);
  strokeShape(g, c => c.arc(0, -18, 40, Math.PI * 1.1, Math.PI * 1.9), '#c8ccd6', 3);
  rr(g, -24, 6, 48, 5, 2, 'rgba(0,0,0,0.25)', false);
});
ip('yoyo', g => {
  line(g, [[-40, -46], [-8, -6]], '#ffffff', 2, false);
  circ(g, 6, 8, 34, '#e8283a');
  circ(g, 6, 8, 22, '#ff6a7a', false);
  circ(g, 6, 8, 8, '#c8ccd6');
  strokeShape(g, c => c.arc(6, 8, 28, -2.6, -1.4), 'rgba(255,255,255,0.55)', 3, false);
});
ip('pogo', g => {
  rr(g, -32, -46, 64, 10, 5, '#3a3e4a');
  line(g, [[0, -38], [0, 0]], '#c8ccd6', 7);
  strokeShape(g, c => { c.moveTo(-10, 0); for (let k = 1; k <= 5; k++) c.lineTo(k % 2 ? 10 : -10, k * 6); }, '#ffd24a', 4);
  line(g, [[0, 30], [0, 44]], '#c8ccd6', 7);
  rr(g, -22, 10, 14, 7, 3, '#ff4a6a'); rr(g, 8, 10, 14, 7, 3, '#ff4a6a');
  ell(g, 0, 46, 9, 4, '#1b1030', 0, false);
});
ip('stickybomb', g => {
  circ(g, 0, 6, 32, rg(g, 0, 6, 32, ['#ff8a8a', '#d81a2a', '#6a0a14']));
  g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(-20, -14, 0, -10); g.quadraticCurveTo(22, -16, 30, 0); g.quadraticCurveTo(26, 6, 22, 2); g.lineTo(20, 16); g.quadraticCurveTo(14, 18, 14, 6); g.quadraticCurveTo(0, 2, -14, 8); g.lineTo(-16, 22); g.quadraticCurveTo(-22, 22, -22, 8); g.closePath();
  paintPath(g, '#7aff6a', true, 7, [-30, -16, 60, 38]);
  circ(g, 0, 18, 6, '#ffe14a', false);
  rr(g, -5, -34, 10, 10, 3, '#3a3e4a');
});
ip('frostnova', g => {
  for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); poly(g, k % 2 ? '#bfe8ff' : '#e8fbff', [[0, -48], [7, -14], [0, -6], [-7, -14]]); g.restore(); }
  circ(g, 0, 0, 16, rg(g, 0, 0, 16, ['#ffffff', '#6ad8ff']));
});
ip('cannon', g => {
  g.save(); g.rotate(-0.45);
  rr(g, -36, -16, 76, 32, 14, '#2a2e3a');
  rr(g, 30, -19, 12, 38, 5, '#3a3e4a');
  rr(g, -36, -10, 60, 5, 2, 'rgba(255,255,255,0.25)', false);
  g.restore();
  circ(g, -10, 26, 18, '#8a5a2a'); circ(g, -10, 26, 6, '#3a3e4a');
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; line(g, [[-10, 26], [-10 + Math.cos(a) * 15, 26 + Math.sin(a) * 15]], '#5a3a1a', 2.5, false); }
  starPath(g, 42, -30, 12, 5, 6); paintPath(g, '#ffd24a');
});
ip('disco', g => {
  line(g, [[0, -50], [0, -36]], '#c8ccd6', 3);
  circ(g, 0, 4, 38, rg(g, 0, 4, 38, ['#ffffff', '#b8c4d4', '#5a6070']));
  g.save(); g.beginPath(); g.arc(0, 4, 36, 0, TAU); g.clip();
  const cols = ['#ff9ad0', '#9ae8ff', '#fff27a', '#ffffff', '#c8b0ff'];
  for (let y = -34; y < 42; y += 10) for (let x = -36; x < 36; x += 10) { const h = hash2(x + 50, y + 50); g.fillStyle = h > 0.75 ? cols[Math.floor(h * 50) % 5] : `rgba(255,255,255,${0.1 + h * 0.3})`; g.fillRect(x + 1, y + 1, 8, 8); }
  g.restore();
  starPath(g, 26, -22, 10, 3, 4, 0); paintPath(g, '#ffffff', false);
});
ip('blower', g => {
  rr(g, -40, -14, 50, 36, 12, '#ff8a2a');
  rr(g, -28, -30, 26, 18, 6, '#3a3e4a');
  poly(g, '#5a6070', [[8, -6], [46, -14], [46, 14], [8, 12]]);
  for (const [x, y, r] of [[30, -36, 0.6], [40, 30, -0.4]]) ell(g, x, y, 9, 4.5, '#6ad84a', r);
  line(g, [[-36, 30], [-10, 30]], '#3a3e4a', 5);
});
ip('swap', g => {
  strokeShape(g, c => c.arc(0, 0, 32, Math.PI * 1.05, Math.PI * 1.95), '#4ad8ff', 9);
  poly(g, '#4ad8ff', [[34, -14], [24, 6], [44, 4]]);
  strokeShape(g, c => c.arc(0, 0, 32, 0.05 * Math.PI, 0.95 * Math.PI), '#c86bff', 9);
  poly(g, '#c86bff', [[-34, 14], [-24, -6], [-44, -4]]);
  circ(g, -14, -2, 8, '#ff5a5f'); circ(g, 14, 2, 8, '#3fa7ff');
});
ip('totem', g => {
  rr(g, -22, -42, 44, 88, 8, '#a8743d'); woodGrain(g, -22, -42, 44, 88);
  rr(g, -32, -40, 64, 10, 4, '#c8884a');
  for (const y of [-16, 18]) {
    ell(g, -9, y, 5, 4, '#1b1030', 0, false); ell(g, 9, y, 5, 4, '#1b1030', 0, false);
    rr(g, -8, y + 8, 16, 4, 2, '#7a3a1a', false);
  }
  circ(g, 0, -46, 10, rg(g, 0, -46, 10, ['#ffffff', '#4aff7a', '#1a8a3a']));
});
ip('shuriken', g => {
  g.save(); g.rotate(0.3);
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 12 : 46; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); paintPath(g, metal(g, -46, -46, 46, 46), true, 7, [-46, -46, 92, 92]);
  circ(g, 0, 0, 7, '#2a2e3a');
  g.restore();
});
ip('bowling', g => {
  circ(g, 0, 4, 42, rg(g, 0, 4, 42, ['#7a6aff', '#2a1a8a', '#0a0628']));
  for (const [x, y] of [[-8, -14], [8, -16], [0, -2]]) circ(g, x, y, 5, '#0a0618', false);
  g.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(-12 + k * 6, 18 - k * 4, 10, 2, 0.6, 0, TAU); g.fill(); }
});
ip('tesla', g => {
  rr(g, -26, 32, 52, 14, 4, '#3a3e4a');
  rr(g, -12, -16, 24, 50, 6, '#c8783a');
  for (let k = 0; k < 6; k++) rr(g, -15, -12 + k * 8, 30, 4, 2, '#e8a05a', false);
  circ(g, 0, -28, 16, metal(g, -16, -44, 16, -12));
  strokeShape(g, c => { c.moveTo(14, -38); c.lineTo(26, -30); c.lineTo(22, -42); c.lineTo(40, -40); }, '#9ae8ff', 3, false);
  strokeShape(g, c => { c.moveTo(-14, -38); c.lineTo(-26, -46); c.lineTo(-24, -34); c.lineTo(-42, -30); }, '#9ae8ff', 3, false);
});
ip('saber', g => {
  g.save(); g.rotate(Math.PI / 4);
  g.globalCompositeOperation = 'lighter';
  for (const [w, a] of [[18, 0.25], [11, 0.5]]) { g.strokeStyle = `rgba(80,220,255,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -48); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
  rr(g, -4, -50, 8, 60, 4, '#e8fbff', false);
  rr(g, -7, 8, 14, 34, 4, metal(g, -7, 8, 7, 42));
  rr(g, -9, 8, 18, 6, 2, '#2a2e3a'); rr(g, -9, 24, 18, 4, 2, '#2a2e3a');
  circ(g, 0, 18, 2.5, '#ff3a3a', false);
  g.restore();
});
ip('goldengun', g => {
  poly(g, '#c88a1a', [[-26, 0], [-10, 0], [-14, 34], [-32, 34]]);
  rr(g, -38, -18, 56, 22, 6, lg(g, 0, -18, 0, 4, ['#fff6b0', '#ffc23a', '#a86a0a']));
  rr(g, 14, -14, 32, 11, 3, '#ffd24a');
  strokeShape(g, c => c.arc(-14, 8, 8, 0, Math.PI), '#ffc23a', 3);
  starPath(g, 30, -30, 9, 3, 4, 0); paintPath(g, '#ffffff', false);
});
ip('chicken', g => {
  line(g, [[-6, 30], [-8, 46]], '#ffa23a', 4); line(g, [[8, 30], [10, 46]], '#ffa23a', 4);
  g.beginPath(); g.moveTo(-36, 6); g.quadraticCurveTo(-40, -18, -20, -12); g.quadraticCurveTo(-4, 34, 28, 22); g.quadraticCurveTo(40, 0, 22, -14); g.quadraticCurveTo(18, -40, 2, -36); g.quadraticCurveTo(-12, -32, -8, -14); g.quadraticCurveTo(-30, -10, -36, 6); g.closePath();
  g.beginPath(); g.ellipse(0, 6, 32, 26, 0, 0, TAU); paintPath(g, '#ffffff', true, 7, [-32, -20, 64, 52]);
  circ(g, 14, -20, 17, '#ffffff');
  poly(g, '#ff3a3a', [[6, -36], [10, -46], [16, -38], [20, -46], [24, -34]]);
  poly(g, '#ffb02a', [[28, -22], [42, -18], [28, -14]]);
  circ(g, 18, -22, 3, '#1b1030', false);
  ell(g, 26, -8, 4, 6, '#ff3a3a', 0, false);
  ell(g, -8, 8, 14, 9, '#e8e4dc', -0.3, false);
});
ip('rewind', g => {
  circ(g, 0, 2, 40, rg(g, 0, 2, 40, ['#ffffff', '#d8e4f4', '#8a9ab8']));
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; line(g, [[Math.cos(a) * 30, 2 + Math.sin(a) * 30], [Math.cos(a) * 35, 2 + Math.sin(a) * 35]], '#5a6070', 2, false); }
  line(g, [[0, 2], [0, -20]], '#1b1030', 4, false); line(g, [[0, 2], [-14, 10]], '#1b1030', 4, false);
  strokeShape(g, c => c.arc(0, 2, 47, -2.4, 0.4), '#4ad8ff', 6);
  poly(g, '#4ad8ff', [[-42, -38], [-26, -40], [-38, -24]]);
});
ip('geyser', g => {
  rr(g, -46, 26, 92, 20, 6, '#a8784a'); rr(g, -46, 26, 92, 7, 3, '#5fd35a', false);
  g.beginPath(); g.moveTo(-14, 28); g.bezierCurveTo(-20, -10, -6, -30, -18, -48); g.lineTo(18, -48); g.bezierCurveTo(6, -30, 20, -10, 14, 28); g.closePath();
  paintPath(g, lg(g, 0, -48, 0, 28, ['#e8fbff', '#6ac8ff', '#2a78d8']), true, 7, [-20, -48, 40, 76]);
  for (const [x, y, r] of [[-26, -36, 6], [26, -30, 5], [-30, -10, 4], [30, -6, 4]]) circ(g, x, y, r, '#9ae0ff');
});
