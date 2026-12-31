/**
 * HSPC Corp. PWA Service Worker
 * - App Shell Precache for instant offline startup on mobile data / Wi-Fi
 * - Network-First with fast Cache Fallback for static assets (ensures HTTPS updates apply immediately)
 * - Network-First with cache fallback for /api/state
 */
const CACHE_NAME = "hspc-shell-20270101-010518";
const API_CACHE = "hspc-api-v1";
const VENDOR_CACHE = "hspc-vendor-v1";
const NET_TIMEOUT_MS = 6000;

const CORE_SHELL_URLS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./js/plan2027Master.js",
  "./js/planSeed.js",
  "./js/studySubnoteRenderer.js",
  "./js/studyData.js",
  "./js/studyRemedial.js",
  "./js/study.js",
  "./js/cloudSync.js",
  "./js/models.js",
  "./js/newsEngine.js",
  "./js/geminiLauncher.js",
  "./js/valuationEngine.js",
  "./js/intraday.js",
  "./js/templates.js",
  "./js/chart.js",
  "./js/stateStore.js",
  "./js/perfCharts.js",
  "./js/financeBoard.js",
  "./js/calendar.js",
  "./js/mandalaRules.js",
  "./js/gantt.js",
  "./js/planOverlays.js",
  "./js/plan.js",
  "./js/workoutData.js",
  "./js/workout.js",
  "./js/app.js",
  "./js/smokeTests.js"
];

const OPTIONAL_DATA_URLS = [
  "./js/weightSeed.js",
  "./js/constPastDb1.js",
  "./js/constPastDb2.js",
  "./js/meteorologyPastDb.js",
  "./js/subnotesConstPart1.js",
  "./js/subnotesConstPart2.js",
  "./js/subnotesConstPart3.js",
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
  "./data/teacherPastDb.json",
  "./data/level5Rubrics.json",
  "./data/rnd_bl02_teacher_exams.json",
  "./data/constLatest2026.json",
  "./data/sn_c_latest.json",
  "./data/level5_M2_ALL165.json",
  "./data/sn_c_trap_b1.json",
  "./data/sn_c_trap_b2.json",
  "./data/sn_c_trap_b3.json",
  "./data/sn_c_trap_b4.json",
  "./data/sn_c_trap_b5.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_SHELL_URLS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== API_CACHE && k !== VENDOR_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(
        OPTIONAL_DATA_URLS.map(async (u) => {
          const existing = await cache.match(u);
          if (!existing) await cache.add(u);
        })
      );
    })()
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

  // KaTeX CDN: Cache-First + 백그라운드 갱신 (오프라인 수식 렌더링 보장)
  if (url.hostname === "cdn.jsdelivr.net") {
    event.respondWith(
      caches.open(VENDOR_CACHE).then((cache) =>
        cache.match(req, { ignoreVary: true }).then((cached) => {
          const networkPromise = fetch(req)
            .then((res) => {
              if (res && (res.ok || res.type === "opaque")) {
                cache.put(req, res.clone()).catch(() => {});
              }
              return res;
            })
            .catch(() => cached);
          return cached || networkPromise;
        })
      )
    );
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

  // Same-origin static assets: Network-First (6s timeout) with instant Cache Fallback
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
        .catch(() => caches.match(req, { ignoreSearch: true }).then((cached) => cached || fetch(req)))
    );
  }
});
