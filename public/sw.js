/* global self, caches */

// Worker de transição: remove instalações PWA antigas e deixa o Fluxivo
// exclusivamente web. Pode ser removido quando não houver mais clientes legados.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.registration.unregister(),
      caches
        .keys()
        .then((cacheNames) =>
          Promise.all(
            cacheNames
              .filter((cacheName) => cacheName.startsWith("fluxivo-static-"))
              .map((cacheName) => caches.delete(cacheName)),
          ),
        ),
    ]),
  );
});
