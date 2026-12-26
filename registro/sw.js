// El registro está ahora en su propio repositorio. Esto solo borra lo que guardaba la versión de aquí y deja la página que lleva a la nueva, también sin conexión.
const CAJA = 'arkham-registro', TODO = ['./', 'icono-192.png'], AQUI = new URL('./', self.location).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(TODO.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(CAJA), quedan = TODO.map(u => new URL(u, AQUI).href), fuentes = new URL('../fuentes/', AQUI).href;
  for (const r of await c.keys()) if ((r.url.startsWith(AQUI) || r.url.startsWith(fuentes)) && !quedan.includes(r.url)) await c.delete(r);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(AQUI)) return;
  e.respondWith(fetch(e.request).catch(async () => await (await caches.open(CAJA)).match(u.origin + u.pathname.replace(/index\.html$/, '')) || Response.error()));
});
