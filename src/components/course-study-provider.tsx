import type { ReactNode } from "react";
import { COURSES, type CourseSlug } from "@/lib/courses";
import { getCourse, getCourseBank, getTheoryIndex } from "@/lib/content";
import { LessonProvider } from "./lesson-context";

/**
 * Ngữ cảnh học cho các trang cấp khóa (Ôn tập, Sổ lỗi sai, Sổ tay ngữ pháp, Từ vựng):
 * giống trong bài học nhưng không gắn với bài nào (lessonId = "").
 */
export async function CourseStudyProvider({ course, children }: { course: CourseSlug; children: ReactNode }) {
  const [info, theory, bank] = await Promise.all([getCourse(course), getTheoryIndex(course), getCourseBank(course)]);
  return (
    <LessonProvider course={course} courseId={COURSES[course].id} lessonId="" lang={info.language} vocab={bank.vocab} theory={theory}>
      {children}
    </LessonProvider>
  );
}
