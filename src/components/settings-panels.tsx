"use client";

import { useState, type ReactNode } from "react";
import { CloudOff, Download, LogOut, RefreshCw, Upload } from "lucide-react";
import { COURSES } from "@/lib/courses";
import { updateSettings, useSettings } from "@/lib/store/actions";
import { readCourse, replaceCourse } from "@/lib/store/store";
import type { CourseData } from "@/lib/store/types";
import { sendLoginEmail, signOut, syncNow, useSyncStatus, verifyLoginCode } from "@/lib/sync/client";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

const input = "rounded-xl border-2 border-border bg-card px-3 py-1.5 outline-none focus:border-accent";

export function CourseSettingsPanel({ courseId }: { courseId: string }) {
  const s = useSettings(courseId);
  if (!s) return <div className="h-40 animate-pulse rounded-2xl bg-card" />;
  return (
    <Panel title="Cài đặt khóa học">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Ngày thi</span>
          <input type="date" value={s.examDate ?? ""} onChange={(e) => updateSettings(courseId, { examDate: e.target.value || undefined })} className={input} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Thẻ mới mỗi ngày</span>
          <input
            type="number"
            min={0}
            max={200}
            value={s.newCardsPerDay}
            onChange={(e) => updateSettings(courseId, { newCardsPerDay: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Mục tiêu phút học / ngày</span>
          <input
            type="number"
            min={5}
            max={300}
            value={s.minutesPerDay}
            onChange={(e) => updateSettings(courseId, { minutesPerDay: Math.max(5, Math.min(300, Number(e.target.value) || 5)) })}
            className={input}
          />
        </label>
      </div>
      <p className="mt-3 text-sm text-muted">Tự lưu. Kế hoạch học chi tiết theo ngày thi (F17) sẽ có ở GĐ 6.</p>
    </Panel>
  );
}

export function AccountPanel() {
  const st = useSyncStatus();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!st.configured)
    return (
      <Panel title="Tài khoản & đồng bộ">
        <p className="flex items-start gap-2 rounded-xl bg-warn-soft p-3 text-sm text-warn">
          <CloudOff size={18} className="shrink-0" />
          Chưa kết nối Supabase — dữ liệu đang lưu trên máy này. Làm theo hướng dẫn &quot;Bật đồng bộ&quot; trong README để học cả trên điện thoại.
        </p>
      </Panel>
    );

  async function run(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg(ok);
    } catch (e) {
      setMsg(`Lỗi: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Tài khoản & đồng bộ">
      {st.user ? (
        <div className="flex flex-col gap-3">
          <p>
            Đã đăng nhập: <strong>{st.user.email}</strong>
          </p>
          <p className="text-sm text-muted">
            Trạng thái:{" "}
            {st.state === "syncing"
              ? "đang đồng bộ…"
              : st.state === "error"
                ? `lỗi — ${st.error}`
                : st.state === "offline"
                  ? "mất mạng, sẽ đồng bộ khi có mạng"
                  : st.lastSyncAt
                    ? `đã đồng bộ lúc ${new Date(st.lastSyncAt).toLocaleTimeString("vi-VN")}`
                    : "sẵn sàng"}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void syncNow()} className="inline-flex items-center gap-1 rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground">
              <RefreshCw size={16} className={st.state === "syncing" ? "animate-spin" : ""} /> Đồng bộ ngay
            </button>
            <button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-1 rounded-xl border-2 border-border px-4 py-2 font-semibold">
              <LogOut size={16} /> Đăng xuất
            </button>
          </div>
        </div>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!sent) void run(async () => { await sendLoginEmail(email.trim()); setSent(true); }, "Đã gửi email đăng nhập. Mở link trong email (hoặc nhập mã 6 số nếu email có mã).");
            else void run(() => verifyLoginCode(email.trim(), code.trim()), "Đăng nhập thành công!");
          }}
        >
          <p className="text-sm text-muted">Đăng nhập để đồng bộ tiến độ giữa máy tính và điện thoại. Không cần mật khẩu.</p>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email của bạn" className={input} disabled={sent} />
          {sent && (
            <input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Mã 6 số (nếu có)" className={input} />
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground disabled:opacity-50">
              {sent ? "Xác nhận mã" : "Gửi email đăng nhập"}
            </button>
            {sent && (
              <button type="button" onClick={() => setSent(false)} className="rounded-xl border-2 border-border px-4 py-2 font-semibold">
                Đổi email
              </button>
            )}
          </div>
        </form>
      )}
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </Panel>
  );
}

type Backup = { app: "web-study-language"; version: 2; exportedAt: string; courses: Record<string, CourseData> };

export function BackupPanel() {
  const [msg, setMsg] = useState<string | null>(null);

  function exportAll() {
    const backup: Backup = {
      app: "web-study-language",
      version: 2,
      exportedAt: new Date().toISOString(),
      courses: Object.fromEntries(Object.values(COURSES).map((c) => [c.id, readCourse(c.id)])),
    };
    const blob = new Blob([JSON.stringify(backup, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `hoc-luyen-thi-sao-luu-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Đã tải file sao lưu.");
  }

  async function importFile(file: File) {
    try {
      const b = JSON.parse(await file.text()) as Backup;
      if (b.app !== "web-study-language" || b.version !== 2 || !b.courses) throw new Error("File không đúng định dạng sao lưu.");
      if (!window.confirm("Khôi phục sẽ GHI ĐÈ dữ liệu học hiện tại trên máy này. Tiếp tục?")) return;
      for (const [id, data] of Object.entries(b.courses)) if (Object.values(COURSES).some((c) => c.id === id)) replaceCourse(id, data);
      setMsg(`Đã khôi phục bản sao lưu ngày ${new Date(b.exportedAt).toLocaleString("vi-VN")}.`);
    } catch (e) {
      setMsg(`Lỗi: ${(e as Error).message}`);
    }
  }

  return (
    <Panel title="Sao lưu dữ liệu (cả 2 khóa)">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={exportAll} className="inline-flex items-center gap-1 rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground">
          <Download size={16} /> Tải file sao lưu
        </button>
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border-2 border-accent px-4 py-2 font-semibold text-accent">
          <Upload size={16} /> Khôi phục từ file
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && void importFile(e.target.files[0])} />
        </label>
      </div>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </Panel>
  );
}
