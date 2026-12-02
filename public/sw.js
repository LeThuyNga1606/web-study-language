/*
 * Service worker (PWA — plan.md F20): học được khi mất mạng.
 * - /_next/static, icon, audio: lấy từ bộ nhớ đệm trước (audio có hỗ trợ Range để tua được).
 * - Trang: mạng trước (tối đa 4 giây), chậm/mất mạng thì dùng bản đã lưu — nên vào chỗ sóng yếu vẫn mở nhanh.
 * - "Gói offline" (nút trong Cài đặt) ghi sẵn trang + audio vào cùng các bộ nhớ đệm này.
 * - Dữ liệu học nằm trong localStorage / IndexedDB nên vẫn dùng được khi offline.
 * Tên bộ nhớ đệm phải khớp src/lib/offline/pack.ts.
 */
const VERSION = "v2";
const STATIC_CACHE = `wsl-static-${VERSION}`;
const PAGE_CACHE = `wsl-pages-${VERSION}`;
const AUDIO_CACHE = `wsl-audio-${VERSION}`;
const KEEP = [STATIC_CACHE, PAGE_CACHE, AUDIO_CACHE];
const NAV_TIMEOUT_MS = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGE_CACHE).then((c) => c.add("/")).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("wsl-") && !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const match = (request, cacheName) => caches.open(cacheName).then((c) => c.match(request, { ignoreVary: true }));

async function cacheFirst(request, cacheName) {
  const cached = await match(request, cacheName);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok && res.status === 200) (await caches.open(cacheName)).put(request, res.clone());
  return res;
}

/** Audio: trả đúng đoạn byte khi trình duyệt xin Range (cần để tua / phát từ bộ nhớ đệm). */
async function audio(request) {
  const cached = await match(new Request(request.url), AUDIO_CACHE);
  const range = request.headers.get("range");
  if (!cached) return fetch(request); // chưa tải gói offline → đi thẳng mạng (không lưu bản 206)
  if (!range) return cached;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const buf = await cached.arrayBuffer();
  const size = buf.byteLength;
  let start = m && m[1] ? Number(m[1]) : 0;
  let end = m && m[2] ? Number(m[2]) : size - 1;
  if (m && !m[1] && m[2]) {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  }
  if (start >= size || end < start) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

async function networkFirst(request) {
  const cacheFallback = async () => {
    const cached = await match(request, PAGE_CACHE);
    if (cached) return cached;
    if (request.mode === "navigate") return match("/", PAGE_CACHE);
    return undefined;
  };
  try {
    const res = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NAV_TIMEOUT_MS)),
    ]);
    if (res.ok) (await caches.open(PAGE_CACHE)).put(request, res.clone());
    return res;
  } catch (err) {
    const fallback = await cacheFallback();
    if (fallback) return fallback;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase, phông chữ Google… đi thẳng mạng
  if (url.pathname.startsWith("/api/")) return; // AI chấm bài: luôn cần mạng

  if (url.pathname.startsWith("/audio/")) {
    event.respondWith(audio(request));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icon-") || url.pathname === "/apple-icon") {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  } else if (request.mode === "navigate" || request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(networkFirst(request));
  }
});
