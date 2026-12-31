/* Service worker de la app de Revisión de camionetas (solo carpeta /camionetas/).
 * - La página: red primero (así siempre llega la versión nueva); sin señal, abre la copia guardada.
 * - Datos y fotos (Google) nunca se guardan: siempre van directo.
 * - Solo borra sus propias cachés (prefijo camionetasR-). */
const CACHE = 'camionetasR-v1';   // app real (Consultor-de-Precios/camionetas); prefijo distinto al de pruebas para no borrarse entre sí
const SHELL = ['./', './favicon.png', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(p => fetch(new Request(p, {cache: 'reload'})).then(r => r.ok && c.put(p, r)).catch(() => {}))))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('camionetasR-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;            // Google, fuentes, CDN: directo
  if (u.search.indexOf('__ver=') !== -1) return;            // revisión de versión: directo
  if (req.mode === 'navigate' || u.pathname.endsWith('/camionetas/') || u.pathname.endsWith('/camionetas/index.html')) {
    e.respondWith(fetch(req, {cache: 'no-store'}).then(r => { if (r.ok) caches.open(CACHE).then(c => c.put('./', r.clone())); return r; })
      .catch(() => caches.match('./')));
    return;
  }
  e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => { if (r.ok) { const cl = r.clone(); caches.open(CACHE).then(ca => ca.put(req, cl)); } return r; })));
});
// Al tocar el aviso de una revisión nueva, se abre/enfoca la app.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(l => {
    for (const c of l) if (c.url.indexOf('/camionetas/') !== -1 && 'focus' in c) return c.focus();
    return self.clients.openWindow('./#semaforo');
  }));
});
