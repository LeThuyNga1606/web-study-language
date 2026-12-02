import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import "./study-ui.css";
import { AppRuntime } from "@/components/app-runtime";

const vi = Be_Vietnam_Pro({
  variable: "--font-vi",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

// Chữ Hán dùng phông có sẵn trên máy (Microsoft YaHei / PingFang / Noto CJK): next/font sẽ nhúng ~300 khai báo
// @font-face (~100 KB CSS nén) vào MỌI trang, kể cả khóa tiếng Anh. Xem --font-zh trong globals.css.

export const metadata: Metadata = {
  title: { default: "Học & Luyện thi", template: "%s · Học & Luyện thi" },
  description: "Tự học và luyện thi VSTEP B2, HSK 4 (HSK 3.0)",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${vi.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AppRuntime />
        {children}
      </body>
    </html>
  );
}
