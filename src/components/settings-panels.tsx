"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CloudDownload, CloudOff, Download, LogOut, RefreshCw, Trash2, Upload, Volume2 } from "lucide-react";
import { DEFAULT_VOICE, VOICE_COURSE_ID, VOICE_OPTIONS, voiceSrc } from "@/lib/audio/voices";
import { COURSES } from "@/lib/courses";
import { clearPack, downloadPack, offlineSupported, packStatus, type Pack, type PackProgress, type PackStatus } from "@/lib/offline/pack";
import { updateSettings, useSettings } from "@/lib/store/actions";
import { readCourse, replaceCourse } from "@/lib/store/store";
import { emptyCourseData, type CourseData } from "@/lib/store/types";
import { sendLoginEmail, signOut, syncNow, useSyncStatus, verifyLoginCode } from "@/lib/sync/client";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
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
      <fieldset className="mt-4">
        <legend className="text-sm font-medium">Ngày nghỉ trong tuần (kế hoạch học sẽ bỏ qua)</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {WEEKDAYS.map((label, day) => {
            const on = (s.restDays ?? []).includes(day);
            return (
              <label key={day} className={`cursor-pointer rounded-full border-2 px-3 py-1 text-sm font-medium ${on ? "border-accent bg-accent text-accent-foreground" : "border-border"}`}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => updateSettings(courseId, { restDays: on ? (s.restDays ?? []).filter((x) => x !== day) : [...(s.restDays ?? []), day] })}
                />
                {label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-3 text-sm text-muted">Tự lưu. Kế hoạch từng ngày xem ở mục &quot;Kế hoạch&quot;.</p>
    </Panel>
  );
}

/** Đoạn hội thoại dùng để nghe thử từng giọng. */
const VOICE_SAMPLE = "/audio/vstep/vstep-l2-01.mp3";

export function VoicePanel({ courseId }: { courseId: string }) {
  const s = useSettings(courseId);
  const player = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => () => player.current?.pause(), []);

  if (courseId !== VOICE_COURSE_ID || !s) return null;
  const current = s.voice ?? DEFAULT_VOICE;

  function preview(id: string) {
    player.current?.pause();
    setMsg(null);
    if (playing === id) return setPlaying(null);
    const a = new Audio(voiceSrc(VOICE_SAMPLE, id));
    player.current = a;
    a.onended = () => setPlaying(null);
    setPlaying(id);
    a.play().catch(() => {
      if (player.current !== a) return; // đã chuyển sang nghe giọng khác
      setPlaying(null);
      setMsg("Không phát được — kiểm tra mạng rồi thử lại.");
    });
  }

  return (
    <Panel title="Giọng đọc bài Nghe">
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Chọn giọng đọc</legend>
        {VOICE_OPTIONS.map((v) => (
          <div key={v.id} className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 ${current === v.id ? "border-accent bg-accent-soft/50" : "border-border"}`}>
            <label className="flex flex-1 cursor-pointer items-center gap-3">
              <input type="radio" name="voice" checked={current === v.id} onChange={() => updateSettings(courseId, { voice: v.id })} className="accent-[var(--accent)]" />
              <span>
                <span className="block font-medium">{v.label}</span>
                <span className="block text-xs text-muted">{v.accent}</span>
              </span>
            </label>
            <button type="button" onClick={() => preview(v.id)} aria-label={`Nghe thử ${v.label}`} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-accent hover:bg-card">
              <Volume2 size={16} className={playing === v.id ? "animate-pulse" : ""} /> {playing === v.id ? "Dừng" : "Nghe thử"}
            </button>
          </div>
        ))}
      </fieldset>
      <p className="mt-3 text-sm text-muted">Áp dụng cho bài nghe trong bài học, đề luyện và thi thử. Đổi giọng xong, nếu học offline thì tải lại gói offline.</p>
      {msg && <p className="mt-2 text-sm text-danger">{msg}</p>}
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

export function OfflinePanel({ pack: basePack }: { pack: Pack }) {
  // chỉ tải bộ audio của giọng đang chọn
  const voice = useSettings(VOICE_COURSE_ID)?.voice;
  const pack = useMemo(() => ({ ...basePack, audio: basePack.audio.map((u) => voiceSrc(u, voice)) }), [basePack, voice]);
  const [status, setStatus] = useState<PackStatus | null>(null);
  const [progress, setProgress] = useState<PackProgress | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    // Cache Storage chỉ có ở trình duyệt → kiểm tra sau khi mount (chạy bất đồng bộ để tránh render dồn)
    void (async () => {
      if (!offlineSupported()) return setSupported(false);
      setStatus(await packStatus(pack));
    })();
  }, [pack]);

  async function download() {
    setMsg(null);
    setProgress({ done: 0, total: pack.pages.length + pack.audio.length, label: "" });
    try {
      const { failed } = await downloadPack(pack, setProgress);
      setMsg(failed.length ? `Đã tải xong, nhưng ${failed.length} mục lỗi (thử lại khi có mạng ổn định).` : "Đã tải xong! Bạn có thể học khi không có mạng.");
    } catch (e) {
      setMsg(`Lỗi: ${(e as Error).message}`);
    } finally {
      setProgress(null);
      setStatus(await packStatus(pack));
    }
  }

  const complete = status && status.pagesCached === status.pagesTotal && status.audioCached === status.audioTotal;
  return (
    <Panel title="Học offline">
      {!supported ? (
        <p className="text-sm text-muted">Trình duyệt này không hỗ trợ lưu offline.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">
            Tải sẵn tất cả bài học, đề luyện{pack.audio.length ? ` và ${pack.audio.length} file audio Nghe` : ""} của khóa này vào máy. Tiến độ học luôn lưu trên máy nên làm bài offline vẫn được ghi nhận; chấm bài bằng AI và đồng bộ cần có mạng.
          </p>
          {status && (
            <p className="text-sm" data-testid="offline-status">
              {complete ? "✓ Đã có đủ gói offline." : "Đã tải: "}
              {!complete && `${status.pagesCached}/${status.pagesTotal} trang${status.audioTotal ? ` · ${status.audioCached}/${status.audioTotal} audio` : ""}`}
            </p>
          )}
          {progress && (
            <div>
              <div className="h-3 overflow-hidden rounded-full bg-accent-soft">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.min(100, (progress.done / Math.max(1, progress.total)) * 100)}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">
                Đang tải {progress.done}/{progress.total}…
              </p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!!progress} onClick={() => void download()} className="inline-flex items-center gap-1 rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground disabled:opacity-50">
              <CloudDownload size={16} /> {complete ? "Cập nhật gói offline" : "Tải gói offline"}
            </button>
            <button
              type="button"
              disabled={!!progress}
              onClick={async () => {
                await clearPack();
                setStatus(await packStatus(pack));
                setMsg("Đã xóa dữ liệu offline (tiến độ học vẫn được giữ).");
              }}
              className="rounded-xl border-2 border-border px-4 py-2 font-semibold disabled:opacity-50"
            >
              Xóa gói offline
            </button>
          </div>
          {msg && <p className="text-sm">{msg}</p>}
        </div>
      )}
    </Panel>
  );
}

export function ResetPanel({ courseId, courseName }: { courseId: string; courseName: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Panel title="Xóa dữ liệu học">
      <p className="text-sm text-muted">
        Xóa toàn bộ tiến độ, thẻ ghi nhớ, sổ lỗi sai, bài viết/nói của khóa <strong>{courseName}</strong> trên máy này. Nên tải file sao lưu trước. Nếu đã đăng nhập, bản đã đồng bộ trên đám mây sẽ được tải lại ở lần đồng bộ sau.
      </p>
      <button
        type="button"
        onClick={() => {
          if (!window.confirm(`Xóa TOÀN BỘ dữ liệu học khóa ${courseName} trên máy này? Không thể hoàn tác.`)) return;
          replaceCourse(courseId, emptyCourseData());
          setMsg("Đã xóa dữ liệu học của khóa này trên máy.");
        }}
        className="mt-3 inline-flex items-center gap-1 rounded-xl border-2 border-danger px-4 py-2 font-semibold text-danger"
      >
        <Trash2 size={16} /> Xóa dữ liệu khóa này
      </button>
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
