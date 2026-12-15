const CACHE_NAME = "estampa-hn-v5";
const ASSETS_CORE = [
  "/",
  "/index.html",
  "/404.html",
  "/css/styles.css",
  "/js/utilidades.js",
  "/integrations/whatsapp.js",
  "/integrations/pagos.js",
  "/js/perfiles.js",
  "/js/precios.js",
  "/js/carrito.js",
  "/js/catalogo.js",
  "/js/admin.js",
  "/js/supabase.js",
  "/js/dominio-datos.js",
  "/js/vistas.js",
  "/js/app.js",
  "/manifest.webmanifest",
  "/assets/favicon.png",
  "/assets/icon-192.png",
  "/assets/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("/index.html")))
  );
});
