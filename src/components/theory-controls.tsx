"use client";

import { useEffect, useState } from "react";
import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";

const points = () => [...document.querySelectorAll<HTMLDetailsElement>("details[data-theory]")];

/** Nút mở/thu mọi điểm lý thuyết; mở đúng điểm khi bấm mục lục hoặc vào bằng link "#neo", và mở hết khi in. */
export function TheoryControls() {
  const [all, setAll] = useState(false);

  useEffect(() => {
    const reveal = (hash: string) => {
      const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      const box = target?.querySelector<HTMLDetailsElement>("details[data-theory]");
      if (!box) return;
      box.open = true;
      target!.scrollIntoView();
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]');
      if (a) reveal(a.getAttribute("href")!);
    };
    const onHash = () => reveal(location.hash);
    const onPrint = () => points().forEach((d) => (d.open = true));
    onHash();
    document.addEventListener("click", onClick);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("beforeprint", onPrint);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("beforeprint", onPrint);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        points().forEach((d) => (d.open = !all));
        setAll(!all);
      }}
      className="inline-flex items-center gap-1.5 self-end rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-accent print:hidden"
    >
      {all ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
      {all ? "Thu gọn tất cả" : "Mở tất cả"}
    </button>
  );
}
