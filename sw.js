// Offline support for the installed app.
// Game files are served from the cache instantly and refreshed in the background,
// so a new version shows up the next time the app is opened.
const CACHE = 'randomizer-fight-v15';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'js/core.js', 'js/icons.js', 'js/icons-new.js', 'js/icons-more.js', 'js/icons-mythic.js', 'js/icons-extra.js', 'js/icons-arsenal.js', 'js/icons-wild.js', 'js/world.js', 'js/player.js',
  'js/items.js', 'js/items-new.js', 'js/items-more.js', 'js/items-mythic.js', 'js/items-extra.js', 'js/items-arsenal.js', 'js/items-wild.js', 'js/bot.js', 'js/net.js', 'js/net-mqtt.js', 'js/game.js', 'js/events.js', 'js/custom.js', 'js/touch.js', 'js/app.js', 'js/mqtt.min.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !font) return; // online play (PeerJS) always goes to the network
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: sameOrigin });
    const fresh = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(fresh); return hit; }
    const res = await fresh;
    return res || new Response('Offline', { status: 503 });
  }));
});
