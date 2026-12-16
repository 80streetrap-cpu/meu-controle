/* MEU CONTROLE — service worker
   Estratégia network-first pros arquivos do próprio app: tenta a rede
   primeiro (sem cache do navegador), pra pegar sempre a versão mais nova;
   o cache só entra offline. Os dados do usuário ficam em localStorage e
   NÃO passam por aqui — o service worker não lê nem altera nenhum
   lançamento. */
var CACHE_NAME = 'meu-controle-v5';
var CORE_ASSETS = [
  './',
  './index.html',
  './header-marca.jpg',
  './icon-bag.png',
  './icon-coins.png',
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

  // Rede primeiro (no-cache): pega a versão mais nova e atualiza o cache.
  // Sem rede, cai pro cache guardado.
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' }).then(function (response) {
      if (response && response.ok) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, copy);
        });
      }
      return response;
    }).catch(function () {
      return caches.match(event.request).then(function (cached) {
        if (cached) return cached;
        // Offline e sem cache: numa navegação, devolve a página principal.
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
