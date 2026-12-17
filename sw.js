// Immer zuerst vom Netz laden (neue Versionen sofort sichtbar), ohne Netz die gespeicherte Kopie nehmen
const CACHE = 'zuhause-v1';
const DATEIEN = ['./', 'index.html', 'config.js', 'api.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // Server-Aufrufe nie zwischenspeichern
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    const kopie = res.clone();
    caches.open(CACHE).then(c => c.put(r, kopie));
    return res;
  }).catch(() => caches.match(r)));
});
