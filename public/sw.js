/* Wishwreath service worker.
 *
 * It does exactly two things:
 *   1. If you are offline and open a page, it shows a friendly "You're offline" page.
 *   2. It keeps the app's own build files and icons so they load quickly.
 *
 * It NEVER stores pages, lists, accounts or any other data from the app. Every page is always
 * fetched fresh from the network, so nothing private can be left behind on a shared phone.
 */
const CACHE = "wishwreath-static-v1";
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("wishwreath-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages: always from the network. Only if that completely fails do we show the offline page.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // The app's own static files (scripts, styles, fonts) and icons. Safe to keep: same for everyone.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/pwa/")
  ) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      }),
    );
  }
  // Everything else (data requests, server actions, the data download) is left alone.
});
