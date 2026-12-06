/* KRAFTPILOT Fahrwetter – Service Worker: App installierbar + läuft auch ohne Netz */
const VERSION = "kp-v2.6";
const SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./manifest.webmanifest?v=24",
  "./icons/icon-192-v23.png", "./icons/icon-512-v23.png", "./icons/icon-maskable-512-v24.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // Wetterdaten immer live
  // Schneller Start: gespeicherte Version sofort zeigen, im Hintergrund aus dem Netz auffrischen.
  // Neue Versionen kommen über eine neue VERSION oben – die App lädt dann beim Startbild einmal neu.
  const startseite = e.request.mode === "navigate" && /\/(index\.html)?$/.test(url.pathname);
  const ziel = startseite ? "./index.html" : e.request;
  const netz = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(ziel, copy)); }
    return r;
  });
  e.respondWith(caches.match(ziel, { ignoreSearch: e.request.mode === "navigate" }).then(alt => alt || netz));
  e.waitUntil(netz.catch(() => {}));
});
