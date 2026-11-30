import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { AccountPanel, BackupPanel, CourseSettingsPanel } from "@/components/settings-panels";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Cài đặt" };

export default async function SettingsPage({ params }: PageProps<"/[course]/settings">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  return (
    <>
      <PageHeader title="Cài đặt" />
      <div className="flex flex-col gap-4">
        <CourseSettingsPanel courseId={COURSES[course].id} />
        <AccountPanel />
        <BackupPanel />
      </div>
    </>
  );
}
