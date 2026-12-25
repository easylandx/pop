/* Popit service worker. Network first, so updates show at once; saved copy for offline use. */
const PREFIX = "popit:";            /* the origin is shared with other apps: only ever touch our own caches */
const CACHE = PREFIX + "v2";
const FILES = ["./","index.html","pop.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","favicon-32.png","favicon.ico","og.png"];
const LIBS = ["https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js","https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako.min.js","https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js","https://cdn.jsdelivr.net/npm/html2canvas-pro@2.6.6/dist/html2canvas-pro.min.js"];
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.allSettled(FILES.map(f => c.add(new Request(f, { cache: "reload" }))));
  await Promise.allSettled(LIBS.map(u => c.add(new Request(u, { mode: "no-cors" }))));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.origin === location.origin) {
    e.respondWith(fetch(r, { cache: "no-cache" }).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); }
      return res;
    }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || (r.mode === "navigate" ? caches.match("index.html") : Response.error())));
  } else if (LIBS.includes(r.url)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); return res; })));
  }
});
