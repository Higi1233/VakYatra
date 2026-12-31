const CACHE_NAME = "vakyatra-v29";
const DECK_CACHE = "vakyatra-decks-v6";
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/vakyatra_unified_overlays.js",
  "/vakyatra_peak_suite.js",
  "/vakyatra_verbavia_suite.js",
  "/vakyatra_parity_suite.js",
  "/vakyatra_recall_suite.js",
  "/vakyatra_cloze_traps.js",
  "/vakyatra_lazy_loader.js",
  "/vakyatra_active_drills.js",
  "/vakyatra_leech_clinic.js",
  "/vakyatra_units_confusables.js",
  "/vakyatra_graded_readers.js",
  "/vakyatra_shadowing_coach.js",
  "/vakyatra_exam_coach.js",
  "/vakyatra_minor_parity.js",
  "/vakyatra_analytics_pro.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("vakyatra-") && k !== CACHE_NAME && k !== DECK_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Dedicated offline deck cache for /data/*.json (stale-while-revalidate)
  if (url.pathname.startsWith("/data/") && url.pathname.endsWith(".json")) {
    event.respondWith(
      caches.open(DECK_CACHE).then((cache) =>
        cache.match(req, { ignoreSearch: true }).then((cached) => {
          const net = fetch(req).then((res) => {
            if (res && res.status === 200) {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          }).catch(() => cached);
          return cached || net;
        })
      )
    );
    return;
  }

  // Network-first for HTML & JS so deploys propagate immediately, with offline search-agnostic fallback
  const isFreshAppFile =
    req.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".js");

  if (isFreshAppFile) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("/index.html"))
        )
    );
    return;
  }

  // Stale-while-revalidate for icons/manifests/assets
  event.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});