/* MEU CONTROLE — service worker simples
   Guarda em cache só os arquivos básicos do app (página, manifesto e ícones),
   pra abrir rápido e funcionar offline. Os dados do usuário ficam em
   localStorage e NÃO passam por aqui — o service worker não lê nem altera
   nenhum lançamento. */
var CACHE_NAME = 'meu-controle-v1';
var CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(CORE_ASSETS); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { /* se algo falhar, o app segue sem cache */ })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  var url;
  try { url = new URL(event.request.url); } catch (e) { return; }

  // Recursos de fora (ex.: a foto de fundo) vão direto pra rede, sem interferir.
  if (url.origin !== self.location.origin) return;

  // Cache primeiro; se não tiver no cache, busca na rede e guarda uma cópia.
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return response;
      }).catch(function () {
        // Offline e sem cache: numa navegação, devolve a página principal.
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
