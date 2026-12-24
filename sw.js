/* Erst das Netz, damit neue Versionen sofort ankommen, ohne Netz aus dem Speicher. */
const C = 'splitterkrone-13';
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(C), h = await (await fetch('./', { cache: 'no-cache' })).text();
  const files = [...h.matchAll(/(?:src|href)="([^":]+)"/g)].map((m) => m[1]);
  await c.addAll(['./', ...new Set(files), 'icons/icon-512.png']); self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('splitterkrone-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\.mp4$/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), key = e.request.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname) ? './' : e.request;
    try { const r = await fetch(e.request.url, { cache: 'no-cache' }); if (r.ok) c.put(key, r.clone()); return r; } catch (x) { return (await c.match(key, { ignoreSearch: true })) || Response.error(); }
  })());
});
