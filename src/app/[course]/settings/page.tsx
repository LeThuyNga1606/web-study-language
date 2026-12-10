import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getCourse, getOfflinePack } from "@/lib/content";
import { AccountPanel, BackupPanel, CourseSettingsPanel, OfflinePanel, ResetPanel, VoicePanel } from "@/components/settings-panels";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Cài đặt" };

export default function SettingsPage(props: PageProps<"/[course]/settings">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <SettingsPageContent {...props} />
    </Suspense>
  );
}

async function SettingsPageContent({ params }: PageProps<"/[course]/settings">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, pack] = await Promise.all([getCourse(course), getOfflinePack(course)]);
  return (
    <>
      <PageHeader title="Cài đặt" />
      <div className="flex flex-col gap-4">
        <CourseSettingsPanel courseId={COURSES[course].id} />
        <VoicePanel courseId={COURSES[course].id} />
        <OfflinePanel courseId={COURSES[course].id} pack={pack} />
        <AccountPanel />
        <BackupPanel />
        <ResetPanel courseId={COURSES[course].id} courseName={info.name} />
      </div>
    </>
  );
}
