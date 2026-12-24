/* Shared WebAR precache for 同根同心 route samples. */
const CACHE_DEFAULT = "ar-shared-v1";

function isArPath(pathname) {
  if (pathname.startsWith("/ar/")) return true;
  if (pathname === "/ar-sw.js" || pathname === "/n1-ar-sw.js") return true;
  if (pathname === "/css/n1-ar.css" || pathname === "/css/app.css") return true;
  if (pathname === "/img/brand-mark.svg") return true;
  if (/^\/series\/tonggen-xintong\/routes\/[A-Za-z0-9]+\/ar(\/cards)?\/?$/.test(pathname)) return true;
  if (/^\/routes\/[A-Za-z0-9]+\/ar(\/cards)?\/?$/.test(pathname)) return true;
  return false;
}

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "PRECACHE" && Array.isArray(data.urls)) {
    const cacheName = data.cacheName || CACHE_DEFAULT;
    event.waitUntil(
      (async () => {
        const cache = await caches.open(cacheName);
        await Promise.all(
          data.urls.map(async (url) => {
            try {
              const res = await fetch(url, { cache: "reload" });
              if (res && res.ok) await cache.put(url, res);
            } catch (_err) {}
          })
        );
        if (event.source) event.source.postMessage({ type: "PRECACHE_DONE" });
      })()
    );
  }
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (!isArPath(url.pathname)) return;

  event.respondWith(
    (async () => {
      const cacheNames = await caches.keys();
      const arCaches = cacheNames.filter((name) => name.startsWith("ar-"));
      try {
        const res = await fetch(event.request);
        if (res && res.ok && arCaches[0]) {
          const cache = await caches.open(arCaches[0]);
          await cache.put(event.request, res.clone());
        }
        return res;
      } catch (err) {
        for (const name of arCaches) {
          const cache = await caches.open(name);
          const hit =
            (await cache.match(event.request)) ||
            (await cache.match(url.pathname)) ||
            (await cache.match(url.pathname.replace(/\/$/, "") + "/")) ||
            (await cache.match(url.pathname.replace(/\/$/, "")));
          if (hit) return hit;
        }
        throw err;
      }
    })()
  );
});
