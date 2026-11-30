import Link from "next/link";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getCourse } from "@/lib/content";
import { Badge, Card, PageHeader } from "@/components/ui";

export default async function CourseDashboard({ params }: PageProps<"/[course]">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const info = await getCourse(course);
  const firstLessons = info.lessons.toSorted((a, b) => a.order - b.order).slice(0, 3);

  return (
    <>
      <PageHeader title={info.name} subtitle={info.target} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Việc hôm nay</h2>
          <p className="mt-2 text-sm text-muted">
            Kế hoạch học theo ngày thi và số thẻ cần ôn sẽ hiện ở đây sau khi kết nối database (GĐ 2).
          </p>
          <Badge tone="muted">Sắp có · F02, F17</Badge>
        </Card>
        <Card>
          <h2 className="font-semibold">Đếm ngược ngày thi</h2>
          <p className="mt-2 text-sm text-muted">Dự kiến: tháng 6/2027. Đặt ngày cụ thể trong Cài đặt khi đã đăng ký thi.</p>
          <Badge tone="muted">Sắp có · F19</Badge>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Bắt đầu học</h2>
          <Link href={`/${course}/learn`} className="text-sm font-medium text-accent">
            Xem tất cả bài →
          </Link>
        </div>
        <ol className="mt-3 flex flex-col gap-2">
          {firstLessons.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-2 rounded-xl bg-accent-soft px-4 py-3">
              <span>
                <span className="font-medium">{l.title}</span>
                {l.titleNative && (
                  <span lang={info.language} className={`ml-2 text-muted ${info.language === "zh" ? "zh" : ""}`}>
                    {l.titleNative}
                  </span>
                )}
              </span>
              <Badge tone="muted">Sắp có</Badge>
            </li>
          ))}
        </ol>
      </Card>

      <p className="mt-6 text-sm text-muted">{info.description}</p>
    </>
  );
}
