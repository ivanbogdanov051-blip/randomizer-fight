'use strict';
// ============================================================
//  APP: installable web app (home-screen icon, full screen, offline)
// ============================================================
const APP = { prompt: null, help: 0, standalone: false, ios: false };
(function () {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  const mm = q => !!(window.matchMedia && window.matchMedia(q).matches);
  APP.standalone = mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || navigator.standalone === true;
  APP.ios = /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); APP.prompt = e; });
  window.addEventListener('appinstalled', () => { APP.prompt = null; APP.standalone = true; });
  // offline support (only works when served from a real https site such as GitHub Pages)
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic/.test(location.hostname)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
  }
})();
function canInstall() { return !APP.standalone; }
function installApp() {
  if (APP.prompt) { const p = APP.prompt; APP.prompt = null; p.prompt(); if (p.userChoice) p.userChoice.catch(() => { }); }
  else APP.help = 1;
}
// instructions panel when the browser can't show its own install popup
function drawInstallHelp(ev) {
  if (!APP.help) return false;
  ctx.fillStyle = 'rgba(5,6,15,0.86)'; ctx.fillRect(VL, VT, VR - VL, VB - VT);
  panel(W / 2 - 330, 150, 660, 420);
  drawIcon(ctx, 'gamepad', W / 2, 205, 60);
  bigText('INSTALL THE APP', W / 2, 270, 40, '#ffd24a');
  const lines = APP.ios
    ? ['On iPhone / iPad (Safari):', '1.  Tap the Share button  (square with an arrow)', '2.  Scroll down and tap  "Add to Home Screen"', '3.  Tap  "Add"  — the lucky block icon appears!']
    : ['On Android (Chrome):  tap the  ⋮  menu  →  "Install app"', 'or  "Add to Home screen".', '', 'On a computer (Chrome / Edge):  click the install icon', 'at the right end of the address bar.'];
  ctx.font = '20px Segoe UI, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8ecff';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 330 + i * 36));
  ctx.font = F(18); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText('Tap / click / Esc to close', W / 2, 548);
  if (ev.Mouse0 || ev.Escape || ev.Enter) APP.help = 0;
  return true;
}
