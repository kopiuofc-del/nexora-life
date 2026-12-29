/* Service worker do NEXORA LIFE: guarda o app para funcionar sem internet. */

const CACHE = 'nexora-life-v1';

const ARQUIVOS = [
  './',
  './index.html',
  './css/style.css',
  './js/store.js',
  './js/game.js',
  './js/app.js',
  './js/engine/complexity.js',
  './js/engine/scheduler.js',
  './js/engine/planner.js',
  './assets/img/brand/favicon.svg',
  './assets/img/brand/mark.svg',
  './manifest.webmanifest'
];

self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ARQUIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys()
      .then(function (chaves) {
        return Promise.all(chaves.map(function (k) {
          return k === CACHE ? null : caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

// Rede primeiro, cache como reserva: atualiza quando tem internet, funciona quando nao tem.
self.addEventListener('fetch', function (evento) {
  if (evento.request.method !== 'GET') return;

  evento.respondWith(
    fetch(evento.request)
      .then(function (resposta) {
        const copia = resposta.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(evento.request, copia);
        });
        return resposta;
      })
      .catch(function () {
        return caches.match(evento.request).then(function (salvo) {
          return salvo || caches.match('./index.html');
        });
      })
  );
});
