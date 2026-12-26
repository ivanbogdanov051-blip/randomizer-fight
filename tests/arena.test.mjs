// npm test. Checks the exact files in arena/ and compares them with the website version.
// ORIGINAL=<folder> compares with another copy of the website (for example a clean checkout). Screenshots: tests/out/
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { Hub, shim } from './iu-imitation.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arenaDir = path.join(root, 'arena'), originalDir = path.resolve(process.env.ORIGINAL || root), outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DESK = { width: 1280, height: 720 }, PHONE = { width: 390, height: 844 };

// ---------- the package as one offline page, the way IU Arena assembles it ----------
function inline(dir) {
  const rd = f => fs.readFileSync(path.join(dir, f));
  let html = rd('index.html').toString();
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, f) => '<style>' + rd(f).toString().replace(/url\(([^)]+)\)/g, (u, w) => `url(data:font/woff2;base64,${rd(path.join(path.dirname(f), w)).toString('base64')})`) + '</style>');
  return html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => '<script>' + rd(f).toString().replace(/<\/script/gi, '<\\/script') + '</script>');
}
const arenaHtml = inline(arenaDir);
const withIu = (id, data) => arenaHtml.replace('<body>', () => '<body>' + shim(id, data));

// ---------- launch check from the IU guide, unchanged ----------
async function checkLaunch(browser, html, touch) {
  const viewport = touch ? {width:390,height:844} : {width:1280,height:720}
  const ctx = await browser.newContext({viewport, hasTouch:touch, isMobile:touch, offline:true, serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), issues = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', e => issues.push(e.name))
    page.on('dialog', d => { issues.push('dialog'); d.dismiss().catch(()=>{}) })
    await ctx.route('**/*', route => { issues.push('external'); return route.abort() })
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>')
    const [f] = await Promise.all([
      page.waitForEvent('framenavigated', {predicate: frame => frame.url()==='about:srcdoc'}),
      page.locator('iframe').evaluate((f, code) => { f.srcdoc = code }, html)
    ])
    await f.waitForLoadState()
    const state = () => f.evaluate(async () => {
      const value = await globalThis.IUArenaTest.state()
      if (!['string','number','boolean'].includes(typeof value)) throw Error('state')
      return String(value).slice(0,512)
    })
    const before = await state()
    const start = f.locator('[data-iu-start]').first()
    const r = await start.count() ? await start.boundingBox() : null
    const x = r ? r.x+r.width/2 : viewport.width/2
    const y = r ? r.y+r.height/2 : viewport.height/2
    if (touch) await page.touchscreen.tap(x,y)
    else { await page.mouse.click(x,y); await page.keyboard.press('ArrowRight') }
    await page.waitForTimeout(700)
    if (before === await state()) issues.push('input')
    if (await f.evaluate(() => document.documentElement.scrollWidth > innerWidth+5)) issues.push('width')
    if (issues.length) throw Error(viewport.width+' '+issues.join(', '))
  } finally { await ctx.close() }
}

// ---------- parity ----------
// This game paints everything on one 2D canvas (no DOM buttons, no WebGL), so the scene is read from that canvas:
// its size, the screen, and every piece of text the interface paints during one frame.
async function inspect2d(page) {
  return page.evaluate(() => new Promise(res => {
    const rec = [], items = G.state === 'play' || G.state === 'pause' ? ITEM_LIST.flatMap(d => [d.name, d.alt && d.alt.name]).filter(Boolean).map(n => n.toUpperCase()) : []; // items are random
    // the vignette is painted right after the world: only what comes later is interface
    ctx.drawImage = function (im, ...r) { if (im === vignette) rec.length = 0; return CanvasRenderingContext2D.prototype.drawImage.call(this, im, ...r); };
    ctx.fillText = function (t, x, y, ...r) { const k = Math.hypot(this.getTransform().a, this.getTransform().b) / VS; if (Math.abs(k - 1) < 0.005 || Math.abs(k - 1.04) < 0.005) rec.push(this.font.split(',')[0] + ' ' + (items.some(n => String(t).toUpperCase().includes(n)) ? 'ITEM' : t)); return CanvasRenderingContext2D.prototype.fillText.call(this, t, x, y, ...r); };
    requestAnimationFrame(() => requestAnimationFrame(() => { delete ctx.fillText; delete ctx.drawImage;
      res(['canvas/' + canvas.id + '/' + canvas.width + 'x' + canvas.height + '/' + canvas.checkVisibility(), 'screen/' + G.state + '/' + G.mode, ...rec.filter(t => !/px "?Lilita One"? .$/.test(t))]); }));
  }));
}
const vague = t => t.replace(/\d+/g, '#');
async function checkParity(original, arena, allowed = []) {
  const a = (await inspect2d(original)).map(vague), b = (await inspect2d(arena)).map(vague);
  if (a.length < 3) throw Error('Add checks for this scene');
  const left = b.slice(), missing = a.filter(k => { const i = left.indexOf(k); if (i < 0) return true; left.splice(i, 1); return false; });
  const odd = [...missing.map(t => '-' + t), ...left.map(t => '+' + t)].filter(t => !allowed.some(re => re.test(t)));
  if (odd.length) throw Error('Compare with original: ' + odd.join(' | '));
}

// ---------- helpers ----------
const server = http.createServer((q, r) => {
  const f = path.join(originalDir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(originalDir) || !fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const originalUrl = `http://127.0.0.1:${server.address().port}/`;
const errors = [];
const watch = (page, who) => { page.on('pageerror', e => errors.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/allow-same-origin|Permissions policy/.test(m.text())) errors.push(who + ': ' + m.text()); }); };
async function openPlain(browser, touch, what) { // the page itself, no frame
  const ctx = await browser.newContext({ viewport: touch ? PHONE : DESK, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  const page = await ctx.newPage(); watch(page, what);
  if (what === 'original') await page.goto(originalUrl); else await page.setContent(arenaHtml);
  await page.evaluate(() => document.fonts.load("20px 'Lilita One'")); await sleep(300);
  return page;
}
let seq = 0;
async function openArena(browser, hub, account, touch = false, view = touch ? PHONE : DESK) { // inside IU's sandboxed frame, with the imitation
  const id = 'p' + (++seq), ctx = await browser.newContext({ viewport: view, hasTouch: touch, isMobile: touch, offline: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(); watch(page, id); page.setDefaultTimeout(60000);
  await page.exposeFunction('__iuCall', (who, n, a) => hub.call(who, n, a));
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>');
  const [f] = await Promise.all([
    page.waitForEvent('framenavigated', { predicate: fr => fr.url() === 'about:srcdoc' }),
    page.locator('iframe').evaluate((el, code) => { el.srcdoc = code; }, withIu(id, hub.data(account)))]);
  await f.waitForLoadState();
  // everything that is waiting is delivered in one go and in order, so the imitation itself adds no growing delay
  let box = [], busy = false;
  const deliver = async () => { if (busy) return; busy = true; while (box.length) { const now = box; box = []; await f.evaluate(list => { for (const [e, d] of list) window.__iuEmit(e, d); }, now).catch(() => { }); } busy = false; };
  hub.add(id, (e, d) => { box.push([e, JSON.parse(JSON.stringify(d))]); deliver(); });
  hub.clients.get(id).account = account;
  return { id, ctx, page, f, close: async () => { hub.leave(hub.clients.get(id)); hub.clients.get(id).off = true; await ctx.close(); } };
}
const until = async (what, fn, ms = 45000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) throw Error('timeout: ' + what); await sleep(100); } };
const screenOf = f => f.evaluate(() => G.state + '/' + G.mode + '/' + document.documentElement.dataset.iuPlaying);
// press a place given in the game's own 1280x720 coordinates
async function press(page, x, y, touch, f = page) {
  const p = await f.evaluate(([x, y]) => { const r = canvas.getBoundingClientRect(), k = r.width / canvas.width; return [r.left + (VX + x * VS) * k, r.top + (VY + y * VS) * k]; }, [x, y]);
  if (touch) await page.touchscreen.tap(...p); else { await page.mouse.move(...p); await page.mouse.click(...p); }
  await f.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); // the game has seen this press, however slow the computer is
  await sleep(60);
}
const BTN = { bot: [640, 207], pvp: [640, 255], online: [640, 303], mapNext: [840, 351], livesLess: [440, 447], custom: [640, 495], book: [530, 543], controls: [750, 543], backBook: [640, 684], backControls: [640, 676], done: [315, 665], backOnline: [640, 624], resume: [640, 316], restart: [640, 382], pauseMenu: [640, 448], rematch: [520, 555], overMenu: [760, 555] };

const only = process.env.ONLY, results = [];
async function test(name, fn) {
  if (only && !name.includes(only)) return;
  const n = errors.length;
  try { await fn(); if (errors.length > n) throw Error('page errors: ' + [...new Set(errors.slice(n))].slice(0, 5).join(' | ')); results.push(true); console.log('ok   ' + name); }
  catch (e) { results.push(false); console.log('FAIL ' + name + '\n     ' + (e.stack || e).split('\n').slice(0, 6).join('\n     ')); }
}

// Two builds of the same Chromium: the small headless shell loses touchmove events (on the original too), so the
// phone comparison uses the full browser; that one crashes on any sandboxed srcdoc frame, so IU's frame uses the shell.
const args = ['--autoplay-policy=no-user-gesture-required'];
const browser = await chromium.launch({ args }), full = await chromium.launch({ channel: 'chromium', args });
await full.newPage(); // keeps it running between tests

await test('launch 1280x720 (IU guide)', () => checkLaunch(browser, arenaHtml, false));
await test('launch 390x844 (IU guide)', () => checkLaunch(browser, arenaHtml, true));

for (const touch of [false, true]) {
  const size = touch ? '390x844' : '1280x720';
  await test('parity and full matches ' + size, async () => {
    const o = await openPlain(full, touch, 'original'), a = await openPlain(full, touch, 'arena'), both = [o, a];
    const at = (x, y) => Promise.all(both.map(p => press(p, x, y, touch)));
    const scene = async (name, allowed) => { await Promise.all(both.map((p, i) => p.screenshot({ path: path.join(outDir, `${size}-${name}-${i ? 'arena' : 'original'}.png`) }))); try { await checkParity(o, a, allowed); } catch (e) { throw Error(name + ': ' + e.message); } };
    const is = want => Promise.all(both.map(p => until(want, async () => (await p.evaluate(() => G.state + '/' + G.mode)) === want)));
    // same art: every icon, hat, pattern and map tile picture, and the same font widths
    const art = p => p.evaluate(() => {
      const h = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let v = 7; for (let i = 0; i < d.length; i++) v = (Math.imul(v, 31) + d[i]) | 0; return v; };
      const t0 = G.time, map0 = MAPS.indexOf(world.map), out = {}; G.time = 1;
      const one = (n, fn) => { const [c, g] = makeCanvas(96, 96); g.translate(48, 56); fn(g); out[n] = h(c); };
      for (const d of ITEM_LIST) one('icon ' + d.id, g => drawIcon(g, d.id, 0, 0, 60));
      for (const q of HATS) one('hat ' + q.id, g => drawHat(g, q.id, 24, 1));
      for (const q of PATTERNS) one('pattern ' + q.id, g => drawPattern(g, q.id, 24, '#ff5a5f'));
      MAPS.forEach((m, i) => { loadMap(i); renderTiles(); out['map ' + m.name] = h(world.canvas); });
      ctx.save(); ctx.font = F(40); for (const s of ['RANDOMIZER FIGHT', 'PLAY ONLINE 0123456789 • × ·', '★ ∞']) out['width ' + s] = ctx.measureText(s).width; ctx.restore();
      loadMap(map0); G.time = t0; return out;
    });
    const [x, y] = await Promise.all(both.map(art));
    assert.ok(Object.keys(x).length > 200 && new Set(Object.values(x)).size > 200); assert.deepEqual(y, x);
    if (!touch) console.log('     identical pictures: ' + Object.keys(x).length);

    await scene('menu', [/GET THE APP/]); // installing the website is packaging, not part of the game
    await at(...BTN.controls); await is('controls/demo'); await scene('controls'); await at(...BTN.backControls); await is('menu/demo');
    await at(...BTN.book); await is('book/demo');
    if (!touch) await Promise.all(both.map(async p => { for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 120); await sleep(40); } }));
    await Promise.all(both.map(p => until('scroll', () => p.evaluate(() => Math.abs((UI.scrollV || 0) - UI.scroll) < 0.01)))); await scene('items'); await at(...BTN.backBook); await is('menu/demo');
    await at(...BTN.custom); await is('custom/demo'); await at(470 + 82 + 37, 390); // the crown
    await Promise.all(both.map(p => until('crown', () => p.evaluate(() => PROFILE.hat === 'crown'))));
    await scene('customize', [/Your nickname|\|$/, /PLAYER\|?$/]);
await at(...BTN.done); await is('menu/demo');

    // the same settings everywhere: first map, one life
    await at(...BTN.mapNext); await at(...BTN.livesLess); await at(...BTN.livesLess);
    for (const p of both) assert.deepEqual(await p.evaluate(() => [settings.map, settings.lives]), [0, 1]);
    const hold = async (p, key, ms, jump) => {
      if (!touch) { await p.keyboard.down(key); if (jump) await p.keyboard.press('KeyW', { delay: 120 }); await sleep(ms); await p.keyboard.up(key); return; }
      const cdp = await p.context().newCDPSession(p), s = p.viewportSize(), X = s.width * 0.2, Y = s.height * 0.8;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X, y: Y }] });
      for (let k = 1; k <= 4; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X + (key === 'KeyA' ? -6 : 6) * k, y: Y - (jump ? 6 * k : 0) }] }); await sleep(30); }
      await sleep(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach();
    };
    const HUD = [/ITEM$|SLOTS|·|×|▸|left|s$|[!?]$|Lilita One"? (#|READY)/];
    for (const mode of touch ? ['bot'] : ['bot', 'pvp']) {
      await at(...BTN[mode]); await is('play/' + mode);
      await Promise.all(both.map(p => until('fight', () => p.evaluate(() => G.countdown <= 0)))); await scene('match-' + mode, HUD);
      assert.equal(await a.evaluate(() => document.documentElement.dataset.iuPlaying), 'true');
      const moved = await Promise.all(both.map(async p => { const x0 = await p.evaluate(() => G.players[0].x); await hold(p, 'KeyD', touch ? 1200 : 250); return (await p.evaluate(() => G.players[0].x)) - x0; }));
      assert.ok(moved.every(d => Math.abs(d) > 5), 'moving: ' + moved + ' ' + JSON.stringify(await o.evaluate(() => [G.state, G.countdown, G.players[0].dead, Object.keys(G.players[0].effects), [...TOUCH.pts.values()], G.players[0].x, perf.t / perf.n])));
      if (touch) await at(760, await o.evaluate(() => VT + 40)); else await Promise.all(both.map(p => p.keyboard.press('Escape')));
      await is('pause/' + mode); await scene('pause-' + mode, HUD); assert.equal(await a.evaluate(() => document.documentElement.dataset.iuPlaying), 'false');
      await at(...BTN.resume); await is('play/' + mode);
      // run off the map until the single life is gone: a real end of the match
      await Promise.all(both.map(async p => { let x0 = null; for (let i = 0; i < 90; i++) { const [st, x] = await p.evaluate(() => [G.state, G.players[0].x]); if (st !== 'play') break; await hold(p, i % 40 < 25 ? 'KeyA' : 'KeyD', 500, x0 !== null && Math.abs(x - x0) < 60); x0 = x; } }));
      await is('over/' + mode); await scene('result-' + mode, [/WINS|DRAW|Lilita One"? #$|PLAYER|BOT/]);
      const res = await Promise.all(both.map(p => p.evaluate(() => ({ winner: G.players.indexOf(G.winner), lives: G.players[0].lives, deaths: G.players[0].stats.deaths, sound: !!AudioSys.ctx && AudioSys.ctx.state, last: Object.keys(AudioSys.last) }))));
      for (const r of res) { assert.deepEqual([r.winner, r.lives, r.deaths], [1, 0, 1]); /* the winner may still fall afterwards, that changes nothing */ assert.equal(r.sound, 'running'); for (const s of ['count', 'fight', 'ko', 'win']) assert.ok(r.last.includes(s), 'sound ' + s); }
      await at(...BTN.rematch); await is('play/' + mode); assert.equal(await a.evaluate(() => document.documentElement.dataset.iuPlaying), 'true');
      if (touch) await at(760, await o.evaluate(() => VT + 40)); else await Promise.all(both.map(p => p.keyboard.press('Escape')));
      await is('pause/' + mode); await at(...BTN.pauseMenu); await is('menu/demo');
    }
    for (const p of both) await p.context().close();
  });
}

await test('phone: nickname field, sandboxed', async () => {
  const hub = new Hub(), p = await openArena(browser, hub, 'kid', true);
  await press(p.page, ...BTN.custom, true, p.f); await until('customize', async () => (await screenOf(p.f)).startsWith('custom'));
  await sleep(200); await press(p.page, 650, 155, true, p.f); await p.page.keyboard.press('Control+A'); await p.page.keyboard.type('Zed_7<b>', { delay: 30 });
  await until('name', async () => (await p.f.evaluate(() => PROFILE.name)) === 'ZED_7B');
  await press(p.page, ...BTN.done, true, p.f); await until('stored', () => /ZED_7B/.test(hub.data('kid')['progress.v1'] || ''));
  await p.close();
});

await test('saves: two accounts, another device, old tab', async () => {
  const hub = new Hub(), one = await openArena(browser, hub, 'A'), old = await openArena(browser, hub, 'A'), other = await openArena(browser, hub, 'B');
  const start = await one.f.evaluate(() => IUArenaTest.progress());
  await press(one.page, ...BTN.custom, false, one.f); await press(one.page, 470 + 82 * 3 + 37, 390, false, one.f); await press(one.page, 470 + 46 * 5 + 20, 246, false, one.f);
  await one.f.evaluate(() => IUArenaTest.save()); const saved = await one.f.evaluate(() => IUArenaTest.progress());
  assert.notEqual(saved, start); assert.match(saved, /wizard/);
  const again = await openArena(browser, hub, 'A', true); assert.equal(await again.f.evaluate(() => IUArenaTest.progress()), saved, 'phone, before the first tap');
  assert.equal(await other.f.evaluate(() => IUArenaTest.progress()), start, 'second account');
  const kept = hub.data('A')['progress.v1'];
  await press(old.page, ...BTN.custom, false, old.f); await press(old.page, ...BTN.done, false, old.f); await sleep(700);
  assert.equal(hub.data('A')['progress.v1'], kept, 'an old tab without changes does not overwrite');
  hub.data('C')['progress.v1'] = '{"v":1,"name":5,"color":"red","hat":"<x>","pat":[]}'; const broken = await openArena(browser, hub, 'C');
  assert.equal(await broken.f.evaluate(() => IUArenaTest.progress()), start, 'a damaged save is ignored');
  for (const p of [one, old, other, again, broken]) await p.close();
});

const SMALL = { width: 640, height: 360 }; // several players on one computer: painting small keeps the match running in real time
const seat = (hub, account) => openArena(browser, hub, account, false, SMALL);
const roster = f => f.evaluate(() => ({ role: NET.role, map: G.mapIdx, me: G.localId, humans: G.players.filter(p => !p.isBot).map(p => p.i).sort(), bots: G.players.filter(p => p.isBot).length, kos: G.players.map(p => [p.i, p.stats.kos, p.stats.deaths]), state: G.state }));
await test('online, IMITATED rooms: join after a solo match, bots, actions, repeats', async () => {
  const hub = new Hub(), a = await seat(hub, 'A'), b = await seat(hub, 'B');
  for (const p of [a, b]) { await press(p.page, ...BTN.bot, false, p.f); assert.match(await screenOf(p.f), /^play\/bot/); }
  assert.equal(await a.f.evaluate(() => IUArenaTest.join()), 'host');
  let r = await roster(a.f); assert.equal(r.humans.length, 1); assert.equal(r.bots, 2);
  assert.equal(await b.f.evaluate(() => IUArenaTest.join()), 'client');
  await until('both see 2 people', async () => (await roster(a.f)).humans.length === 2 && (await roster(b.f)).humans.length === 2);
  r = await roster(b.f); assert.equal(r.bots, 1, 'a person takes a bot\'s place'); assert.equal(r.map, (await roster(a.f)).map);
  await Promise.all([a, b].map((p, i) => p.page.screenshot({ path: path.join(outDir, `online-${i ? 'guest' : 'host'}.png`) })));
  for (const [x, y] of [[a, b], [b, a]]) { const n = await y.f.evaluate(() => IUArenaTest.received()); assert.equal(await x.f.evaluate(() => IUArenaTest.send()), true); await until('action arrives', async () => (await y.f.evaluate(() => IUArenaTest.received())) > n); }
  // the guest really moves on the host's screen
  await until('alive', () => a.f.evaluate(() => !G.players.find(p => p.i === NET.guests.values().next().value.pid).dead));
  await b.page.keyboard.down('KeyD'); await until('buttons reach the host', () => a.f.evaluate(() => [...NET.guests.values()][0].ctrl.held.r === 1)); await b.page.keyboard.up('KeyD');
  // the same message twice presses the button once
  await until('idle', () => a.f.evaluate(() => [...NET.guests.values()][0].ctrl.held.r === 0));
  const twice = await a.f.evaluate(() => { const g = [...NET.guests.values()][0], n0 = NET.got, m = { t: 'in', n: 1e6, h: {}, e: { jumpP: true } }; for (let i = 0; i < 2; i++) __iuEmit('message', { from: g.id, data: JSON.parse(JSON.stringify(m)) }); return NET.got - n0; });
  assert.equal(twice, 1);
  const forged = await b.f.evaluate(() => { const n = NET.seenSnaps.length; __iuEmit('message', { from: 'stranger', data: { t: 'snap', q: 1e9, p: [] } }); return NET.seenSnaps.includes(1e9); }); assert.equal(forged, false);
  // broken blocks reach the guest
  await a.f.evaluate(() => { const i = world.tiles.findIndex(t => t === 1); setTile(i % COLS, Math.floor(i / COLS), 0); });
  await until('same blocks', async () => (await a.f.evaluate(() => tilesRLE())) === (await b.f.evaluate(() => tilesRLE())));
  // the host lost touch with the guest and gave the place away: the guest gets a new fighter without doing anything
  const oldPid = (await roster(b.f)).me; await a.f.evaluate(() => dropGuest([...NET.guests.values()][0], ' lost connection'));
  await until('the guest is back by itself', async () => { const g = await roster(b.f), h = await roster(a.f); return g.role === 'client' && g.me !== oldPid && h.humans.includes(g.me) && h.humans.length === 2; });
  // a guest leaves in the middle of the match through the real menu, and comes back
  await b.page.keyboard.press('Escape'); await until('pause', async () => (await screenOf(b.f)) === 'pause/client/false'); await press(b.page, 640, 382, false, b.f); assert.match(await screenOf(b.f), /^menu\/demo/);
  await until('bot returns', async () => { const q = await roster(a.f); return q.humans.length === 1 && q.bots === 2; });
  await press(b.page, ...BTN.online, false, b.f); await until('back in', async () => (await roster(a.f)).humans.length === 2 && (await roster(b.f)).role === 'client');
  await a.close(); await b.close();
});

await test('online, IMITATED rooms: the host leaves, drops, hides; retry after an error', async () => {
  const hub = new Hub(), ps = []; for (const n of ['A', 'B', 'C']) { const p = await seat(hub, n); ps.push(p); await press(p.page, ...BTN.online, false, p.f); await until('in', async () => /host|client/.test((await roster(p.f)).role)); }
  const [a, b, c] = ps; const people = n => until(n + ' people everywhere', async () => (await Promise.all(ps.filter(p => !p.gone).map(p => roster(p.f)))).every((r, i, all) => r.humans.length === n && /host|client/.test(r.role) && r.humans.includes(r.me) && all.filter(q => q.role === 'host').length === 1));
  await people(3); assert.equal((await roster(a.f)).bots, 0);
  await a.f.evaluate(() => { for (const p of G.players) p.stats.kos = 5 + p.i; }); await until('scores shared', async () => (await roster(c.f)).kos.every(k => k[1] >= 5 + k[0]));
  const before = await roster(b.f), cBefore = await roster(c.f);
  a.gone = true; await a.page.keyboard.press('Escape'); await sleep(200); await press(a.page, 640, 382, false, a.f);
  await people(2); const after = await roster(b.f); assert.equal(after.role, 'host'); assert.equal(after.map, before.map); assert.equal(after.me, before.me); assert.equal((await roster(c.f)).me, cBefore.me);
  assert.ok(after.kos.find(k => k[0] === before.me)[1] >= 5 + before.me, 'scores survive'); await until('bot fills in', async () => (await roster(c.f)).bots === 1);
  // the new host really runs the game
  const n = await b.f.evaluate(() => IUArenaTest.received()); await c.f.evaluate(() => IUArenaTest.send()); await until('action', async () => (await b.f.evaluate(() => IUArenaTest.received())) > n);
  // a short drop: the guest pauses its messages and comes back to the same fighter
  hub.drop(c.id); await until('paused', () => c.f.evaluate(() => NET.paused)); await sleep(1500); hub.back(c.id); await until('resumed', async () => !(await c.f.evaluate(() => NET.paused)) && (await roster(c.f)).role === 'client'); await people(2); assert.equal((await roster(c.f)).me, cBefore.me);
  // the host drops for good and returns as a guest
  hub.drop(b.id, true); await until('C hosts', async () => (await roster(c.f)).role === 'host'); hub.back(b.id); await until('B is a guest', async () => (await roster(b.f)).role === 'client'); await people(2);
  // a host in a hidden tab hands the arena over
  const hide = v => c.f.evaluate(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await hide(true); await until('B hosts', async () => (await roster(b.f)).role === 'host', 8000); await hide(false); await until('C is back', async () => (await roster(c.f)).role === 'client'); await people(2);
  // room error, then the button works again
  a.gone = false; hub.refuse = true; await press(a.page, ...BTN.online, false, a.f); await until('error shown', () => a.f.evaluate(() => /try again/.test(NET.status) && !netOnline())); hub.refuse = false; await press(a.page, 640, 487, false, a.f); await people(3);
  for (const p of ps) await p.close();
});

await test('online, IMITATED rooms: 8 seats, ninth player, message limits', async () => {
  const hub = new Hub(), a = await seat(hub, 'A'); await a.f.evaluate(() => IUArenaTest.join());
  const fake = i => { const id = 'fake' + i; const s = { snaps: 0 }; let n = 0; s.beat = setInterval(() => s.host && hub.call(id, 'sendTo', { id: s.host, data: { t: 'in', n: ++n, h: {}, e: {} } }), 500); /* a real guest reports its buttons all the time */ hub.add(id, (e, d) => { if (e === 'room') { s.host = d.host; hub.call(id, 'sendTo', { id: d.host, data: { t: 'join', v: 4, prof: { name: 'FAKE ' + i } } }); } else if (d && d.data && (d.data.t === 'snap' || d.data.t === 'part')) { s.snaps++; if (d.data.t === 'part') s.parts = true; } else if (d && d.data && d.data.t === 'ping') hub.call(id, 'sendTo', { id: s.host, data: { t: 'pong', at: d.data.at } }); }); hub.call(id, 'join', { mode: 'fight', limit: 8 }); return s; };
  const b = await seat(hub, 'B'); await b.f.evaluate(() => IUArenaTest.join()); const fs8 = [1, 2, 3, 4, 5, 6].map(fake); await until('8 people', async () => (await roster(a.f)).humans.length === 8); assert.equal((await roster(a.f)).bots, 0);
  const ninth = await seat(hub, 'I'); assert.equal(await ninth.f.evaluate(() => IUArenaTest.join()), 'host'); assert.equal(hub.rooms.length, 2); assert.equal((await roster(a.f)).humans.length, 8);
  // the fullest possible snapshot: everybody carries 5 items, monsters, many broken blocks
  await a.f.evaluate(() => { for (const p of G.players) { p.slots = p.slots.map(() => newInst(randomItem())); for (const n of ['slow', 'burn', 'poison', 'speed']) p.effects[n] = { t: 9, max: 9, acc: 0 }; } for (let i = 0; i < 150; i++) spawnMob('bat', 100 + i * 11, 100); for (let i = 0; i < world.tiles.length; i += 3) world.tiles[i] = i % 2; world.navVer++; NET.forceTiles = true; });
  await until('the split snapshot arrives whole', () => b.f.evaluate(() => G.mobs.length > 120)); const n0 = hub.stats.sent.get(a.id); await sleep(4000); const rate = (hub.stats.sent.get(a.id) - n0) / 4;
  console.log(`     host sends ${rate.toFixed(1)} messages/s; biggest: ${hub.stats.maxAll} characters to all, ${hub.stats.maxOne} to one`);
  assert.equal(hub.stats.tooBig, 0); assert.ok(hub.stats.maxAll <= 8192); assert.ok(rate < 22, 'rate ' + rate); assert.ok(fs8.every(s => s.snaps > 20)); assert.ok(fs8[0].parts, 'the big snapshot was split');
  fs8.forEach(s => clearInterval(s.beat)); await a.close(); await b.close(); await ninth.close();
});

await browser.close(); await full.close(); server.close();
const bad = results.filter(r => !r).length;
console.log(bad ? `${bad} of ${results.length} FAILED` : `all ${results.length} passed`);
process.exit(bad ? 1 : 0);
