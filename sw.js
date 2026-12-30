var CACHE_NAME = 'ditty-v28';
var URLS_TO_CACHE = [
  '/ditty-app/',
  '/ditty-app/index.html',
  '/ditty-app/manifest.json',
  '/ditty-app/foods-v1.json',
  '/ditty-app/icon-192.png',
  '/ditty-app/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Special+Elite&family=Bebas+Neue&family=Courier+Prime:wght@400;700&display=swap'
];

self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(URLS_TO_CACHE);
    }).catch(function(err) {
      console.log('Cache install error:', err);
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(name) {
          // Only this app's own old caches: the Vitals app shares this site
          if (name.indexOf('ditty-') === 0 && name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  var url = event.request.url;

  if (url.indexOf('.html') !== -1 || url.endsWith('/ditty-app/') || url.endsWith('/ditty-app')) {
    event.respondWith(
      fetch(event.request).then(function(networkResponse) {
        var clone = networkResponse.clone();
        caches.open(CACHE_NAME).then(function(cache) { cache.put(event.request, clone); });
        return networkResponse;
      }).catch(function() {
        return caches.match(event.request);
      })
    );
    return;
  }

  if (url.indexOf('openai.com') !== -1 ||
      url.indexOf('jsonbin.io') !== -1 ||
      url.indexOf('workers.dev') !== -1 ||
      url.indexOf('openfoodfacts.org') !== -1) {
    event.respondWith(
      fetch(event.request).catch(function() {
        return new Response('{"error":"offline"}', {headers: {'Content-Type': 'application/json'}});
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function(response) {
      if (response) return response;
      return fetch(event.request).then(function(networkResponse) {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type === 'opaque') {
          return networkResponse;
        }
        var responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      }).catch(function() {
        return caches.match('/ditty-app/index.html');
      });
    })
  );
});
