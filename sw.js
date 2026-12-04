/* Stempel Service Worker: hält die App offline bereit. Daten bleiben im Gerät (localStorage). */
const CACHE = 'stempel-af22513c8d';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Netz zuerst (für Updates), ohne Empfang nach 2 s die gespeicherte Version
  e.respondWith((async () => {
    const net = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); } return r; });
    const cached = await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await caches.match('./index.html') : undefined);
    if (!cached) return net;
    const slow = new Promise(res => setTimeout(() => res(cached), 2000));
    try { return await Promise.race([net, slow]); } catch (err) { return cached; }
  })());
});
