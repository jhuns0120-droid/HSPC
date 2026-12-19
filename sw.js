/**
 * HSPC Corp. PWA Service Worker
 * - App Shell Precache for instant offline startup on mobile data / Wi-Fi
 * - Network-First with fast Cache Fallback for static assets (ensures HTTPS updates apply immediately)
 * - Network-First with cache fallback for /api/state
 */
const CACHE_NAME = "hspc-shell-20261219-105213";
const API_CACHE = "hspc-api-v1";
const NET_TIMEOUT_MS = 3000;

const APP_SHELL_URLS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./js/weightSeed.js",
  "./js/plan2027Master.js",
  "./js/planSeed.js",
  "./js/constPastDb1.js",
  "./js/constPastDb2.js",
  "./js/meteorologyPastDb.js",
  "./js/studySubnoteRenderer.js",
  "./js/subnotesConstW51.js",
  "./js/subnotesConstW52.js",
  "./js/subnotesConst.js",
  "./js/subnotesDynCh1.js",
  "./js/subnotesDynCh2.js",
  "./js/subnotesDynCh3.js",
  "./js/subnotesDynCh4.js",
  "./js/subnotesDynCh5.js",
  "./js/subnotesDynExams.js",
  "./js/subnotesFcstCh1.js",
  "./js/subnotesFcstCh2.js",
  "./js/subnotesFcstCh3.js",
  "./js/subnotesFcstCh4.js",
  "./js/subnotesFcstCh5.js",
  "./js/subnotesFcstExams.js",
  "./js/subnotesPhysCh1.js",
  "./js/subnotesPhysCh2.js",
  "./js/subnotesPhysCh3.js",
  "./js/subnotesPhysCh4.js",
  "./js/subnotesPhysExams.js",
  "./js/subnotesMet.js",
  "./js/studyData.js",
  "./js/studyRemedial.js",
  "./js/study.js",
  "./js/cloudSync.js",
  "./js/models.js",
  "./js/valuationEngine.js",
  "./js/intraday.js",
  "./js/templates.js",
  "./js/chart.js",
  "./js/perfCharts.js",
  "./js/calendar.js",
  "./js/plan.js",
  "./js/workoutData.js",
  "./js/workout.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== API_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("SW_NET_TIMEOUT")), ms);
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // 외부 클라우드 API (GitHub Gist) 요청은 캐시하지 않고 네트워크 직통
  if (url.hostname === "api.github.com" || url.hostname === "gist.githubusercontent.com") {
    return;
  }

  // /api/state: Network-First, fallback to cached JSON when offline
  if (url.pathname === "/api/state") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(API_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || new Response("{}", { headers: { "Content-Type": "application/json" } })))
    );
    return;
  }

  // Same-origin static assets: Network-First (3s timeout) with instant Cache Fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetchWithTimeout(req, NET_TIMEOUT_MS)
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || fetch(req)))
    );
  }
});
