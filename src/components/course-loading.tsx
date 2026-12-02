import Link from "next/link";
import { BookOpen } from "lucide-react";

/** URL-independent shell used while a course or its content is resolving. */
export default function CourseLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 md:px-8">
      <Link href="/" className="inline-flex items-center gap-2 font-semibold text-accent">
        <BookOpen size={22} aria-hidden="true" /> Học &amp; Luyện thi
      </Link>
      <div role="status" className="mt-8 rounded-xl border border-border bg-card p-6">
        <p className="font-medium">Đang tải nội dung học…</p>
        <p className="mt-1 text-sm text-muted">Bài học và tiến độ của bạn sẽ hiển thị tại đây.</p>
        <div aria-hidden="true" className="mt-6 space-y-3 motion-safe:animate-pulse">
          <div className="h-4 w-2/3 rounded bg-accent-soft" />
          <div className="h-4 w-full rounded bg-accent-soft" />
          <div className="h-4 w-4/5 rounded bg-accent-soft" />
        </div>
      </div>
    </div>
  );
}
