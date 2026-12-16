/* Pop service worker. Bump VERSION if you change icons or other cached files. */
const VERSION = "pop-v7";
const LOCAL = ["./", "pop.webmanifest", "favicon.svg", "favicon-32.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CDN = [
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"
];
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(LOCAL.map(u => new Request(u, { cache: "reload" })));
  await Promise.allSettled(CDN.map(async u => c.put(u, await fetch(u, { mode: "no-cors" }))));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  /* only touch Pop's caches: other apps share easylandx.github.io */
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith("pop-") && k !== VERSION).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (req.mode === "navigate") { /* network first, so your updates show up right away */
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try { const r = await fetch(req); if (r.ok && url.pathname.match(/\/pop\/(index\.html)?$/)) c.put("./", r.clone()); return r; }
      catch { return (await c.match("./")) || Response.error(); }
    })());
    return;
  }
  const mine = CDN.includes(url.href) || LOCAL.some(u => u !== "./" && new URL(u, self.registration.scope).href === url.href);
  if (!mine) return; /* publishing, tokens and photo search always go to the network */
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(req.url);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok || r.type === "opaque") c.put(req.url, r.clone());
    return r;
  })());
});
