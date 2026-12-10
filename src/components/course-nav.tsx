"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  CalendarDays,
  CircleAlert,
  House,
  Languages,
  AudioLines,
  LayoutDashboard,
  Menu,
  Mic,
  Repeat,
  Settings,
  Target,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { NAV_ITEMS, navHref, type NavKey } from "@/lib/nav";

const ICONS: Record<NavKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  plan: CalendarDays,
  learn: BookOpen,
  review: Repeat,
  practice: Target,
  speaking: Mic,
  mock: Timer,
  grammar: BookMarked,
  vocab: Languages,
  pronunciation: AudioLines,
  mistakes: CircleAlert,
  settings: Settings,
};

function useIsActive(course: string) {
  const pathname = usePathname();
  return (segment: string) => {
    const href = navHref(course, segment);
    return segment === "" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  };
}

/** Thanh bên trái — chỉ hiện trên màn hình rộng. */
export function CourseSidebar({ course, courseName }: { course: string; courseName: string }) {
  const isActive = useIsActive(course);
  return (
    <aside className="course-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card px-4 py-6 md:flex print:hidden">
      <Link href="/" className="mb-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-accent-soft">
        <House size={16} /> Đổi khóa học
      </Link>
      <div className="mb-4 px-3 text-lg font-semibold text-accent">{courseName}</div>
      <nav aria-label="Điều hướng khóa học" className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.key];
          const active = isActive(item.segment);
          return (
            <Link
              key={item.key}
              href={navHref(course, item.segment)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                active ? "bg-accent-soft text-accent font-semibold shadow-[inset_3px_0_0_var(--accent)]" : "hover:bg-accent-soft"
              }`}
            >
              <Icon size={18} /> {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-border px-3 pt-5 text-xs text-muted">Học &amp; Luyện thi<br /><span className="mt-1 block">Mỗi ngày, một chút tiến bộ.</span></div>
    </aside>
  );
}

/** Thanh điều hướng dưới — chỉ hiện trên điện thoại. */
export function CourseBottomNav({ course }: { course: string }) {
  const isActive = useIsActive(course);
  const primary = NAV_ITEMS.filter((i) => i.primary);
  const moreActive = !primary.some((i) => isActive(i.segment));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
      {primary.map((item) => {
        const Icon = ICONS[item.key];
        const active = isActive(item.segment);
        return (
          <Link
            key={item.key}
            href={navHref(course, item.segment)}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-xs ${active ? "text-accent font-medium" : "text-muted"}`}
          >
            <Icon size={20} /> {item.label}
          </Link>
        );
      })}
      <Link
        href={`/${course}/menu`}
        className={`flex flex-col items-center gap-0.5 py-2 text-xs ${moreActive ? "text-accent font-medium" : "text-muted"}`}
      >
        <Menu size={20} /> Thêm
      </Link>
    </nav>
  );
}
