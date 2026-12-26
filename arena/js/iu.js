'use strict';
// ============================================================
//  IU ARENA: marks the real start button for the Arena check and answers its questions.
//  Loaded only by arena/index.html. Everything here goes through the game's normal input and screens.
// ============================================================
(function () {
  // The menu is painted on the canvas, so the VS BOT button gets an invisible frame at the same place.
  // Clicks pass through it to the canvas and press the real button.
  const mark = document.createElement('div');
  mark.setAttribute('data-iu-start', '');
  mark.style.cssText = 'position:fixed;pointer-events:none;';
  document.body.appendChild(mark);
  let shown = '';
  function place() {
    const r = canvas.getBoundingClientRect(), k = r.width / canvas.width, b = START_BTN;
    const css = [r.left + (VX + b.x * VS) * k, r.top + (VY + b.y * VS) * k, b.w * VS * k, b.h * VS * k].map(v => v.toFixed(1));
    const key = (G.state === 'menu') + css.join();
    if (key === shown) return; shown = key;
    mark.style.display = G.state === 'menu' ? 'block' : 'none';
    ['left', 'top', 'width', 'height'].forEach((n, i) => { mark.style[n] = css[i] + 'px'; });
  }
  (function loop() { place(); requestAnimationFrame(loop); })();

  const until = (ok, ms) => new Promise(res => { const t0 = performance.now(); (function look() { if (ok()) res(true); else if (performance.now() - t0 > ms) res(false); else setTimeout(look, 50); })(); });
  globalThis.IUArenaTest = {
    state: () => G.state + ':' + G.mode,
    save: () => storeProfile(true),
    progress: () => profileText(),
    async join() {
      if (!NET.role) { if (!G.demo) startDemo(); openOnline(); }
      await until(() => NET.role === 'host' || NET.role === 'client', 15000);
      return NET.role || NET.status;
    },
    async send() { // a real jump, pressed on the keyboard map of the online mode
      const ready = await until(() => { const me = G.players[G.localIdx]; return G.ffa && G.state === 'play' && me && !me.dead && !me.locked(); }, 8000);
      if (ready) edges.KeyW = true;
      return ready;
    },
    received: () => NET.got,
  };
})();
