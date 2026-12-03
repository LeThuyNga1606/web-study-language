# Học & Luyện thi — VSTEP B2 · HSK 4 (HSK 3.0)

Web tự học và luyện thi cá nhân. Kế hoạch chi tiết: [plan.md](plan.md).

## Chạy trên máy

```bash
npm install        # lần đầu
npm run dev        # mở http://localhost:3000
```

Không cần cấu hình gì thêm: dữ liệu học lưu trong trình duyệt. Muốn học cả trên điện thoại → làm phần **Bật đồng bộ** và **Đưa lên mạng** bên dưới.

## Lệnh hay dùng

| Lệnh | Tác dụng |
|---|---|
| `npm run validate` | Kiểm tra toàn bộ nội dung trong `content/` (cấu trúc, đáp án, tag lý thuyết, pinyin) |
| `npm run build` | Build bản chạy thật (tự chạy `validate` trước) |
| `npm test` | Kiểm thử logic: chấm điểm, sổ lỗi sai, flashcard, đồng bộ |
| `npm run e2e` | Kiểm thử thao tác trên trình duyệt (cần `npm run build` trước) |
| `npm run lint` / `npm run typecheck` | Kiểm tra code |
| `python scripts/generate_audio.py` | Tạo audio bài Nghe từ transcript (edge-tts, miễn phí) — chỉ tạo file mới/đổi; `--force` để tạo lại hết. Cài 1 lần: `python -m pip install --user edge-tts` |

## Bật đồng bộ (Supabase, miễn phí)

1. Tạo tài khoản tại https://supabase.com → **New project** (chọn region Singapore cho nhanh).
2. **SQL Editor → New query** → dán toàn bộ file [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
3. **Project Settings → API**: copy *Project URL* và khóa *anon / publishable*.
4. Copy `.env.example` thành `.env.local`, điền 2 giá trị trên. Chạy lại `npm run dev`.
5. **Authentication → URL Configuration**: *Site URL* = địa chỉ web (vd. `https://<tên>.vercel.app`), thêm `http://localhost:3000` vào *Redirect URLs*.
6. Mở web → **Cài đặt** → nhập email → bấm link trong email để đăng nhập.
7. Sau khi đăng nhập lần đầu: **Authentication → Sign In / Providers** → tắt *Allow new users to sign up* (chỉ mình bạn dùng).

> Tùy chọn: **Authentication → Emails → Magic Link** thêm `{{ .Token }}` vào mẫu email để nhận mã 6 số
> (tiện khi đăng nhập trong app đã cài trên iPhone).

## Bật AI chấm bài Viết

Thêm vào `.env.local` (và **Vercel → Settings → Environment Variables**), xem mẫu trong `.env.example`:

| Biến | Giá trị |
|---|---|
| `AI_PROVIDER` | `gemini` (gói free, dùng thử) · `claude` (khi đã mua API) · bỏ trống = tắt AI |
| `GEMINI_API_KEY` | khóa từ https://aistudio.google.com (không bật Billing để luôn miễn phí) |
| `ANTHROPIC_API_KEY` | khóa từ https://console.anthropic.com (khi chuyển sang Claude; mặc định model `claude-opus-5-5`, đổi bằng `ANTHROPIC_MODEL`) |
| `AI_DAILY_LIMIT` | (tùy chọn) số lần chấm tối đa mỗi ngày, mặc định 40 |
| `GEMINI_MODELS` | (tùy chọn) danh sách model Gemini dự phòng cho chấm Viết, cách nhau dấu phẩy |
| `GEMINI_AUDIO_MODELS` | (tùy chọn) model Gemini cho chấm Nói (mặc định: gemini-3.5-flash → gemini-flash-lite-latest → gemini-3.8-flash) |

Chấm **Nói** luôn dùng Gemini (cần `GEMINI_API_KEY`) vì Claude không nghe được audio. File ghi âm chỉ lưu trên máy (IndexedDB), không tải lên Supabase; kết quả chấm (chữ) được đồng bộ.

Đổi nhà cung cấp chỉ cần đổi `AI_PROVIDER` — không sửa code. API chấm bài yêu cầu đăng nhập (khi đã bật Supabase) để người lạ không dùng hết hạn mức.

## Đưa lên mạng (Vercel, miễn phí)

1. Đăng nhập https://vercel.com bằng GitHub → **Add New → Project** → chọn repo `web-study-language`.
2. **Environment Variables**: thêm `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` (giống `.env.local`).
3. **Deploy**. Mỗi lần push lên GitHub, Vercel tự build lại.
4. Trên điện thoại: mở địa chỉ web → menu trình duyệt → **Thêm vào màn hình chính**.

## Học offline & kế hoạch học

- **Cài đặt → Học offline → Tải gói offline**: lưu sẵn bài học, đề luyện và audio của khóa vào máy để học khi không có mạng (chỉ hoạt động trên bản đã build / đã đưa lên mạng, không phải `npm run dev`). Chấm bài bằng AI và đồng bộ cần có mạng.
- **Cài đặt**: đặt ngày thi, số phút/ngày, ngày nghỉ → mục **Kế hoạch** lập lịch từng ngày và tự điều chỉnh theo tiến độ.
- **Cài đặt → Xóa dữ liệu khóa này**: xóa tiến độ trên máy (nên tải file sao lưu trước).

## Nội dung 2 khóa

- VSTEP B2 (`/vstep`): 20 bài, 3 đề thi thử. Nguồn định dạng: `content/vstep-b2/SOURCES.md`.
- HSK 4 (`/hsk4`): 25 bài theo đại cương chính thức, 2 đề thi thử (viết + nói). Nguồn: `content/hsk4/SOURCES.md`.
- Toàn bộ nội dung do AI soạn và soát chéo, đang ở trạng thái nháp — chưa có giáo viên duyệt.

## Cấu trúc chính

- `content/vstep-b2/`, `content/hsk4/` — nội dung 2 khóa (tách biệt): `course.json`, `exams/*.json`, `lessons/<id>/`
- `src/schemas/` — schema kiểm tra dữ liệu (khóa học, đề thi, bài học, 16 loại câu hỏi)
- `src/lib/content/` — đọc & kiểm tra nội dung
- `src/lib/store/` — dữ liệu người học (lưu trên máy trước), `src/lib/sync/` — đồng bộ Supabase
- `src/lib/srs/` — lịch ôn tập FSRS, `src/lib/grading/` — chấm điểm
- `src/app/[course]/` — các trang của mỗi khóa (`/vstep`, `/hsk4`)
- `supabase/schema.sql` — bảng đồng bộ + bảo mật theo tài khoản
- `content/<khóa>/question-bank/<đề>/<phần>.json` — câu luyện thi theo phần (F13); `content/<khóa>/practice/*.json` — chiến thuật từng phần
- `public/audio/` — audio bài Nghe (tạo bằng `scripts/generate_audio.py`)
- `src/lib/ai/` — chấm bài Viết (Gemini / Claude) & bài Nói (Gemini nghe audio), `src/app/api/ai/*` — API chấm
- `src/lib/plan/` — thuật toán kế hoạch học theo ngày thi; `src/lib/offline/` — tải gói offline (service worker ở `public/sw.js`)
- `src/lib/speech/` — ghi âm (MediaRecorder), nhận dạng giọng nói của trình duyệt, lưu file ghi âm (IndexedDB)
