// El registro funciona sin conexión: se guarda entero al abrirlo la primera vez. Con conexión se pide siempre la versión nueva (4 segundos de espera como mucho).
const CAJA = 'arkham-registro', TODO = ['./', 'app.js', 'campanas.js', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', '../fuentes/Teutonic.ttf', '../fuentes/CrimsonPro-Regular.ttf', '../fuentes/CrimsonPro-Italic.ttf', '../fuentes/CrimsonPro-Bold.ttf', '../fuentes/SimbolosArkham.ttf',
  ...'mas1 0 menos1 menos2 menos3 menos4 menos5 menos6 menos7 menos8 craneo sectario tablilla primigenio fallo arcano bendicion maldicion escarcha sangre'.split(' ').map(n => `fichas/${n}.webp`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(TODO.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const clave = u.origin + u.pathname.replace(/index\.html$/, '');
  e.respondWith((async () => {
    const c = await caches.open(CAJA), guardado = await c.match(clave);
    const red = fetch(r).then(async x => { if (x.ok && x.status === 200) await c.put(clave, x.clone()); return x; }); e.waitUntil(red.catch(() => {}));
    if (!guardado) return red;
    if (/\.(ttf|png|webp)$/.test(clave)) return guardado;
    return Promise.race([red.then(x => x.ok ? x : guardado), new Promise(ok => setTimeout(ok, 4000, guardado))]).catch(() => guardado);
  })());
});
