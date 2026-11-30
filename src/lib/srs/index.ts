import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from "ts-fsrs";
import type { CardRecord, SerializedFsrs } from "../store/types";

/**
 * Lập lịch ôn tập FSRS (plan.md F11). Bọc thư viện ts-fsrs, lưu thẻ dạng JSON (ngày ISO).
 * Mục tiêu nhớ 90%, có "fuzz" để thẻ không dồn cùng một ngày.
 */
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true, maximum_interval: 365 });

export { Rating, State };
export type { Grade };

export function serialize(c: Card): SerializedFsrs {
  return {
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    ...(c.last_review ? { last_review: c.last_review.toISOString() } : {}),
  };
}

export function deserialize(s: SerializedFsrs): Card {
  return {
    ...s,
    due: new Date(s.due),
    state: s.state as State,
    last_review: s.last_review ? new Date(s.last_review) : undefined,
  };
}

export function newFsrs(now = new Date()): SerializedFsrs {
  return serialize(createEmptyCard(now));
}

export function review(s: SerializedFsrs, grade: Grade, now = new Date()): SerializedFsrs {
  return serialize(scheduler.next(deserialize(s), now, grade).card);
}

/** Khoảng thời gian tới lần ôn tiếp theo cho từng mức đánh giá (hiện trên nút). */
export function previewIntervals(s: SerializedFsrs, now = new Date()): Record<Grade, string> {
  const preview = scheduler.repeat(deserialize(s), now);
  const out = {} as Record<Grade, string>;
  for (const g of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as Grade[])
    out[g] = formatInterval(preview[g].card.due.getTime() - now.getTime());
  return out;
}

export function formatInterval(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `${min} phút`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} giờ`;
  const d = Math.round(h / 24);
  if (d < 31) return `${d} ngày`;
  const mo = Math.round(d / 30);
  return mo < 12 ? `${mo} tháng` : `${Math.round(d / 365)} năm`;
}

export function isNew(c: CardRecord) {
  return c.fsrs.state === State.New;
}

export function isDue(c: CardRecord, now = new Date()) {
  return !c.suspended && !isNew(c) && new Date(c.fsrs.due).getTime() <= now.getTime();
}

/** Trạng thái thuộc từ (trang Từ vựng). */
export function memoryLevel(c: CardRecord | undefined): "none" | "new" | "learning" | "known" | "mastered" {
  if (!c) return "none";
  if (c.fsrs.state === State.New) return "new";
  if (c.fsrs.state === State.Learning || c.fsrs.state === State.Relearning) return "learning";
  return c.fsrs.stability >= 21 ? "mastered" : "known";
}

/**
 * Hàng đợi ôn hôm nay: thẻ đến hạn (sớm nhất trước) + thẻ mới (theo thứ tự bài học)
 * trong giới hạn số thẻ mới/ngày còn lại.
 */
export function buildQueue(cards: CardRecord[], newLeft: number, now = new Date()) {
  const due = cards.filter((c) => isDue(c, now)).sort((a, b) => a.fsrs.due.localeCompare(b.fsrs.due));
  const fresh = cards
    .filter((c) => !c.suspended && isNew(c))
    .sort((a, b) => a.order - b.order)
    .slice(0, Math.max(0, newLeft));
  return { due, fresh, queue: [...due, ...fresh] };
}
