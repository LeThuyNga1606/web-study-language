import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Noto_Sans_SC } from "next/font/google";
import "./globals.css";

const vi = Be_Vietnam_Pro({
  variable: "--font-vi",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

// Phông chữ Hán rất nặng → không preload, chỉ tải khi trang có chữ Hán.
const zh = Noto_Sans_SC({
  variable: "--font-noto-sc",
  weight: ["400", "500", "700"],
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Học & Luyện thi", template: "%s · Học & Luyện thi" },
  description: "Tự học và luyện thi VSTEP B2, HSK 4 (HSK 3.0)",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${vi.variable} ${zh.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
