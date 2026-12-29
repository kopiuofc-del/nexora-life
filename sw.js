/* Service worker do NEXORA LIFE: guarda o app para funcionar sem internet. */

const CACHE = 'nexora-life-v4';

const ARQUIVOS = [
  './',
  './index.html',
  './css/style.css',
  './css/conta.css',
  './css/metas.css',
  './js/store.js',
  './js/sync.js',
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
  const pedido = evento.request;

  if (pedido.method !== 'GET') return;

  const url = new URL(pedido.url);

  // Outra origem: deixa passar sem interferir.
  if (url.origin !== self.location.origin) return;

  // API: sempre rede, nunca cache. Estado desatualizado aqui seria pior que erro.
  if (url.pathname.indexOf('/api/') === 0) return;

  evento.respondWith(
    fetch(pedido)
      .then(function (resposta) {
        if (resposta && resposta.status === 200) {
          const copia = resposta.clone();
          caches.open(CACHE).then(function (cache) { cache.put(pedido, copia); });
        }
        return resposta;
      })
      .catch(function () {
        return caches.match(pedido).then(function (salvo) {
          if (salvo) return salvo;

          // So uma navegacao aceita o index.html como resposta.
          // CSS e JS pedindo HTML quebraria a pagina.
          if (pedido.mode === 'navigate') return caches.match('./index.html');

          return new Response('', {
            status: 504,
            statusText: 'Offline'
          });
        });
      })
  );
});
