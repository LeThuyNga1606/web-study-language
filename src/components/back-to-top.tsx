"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/** Nút về đầu trang — chỉ hiện khi đã cuộn sâu. */
export function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 900);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Về đầu trang"
      title="Về đầu trang"
      className="fixed right-3 bottom-20 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg md:right-6 md:bottom-6 print:hidden"
    >
      <ArrowUp size={20} />
    </button>
  );
}
