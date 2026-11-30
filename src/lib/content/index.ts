import { loadCourse, loadExam } from "./load";
import type { CourseSlug } from "../courses";

/**
 * Bản có cache cho các trang: nội dung là file tĩnh → tạo sẵn lúc build.
 * (Next 16 Cache Components: đọc file bất đồng bộ phải nằm trong 'use cache'.)
 */

export async function getCourse(slug: CourseSlug) {
  "use cache";
  return loadCourse(slug);
}

export async function getExam(slug: CourseSlug, examId: string) {
  "use cache";
  return loadExam(slug, examId);
}

export async function getCourseExams(slug: CourseSlug) {
  "use cache";
  const course = await loadCourse(slug);
  return Promise.all(course.exams.map((id) => loadExam(slug, id)));
}
