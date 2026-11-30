import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { NAV_ITEMS, PLACEHOLDER_SEGMENTS } from "@/lib/nav";
import { Badge, Card, PageHeader } from "@/components/ui";

/**
 * Trang "Sắp có" chung cho các mục chưa làm.
 * Khi làm thật một mục (vd. app/[course]/review/page.tsx), route tĩnh đó sẽ được ưu tiên hơn route này.
 */

export function generateStaticParams() {
  return PLACEHOLDER_SEGMENTS.map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/[course]/[section]">): Promise<Metadata> {
  const { section } = await params;
  return { title: NAV_ITEMS.find((i) => i.segment === section)?.label ?? "Không tìm thấy" };
}

export default async function ComingSoonPage({ params }: PageProps<"/[course]/[section]">) {
  const { course, section } = await params;
  const item = NAV_ITEMS.find((i) => i.segment === section);
  if (!isCourseSlug(course) || !item || !PLACEHOLDER_SEGMENTS.includes(section)) notFound();

  return (
    <>
      <PageHeader title={item.label} />
      <Card>
        <div className="flex flex-wrap gap-2">
          <Badge>Chức năng {item.features}</Badge>
          <Badge tone="muted">Làm ở {item.phase}</Badge>
        </div>
        <p className="mt-3">{item.description}</p>
        <p className="mt-2 text-sm text-muted">Xem đặc tả chi tiết trong plan.md, mục 6.</p>
      </Card>
    </>
  );
}
