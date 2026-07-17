/* global self, caches, fetch, URL, Response */

const CACHE_PREFIX = "fluxivo-static-";
const STATIC_CACHE = `${CACHE_PREFIX}v1`;
const OFFLINE_URL = "/offline.html";

// A lista inicial contém somente o fallback e ativos públicos imutáveis da marca.
// Páginas, respostas autenticadas e dados do produto nunca são pré-armazenados.
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/brand/icons/pwa-192.png",
  "/brand/icons/pwa-512.png",
  "/brand/icons/pwa-maskable-192.png",
  "/brand/icons/pwa-maskable-512.png",
  "/brand/logos/fluxivo-symbol-primary.png",
];

const STATIC_DESTINATIONS = new Set(["font", "image", "script", "style"]);
const NETWORK_ONLY_PREFIXES = ["/api/", "/auth/", "/_next/data/", "/supabase/"];

function isNetworkOnlyPath(pathname) {
  return NETWORK_ONLY_PREFIXES.some(
    (prefix) =>
      pathname === prefix.slice(0, -1) || pathname.startsWith(prefix),
  );
}

function isCacheableStaticRequest(request, url) {
  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return false;
  }

  if (!STATIC_DESTINATIONS.has(request.destination)) {
    return false;
  }

  // A allowlist por caminho impede que endpoints, dados do App Router,
  // autenticação ou conteúdo personalizado entrem no cache por engano.
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/brand/")
  );
}

async function cacheFirstStatic(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cachedResponse = await cache.match(request);

  if (cachedResponse) {
    return cachedResponse;
  }

  const networkResponse = await fetch(request);

  if (networkResponse.ok && networkResponse.type === "basic") {
    await cache.put(request, networkResponse.clone());
  }

  return networkResponse;
}

async function networkWithOfflineFallback(request) {
  try {
    // Navegações continuam network-only. A resposta nunca é gravada no cache.
    return await fetch(request);
  } catch {
    const offlineResponse = await caches.match(OFFLINE_URL);
    return offlineResponse || Response.error();
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter(
              (cacheName) =>
                cacheName.startsWith(CACHE_PREFIX) && cacheName !== STATIC_CACHE,
            )
            .map((cacheName) => caches.delete(cacheName)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (
    url.origin !== self.location.origin ||
    isNetworkOnlyPath(url.pathname)
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkWithOfflineFallback(request));
    return;
  }

  if (isCacheableStaticRequest(request, url)) {
    event.respondWith(cacheFirstStatic(request));
  }
});
