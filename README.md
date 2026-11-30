# Học & Luyện thi — VSTEP B2 · HSK 4 (HSK 3.0)

Web tự học và luyện thi cá nhân. Kế hoạch chi tiết: [plan.md](plan.md).

## Chạy trên máy

```bash
npm install        # lần đầu
npm run dev        # mở http://localhost:3000
```

## Lệnh hay dùng

| Lệnh | Tác dụng |
|---|---|
| `npm run validate` | Kiểm tra toàn bộ nội dung trong `content/` (cấu trúc, đáp án, tag lý thuyết) |
| `npm run build` | Build bản chạy thật (tự chạy `validate` trước) |
| `npm run lint` / `npm run typecheck` | Kiểm tra code |
| `npm run db:validate` | Kiểm tra schema database (`prisma/schema.prisma`) |

## Cấu trúc chính

- `content/vstep-b2/`, `content/hsk4/` — nội dung 2 khóa (tách biệt): `course.json`, `exams/*.json`, `lessons/<id>/`
- `src/schemas/` — schema kiểm tra dữ liệu (khóa học, đề thi, 16 loại câu hỏi)
- `src/lib/content/` — đọc & kiểm tra nội dung
- `src/app/[course]/` — các trang của mỗi khóa (`/vstep`, `/hsk4`)
- `prisma/schema.prisma` — dữ liệu người học (kết nối Supabase ở GĐ 2)
