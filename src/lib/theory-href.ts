import type { TheoryIndexEntry } from "./content/load";

/** Link "Xem lại" cho một mục lý thuyết (bài học hoặc trang chiến thuật luyện thi). */
export function theoryHref(course: string, e: Pick<TheoryIndexEntry, "lessonId" | "anchor" | "href">): string {
  return e.href ? `/${course}${e.href}` : `/${course}/learn/${e.lessonId}#${e.anchor}`;
}
