import { describe, expect, it } from "vitest";
import { syncCourse, type LocalSide, type PushRow, type RemoteRow, type SyncBackend } from "@/lib/sync/engine";
import { emptyCourseData, type CollectionName, type CourseData, type Stamp } from "@/lib/store/types";

/** Máy chủ giả: lưu theo khóa, đóng dấu thời gian tăng dần như trigger trong supabase/schema.sql. */
function fakeServer() {
  const rows = new Map<string, RemoteRow>();
  let clock = 0;
  const backend: SyncBackend = {
    async pull(courseId, since) {
      return [...rows.values()]
        .filter((r) => r.course_id === courseId && (!since || r.server_updated_at > since))
        .sort((a, b) => a.server_updated_at.localeCompare(b.server_updated_at));
    },
    async push(batch: PushRow[]) {
      for (const r of batch) {
        const ts = `2026-01-01T00:00:${String(++clock).padStart(2, "0")}.000Z`;
        rows.set(`${r.course_id}/${r.collection}/${r.record_id}`, { course_id: r.course_id, collection: r.collection, record_id: r.record_id, data: r.data, server_updated_at: ts });
      }
    },
  };
  return { backend, rows };
}

/** Thiết bị giả: dữ liệu + meta trong bộ nhớ, cùng quy tắc "mới hơn thắng". */
function fakeDevice() {
  let data: CourseData = emptyCourseData();
  let meta: { dirty: string[]; lastPullAt?: string } = { dirty: [] };
  const local: LocalSide = {
    read: () => data,
    meta: () => meta,
    setMeta: (m) => (meta = m),
    applyRemote: (incoming) => {
      let n = 0;
      data = structuredClone(data);
      for (const r of incoming) {
        const coll = data[r.collection as CollectionName] as Record<string, Stamp>;
        if (!coll[r.recordId] || r.data.updatedAt > coll[r.recordId].updatedAt) {
          coll[r.recordId] = r.data;
          n++;
        }
      }
      return n;
    },
  };
  const write = (collection: CollectionName, id: string, value: object, updatedAt: string) => {
    data = structuredClone(data);
    (data[collection] as Record<string, Stamp>)[id] = { ...value, updatedAt } as Stamp;
    meta = { ...meta, dirty: [...new Set([...meta.dirty, `${collection}/${id}`])] };
  };
  return { local, write, get data() { return data; }, get meta() { return meta; } };
}

const C = "vstep-b2";

describe("syncCourse()", () => {
  it("máy tính → máy chủ → điện thoại", async () => {
    const { backend } = fakeServer();
    const pc = fakeDevice();
    const phone = fakeDevice();
    pc.write("lessons", "u01", { steps: { theory: true } }, "2026-12-01T10:00:00.000Z");
    pc.write("theoryStats", "EN-GR-X", { correct: 2, wrong: 1, aiErrors: 0 }, "2026-12-01T10:00:00.000Z");

    expect(await syncCourse(C, "user", backend, pc.local)).toMatchObject({ pushed: 2 });
    expect(pc.meta.dirty).toEqual([]);

    expect(await syncCourse(C, "user", backend, phone.local)).toMatchObject({ pulled: 2, applied: 2, pushed: 0 });
    expect(phone.data.lessons.u01.steps.theory).toBe(true);
    expect(phone.data.theoryStats["EN-GR-X"]).toMatchObject({ correct: 2 });
  });

  it("cùng sửa 1 bản ghi → bản sửa sau cùng thắng ở cả 2 máy", async () => {
    const { backend } = fakeServer();
    const pc = fakeDevice();
    const phone = fakeDevice();
    pc.write("settings", "main", { newCardsPerDay: 10, minutesPerDay: 45 }, "2026-12-01T10:00:00.000Z");
    phone.write("settings", "main", { newCardsPerDay: 30, minutesPerDay: 45 }, "2026-12-01T11:00:00.000Z"); // sửa sau

    await syncCourse(C, "user", backend, pc.local);
    await syncCourse(C, "user", backend, phone.local); // phone mới hơn → không bị ghi đè, đẩy lên
    await syncCourse(C, "user", backend, pc.local); // pc nhận bản của phone

    expect(phone.data.settings.main).toMatchObject({ newCardsPerDay: 30 });
    expect(pc.data.settings.main).toMatchObject({ newCardsPerDay: 30 });
  });

  it("không đồng bộ lại khi không có gì thay đổi; lỗi mạng giữ nguyên dirty", async () => {
    const { backend } = fakeServer();
    const pc = fakeDevice();
    pc.write("cards", "v:a", { id: "v:a" }, "2026-12-01T10:00:00.000Z");
    await syncCourse(C, "user", backend, pc.local);
    expect(await syncCourse(C, "user", backend, pc.local)).toMatchObject({ pushed: 0, applied: 0 });

    pc.write("cards", "v:b", { id: "v:b" }, "2026-12-01T12:00:00.000Z");
    const broken: SyncBackend = { pull: backend.pull, push: async () => Promise.reject(new Error("offline")) };
    await expect(syncCourse(C, "user", broken, pc.local)).rejects.toThrow("offline");
    expect(pc.meta.dirty).toContain("cards/v:b");
  });
});
