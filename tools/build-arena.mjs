// Builds arena/ (the IU Arena package) from the website's own files.
//   node tools/build-arena.mjs          write arena/
//   node tools/build-arena.mjs --check  only verify that arena/ matches the sources
// Game code is copied byte for byte. Only the packaging differs:
//   fonts are local, the website link (net-mqtt.js) is replaced by IU rooms (net-iu.js),
//   and the installable-app parts (manifest, icons, app.js, service worker) stay on the website.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f));
const text = f => read(f).toString('utf8').replace(/\r\n/g, '\n');
const fail = msg => { console.error('build-arena: ' + msg); process.exit(1); };

let html = text('index.html');
const swap = (from, to) => { const n = html.split(from).length - 1; if (n !== 1) fail(`index.html changed: expected 1 "${from}", found ${n}`); html = html.replace(from, () => to); };
for (const re of [/^<link rel="(?:manifest|icon|apple-touch-icon|preconnect)".*\n/gm, /^<meta name="(?:mobile-web-app|apple-mobile-web-app)-.*\n/gm]) {
  if (!re.test(html)) fail('index.html changed: nothing matches ' + re);
  html = html.replace(re, '');
}
const font = html.match(/^<link href="https:\/\/fonts\.googleapis\.com\/.*$/m);
if (!font || !/family=Lilita\+One&/.test(font[0]) || font[0].split('family=').length !== 2) fail('index.html uses a font that fonts/ does not have');
swap(font[0], '<link rel="stylesheet" href="fonts/fonts.css">');
swap('<script src="js/net-mqtt.js"></script>', '<script src="js/net-iu.js"></script>');
swap('<script src="js/app.js"></script>', '<script src="js/iu.js"></script>');

const out = new Map([['index.html', Buffer.from(html)]]);
for (const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)) out.set(m[1], Buffer.from(text(m[1])));
for (const f of fs.readdirSync(path.join(root, 'fonts'))) out.set('fonts/' + f, /\.woff2$/.test(f) ? read('fonts/' + f) : Buffer.from(text('fonts/' + f)));

// what IU Arena does not accept
const banned = /https?:\/\/|wss?:\/\/|WebSocket|RTCPeerConnection|XMLHttpRequest|\bfetch\s*\(|\beval\s*\(|new Function|serviceWorker|\bimport\s*\(|<iframe|<form|window\.open|\b(?:prompt|alert|confirm)\s*\(/;
let size = 0;
for (const [f, buf] of out) {
  size += buf.length;
  if (!/^[a-z0-9./-]+$/i.test(f)) fail('bad file name ' + f);
  if (/\.(js|css|html)$/.test(f)) { const hit = buf.toString('utf8').match(banned); if (hit) fail(`${f} contains "${hit[0]}"`); }
}
if (out.size > 96 || size * 1.4 > 16 * 1024 * 1024) fail(`too big: ${out.size} files, ${size} bytes`);

const dir = path.join(root, 'arena');
const have = fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).map(d => path.relative(dir, path.join(d.parentPath, d.name)).replace(/\\/g, '/')) : [];
if (process.argv.includes('--check')) {
  const same = f => { const b = fs.readFileSync(path.join(dir, f)); return /\.woff2$/.test(f) ? b.equals(out.get(f)) : b.toString('utf8').replace(/\r\n/g, '\n') === out.get(f).toString('utf8'); };
  const bad = [...out.keys()].filter(f => !have.includes(f) || !same(f)).concat(have.filter(f => !out.has(f)));
  if (bad.length) fail('arena/ is out of date, run "npm run build": ' + bad.join(', '));
} else {
  for (const f of have) if (!out.has(f)) fs.rmSync(path.join(dir, f));
  for (const [f, buf] of out) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), buf); }
}
console.log(`arena/ ok: ${out.size} files, ${Math.round(size / 1024)} KB`);
