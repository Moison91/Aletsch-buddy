// Verhoog VERSIE bij elke nieuwe upload: dan halen telefoons de nieuwe bestanden op.
const VERSIE = 'ak18-1', TEGELS = 'ak10-tegels', MAX = 3000;
const APP = ['./', 'style.css', 'core.js', 'drie.js', 'app.js', 'data/gebied.json', 'data/hoogte.bin', 'data/horizon.bin', 'data/toppen.json', 'data/land.jpg', 'data/land2.jpg', 'data/huizen.json',
  'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/barlow-latin-500-normal.woff2', 'vendor/barlow-latin-700-normal.woff2', 'vendor/barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(VERSIE).then(async c => {
  await c.addAll(APP.map(u => new Request(u, { cache: 'reload' })));
  await Promise.all(['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'data/relief.png'].map(u => c.add(u).catch(() => {}))); // mag missen
})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => { oud = k.some(x => /^ak\d+-/.test(x) && x !== VERSIE); return k; }).then(k => Promise.all(k.filter(x => /^ak\d+-/.test(x) && x !== VERSIE && x !== TEGELS).map(x => caches.delete(x)))).then(() => clients.claim()).then(async () => { // open pagina's van een oudere versie meteen verversen
  if (oud) for (const c of await clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})));
let n = 0, oud = false;
async function tile(req) {
  const c = await caches.open(TEGELS), hit = await c.match(req.url); if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) { c.put(req.url, r.clone()).catch(() => {}); if (++n % 100 === 0) c.keys().then(k => k.slice(0, Math.max(0, k.length - MAX)).forEach(x => c.delete(x))); }
  return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.host === 'wmts.geo.admin.ch' || u.host === 'tile.openstreetmap.org') return e.respondWith(tile(e.request));
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSIE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
