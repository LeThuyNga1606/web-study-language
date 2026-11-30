/**
 * Danh sách 2 khóa học (tách biệt hoàn toàn — plan.md mục 3).
 * slug = đường dẫn URL, id = courseId lưu trong DB, dir = thư mục trong /content.
 */
export const COURSES = {
  vstep: { slug: "vstep", id: "vstep-b2", dir: "vstep-b2", lang: "en" },
  hsk4: { slug: "hsk4", id: "hsk4", dir: "hsk4", lang: "zh" },
} as const;

export type CourseSlug = keyof typeof COURSES;
export type CourseId = (typeof COURSES)[CourseSlug]["id"];

export const COURSE_SLUGS = Object.keys(COURSES) as CourseSlug[];

export function isCourseSlug(value: string): value is CourseSlug {
  return value in COURSES;
}
