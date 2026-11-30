import { describe, expect, it } from "vitest";
import { addVocabCards, getSettings, newCardsLeftToday, recordAnswers, recordExerciseResult, reviewCard, streakDays, updateSettings } from "@/lib/store/actions";
import { applyRemote, mutate, readCourse, readMeta, todayKey } from "@/lib/store/store";
import { buildQueue, memoryLevel, newFsrs, Rating, review } from "@/lib/srs";
import { mastery, masteryTone } from "@/lib/bank";
import type { CardRecord } from "@/lib/store/types";

let n = 0;
const fresh = () => `test-${++n}`; // mỗi test 1 "khóa" riêng để không ảnh hưởng nhau

describe("sổ lỗi sai & mức thành thạo", () => {
  it("sai → ghi lỗi + tạo thẻ lỗi sai; đúng 2 lần liên tiếp → đã khắc phục", () => {
    const c = fresh();
    recordAnswers(c, [{ questionId: "q1", tags: ["T1"], skill: "grammar", correct: false }], "u01");
    let d = readCourse(c);
    expect(d.mistakes.q1).toMatchObject({ count: 1, resolved: false, lessonId: "u01" });
    expect(d.cards["m:q1"]).toMatchObject({ kind: "mistake", refId: "q1" });
    expect(d.theoryStats.T1).toMatchObject({ correct: 0, wrong: 1 });

    recordAnswers(c, [{ questionId: "q1", tags: ["T1"], skill: "grammar", correct: true }]);
    expect(readCourse(c).mistakes.q1).toMatchObject({ correctStreak: 1, resolved: false });
    recordAnswers(c, [{ questionId: "q1", tags: ["T1"], skill: "grammar", correct: true }]);
    d = readCourse(c);
    expect(d.mistakes.q1).toMatchObject({ correctStreak: 2, resolved: true });
    expect(d.theoryStats.T1).toMatchObject({ correct: 2, wrong: 1 });
    expect(d.skillStats.grammar).toMatchObject({ correct: 2, wrong: 1 });

    // Sai lại sau khi đã khắc phục → mở lại lỗi
    recordAnswers(c, [{ questionId: "q1", tags: ["T1"], correct: false }]);
    expect(readCourse(c).mistakes.q1).toMatchObject({ count: 2, resolved: false, correctStreak: 0 });
  });

  it("câu đúng ngay từ đầu không tạo lỗi", () => {
    const c = fresh();
    recordAnswers(c, [{ questionId: "q9", tags: ["T"], correct: true }]);
    expect(readCourse(c).mistakes.q9).toBeUndefined();
  });

  it("recordExerciseResult lưu điểm cao nhất, chỉ mở bước khi đạt", () => {
    const c = fresh();
    recordExerciseResult(c, "u01", 50, [{ questionId: "a", tags: ["T"], correct: false }], false);
    expect(readCourse(c).lessons.u01).toMatchObject({ bestScore: 50, attempts: 1, steps: {} });
    recordExerciseResult(c, "u01", 90, [{ questionId: "a", tags: ["T"], correct: true }], true);
    recordExerciseResult(c, "u01", 60, [], false);
    expect(readCourse(c).lessons.u01).toMatchObject({ bestScore: 90, lastScore: 60, attempts: 3, steps: { exercises: true } });
  });

  it("mastery & mức màu", () => {
    expect(mastery(undefined)).toBeNull();
    expect(mastery({ correct: 3, wrong: 1 })).toBe(75);
    expect(masteryTone(50)).toBe("weak");
    expect(masteryTone(70)).toBe("mid");
    expect(masteryTone(90)).toBe("good");
  });
});

describe("flashcard FSRS", () => {
  it("thêm thẻ từ vựng không trùng", () => {
    const c = fresh();
    expect(addVocabCards(c, [{ vocabId: "v1" }, { vocabId: "v2" }])).toBe(2);
    expect(addVocabCards(c, [{ vocabId: "v1" }, { vocabId: "v3" }])).toBe(1);
    expect(Object.keys(readCourse(c).cards).sort()).toEqual(["v:v1", "v:v2", "v:v3"]);
  });

  it("giới hạn thẻ mới/ngày & đếm thẻ đã giới thiệu", () => {
    const c = fresh();
    updateSettings(c, { newCardsPerDay: 2 });
    addVocabCards(c, ["a", "b", "c"].map((vocabId) => ({ vocabId })));
    const d = readCourse(c);
    expect(buildQueue(Object.values(d.cards), newCardsLeftToday(d)).fresh.map((x) => x.id)).toEqual(["v:a", "v:b"]);
    reviewCard(c, "v:a", Rating.Good);
    const d2 = readCourse(c);
    expect(d2.studyLog[todayKey()]).toMatchObject({ reviews: 1, newCards: 1 });
    expect(newCardsLeftToday(d2)).toBe(1);
    expect(getSettings(d2).newCardsPerDay).toBe(2);
  });

  it("đánh giá Dễ đẩy lịch xa hơn Quên; thẻ đến hạn được xếp trước", () => {
    const now = new Date("2026-12-01T08:00:00");
    const again = review(newFsrs(now), Rating.Again, now);
    const easy = review(newFsrs(now), Rating.Easy, now);
    expect(new Date(easy.due).getTime()).toBeGreaterThan(new Date(again.due).getTime());

    const later = new Date("2026-12-30T08:00:00");
    const mk = (id: string, fsrs = newFsrs(now), order = 0): CardRecord => ({ id, kind: "vocab", refId: id, order, fsrs });
    const q = buildQueue([mk("new", newFsrs(now), 1), mk("due", easy)], 5, later);
    expect(q.queue.map((x) => x.id)).toEqual(["due", "new"]);
    expect(memoryLevel(undefined)).toBe("none");
    expect(memoryLevel(mk("x"))).toBe("new");
  });
});

describe("dữ liệu & đồng bộ cục bộ", () => {
  it("mutate đánh dấu dirty, applyRemote chỉ nhận bản mới hơn", () => {
    const c = fresh();
    updateSettings(c, { minutesPerDay: 30 });
    expect(readMeta(c).dirty).toContain("settings/main");
    const local = readCourse(c).settings.main;

    const older = { ...local, minutesPerDay: 10, updatedAt: "2000-01-01T00:00:00.000Z" };
    expect(applyRemote(c, [{ collection: "settings", recordId: "main", data: older }])).toBe(0);
    expect(getSettings(readCourse(c)).minutesPerDay).toBe(30);

    const newer = { ...local, minutesPerDay: 60, updatedAt: "2999-01-01T00:00:00.000Z" };
    expect(applyRemote(c, [{ collection: "settings", recordId: "main", data: newer }])).toBe(1);
    expect(getSettings(readCourse(c)).minutesPerDay).toBe(60);
    // bỏ qua collection lạ
    expect(applyRemote(c, [{ collection: "hack", recordId: "x", data: newer }])).toBe(0);
  });

  it("streak tính các ngày liên tiếp có học", () => {
    const c = fresh();
    const now = new Date("2026-12-10T12:00:00");
    mutate(c, (d, touch) => {
      for (const day of ["2026-12-08", "2026-12-09", "2026-12-10", "2026-12-06"]) {
        d.studyLog[day] = { seconds: 0, answers: 3, reviews: 0, newCards: 0, updatedAt: "" };
        touch("studyLog", day);
      }
    });
    expect(streakDays(readCourse(c), now)).toBe(3);
    // Hôm nay chưa học → vẫn giữ chuỗi đến hôm qua
    expect(streakDays(readCourse(c), new Date("2026-12-11T09:00:00"))).toBe(3);
    expect(streakDays(readCourse(c), new Date("2026-12-12T09:00:00"))).toBe(0);
  });
});
