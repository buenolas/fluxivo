const cleanupScript = `
(function () {
  var reloadKey = "fluxivo:legacy-pwa-cleanup";
  var hasController =
    "serviceWorker" in navigator && Boolean(navigator.serviceWorker.controller);

  var unregisterWorkers =
    "serviceWorker" in navigator
      ? navigator.serviceWorker.getRegistrations().then(function (registrations) {
          return Promise.all(
            registrations
              .filter(function (registration) {
                return registration.scope.indexOf(window.location.origin + "/") === 0;
              })
              .map(function (registration) {
                return registration.unregister();
              }),
          );
        })
      : Promise.resolve([]);

  var removeCaches =
    "caches" in window
      ? caches.keys().then(function (cacheNames) {
          return Promise.all(
            cacheNames
              .filter(function (cacheName) {
                return cacheName.indexOf("fluxivo-static-") === 0;
              })
              .map(function (cacheName) {
                return caches.delete(cacheName);
              }),
          );
        })
      : Promise.resolve([]);

  Promise.all([unregisterWorkers, removeCaches]).then(function () {
    if (hasController && sessionStorage.getItem(reloadKey) !== "done") {
      sessionStorage.setItem(reloadKey, "done");
      window.location.reload();
      return;
    }

    if (!hasController) {
      sessionStorage.removeItem(reloadKey);
    }
  });
})();
`;

export function LegacyPwaCleanup() {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: cleanupScript }}
      id="fluxivo-legacy-pwa-cleanup"
    />
  );
}
