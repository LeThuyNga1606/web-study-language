/*
 * Service worker (PWA — plan.md F20): mở được các trang đã xem khi mất mạng.
 * - File tĩnh của Next (/_next/static): lấy từ bộ nhớ đệm trước (không đổi theo phiên bản build).
 * - Trang & dữ liệu trang (RSC): lấy từ mạng trước, mất mạng thì dùng bản đã lưu.
 * - Dữ liệu học nằm trong localStorage nên vẫn dùng được khi offline.
 */
const VERSION = "v1";
const STATIC_CACHE = `wsl-static-${VERSION}`;
const PAGE_CACHE = `wsl-pages-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGE_CACHE).then((c) => c.add("/")).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("wsl-") && ![STATIC_CACHE, PAGE_CACHE].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) (await caches.open(STATIC_CACHE)).put(request, res.clone());
  return res;
}

async function networkFirst(request) {
  try {
    const res = await fetch(request);
    if (res.ok) (await caches.open(PAGE_CACHE)).put(request, res.clone());
    return res;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      const home = await caches.match("/");
      if (home) return home;
    }
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase, phông chữ Google… đi thẳng mạng

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icon-") || url.pathname === "/apple-icon") {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate" || request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(networkFirst(request));
  }
});
