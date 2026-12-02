import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { NAV_ITEMS, navHref } from "@/lib/nav";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Tất cả mục" };

/** Danh sách đầy đủ các mục — mở từ nút "Thêm" trên điện thoại. */
export default function MenuPage(props: PageProps<"/[course]/menu">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <MenuPageContent {...props} />
    </Suspense>
  );
}

async function MenuPageContent({ params }: PageProps<"/[course]/menu">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();

  return (
    <>
      <PageHeader title="Tất cả mục" />
      <ul className="flex flex-col gap-2">
        {NAV_ITEMS.map((item) => (
          <li key={item.key}>
            <Link
              href={navHref(course, item.segment)}
              className="block rounded-2xl border border-border bg-card px-4 py-3 hover:border-accent"
            >
              <span className="font-medium">{item.label}</span>
              <span className="block text-sm text-muted">{item.description}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/" className="block rounded-2xl border border-border bg-card px-4 py-3 hover:border-accent">
            <span className="font-medium">Đổi khóa học</span>
          </Link>
        </li>
      </ul>
    </>
  );
}
