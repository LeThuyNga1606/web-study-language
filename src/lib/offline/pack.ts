/**
 * Gói offline (plan.md F20): tải sẵn trang + audio của một khóa vào bộ nhớ đệm của trình duyệt.
 * Tên bộ nhớ đệm phải khớp public/sw.js — service worker sẽ phục vụ từ đó khi mất mạng.
 * Chạy ở trình duyệt, ghi thẳng vào Cache Storage (không phụ thuộc service worker đã kích hoạt hay chưa).
 */
export const PAGE_CACHE = "wsl-pages-v2";
export const STATIC_CACHE = "wsl-static-v2";
export const AUDIO_CACHE = "wsl-audio-v2";

export type Pack = { pages: string[]; audio: string[] };
export type PackProgress = { done: number; total: number; label: string };
export type PackStatus = { pagesCached: number; pagesTotal: number; audioCached: number; audioTotal: number };

export const offlineSupported = () => typeof caches !== "undefined";

const STATIC_RE = /\/_next\/static\/[^"'\\\s<>()]+/g;

function staticUrls(text: string): string[] {
  return [...new Set((text.match(STATIC_RE) ?? []).map((m) => m.replace(/&amp;/g, "&")))];
}

/** Chạy tối đa `n` việc song song. */
async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

export async function downloadPack(pack: Pack, onProgress: (p: PackProgress) => void, signal?: AbortSignal): Promise<{ failed: string[] }> {
  const pages = await caches.open(PAGE_CACHE);
  const statics = await caches.open(STATIC_CACHE);
  const audio = await caches.open(AUDIO_CACHE);
  const failed: string[] = [];
  const assets = new Set<string>();
  const total = pack.pages.length + pack.audio.length;
  let done = 0;
  const tick = (label: string) => onProgress({ done: ++done, total: total + assets.size, label });

  // 1. Trang (HTML) — đồng thời gom danh sách file tĩnh mà trang cần
  await pool(pack.pages, 4, async (url) => {
    if (signal?.aborted) return;
    try {
      const res = await fetch(url, { credentials: "same-origin", signal });
      if (!res.ok) throw new Error(String(res.status));
      const html = await res.clone().text();
      for (const a of staticUrls(html)) assets.add(a);
      await pages.put(url, res);
    } catch {
      failed.push(url);
    }
    tick(url);
  });

  // 2. File tĩnh (JS/CSS/phông) — CSS có thể trỏ thêm tới phông chữ
  const queue = [...assets];
  const seen = new Set(queue);
  await pool(queue, 6, async function one(url): Promise<void> {
    if (signal?.aborted) return;
    try {
      if (await statics.match(url, { ignoreVary: true })) return;
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(String(res.status));
      if (/\.css(\?|$)/.test(url)) {
        const css = await res.clone().text();
        for (const m of css.matchAll(/url\(([^)]+)\)/g)) {
          const ref = m[1].replace(/^["']|["']$/g, "");
          if (ref.startsWith("data:")) continue;
          const abs = new URL(ref, new URL(url, location.origin));
          const key = abs.pathname + abs.search;
          if (abs.pathname.startsWith("/_next/static/") && !seen.has(key)) {
            seen.add(key);
            await one(key);
          }
        }
      }
      await statics.put(url, res);
    } catch {
      failed.push(url);
    }
  });

  // 3. Audio (file mp3 nguyên bản; service worker tự cắt Range khi phát)
  await pool(pack.audio, 3, async (url) => {
    if (signal?.aborted) return;
    try {
      if (await audio.match(url)) {
        tick(url);
        return;
      }
      const res = await fetch(url, { signal });
      if (!res.ok || res.status !== 200) throw new Error(String(res.status));
      await audio.put(url, res);
    } catch {
      failed.push(url);
    }
    tick(url);
  });

  return { failed };
}

export async function packStatus(pack: Pack): Promise<PackStatus> {
  const pages = await caches.open(PAGE_CACHE);
  const audio = await caches.open(AUDIO_CACHE);
  const [p, a] = await Promise.all([Promise.all(pack.pages.map((u) => pages.match(u))), Promise.all(pack.audio.map((u) => audio.match(u)))]);
  return { pagesCached: p.filter(Boolean).length, pagesTotal: pack.pages.length, audioCached: a.filter(Boolean).length, audioTotal: pack.audio.length };
}

/** Xóa toàn bộ dữ liệu offline đã tải (không đụng tới dữ liệu học). */
export async function clearPack() {
  await Promise.all([PAGE_CACHE, STATIC_CACHE, AUDIO_CACHE].map((k) => caches.delete(k)));
}
