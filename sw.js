// Mi Plan de Ahorro: permite abrir la página sin internet.
// Cambia el número de VERSION cuando quieras forzar que se renueve todo lo guardado.
var VERSION = 'plan-ahorro-v1';
var BASICOS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      // uno por uno: si falta alguno, los demás igual se guardan
      return Promise.all(BASICOS.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(claves.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  // La página: primero internet (así siempre ves la versión nueva); si no hay, la guardada
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        var copia = r.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copia); });
        return r;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true })
          .then(function (r) { return r || caches.match('index.html'); })
          .then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }

  // Estilos, íconos, gráficos y letras: usa lo guardado y lo renueva por detrás
  e.respondWith(
    caches.match(req).then(function (guardado) {
      var red = fetch(req).then(function (r) {
        if (r && (r.ok || r.type === 'opaque')) {
          var copia = r.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copia); });
        }
        return r;
      }).catch(function () { return guardado; });
      return guardado || red;
    })
  );
});
