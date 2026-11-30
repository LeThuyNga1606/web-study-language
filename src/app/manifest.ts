import type { MetadataRoute } from "next";

/** PWA (F20): cài web lên màn hình chính điện thoại. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Học & Luyện thi — VSTEP B2 · HSK 4",
    short_name: "Học & Luyện thi",
    description: "Tự học và luyện thi VSTEP B2, HSK 4 (HSK 3.0)",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8fc",
    theme_color: "#ffffff",
    lang: "vi",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
