import Link from "next/link";
import { BookOpen } from "lucide-react";
import { COURSE_SLUGS, COURSES } from "@/lib/courses";
import { getAvailableLessons, getCourse } from "@/lib/content";
import { HomeCourseStats } from "@/components/dashboard";

export default async function Home() {
  const courses = await Promise.all(
    COURSE_SLUGS.map(async (slug) => ({ info: await getCourse(slug), available: await getAvailableLessons(slug) })),
  );
  return (
    <main className="home-shell">
      <header className="home-masthead">
        <Link href="/" className="brand-lockup"><span className="brand-symbol"><BookOpen size={22} aria-hidden="true" /></span> Học & Luyện thi</Link>
        <span className="masthead-note">Không gian tự học của bạn</span>
      </header>
      <section className="home-intro" aria-labelledby="home-title">
        <div>
          <h1 id="home-title">Hôm nay, bạn muốn học gì?</h1>
          <p className="intro-copy">Tiếp tục bài học, ôn tập và chuẩn bị cho kỳ thi của bạn.</p>
        </div>
      </section>
      <section aria-labelledby="courses-title">
        <div className="section-heading"><h2 id="courses-title">Khóa học của bạn</h2><span>Chọn một khóa để tiếp tục</span></div>
        <div className="course-grid">
          {courses.map(({ info: c, available }) => (
            <Link key={c.slug} href={`/${c.slug}`} data-course={c.slug} className="home-course">
              <div className="course-card-top"><span className="course-language">{c.slug === "vstep" ? "TIẾNG ANH" : "TIẾNG TRUNG"}</span><span className="course-level">{c.slug === "vstep" ? "Bậc 4 · B2" : "HSK 3.0"}</span></div>
              <div className="course-card-title"><h3>{c.name}</h3><span className="language-mark" aria-hidden="true">{c.slug === "vstep" ? "Aa" : "汉"}</span></div>
              <p className="course-target">{c.target}</p>
              <HomeCourseStats courseId={COURSES[c.slug].id} lessonIds={available} />
              <div className="course-card-bottom"><span>{available.length} bài học sẵn sàng</span><span className="course-enter">Vào học</span></div>
            </Link>
          ))}
        </div>
      </section>
      <footer className="home-footer"><span>Học & Luyện thi</span><span>Tiến độ được lưu riêng cho từng khóa học.</span></footer>
    </main>
  );
}
