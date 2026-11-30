import { ImageResponse } from "next/og";

/** Icon ứng dụng (PWA): nền gradient xanh → hồng, chữ "HL" (Học & Luyện thi). */
export function appIcon(size: number, maskable = false) {
  const pad = maskable ? size * 0.1 : 0;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #2563eb 0%, #06b6d4 45%, #e11d48 100%)",
          borderRadius: maskable ? 0 : size * 0.22,
          padding: pad,
        }}
      >
        <div style={{ display: "flex", color: "white", fontSize: size * 0.42, fontWeight: 800, letterSpacing: -size * 0.01 }}>HL</div>
      </div>
    ),
    { width: size, height: size },
  );
}
