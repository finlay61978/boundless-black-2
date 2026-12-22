// Keeps the app and the emulator on this device so it opens quickly. Game files are never handled here.
const V = "bb2-16", CORE = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || q.headers.has("range")) return;
  const put = r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(q, k)).catch(() => {}); } return r; };
  if (u.origin === location.origin) { if (u.pathname === "/health" || u.pathname === "/ws" || u.pathname.startsWith("/api/")) return; e.respondWith(fetch(q).then(put).catch(() => caches.match(q, { ignoreSearch: true }).then(r => r || (q.mode === "navigate" ? caches.match("./") : Response.error())))); }
  else if (u.href.startsWith("https://cdn.emulatorjs.org/4.2.3/") || u.hostname === "fonts.gstatic.com" || u.hostname === "fonts.googleapis.com") e.respondWith(caches.match(q).then(r => r || fetch(q).then(put)));
});
