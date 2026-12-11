// Met toute l'appli en cache pour qu'elle marche sans réseau à la salle.
const C = 'cm-v4';
const FILES = [
  './',
  'index.html',
  'app.css',
  'body.js',
  'data.js',
  'app.js',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'img/bbcurl-0.webp',
  'img/bbcurl-1.webp',
  'img/bench-0.webp',
  'img/bench-1.webp',
  'img/cablecrunch-0.webp',
  'img/cablecrunch-1.webp',
  'img/cablerow-0.webp',
  'img/cablerow-1.webp',
  'img/calf-0.webp',
  'img/calf-1.webp',
  'img/concentration-0.webp',
  'img/concentration-1.webp',
  'img/crossover-0.webp',
  'img/crossover-1.webp',
  'img/hammer-0.webp',
  'img/hammer-1.webp',
  'img/incline-0.webp',
  'img/incline-1.webp',
  'img/inclinecurl-0.webp',
  'img/inclinecurl-1.webp',
  'img/kickback-0.webp',
  'img/kickback-1.webp',
  'img/lat-0.webp',
  'img/lat-1.webp',
  'img/legcurl-0.webp',
  'img/legcurl-1.webp',
  'img/legraise-0.webp',
  'img/legraise-1.webp',
  'img/lext-0.webp',
  'img/lext-1.webp',
  'img/lunge-0.webp',
  'img/lunge-1.webp',
  'img/ohp-0.webp',
  'img/ohp-1.webp',
  'img/ohtri-0.webp',
  'img/ohtri-1.webp',
  'img/pecdeck-0.webp',
  'img/pecdeck-1.webp',
  'img/pulldown-0.webp',
  'img/pulldown-1.webp',
  'img/pullup-0.webp',
  'img/pullup-1.webp',
  'img/pushdown-0.webp',
  'img/pushdown-1.webp',
  'img/rdl-0.webp',
  'img/rdl-1.webp',
  'img/reardelt-0.webp',
  'img/reardelt-1.webp',
  'img/row-0.webp',
  'img/row-1.webp',
  'img/shrug-0.webp',
  'img/shrug-1.webp',
  'img/skull-0.webp',
  'img/skull-1.webp',
  'img/squat-0.webp',
  'img/squat-1.webp',
  'img/straightarm-0.webp',
  'img/straightarm-1.webp'
];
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
