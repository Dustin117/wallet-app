// Improvement #16: keeps the app's code and pictures on the phone, so a second open starts from the phone.
// Only files whose name never changes content are kept (app-<hash>.js, the .webp pictures, the .mp3 songs).
// The page itself (index.html) and everything else always come from the network, so a new version is
// picked up exactly as before. Videos are left alone (phones fetch them in pieces).
const CACHE = "ks-files-v1";
const KEEP = 60; // newest files kept; older app-*.js from past versions fall out
const KEPT = /\/(app-[\w-]+\.js|[\w-]+\.webp|[\w-]+\.mp3)$/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !KEPT.test(url.pathname)) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && res.status === 200) {
        e.waitUntil(
          cache.put(req, res.clone()).then(async () => {
            const keys = await cache.keys();
            for (const k of keys.slice(0, Math.max(0, keys.length - KEEP))) await cache.delete(k);
          }),
        );
      }
      return res;
    }),
  );
});
