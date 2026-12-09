// Met toute l'appli en cache pour qu'elle marche sans réseau à la salle.
const C = 'cm-v1';
const FILES = [
  './',
  'index.html',
  'app.css',
  'data.js',
  'app.js',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'fonts/bc-600.woff2',
  'fonts/bc-700.woff2',
  'img/ex/bench-0.webp',
  'img/ex/bench-1.webp',
  'img/ex/bulg-0.webp',
  'img/ex/bulg-1.webp',
  'img/ex/crow-0.webp',
  'img/ex/crow-1.webp',
  'img/ex/curl-0.webp',
  'img/ex/curl-1.webp',
  'img/ex/dbrow-0.webp',
  'img/ex/dbrow-1.webp',
  'img/ex/face-0.webp',
  'img/ex/face-1.webp',
  'img/ex/goblet-0.webp',
  'img/ex/goblet-1.webp',
  'img/ex/hammer-0.webp',
  'img/ex/hammer-1.webp',
  'img/ex/hipt-0.webp',
  'img/ex/hipt-1.webp',
  'img/ex/incline-0.webp',
  'img/ex/incline-1.webp',
  'img/ex/lat-0.webp',
  'img/ex/lat-1.webp',
  'img/ex/lcurl-0.webp',
  'img/ex/lcurl-1.webp',
  'img/ex/lext-0.webp',
  'img/ex/lext-1.webp',
  'img/ex/neutral-0.webp',
  'img/ex/neutral-1.webp',
  'img/ex/ohp-0.webp',
  'img/ex/ohp-1.webp',
  'img/ex/pulld-0.webp',
  'img/ex/pulld-1.webp',
  'img/ex/pullup-0.webp',
  'img/ex/pullup-1.webp',
  'img/ex/rdl-0.webp',
  'img/ex/rdl-1.webp',
  'img/ex/scalf-0.webp',
  'img/ex/scalf-1.webp',
  'img/ex/stcalf-0.webp',
  'img/ex/stcalf-1.webp',
  'img/ex/tri-0.webp',
  'img/ex/tri-1.webp'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Version en cache tout de suite, mise à jour discrète en arrière-plan.
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
