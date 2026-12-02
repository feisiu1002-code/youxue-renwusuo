/* N1 WebAR precache. Intercepts only this sample's assets. */
const CACHE = "n1-ar-v1";

const PRECACHE = [
  "/routes/N1/ar",
  "/routes/N1/ar/cards",
  "/ar/n1/",
  "/ar/n1/cards",
  "/css/app.css",
  "/css/n1-ar.css",
  "/img/brand-mark.svg",
  "/n1-ar-sw.js",
  "/ar/n1/n1-ar.js",
  "/ar/n1/targets.mind",
  "/ar/n1/vendor/mindar-image-three.prod.js",
  "/ar/n1/vendor/controller-mGt1s8dJ.js",
  "/ar/n1/vendor/ui-fBadYuor.js",
  "/ar/n1/vendor/three/three.module.js",
  "/ar/n1/vendor/three/addons/renderers/CSS3DRenderer.js",
  "/ar/n1/targets/olympic-park.png",
  "/ar/n1/targets/qianmen-wangfujing.png",
  "/ar/n1/targets/juyongguan.png",
  "/ar/n1/targets/local-primary-school.png",
  "/ar/n1/targets/confucius-guozijian.png",
  "/ar/n1/targets/palace-museum.png",
  "/ar/n1/targets/zhoukoudian.png",
  "/ar/n1/targets/archaeology-museum.png",
  "/ar/n1/targets/natural-history.png",
  "/ar/n1/targets/botanical-garden.png",
];

function isArPath(pathname) {
  return (
    pathname.startsWith("/ar/n1/") ||
    pathname === "/n1-ar-sw.js" ||
    pathname === "/css/n1-ar.css" ||
    pathname === "/css/app.css" ||
    pathname === "/img/brand-mark.svg" ||
    pathname === "/routes/N1/ar" ||
    pathname === "/routes/N1/ar/" ||
    pathname === "/routes/N1/ar/cards" ||
    pathname === "/routes/N1/ar/cards/"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "reload" });
            if (res && res.ok) await cache.put(url, res);
          } catch (_err) {
            // Preload button will retry; do not fail the whole install.
          }
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "PRECACHE" && Array.isArray(data.urls)) {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(CACHE);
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
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(event.request);
        if (res && res.ok) {
          await cache.put(event.request, res.clone());
        }
        return res;
      } catch (err) {
        const hit =
          (await cache.match(event.request)) ||
          (await cache.match(url.pathname)) ||
          (await cache.match(url.pathname.replace(/\/$/, "") + "/")) ||
          (await cache.match(url.pathname.replace(/\/$/, "")));
        if (hit) return hit;
        throw err;
      }
    })()
  );
});
