import {
  loadAvailableLessons,
  loadBank,
  loadCourse,
  loadCourseBank,
  loadExam,
  loadLesson,
  loadMock,
  loadMockDefs,
  loadOfflinePack,
  loadPlacement,
  loadPracticeParts,
  loadTheoryIndex,
} from "./load";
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

export async function getLesson(slug: CourseSlug, lessonId: string) {
  "use cache";
  return loadLesson(slug, lessonId);
}

export async function getTheoryIndex(slug: CourseSlug) {
  "use cache";
  return loadTheoryIndex(slug);
}

export async function getAvailableLessons(slug: CourseSlug) {
  "use cache";
  return loadAvailableLessons(slug);
}

export async function getCourseBank(slug: CourseSlug) {
  "use cache";
  return loadCourseBank(slug);
}

export async function getPracticeParts(slug: CourseSlug) {
  "use cache";
  return loadPracticeParts(slug);
}

export async function getMockDefs(slug: CourseSlug) {
  "use cache";
  return loadMockDefs(slug);
}

export async function getMock(slug: CourseSlug, mockId: string) {
  "use cache";
  return loadMock(slug, mockId);
}

export async function getPlacement(slug: CourseSlug) {
  "use cache";
  return loadPlacement(slug);
}

export async function getBank(slug: CourseSlug, examPart: string) {
  "use cache";
  return loadBank(slug, examPart);
}

export async function getOfflinePack(slug: CourseSlug) {
  "use cache";
  return loadOfflinePack(slug);
}
