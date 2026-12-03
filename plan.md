# KẾ HOẠCH THỰC HIỆN — WEB TỰ HỌC & LUYỆN THI VSTEP B2 / HSK 4 (HSK 3.0)

> Phiên bản: 1.1 (khóa HSK 4: nội dung theo đại cương & đề mẫu chính thức, thi thử đủ viết + nói) — 03/12/2026
> Người dùng: 1 người (tự học), dùng trên máy tính **và** điện thoại.
> Giao diện: **tiếng Việt**. Thi dự kiến: **tháng 6/2027**. Làm **khóa VSTEP B2 trước**, HSK 4 sau.

---

## Mục lục
1. [Tổng quan & phạm vi](#1-tổng-quan--phạm-vi)
2. [Nguyên tắc thiết kế](#2-nguyên-tắc-thiết-kế)
3. [Hai khóa học riêng biệt](#3-hai-khóa-học-riêng-biệt)
4. [Cấu trúc đề thi cần mô phỏng](#4-cấu-trúc-đề-thi-cần-mô-phỏng)
5. [Quy trình học của một bài](#5-quy-trình-học-của-một-bài)
6. [Đặc tả chức năng chi tiết](#6-đặc-tả-chức-năng-chi-tiết)
7. [Khung nội dung từng khóa](#7-khung-nội-dung-từng-khóa)
8. [Kiến trúc kỹ thuật](#8-kiến-trúc-kỹ-thuật)
9. [Mô hình dữ liệu](#9-mô-hình-dữ-liệu)
10. [Định dạng file nội dung](#10-định-dạng-file-nội-dung)
11. [AI chấm bài & xử lý giọng nói](#11-ai-chấm-bài--xử-lý-giọng-nói)
12. [Nguồn nội dung & đảm bảo chất lượng](#12-nguồn-nội-dung--đảm-bảo-chất-lượng)
13. [Lộ trình triển khai theo giai đoạn](#13-lộ-trình-triển-khai-theo-giai-đoạn)
14. [Chi phí, rủi ro & cách xử lý](#14-chi-phí-rủi-ro--cách-xử-lý)
15. [Quyết định đã chốt](#15-quyết-định-đã-chốt-review-lần-1)

---

## 1. Tổng quan & phạm vi

### 1.1 Mục tiêu
Xây dựng một web app cá nhân giúp tự học và đạt chứng chỉ:

| Khóa | Chứng chỉ mục tiêu | Kỹ năng |
|---|---|---|
| **Khóa A – VSTEP B2** | VSTEP bậc 4 (B2), điểm trung bình ≥ 6.0/10 | Nghe – Đọc – Viết – Nói |
| **Khóa B – HSK 4** | HSK 3.0 cấp 4 (thi trên máy) + bài thi nói (HSKK/thi nói cấp 4) | Nghe – Đọc – Viết – Nói |

### 1.2 Trong phạm vi
- Học lý thuyết theo bài, bài tập có chấm và giải thích lỗi, liên kết ngược về lý thuyết.
- Ôn tập ngắt quãng (flashcard), sổ lỗi sai.
- Tổng kết cuối bài.
- Luyện thi theo từng dạng câu, đề tổng hợp, thi thử mô phỏng giống thi thật trên máy.
- Luyện nói (ghi âm, chấm, hội thoại với AI).
- Theo dõi tiến độ, kế hoạch học theo ngày thi.

### 1.3 Ngoài phạm vi (giai đoạn này)
- Nhiều người dùng, bán khóa học, mạng xã hội.
- App native (iOS/Android) — thay bằng PWA cài được lên điện thoại.
- Sao chép đề thi thật / giáo trình có bản quyền.

---

## 2. Nguyên tắc thiết kế

| # | Nguyên tắc | Lý do |
|---|---|---|
| 1 | **Hai khóa học tách biệt hoàn toàn** về nội dung, tiến độ, thẻ ôn tập, sổ lỗi, đề thi | Không bị lẫn khi học; mỗi khóa có lộ trình và ngày thi riêng |
| 2 | **Lõi kỹ thuật dùng chung** (component câu hỏi, chấm điểm, SRS, ghi âm) | Viết 1 lần, dùng cho cả 2 khóa → ít code, ít lỗi |
| 3 | **Nội dung là dữ liệu** (JSON/MDX), không viết cứng trong code | Thêm bài/đề chỉ cần thêm file |
| 4 | **Cấu trúc đề thi là file cấu hình** | HSK 3.0 còn thay đổi (điểm đỗ, thi nói) → sửa cấu hình, không sửa code |
| 5 | **Chạy được khi chưa có API key** | AI chấm bài/chấm phát âm là phần "cắm thêm" |
| 6 | **Mobile-first**, thi thử tối ưu cho máy tính | Học vặt trên điện thoại, thi thử giống phòng thi |
| 7 | **Mọi câu hỏi đều gắn tag lý thuyết** | Để giải thích lỗi trỏ đúng về phần lý thuyết và thống kê điểm yếu |

---

## 3. Hai khóa học riêng biệt

### 3.1 Cách tách
```
Trang chủ (/)
 ├─ [Thẻ] Khóa VSTEP B2   → /vstep/...   (giao diện tông xanh dương, tiếng Việt + tiếng Anh)
 └─ [Thẻ] Khóa HSK 4      → /hsk4/...    (giao diện tông đỏ, tiếng Việt + tiếng Trung + pinyin)
```

Mỗi khóa có **bộ menu riêng, đầy đủ**:

| Mục | VSTEP B2 (`/vstep`) | HSK 4 (`/hsk4`) |
|---|---|---|
| Tổng quan (dashboard) | `/vstep` | `/hsk4` |
| Học | `/vstep/learn` | `/hsk4/learn` |
| Ôn tập hôm nay | `/vstep/review` | `/hsk4/review` |
| Sổ lỗi sai | `/vstep/mistakes` | `/hsk4/mistakes` |
| Từ vựng | `/vstep/vocab` | `/hsk4/vocab` (kèm chữ Hán, pinyin, nét viết) |
| Sổ tay ngữ pháp | `/vstep/grammar` | `/hsk4/grammar` |
| Luyện theo dạng | `/vstep/practice` | `/hsk4/practice` |
| Luyện nói | `/vstep/speaking` | `/hsk4/speaking` |
| Thi thử | `/vstep/mock` | `/hsk4/mock` |
| Cài đặt khóa | ngày thi, mục tiêu điểm, số phút/ngày | ngày thi, mục tiêu điểm, số phút/ngày |

### 3.2 Những gì **tách riêng** theo khóa
- Thư mục nội dung: `content/vstep-b2/` và `content/hsk4/`.
- Dữ liệu người học: mọi bảng tiến độ/lần làm bài/thẻ ôn/lỗi sai đều có `courseId` → truy vấn luôn lọc theo khóa.
- Ngân hàng lý thuyết (ID riêng: `EN-...` và `ZH-...`), ngân hàng câu hỏi, đề thi thử.
- Prompt AI chấm bài (rubric VSTEP ≠ rubric HSK).
- Kế hoạch học hằng ngày, chuỗi ngày học (streak), thống kê.

### 3.3 Những gì **dùng chung** (chỉ ở tầng code)
- Component hiển thị các loại câu hỏi, trình phát audio, máy ghi âm, đồng hồ thi.
- Bộ chấm điểm khách quan, thuật toán ôn tập FSRS.
- Đăng nhập, cài đặt chung (giao diện sáng/tối, cỡ chữ, key API).

---

## 4. Cấu trúc đề thi cần mô phỏng

### 4.1 VSTEP bậc 3–5 (mục tiêu B2)

| Kỹ năng | Thời gian | Cấu trúc | Quy tắc khi thi |
|---|---|---|---|
| **Nghe** | ~40 phút | P1: 8 thông báo/hướng dẫn ngắn (8 câu)<br>P2: 3 hội thoại (12 câu)<br>P3: 3 bài giảng/nói chuyện (15 câu) — tổng 35 câu | Audio **chỉ phát 1 lần**, có thời gian đọc câu hỏi trước |
| **Đọc** | 60 phút | 4 bài đọc × 10 câu = 40 câu, độ khó tăng dần | Được quay lại câu trước trong cùng phần |
| **Viết** | 60 phút | Task 1: thư/email ≥120 từ<br>Task 2: bài luận ≥250 từ (**trọng số gấp đôi**) | Có bộ đếm từ |
| **Nói** | ~12 phút | P1: tương tác xã hội (2 chủ đề, 3 câu hỏi/chủ đề) — ~3 phút<br>P2: thảo luận giải pháp (chọn 1/3 phương án, giải thích) — ~4 phút<br>P3: phát triển chủ đề theo sơ đồ ý + câu hỏi mở rộng — ~5 phút | Có 1 phút chuẩn bị ở P2/P3; ghi âm liên tục |
| **Quy đổi** | | Mỗi kỹ năng thang 10; điểm chung = trung bình 4 kỹ năng, làm tròn 0.5 | **B1: 4.0–5.5 · B2: 6.0–8.0 · C1: 8.5–10** |
| **Tổng thời gian** | ~2 giờ 50 phút | Nghe → Đọc → Viết liền nhau; Nói thường thi riêng | |

> Bảng quy đổi số câu đúng Nghe/Đọc → thang 10 không được công bố chi tiết → web dùng quy đổi tuyến tính (điểm = số câu đúng / tổng × 10, làm tròn 0.5) và ghi chú "ước tính".

### 4.2 HSK 3.0 cấp 4 (theo tài liệu chính thức 汉考国际, phát hành 12/2025, áp dụng 07/2026)

| Phần | Dạng câu | Số câu | Thời gian |
|---|---|---|---|
| **听力 Nghe** | P1: hội thoại ngắn + câu hỏi, chọn A–D (14)<br>P2: đoạn độc thoại / đoạn văn, 1–2 câu hỏi mỗi đoạn (18) | 32 | ~20 phút |
| **阅读 Đọc** | P1: chọn từ điền chỗ trống (câu đơn / hội thoại) (10)<br>P2: đọc đoạn ngắn trả lời câu hỏi (15)<br>P3: chọn câu điền vào chỗ trống trong bài văn (7) | 32 | 30 phút |
| **写作 Viết** | P1: cho 1 từ (có thể kèm tranh) → viết 1 câu hoàn chỉnh (5)<br>P2: viết đoạn văn ≥80 chữ theo đề (1) | 6 | 25 phút |
| **Tổng** | | **70** | **~85 phút** (gồm thời gian điền thông tin) |

> ⚠️ **Chưa xác nhận chính thức:** điểm đỗ (một số nguồn nói 180/300) và cách tính điểm từng phần → để trong file cấu hình, đánh dấu `"verified": false`, hiển thị ghi chú "ước tính" trên báo cáo.

### 4.3 Thi nói tiếng Trung (HSKK Trung cấp — tạm dùng cho đến khi có đề mẫu thi nói HSK 3.0 cấp 4)

| Phần | Nhiệm vụ | Số câu | Thời gian |
|---|---|---|---|
| Chuẩn bị | Xem đề P2, P3 | — | 10 phút |
| P1 听后重复 | Nghe câu và nhắc lại | 10 | ~5 phút |
| P2 看图说话 | Nhìn tranh nói | 2 | 2 phút/tranh |
| P3 回答问题 | Trả lời câu hỏi (đọc trên đề) | 2 | 2 phút/câu |
| Điểm | | | Thang 100, đạt ≥ 60 |

> Khi 汉考国际 công bố đề mẫu thi nói HSK 3.0 cấp 4, chỉ cần thêm file `content/hsk4/exams/speaking-v3.json`.

---

## 5. Quy trình học của một bài

```
 ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
 │ 1. Lý thuyết │→ │ 2. Kiểm tra  │→ │ 3. Bài tập   │→ │ 4. Chấm & giải   │
 │  (theo mục)  │  │   nhanh      │  │  (nhiều dạng)│  │  thích lỗi sai   │
 └──────────────┘  └──────────────┘  └──────────────┘  └────────┬─────────┘
        ▲                                                       │ câu sai
        │ link "xem lại lý thuyết"                              ▼
        └──────────────────────────────────────────────  Sổ lỗi sai + bài tập tương tự
                                                                │
 ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
 │ 7. Ôn tập    │← │ 6. Tổng kết  │← │ 5. Áp dụng   │←──────────┘
 │ ngắt quãng   │  │   cuối bài   │  │   thực tế    │
 └──────────────┘  └──────────────┘  └──────────────┘
```

Điều kiện mở khóa bài tiếp theo (có thể tắt trong cài đặt): hoàn thành bước 1–6 và đạt ≥ 70% ở bước 3.

---

## 6. Đặc tả chức năng chi tiết

> Mỗi chức năng gồm: **Mô tả** – **Tác dụng** – **Cách thực hiện** – **Tiêu chí hoàn thành**.
> Tất cả chức năng dưới đây có ở **cả hai khóa**, trừ khi ghi rõ.

### F01. Trang chọn khóa học & đăng nhập
- **Mô tả:** Trang chủ hiển thị 2 thẻ khóa học (tiến độ %, số ngày còn lại đến ngày thi, số thẻ cần ôn hôm nay). Đăng nhập (email, không mật khẩu) chỉ để đồng bộ giữa các thiết bị — không đăng nhập vẫn học được, dữ liệu lưu trên máy.
- **Tác dụng:** Vào đúng khóa nhanh; bảo vệ dữ liệu khi deploy lên mạng.
- **Cách thực hiện:** Supabase Auth; middleware Next.js chặn mọi route khi chưa đăng nhập; chỉ cho phép email của bạn (whitelist trong biến môi trường).
- **Hoàn thành khi:** Đăng nhập trên máy tính và điện thoại, thấy cùng dữ liệu.

### F02. Dashboard của khóa
- **Mô tả:** Tổng quan riêng mỗi khóa: đếm ngược ngày thi, việc cần làm hôm nay, biểu đồ radar 4 kỹ năng, điểm thi thử gần nhất & xu hướng, streak, số từ đã thuộc, top 5 điểm ngữ pháp yếu nhất.
- **Tác dụng:** Biết ngay hôm nay học gì, đang yếu ở đâu, có kịp thi không.
- **Cách thực hiện:** Truy vấn tổng hợp từ `Attempt`, `ReviewCard`, `Mistake` lọc theo `courseId`; biểu đồ bằng Recharts.
- **Hoàn thành khi:** Số liệu đúng sau khi làm bài/ôn tập; hiển thị tốt trên màn hình điện thoại.

### F03. Kiểm tra đầu vào (placement test)
- **Mô tả:** Bài test ~30 phút khi mới vào khóa (đủ 4 kỹ năng, rút gọn).
- **Tác dụng:** Xác định trình độ hiện tại → gợi ý bỏ qua các bài đã vững, ước tính thời gian cần học.
- **Cách thực hiện:** Một đề cấu hình đặc biệt (`placement.json`); kết quả đánh dấu các bài "có thể bỏ qua".
- **Hoàn thành khi:** Sau khi làm, lộ trình học được tạo tự động.

### F04. Học lý thuyết
- **Mô tả:** Bài học chia thành các mục lý thuyết (TheoryPoint), mỗi mục có: giải thích bằng tiếng Việt, công thức/cấu trúc, ví dụ (có audio), lưu ý lỗi hay gặp, mẹo làm bài.
  - HSK: hiển thị chữ Hán + pinyin (bật/tắt pinyin), bấm vào chữ để tra nghĩa, xem thứ tự nét viết.
  - VSTEP: bấm vào từ để tra nghĩa, phiên âm IPA, audio.
- **Tác dụng:** Nắm kiến thức nền có hệ thống, mỗi mục có ID để các phần khác trỏ về.
- **Cách thực hiện:** Nội dung viết bằng MDX; component `<Example>`, `<Formula>`, `<Tip>`, `<Ruby>` (pinyin); audio tạo trước bằng TTS; thứ tự nét chữ dùng thư viện `hanzi-writer`; mỗi mục có anchor `#EN-GR-012` để link trực tiếp.
- **Hoàn thành khi:** Link từ lời giải thích lỗi mở đúng mục lý thuyết và cuộn tới vị trí đó.

### F05. Kiểm tra nhanh sau lý thuyết
- **Mô tả:** 3–5 câu ngắn ngay sau mỗi mục lý thuyết.
- **Tác dụng:** Phát hiện chỗ chưa hiểu ngay lập tức, trước khi làm bài tập lớn.
- **Cách thực hiện:** Dùng chung engine câu hỏi (F07), chế độ "chấm ngay từng câu".
- **Hoàn thành khi:** Sai thì hiển thị giải thích + đoạn lý thuyết liên quan ngay bên dưới.

### F06. Bài tập theo bài học
- **Mô tả:** 15–30 câu/bài, trộn nhiều dạng, độ khó tăng dần, bám theo nội dung bài vừa học.
- **Tác dụng:** Củng cố kiến thức, làm quen dạng câu sẽ gặp trong đề thi.
- **Cách thực hiện:** Danh sách câu trong file bài học; chọn chế độ "chấm từng câu" hoặc "nộp cả bài".
- **Hoàn thành khi:** Kết quả được lưu, câu sai tự vào Sổ lỗi sai.

### F07. Engine câu hỏi (dùng chung)
- **Mô tả:** Bộ component hiển thị và chấm các loại câu:

| Loại (`type`) | Mô tả | Dùng ở |
|---|---|---|
| `single_choice` | Chọn 1 đáp án A–D | Cả hai |
| `multi_choice` | Chọn nhiều đáp án | Bài tập |
| `true_false` | Đúng/sai | Bài tập |
| `fill_blank` | Gõ từ vào chỗ trống | Bài tập |
| `word_bank_fill` | Chọn từ trong ngân hàng từ điền vào câu | HSK Đọc P1 |
| `passage_sentence_fill` | Chọn câu điền vào chỗ trống trong bài văn | HSK Đọc P3 |
| `reading_passage` | Bài đọc + nhóm câu hỏi | VSTEP Đọc, HSK Đọc P2 |
| `listening_group` | Audio + nhóm câu hỏi, giới hạn số lần nghe | Nghe cả hai |
| `sentence_with_word` | Cho từ (± tranh) → viết 1 câu | HSK Viết P1 |
| `reorder` | Kéo thả sắp xếp từ/câu | Bài tập |
| `short_writing` | Viết đoạn ngắn (≥ N chữ) | HSK Viết P2 |
| `letter` / `essay` | Viết thư / luận có đếm từ | VSTEP Viết |
| `repeat_after` | Nghe và nhắc lại (ghi âm) | HSKK P1, shadowing |
| `picture_talk` | Nhìn tranh nói trong N phút | HSKK P2 |
| `open_speaking` | Trả lời nói tự do có giới hạn thời gian | VSTEP Nói, HSKK P3 |

- **Tác dụng:** Mọi phần (bài tập, luyện thi, thi thử) dùng chung → giao diện nhất quán, chỉ làm 1 lần.
- **Cách thực hiện:** Mỗi loại = 1 component React + 1 hàm chấm (`grade(question, response)`); kiểm tra dữ liệu bằng schema Zod; câu khách quan chấm ở client (tức thì) và lưu về server.
- **Hoàn thành khi:** Tất cả loại câu hoạt động trên điện thoại (kéo thả dùng được bằng cảm ứng).

### F08. Chấm bài & giải thích lỗi sai
- **Mô tả:** Sau khi chấm, mỗi câu sai hiển thị:
  1. Bạn chọn/viết gì — đáp án đúng.
  2. **Vì sao sai** (giải thích ngắn bằng tiếng Việt).
  3. **Liên kết lý thuyết**: "Xem lại: Câu điều kiện hỗn hợp (Bài 5, mục 2)".
  4. Nút **"Làm câu tương tự"**.
  - Bài viết/bài nói: điểm theo từng tiêu chí rubric, danh sách lỗi (vị trí, loại lỗi, sửa thành, giải thích, tag lý thuyết), bản viết lại mẫu.
- **Tác dụng:** Hiểu bản chất lỗi chứ không chỉ biết đáp án; biết quay lại học chỗ nào.
- **Cách thực hiện:** Câu khách quan: giải thích viết sẵn trong dữ liệu (`explanation`, `theoryTags`), có thể kèm giải thích cho từng phương án sai. Câu tự luận: gọi AI (mục 11) với danh sách ID lý thuyết hợp lệ để AI chỉ gắn tag có thật. "Câu tương tự": ưu tiên lấy trong ngân hàng câu cùng tag; nếu hết thì AI sinh câu mới (khi có key).
- **Hoàn thành khi:** 100% câu khách quan có giải thích và ít nhất 1 tag lý thuyết.

### F09. Áp dụng thực tế
- **Mô tả:** Cuối mỗi bài có 1–2 nhiệm vụ gắn với đời sống, dùng kiến thức vừa học:
  - VSTEP: viết email cho đồng nghiệp, phản hồi bình luận, đóng vai phỏng vấn xin việc.
  - HSK: nhắn tin WeChat hẹn bạn, gọi món ở nhà hàng, kể về chuyến đi (viết ≥80 chữ).
- **Tác dụng:** Chuyển kiến thức thành khả năng dùng thật, đồng thời luyện dạng Viết/Nói của đề thi.
- **Cách thực hiện:** Câu `short_writing`/`letter`/`open_speaking` hoặc chế độ hội thoại AI (F14) với kịch bản theo bài.
- **Hoàn thành khi:** Có phản hồi (AI hoặc bảng tự kiểm tra checklist nếu chưa có key).

### F10. Tổng kết cuối bài
- **Mô tả:** Trang tóm tắt: các điểm ngữ pháp chính (1–2 dòng mỗi điểm), danh sách từ mới, mẫu câu quan trọng, **lỗi bạn mắc trong bài này**, điểm bài tập.
- **Tác dụng:** Ôn nhanh trước khi thi, nhìn lại toàn bài trong 2 phút.
- **Cách thực hiện:** Phần tĩnh lấy từ trường `summary` của bài; phần cá nhân lấy từ `Mistake` của bài đó. Nút "Thêm tất cả từ mới vào flashcard", nút "In / Xuất PDF" (CSS in ấn).
- **Hoàn thành khi:** Mỗi bài có trang tổng kết; in ra vừa 1–2 trang A4.

### F11. Ôn tập ngắt quãng (flashcard SRS)
- **Mô tả:** Thẻ từ vựng, mẫu câu, chữ Hán, và thẻ "lỗi sai". Mỗi ngày hiện các thẻ đến hạn; tự đánh giá Quên / Khó / Được / Dễ.
  - Kiểu thẻ: nghĩa → từ, từ → nghĩa, nghe → viết, (HSK) chữ Hán → pinyin + thanh điệu, (HSK) viết chữ theo nét.
- **Tác dụng:** Nhớ lâu với ít thời gian nhất; ôn đúng lúc sắp quên.
- **Cách thực hiện:** Thư viện `ts-fsrs`; bảng `ReviewCard` theo khóa; giới hạn thẻ mới/ngày trong cài đặt; dùng được **offline** (PWA lưu tạm, đồng bộ khi có mạng).
- **Hoàn thành khi:** Ôn được trên điện thoại khi không có mạng, đồng bộ lại không mất dữ liệu.

### F12. Sổ lỗi sai
- **Mô tả:** Tất cả câu đã sai, lọc theo kỹ năng / dạng câu / điểm lý thuyết / bài học; thống kê điểm lý thuyết sai nhiều nhất.
- **Tác dụng:** Biết rõ điểm yếu; luyện tập có trọng tâm.
- **Cách thực hiện:** Bảng `Mistake` (đếm số lần sai, lần sai gần nhất, đã khắc phục chưa — làm đúng 2 lần liên tiếp thì đánh dấu "đã khắc phục"). Nút **"Luyện lại điểm yếu"**: tạo đề 10–20 câu từ các tag yếu nhất.
- **Hoàn thành khi:** Câu sai ở bất kỳ đâu (bài tập, luyện thi, thi thử) đều xuất hiện ở đây.

### F13. Luyện thi theo dạng
- **Mô tả:** Chọn đúng 1 phần của đề để luyện, ví dụ "VSTEP Nghe P3", "HSK Đọc P3 – điền câu vào bài văn". Có 2 chế độ: **Học** (xem giải thích ngay, không giới hạn thời gian) và **Thi** (có giờ, chấm cuối).
  - Mỗi dạng có trang **chiến thuật làm bài** (cách đọc câu hỏi trước, từ khóa, bẫy thường gặp, phân bổ thời gian).
- **Tác dụng:** Thành thạo từng dạng câu trước khi làm đề đầy đủ.
- **Cách thực hiện:** Ngân hàng câu hỏi gắn `examPart`; chọn ngẫu nhiên chưa làm / làm sai trước; lưu thời gian làm từng câu.
- **Hoàn thành khi:** Mỗi phần thi có ít nhất 30 câu (hoặc 5 nhóm) để luyện.

### F14. Luyện nói (Speaking Lab)
- **Mô tả:**
  - **Shadowing:** nghe câu mẫu → ghi âm → nghe lại so sánh; hiển thị transcript bạn nói, tô màu từ sai.
  - **Chấm phát âm:** điểm phát âm/độ trôi chảy/đầy đủ; tiếng Trung chấm **thanh điệu từng âm tiết**.
  - **Luyện theo format thi:** VSTEP P1–P3, HSKK P1–P3 với đồng hồ chuẩn bị & nói giống thật.
  - **Hội thoại với AI giám khảo:** AI hỏi, bạn trả lời bằng giọng nói, AI hỏi tiếp; kết thúc có nhận xét theo rubric.
  - **Kho câu trả lời mẫu** & dàn ý cho các chủ đề hay gặp.
- **Tác dụng:** Kỹ năng khó tự luyện nhất → có phản hồi khách quan, quen áp lực thời gian.
- **Cách thực hiện:** `MediaRecorder` ghi âm (webm/mp4 tùy trình duyệt) → upload Supabase Storage → nhận dạng giọng nói (mục 11) → chấm. Khi chưa có key: dùng Web Speech API của trình duyệt để ra transcript + checklist tự đánh giá.
- **Hoàn thành khi:** Ghi âm/chấm hoạt động trên Chrome (Android/PC) và Safari (iPhone).

### F15. Đề tổng hợp
- **Mô tả:** Đề đủ 1 kỹ năng hoặc đủ cả bài thi, bám sát cấu trúc mục 4, làm ở chế độ thường (có thể dừng giữa chừng, xem lời giải).
- **Tác dụng:** Cầu nối giữa luyện theo dạng và thi thử nghiêm ngặt.
- **Cách thực hiện:** Đề lắp từ cấu hình `ExamFormat` + ngân hàng câu (tự động theo độ khó) hoặc đề soạn sẵn.
- **Hoàn thành khi:** Mỗi khóa có ≥ 10 đề tổng hợp.

### F16. Thi thử mô phỏng

> **Đã làm (GĐ 5):** bộ máy thi (`src/components/exam/`): màn hình chờ (chọn Thi thật / Đề tổng hợp, chọn phần, thông tin thí sinh, toàn màn hình) →
> hướng dẫn từng phần → làm bài → nộp phần (khóa) → báo cáo. Mỗi lần thi lưu liên tục (nhóm dữ liệu `attempts`, đồng bộ) kèm mốc thời gian thật của
> phần → đóng tab / mất mạng mở lại vẫn làm tiếp, đồng hồ vẫn đúng. Nghe thi thật tự chạy (đọc câu hỏi → audio 1 lần → trả lời → nhóm kế);
> Đọc có bảng điều hướng + đánh dấu câu; Viết 2 bài có đếm từ; Nói chạy liền 3 phần như phòng thi. Đếm số lần rời tab.
> Báo cáo: điểm 4 kỹ năng (Nghe/Đọc quy đổi tuyến tính; Viết = (Task1 + 2×Task2)/3, Nói do AI chấm — chấm ở báo cáo, có thể thử lại),
> điểm chung + bậc + đạt B2 hay chưa, thời gian từng phần, độ chính xác từng phần thi, điểm lý thuyết hay sai, xem lời giải, so sánh các lần thi.
> Audio của bộ đề tự tạo ngắn hơn đề thật (~20 phút so với 40 phút).
- **Mô tả:** Mô phỏng phòng thi trên máy:
  - Màn hình chờ + hướng dẫn giống thật, nhập thông tin thí sinh (tập thói quen).
  - Đồng hồ đếm ngược từng phần; hết giờ tự nộp và **khóa phần trước**.
  - Nghe: audio tự phát, **không tạm dừng/tua**, số lần phát đúng quy định; có khoảng đọc câu hỏi.
  - Bảng điều hướng câu, đánh dấu câu xem lại.
  - Chế độ toàn màn hình, cảnh báo khi rời tab (ghi lại số lần rời tab).
  - Nói: ghi âm liên tục theo kịch bản thời gian, không được ghi lại.
  - Giao diện nhập tiếng Trung: hỗ trợ gõ pinyin (bộ gõ hệ điều hành) giống thi trên máy.
- **Tác dụng:** Quen quy trình & áp lực thời gian, tạo thói quen làm bài như thi thật.
- **Cách thực hiện:** "Exam runner" là máy trạng thái (state machine): `intro → section[i].instructions → section[i].running → section[i].locked → ... → result`. Trạng thái lưu liên tục vào DB để lỡ tắt trình duyệt vẫn tiếp tục được (đồng hồ tính theo thời gian server).
- **Báo cáo sau thi:** điểm từng kỹ năng quy đổi theo thang thật, đạt/chưa đạt, thời gian làm từng câu, so sánh với các lần trước, danh sách lỗi theo tag → nút "Luyện lại".
- **Hoàn thành khi:** Thi thử trọn bộ VSTEP (~2h50) và HSK4 (~85 phút + thi nói) không lỗi, điểm quy đổi đúng.

### F17. Kế hoạch học theo ngày thi
- **Mô tả:** Nhập ngày thi + số phút học/ngày → tạo lịch: bài học mới, ôn tập, luyện thi, thi thử định kỳ (ví dụ 1 đề/2 tuần, 1 đề/tuần ở tháng cuối).
- **Tác dụng:** Không phải tự nghĩ hôm nay học gì; biết có đang chậm tiến độ không.
- **Cách thực hiện:** Thuật toán đơn giản chia số bài còn lại cho số ngày còn lại; tự điều chỉnh khi bị chậm.
- **Hoàn thành khi:** Dashboard hiện "Việc hôm nay" đúng theo kế hoạch.
- **Đã làm (GĐ 6):** `src/lib/plan/schedule.ts` (hàm thuần, có test). Tính lại MỖI LẦN mở trang từ tiến độ thật nên tự điều chỉnh. Giai đoạn: học bài → luyện thi (~35% thời gian còn lại, xoay Nghe/Đọc/Viết/Nói/Sổ lỗi sai) → nước rút 3 ngày cuối → ngày thi; mỗi ngày có khối ôn flashcard (25% quỹ phút); thi thử mỗi 14 ngày (7 ngày trong 28 ngày cuối); bỏ qua ngày nghỉ trong tuần (Cài đặt). Học chậm → cảnh báo cần bao nhiêu phút/ngày. Trang `/<khóa>/plan` + khối "Kế hoạch hôm nay" ở Tổng quan. Giới hạn: bài chưa có nội dung vẫn được xếp lịch nhưng gắn "Sắp có".

### F18. Từ điển & sổ từ vựng
- **Mô tả:** Danh sách từ vựng của khóa (VSTEP: từ B1–B2 theo chủ đề; HSK: từ cấp 1–4 theo chuẩn HSK 3.0), trạng thái đã học/đang học/chưa học, tìm kiếm.
- **Tác dụng:** Kiểm soát lượng từ vựng cần cho kỳ thi.
- **Cách thực hiện:** File `vocab.json` mỗi khóa; liên kết với thẻ SRS.
- **Hoàn thành khi:** Tra được bất kỳ từ nào trong danh sách, thêm vào flashcard 1 chạm.

### F19. Cài đặt & dữ liệu
- **Mô tả:** Cài đặt chung (giao diện sáng/tối, cỡ chữ, bật/tắt pinyin mặc định, nhập API key) và cài đặt riêng từng khóa. Xuất/nhập dữ liệu học (JSON) để sao lưu.
- **Tác dụng:** Tùy biến theo thói quen; không mất dữ liệu.
- **Cách thực hiện:** API key lưu ở biến môi trường server (không lưu ở trình duyệt).
- **Hoàn thành khi:** Sao lưu/khôi phục thành công.
- **Đã làm (GĐ 6):** sao lưu/khôi phục JSON, ngày nghỉ trong tuần, **xóa dữ liệu học từng khóa** (có hộp xác nhận; nếu đã đăng nhập thì bản trên đám mây tải lại ở lần đồng bộ sau). Giao diện chỉ có chế độ sáng (theo yêu cầu).

### F20. PWA & dùng trên điện thoại
- **Mô tả:** Cài web lên màn hình chính, mở toàn màn hình như app; ôn flashcard và đọc lý thuyết đã tải khi offline.
- **Tác dụng:** Tận dụng thời gian rảnh (đi xe, chờ đợi) để ôn tập, kể cả khi mất mạng.
- **Cách thực hiện:** `manifest.json`, service worker (Serwist), cache nội dung bài học, hàng đợi đồng bộ khi offline.
- **Hoàn thành khi:** Cài được trên Android và iPhone; tắt mạng vẫn ôn được thẻ.
- **Đã làm (GĐ 6):** nút **Tải gói offline** (Cài đặt) lưu sẵn mọi trang + file JS/CSS + audio Nghe của khóa vào Cache Storage (`src/lib/offline/pack.ts`); service worker viết tay (`public/sw.js`): trang "mạng trước, tối đa 4 giây", file tĩnh/audio "cache trước", audio hỗ trợ Range để tua. Playwright kiểm tra: tải gói → tắt mạng → mở bài học, đề luyện, thi thử, audio có tua, làm bài vẫn ghi tiến độ. Giới hạn: chấm AI và đồng bộ cần mạng; Safari/iOS có thể tự xóa cache nếu lâu không mở.
- **Tối ưu tốc độ (GĐ 6):** bỏ next/font Noto Sans SC (CSS mỗi trang 314 KB → 42 KB giải nén; chữ Hán dùng phông có sẵn trên máy), nạp muộn thư viện Supabase (~64 KB nén) khỏi đường tải đầu. JS còn ~1,1 MB giải nén mỗi trang (~400 KB nén).

### F21. Sổ tay ngữ pháp (mới — bổ sung sau review)
- **Mô tả:** Trang tra cứu toàn bộ điểm ngữ pháp của khóa, không phụ thuộc thứ tự bài: tìm kiếm, lọc theo nhóm/cấp/bài; mỗi điểm hiển thị **mức thành thạo** (màu đỏ/vàng/xanh), số lần sai, link về bài học và nút "Luyện điểm này" (10 câu theo 5 bậc ở mục 7.3d).
- **Tác dụng:** Ôn ngữ pháp theo chủ đề trước khi viết/nói; nhìn thấy ngay điểm ngữ pháp nào còn yếu.
- **Cách thực hiện:** Tổng hợp từ các file `theory.json` (lọc loại `grammar`); mức thành thạo tính theo mục 7.3e từ `Answer` + `Mistake` + lỗi AI trong `Answer.feedback`. Route `/vstep/grammar`, `/hsk4/grammar`.
- **Hoàn thành khi:** Mọi điểm ngữ pháp của khóa đều có trang riêng, có bài luyện, có mức thành thạo.

---

## 7. Khung nội dung từng khóa

> Đây là khung dự kiến; nội dung chi tiết sẽ sản xuất dần (mục 12).

### 7.1 Khóa A — VSTEP B2 (~16 unit + 4 module chiến thuật)

**Mỗi unit gồm:** Từ vựng chủ đề (~40 từ) · 1–2 điểm ngữ pháp B2 · Đọc · Nghe · Viết · Nói · Tổng kết.

| Unit | Chủ đề | Ngữ pháp trọng tâm (ví dụ) | Viết |
|---|---|---|---|
| 1 | Bản thân & các mối quan hệ | Thì hiện tại & quá khứ (ôn + nâng cao) | Email giới thiệu bản thân |
| 2 | Giáo dục & học tập | Thì hoàn thành & hoàn thành tiếp diễn | Thư hỏi thông tin khóa học |
| 3 | Công việc & nghề nghiệp | Câu bị động nâng cao | Thư xin việc |
| 4 | Công nghệ | Mệnh đề quan hệ (xác định/không xác định, rút gọn) | Luận: ưu – nhược điểm |
| 5 | Môi trường | Câu điều kiện 0–3 & hỗn hợp | Luận: nguyên nhân – giải pháp |
| 6 | Sức khỏe & lối sống | Động từ khuyết thiếu chỉ suy đoán | Thư khuyên nhủ |
| 7 | Du lịch & văn hóa | Câu tường thuật | Thư phàn nàn |
| 8 | Truyền thông & mạng xã hội | Danh động từ & động từ nguyên mẫu | Luận: đồng ý/không đồng ý |
| 9 | Đô thị & giao thông | So sánh nâng cao, cấu trúc nhấn mạnh | Luận: thảo luận 2 quan điểm |
| 10 | Kinh tế & tiêu dùng | Đảo ngữ | Thư đề nghị/yêu cầu |
| 11 | Khoa học & khám phá | Mệnh đề danh ngữ | Luận: vấn đề – giải pháp |
| 12 | Gia đình & xã hội | Câu ước, giả định (wish, if only, it's time) | Thư cảm ơn/xin lỗi |
| 13 | Thể thao & giải trí | Cụm động từ thường gặp | Luận tổng hợp |
| 14 | Nghệ thuật & di sản | Liên từ & từ nối (coherence) | Luận tổng hợp |
| 15 | Toàn cầu hóa | Collocations B2 | Luận tổng hợp |
| 16 | Ôn tập tổng hợp | Ôn toàn bộ | Đề hoàn chỉnh |

**Module chiến thuật (không theo chủ đề):** S1 Chiến thuật Nghe (từng part) · S2 Chiến thuật Đọc (skimming, scanning, câu hỏi suy luận, từ vựng trong ngữ cảnh) · S3 Viết thư & luận (cấu trúc, rubric, mẫu câu ghi điểm) · S4 Nói (cấu trúc trả lời, từ nối, kéo dài câu trả lời).

### 7.2 Khóa B — HSK 4 (HSK 3.0) (~20 bài + 4 module chiến thuật + nền tảng)

- **Phạm vi từ vựng theo chuẩn HSK 3.0:** cấp 4 tích lũy khoảng **3.245 từ** (cấp 1–3 khoảng 2.245 + cấp 4 khoảng 1.000), khoảng 1.200 chữ Hán.
- **Người học đã có nền HSK 1–3** → không dạy lại từ đầu. Bài 0 đổi thành **"Ôn nhanh & lấp lỗ hổng HSK 1–3"**: kiểm tra đầu vào (F03) theo từ vựng/ngữ pháp cấp 1–3 chuẩn HSK 3.0 (chuẩn mới bổ sung nhiều từ so với HSK 2.0), từ nào chưa biết tự đưa vào flashcard; trọng tâm khóa là **~1.000 từ mới cấp 4** + ngữ pháp cấp 4.
- **Mỗi bài gồm:** Từ mới (~50 từ, chữ Hán + pinyin + Hán Việt + nghĩa) · 2–3 điểm ngữ pháp · Hội thoại/bài đọc · Nghe · Viết (câu với từ cho sẵn + đoạn ≥80 chữ) · Nói (shadowing + HSKK) · Tổng kết.

| Bài | Chủ đề | Ngữ pháp trọng tâm (ví dụ) |
|---|---|---|
| 0 | Ôn nhanh HSK 1–3 (theo chuẩn 3.0), luyện gõ pinyin, thanh điệu khó | Ôn ngữ pháp cấp 1–3 hay sai |
| 1 | Gia đình & bạn bè | 不但…而且…, 既…又… |
| 2 | Trường học & thi cử | 把字句 (nâng cao) |
| 3 | Công việc & phỏng vấn | 被字句, 让/叫 bị động |
| 4 | Mua sắm & giá cả | Bổ ngữ kết quả, bổ ngữ khả năng |
| 5 | Nhà ở & thuê nhà | Bổ ngữ xu hướng (kép) |
| 6 | Sức khỏe & bệnh viện | 只要…就…, 只有…才… |
| 7 | Giao thông & chỉ đường | 离, 从…到…, 往 |
| 8 | Ăn uống & nhà hàng | 连…都/也… |
| 9 | Du lịch | 一…就…, 刚/刚才 |
| 10 | Thời tiết & môi trường | 越来越…, 越…越… |
| 11 | Thể thao & sở thích | Bổ ngữ trình độ (得) |
| 12 | Mạng & công nghệ | 无论…都…, 不管…也… |
| 13 | Văn hóa & lễ tết | 是…的 (nhấn mạnh) |
| 14 | Tình cảm & quan hệ | 即使…也…, 尽管…但是… |
| 15 | Tiền bạc & ngân hàng | 除了…以外, 既然…就… |
| 16 | Tin tức & xã hội | 对于, 关于, 至于 |
| 17 | Tính cách & con người | Phó từ ngữ khí: 竟然, 难道, 到底 |
| 18 | Kế hoạch & mục tiêu | 为了, 以便, 免得 |
| 19 | Khoa học & đời sống | So sánh: 比, 没有, 跟…一样, 不如 |
| 20 | Ôn tập tổng hợp | Ôn toàn bộ |

**Module chiến thuật:** S1 Nghe (P1 hội thoại, P2 đoạn văn) · S2 Đọc (P1 ngân hàng từ, P2 đọc hiểu, P3 điền câu vào bài) · S3 Viết (câu với từ cho sẵn, đoạn ≥80 chữ: dàn ý 3 phần, mẫu câu) · S4 Nói/HSKK (nhắc lại câu, kể theo tranh, trả lời câu hỏi 2 phút).

> Danh sách điểm ngữ pháp sẽ được đối chiếu lại với **đề cương ngữ pháp chính thức HSK 3.0** trước khi sản xuất nội dung.

### 7.3 Ngữ pháp — nguồn, vai trò trong đề thi, cách học

#### 0) Ngữ pháp gắn với bài học theo chủ đề như thế nào?
- **Học chung trong bài chủ đề:** mỗi unit/bài có 1–3 điểm ngữ pháp được **chọn cho hợp chủ đề**, và ví dụ, bài đọc, bài nghe, bài tập đều dùng từ vựng của chủ đề đó. Ví dụ: Unit 5 *Môi trường* học câu điều kiện ("If we don't reduce plastic, …"); bài 6 HSK *Sức khỏe* học 只要…就… ("只要每天运动，身体就会好").
- **Mỗi điểm ngữ pháp có đúng 1 "bài gốc"** (nơi dạy lần đầu, đầy đủ) → không dạy trùng.
- **Ôn xoắn ốc:** điểm đã học được **gặp lại** trong bài đọc/bài tập của 2–3 bài sau (khoảng 20% câu bài tập là ôn ngữ pháp cũ) → không quên.
- **Tra cứu theo nhóm ngữ pháp:** Sổ tay ngữ pháp (F21) sắp xếp lại cùng nội dung đó theo nhóm (thì, bị động, mệnh đề…/补语, 关联词…) để ôn theo hệ thống, ví dụ trước khi viết bài luận muốn xem hết các cấu trúc nhấn mạnh.

```
 Unit 5 – Môi trường
 ├─ Từ vựng chủ đề (pollution, renewable, …)
 ├─ Ngữ pháp: Câu điều kiện 0–3 & hỗn hợp   ← bài gốc của điểm EN-GR-COND-*
 ├─ Đọc / Nghe: bài về môi trường, có dùng câu điều kiện
 ├─ Bài tập: 80% ngữ pháp & từ của unit 5 + 20% ôn unit 3–4
 ├─ Viết: luận "nguyên nhân – giải pháp" (yêu cầu dùng ≥2 câu điều kiện)
 ├─ Nói: thảo luận giải pháp (VSTEP Part 2)
 └─ Tổng kết
```

#### a) Ngữ pháp được kiểm tra ở đâu trong đề?

| | VSTEP B2 | HSK 4 (3.0) |
|---|---|---|
| Phần thi riêng về ngữ pháp | **Không có** | **Không có** |
| Kiểm tra trực tiếp | — | Đọc P1 (chọn từ điền chỗ trống: hư từ, liên từ, bổ ngữ); Viết P1 (đặt câu với từ cho sẵn) |
| Kiểm tra gián tiếp | Đọc/Nghe (hiểu câu phức, mệnh đề, đảo ngữ) | Đọc P2–P3 (liên từ, quan hệ câu), Nghe |
| Chấm theo tiêu chí | **Viết & Nói: tiêu chí "Ngữ pháp" = độ đa dạng + độ chính xác** (chiếm ~1/4 điểm mỗi bài) | Viết P2, thi nói: độ chính xác ngữ pháp |

→ **Hệ quả cho cách dạy:** VSTEP cần học ngữ pháp để **dùng được khi viết/nói** (không chỉ chọn đáp án); HSK cần cả **nhận diện nhanh** (Đọc P1) lẫn **đặt câu đúng** (Viết P1).

#### b) Nguồn ngữ pháp

| | Nguồn chuẩn (xác định phạm vi & cấp độ) | Sách tham khảo đối chiếu (bạn có thể mua) |
|---|---|---|
| VSTEP B2 | • **English Grammar Profile** (Cambridge, miễn phí): hàng nghìn điểm ngữ pháp gắn cấp A1–C2, xây từ bài thi thật của người học<br>• Khung năng lực 6 bậc (TT 01/2014): mô tả yêu cầu ngữ pháp bậc 4 | *English Grammar in Use* (Murphy), *Advanced Grammar in Use* (Hewings) |
| HSK 4 | • **GF0025-2021**: phần 语法等级大纲, liệt kê điểm ngữ pháp **từng cấp** → nguồn chính thức duy nhất cho phạm vi ngữ pháp cấp 4 | 《实用现代汉语语法》(刘月华) để tra cứu; giáo trình HSK chuẩn 3.0 khi phát hành |

Mỗi điểm ngữ pháp trong web có trường `source` ghi rõ mục tương ứng trong English Grammar Profile / GF0025-2021, để kiểm tra lại được.

#### c) Cấu trúc một điểm ngữ pháp
1. **Cấu trúc** (công thức) + **ý nghĩa/khi nào dùng**
2. **Ví dụ** (3–5 câu, có audio; HSK có pinyin, nghĩa tiếng Việt)
3. **Phân biệt** với điểm dễ nhầm (ví dụ: *used to / be used to / get used to*; 了 động thái vs 了 ngữ khí; 的/地/得)
4. **Lỗi người Việt hay mắc** (do ảnh hưởng tiếng Việt) — ví dụ:
   - Tiếng Anh: bỏ mạo từ, quên chia động từ/số nhiều, dùng sai thì, dịch word-by-word ("I very like").
   - Tiếng Trung: đặt trạng ngữ thời gian/địa điểm sau động từ (theo trật tự tiếng Việt), dùng 是 trước tính từ, thiếu lượng từ, nhầm từ Hán Việt giống mặt chữ khác nghĩa.
5. **Dùng trong đề thi**: điểm này xuất hiện ở dạng câu nào, mẹo nhận diện.
6. **Mẫu câu "ghi điểm"** cho Viết/Nói (VSTEP: câu điều kiện, đảo ngữ, mệnh đề quan hệ rút gọn để tăng điểm tiêu chí ngữ pháp).

#### d) Bài tập ngữ pháp theo 5 bậc (từ dễ đến khó)
| Bậc | Dạng | Ví dụ |
|---|---|---|
| 1. Nhận diện | Câu nào đúng/sai? Gạch chân cấu trúc | true_false, single_choice |
| 2. Chọn | Chọn dạng đúng điền chỗ trống | single_choice, word_bank_fill |
| 3. Biến đổi | Viết lại câu giữ nguyên nghĩa (chủ động → bị động, 把 ↔ câu thường) | fill_blank, short_writing |
| 4. Sản xuất có kiểm soát | Sắp xếp từ thành câu, đặt câu với từ/cấu trúc cho sẵn | reorder, sentence_with_word |
| 5. Sản xuất tự do | Viết đoạn/nói 1 phút **bắt buộc dùng** cấu trúc vừa học → AI kiểm tra đã dùng đúng chưa | short_writing, open_speaking |

#### e) Theo dõi mức thành thạo từng điểm ngữ pháp
- Mỗi điểm có **mức thành thạo 0–100%**, tính từ: tỷ lệ đúng ở các câu có tag đó + **lỗi ngữ pháp AI phát hiện trong bài Viết/Nói** (gắn cùng tag).
- Điểm < 60% → tự đưa vào "Luyện lại điểm yếu" và tạo thẻ ôn tập dạng câu (F11).
- Xem toàn cảnh ở **Sổ tay ngữ pháp** (F21).

#### f) Danh sách ngữ pháp dự kiến — VSTEP B2 (đối chiếu English Grammar Profile B1–B2 khi soạn)

| Nhóm | Điểm ngữ pháp | Unit |
|---|---|---|
| Thì | Ôn các thì hiện tại/quá khứ; hoàn thành & hoàn thành tiếp diễn; tương lai (will / be going to / hiện tại tiếp diễn / tương lai tiếp diễn & hoàn thành); thói quen quá khứ (used to, would) | 1, 2 |
| Bị động | Bị động các thì; bị động với động từ khuyết thiếu; *It is said that… / He is believed to…*; *have/get something done* | 3 |
| Mệnh đề | Mệnh đề quan hệ xác định/không xác định; rút gọn mệnh đề quan hệ (V-ing/V3/to V); mệnh đề danh ngữ (what, whether, that) | 4, 11 |
| Câu điều kiện | Loại 0–3; hỗn hợp; *unless, provided that, as long as, otherwise* | 5 |
| Khuyết thiếu | Suy đoán hiện tại & quá khứ (must/might/can't have done); nghĩa vụ, lời khuyên (should have done, needn't have) | 6 |
| Tường thuật | Lùi thì; câu hỏi tường thuật; động từ tường thuật (suggest, deny, admit, warn…) | 7 |
| Động từ | V-ing vs to V (remember/stop/try…); cụm động từ thường gặp B2 | 8, 13 |
| So sánh & nhấn mạnh | So sánh kép (the more… the more), so sánh nhấn mạnh (far/much/a lot); câu chẻ (*It is… that…, What I need is…*) | 9 |
| Đảo ngữ | *Not only… but also, Never/Rarely, No sooner… than, Hardly… when, Only when* | 10 |
| Giả định | *wish / if only / it's (high) time / would rather* | 12 |
| Liên kết | Từ nối: tương phản (although, despite, whereas), nguyên nhân–kết quả, bổ sung; mạo từ & lượng từ (lỗi người Việt) | 14 |
| Collocations | Collocations động từ/danh từ B2 theo chủ đề | 15 |

#### g) Danh sách ngữ pháp dự kiến — HSK 4

- Danh sách cuối cùng sẽ lấy **nguyên văn từ phần ngữ pháp cấp 4 của GF0025-2021** (khoảng vài chục điểm), sau đó phân vào 20 bài. Các điểm trong bảng mục 7.2 chỉ là bản nháp ban đầu.
- Bài 0 có thêm phần **ôn các điểm ngữ pháp cấp 1–3 hay sai** (了, 过, 着; bổ ngữ; 比; 的/地/得; trật tự trạng ngữ), lấy từ kết quả kiểm tra đầu vào.

### 7.4 Kỹ năng Viết VSTEP — hướng dẫn viết đúng yêu cầu để đạt điểm cao

> Nội dung này là **module S3** của khóa VSTEP, đồng thời được rải vào cột "Viết" của từng unit (mục 7.1). Mô tả tiêu chí dưới đây là bản tóm tắt; khi soạn sẽ đối chiếu với **tiêu chí chấm Viết chính thức** của VSTEP (mục 12.1).

#### a) Tổng quan 2 bài viết

| | Task 1 – Thư/Email | Task 2 – Bài luận |
|---|---|---|
| Thời gian gợi ý | ~20 phút | ~40 phút |
| Số từ | **≥120** (nên 130–160) | **≥250** (nên 260–300) |
| Trọng số | 1/3 điểm Viết | **2/3 điểm Viết** |
| Mục tiêu | Hoàn thành **đủ các ý đề yêu cầu**, đúng giọng văn | Quan điểm rõ, lập luận có lý do + ví dụ, bố cục chặt |

→ Chiến thuật thời gian: nhiều người làm **Task 2 trước** vì nhiều điểm hơn; web cho chọn thứ tự khi thi thử và thống kê thứ tự nào cho điểm tốt hơn với bạn.

#### b) 4 tiêu chí chấm & yêu cầu cho từng mức

| Tiêu chí | Giám khảo nhìn gì | Để đạt B2 (6.0–7.0) | Để đạt 8.0+ |
|---|---|---|---|
| **Hoàn thành nhiệm vụ** | Trả lời đủ mọi ý của đề, đúng mục đích, đúng giọng văn, đủ số từ; (Task 2) quan điểm rõ, ý được phát triển | Đủ tất cả các ý; quan điểm rõ; mỗi ý có giải thích | Ý phát triển sâu, ví dụ cụ thể, thuyết phục; giọng văn nhất quán |
| **Tổ chức bài** | Chia đoạn, câu chủ đề, từ nối, tham chiếu (this, such, these) | Bố cục rõ, mỗi đoạn 1 ý chính, từ nối dùng đúng | Mạch lạc tự nhiên, từ nối đa dạng không lạm dụng |
| **Từ vựng** | Độ rộng, độ chính xác, collocation, diễn đạt lại đề, chính tả | Từ theo chủ đề đủ dùng, ít lặp, lỗi không gây hiểu sai | Từ ít phổ biến + collocation chính xác, paraphrase linh hoạt |
| **Ngữ pháp** | Đa dạng cấu trúc + tỷ lệ câu không lỗi, dấu câu | Có câu phức (mệnh đề quan hệ, điều kiện, bị động…), lỗi không gây hiểu sai | Nhiều cấu trúc phức dùng chính xác, đa số câu không lỗi |

#### c) Task 1 — dàn bài chung & yêu cầu từng dạng thư

**Dàn bài chung (5 phần):**
```
1. Lời chào            Dear Mr Brown, / Dear Sir or Madam, / Hi Anna,
2. Mở đầu (1–2 câu)    Lý do viết thư / phản hồi thư vừa nhận
3. Thân bài (2–3 đoạn) MỖI đoạn = 1 yêu cầu của đề, theo đúng thứ tự gạch đầu dòng trong đề
4. Kết thư (1–2 câu)   Mong hồi âm / hành động mong đợi / lời hẹn
5. Chào cuối + tên     Yours sincerely, / Yours faithfully, / Best wishes,
```

**Trang trọng vs thân mật:**

| | Trang trọng (formal) | Thân mật (informal) |
|---|---|---|
| Khi nào | Gửi công ty, cơ quan, người lạ, cấp trên | Gửi bạn bè, người thân |
| Mở/kết | Dear Mr/Ms + họ → *Yours sincerely*; Dear Sir or Madam → *Yours faithfully* | Hi/Dear + tên → *Best wishes / Take care / Love* |
| Văn phong | Không viết tắt (I am, do not), câu đầy đủ, lịch sự gián tiếp (*I would be grateful if…*) | Được viết tắt (I'm, can't), câu ngắn, cụm động từ, câu cảm thán |
| Mở đầu mẫu | *I am writing to enquire about / complain about / apply for…* | *Thanks for your email. It was great to hear from you!* |

**Các ý bắt buộc theo dạng thư** (thiếu 1 ý đề yêu cầu = mất điểm nặng nhất ở tiêu chí Hoàn thành nhiệm vụ):

| Dạng | Ý bắt buộc |
|---|---|
| Phàn nàn | Sự việc (thời gian, địa điểm, dịch vụ/sản phẩm) → vấn đề cụ thể → hậu quả/ảnh hưởng → yêu cầu giải quyết (hoàn tiền, đổi, xin lỗi) · giọng lịch sự nhưng kiên quyết |
| Hỏi thông tin | Giới thiệu ngắn + lý do quan tâm → 2–3 câu hỏi cụ thể (câu hỏi gián tiếp: *Could you let me know whether…*) → cảm ơn, mong hồi âm |
| Xin việc / đăng ký | Vị trí + nơi thấy thông tin → kinh nghiệm, kỹ năng phù hợp → lý do muốn tham gia → sẵn sàng phỏng vấn, đính kèm CV |
| Đề nghị / góp ý | Bối cảnh → đề xuất cụ thể → lợi ích của đề xuất → mong được xem xét |
| Khuyên nhủ (thân mật) | Đồng cảm với vấn đề → 2–3 lời khuyên + lý do từng lời khuyên → động viên |
| Mời / nhận lời / từ chối | Sự kiện, thời gian, địa điểm, chi tiết; từ chối phải có lý do + đề xuất thay thế |
| Xin lỗi | Lời xin lỗi → giải thích lý do → đề xuất bù đắp → hứa không lặp lại |
| Cảm ơn | Cảm ơn điều cụ thể → ý nghĩa/tác dụng → đáp lại (mời, tặng quà, hẹn gặp) |
| Kể / mô tả (thân mật) | Trả lời đúng câu hỏi bạn hỏi trong thư: chuyện gì, khi nào, cảm nghĩ |

**Lỗi hay mất điểm Task 1:** thiếu ý đề yêu cầu · sai giọng văn (viết thân mật cho công ty) · dưới 120 từ · chép nguyên câu đề · thiếu lời chào/kết hoặc dùng sai cặp *sincerely/faithfully*.

#### d) Task 2 — dàn bài theo từng dạng luận

**Khung chung 4–5 đoạn (~260–300 từ):**
```
Mở bài   (40–50 từ)   Diễn đạt lại đề (paraphrase) + câu luận điểm (thesis) nêu rõ hướng bài/quan điểm
Thân 1   (90–110 từ)  Câu chủ đề → Giải thích → Ví dụ cụ thể → Câu chốt (PEEL: Point–Explain–Example–Link)
Thân 2   (90–110 từ)  như trên
(Thân 3)              tùy dạng (phản bác quan điểm ngược lại)
Kết bài  (30–40 từ)   Nhắc lại quan điểm bằng cách diễn đạt khác + tóm tắt ý chính · KHÔNG đưa ý mới
```

| Dạng đề (dấu hiệu nhận biết) | Mở bài phải có | Thân bài | Lưu ý ghi điểm |
|---|---|---|---|
| **Quan điểm** — *Do you agree or disagree? To what extent…?* | Quan điểm rõ ràng (đồng ý / không / đồng ý một phần) | TB1: lý do 1; TB2: lý do 2; (TB3: nêu quan điểm ngược + phản bác) | Giữ quan điểm **nhất quán** từ đầu đến cuối |
| **Thảo luận 2 quan điểm** — *Discuss both views and give your opinion* | Giới thiệu 2 quan điểm + ý kiến cá nhân | TB1: quan điểm A (lý do + ví dụ); TB2: quan điểm B — thường là phía mình ủng hộ | Phải có **ý kiến riêng**, không chỉ liệt kê 2 phía |
| **Lợi – hại** — *advantages and disadvantages; Do the advantages outweigh…?* | Nêu hướng bài; nếu đề hỏi *outweigh* → nói rõ bên nào hơn | TB1: lợi ích; TB2: tác hại | Dạng *outweigh* thiếu kết luận cân nhắc = chưa hoàn thành đề |
| **Nguyên nhân / vấn đề – giải pháp** — *What are the causes/problems… What can be done?* | Nêu sẽ bàn nguyên nhân và giải pháp | TB1: 2 nguyên nhân/vấn đề; TB2: giải pháp **tương ứng** từng nguyên nhân | Giải pháp cụ thể (ai làm, làm gì), khả thi |
| **Câu hỏi kép** — 2 câu hỏi trong 1 đề | Trả lời ngắn cả 2 câu hỏi | Mỗi câu hỏi 1 đoạn thân, trả lời trực tiếp | Trả lời **cả hai** câu hỏi |

**Lỗi hay mất điểm Task 2:** lạc đề / chỉ trả lời một nửa đề · không có quan điểm hoặc quan điểm mâu thuẫn · liệt kê nhiều ý mà không phát triển · học thuộc đoạn mẫu dài không liên quan đề · thiếu câu phức · đoạn văn quá dài hoặc không chia đoạn · dưới 250 từ.

#### e) Ngân hàng mẫu câu & từ nối (theo chức năng)
- Mở bài / diễn đạt lại đề · Nêu quan điểm · Bổ sung ý · Tương phản · Nguyên nhân – kết quả · Đưa ví dụ · Nhượng bộ & phản bác · Kết luận.
- Mẫu câu "ghi điểm ngữ pháp" liên kết với Sổ tay ngữ pháp (F21): đảo ngữ, câu điều kiện, mệnh đề quan hệ rút gọn, câu chẻ, bị động khách quan (*It is widely believed that…*).
- Từ vựng theo chủ đề thường ra đề (giáo dục, công nghệ, môi trường, sức khỏe, công việc, xã hội…) kèm collocation.
- Mỗi mẫu câu có ví dụ hoàn chỉnh + cảnh báo lạm dụng (giám khảo trừ điểm khi chêm mẫu học thuộc không hợp ngữ cảnh).

#### f) Cách web hỗ trợ luyện Viết (6 bước trong "phòng viết")
1. **Phân tích đề:** xác định dạng thư/luận, giọng văn, liệt kê **các ý bắt buộc**; có bài tập "đọc đề" riêng (chọn dạng đề, gạch chân yêu cầu).
2. **Lập dàn ý** (3–5 phút): khung dàn bài theo đúng dạng (mục c/d), điền ý vào từng ô.
3. **Viết:** đồng hồ, đếm từ toàn bài và **từng đoạn** (so với số từ khuyến nghị).
4. **Tự kiểm tra** theo checklist của dạng đề: đủ ý chưa? đúng giọng? đủ từ? có từ nối? có câu phức? đã soát lỗi hay mắc của bạn (lấy từ Sổ lỗi sai)?
5. **Chấm (AI):** điểm 4 tiêu chí + **đối chiếu từng ý bắt buộc** (có/thiếu/chưa rõ) + chỉ lỗi và gắn tag lý thuyết + gợi ý nâng cấp câu.
6. **So sánh bài mẫu 3 mức** (~5.0, ~7.0, ~8.5+) cùng đề, có chú thích vì sao bài đó được điểm đó.

**Bài tập vi mô** (luyện từng kỹ năng nhỏ, 5–10 phút, học được trên điện thoại): diễn đạt lại đề · viết câu luận điểm · viết câu chủ đề · phát triển ý theo PEEL · nối câu bằng từ nối · chuyển giọng văn thân mật ↔ trang trọng · sửa lỗi trong đoạn văn · mở rộng câu đơn thành câu phức.

**Dữ liệu một đề viết** (bổ sung vào định dạng nội dung mục 10):
```json
{
  "id": "vstep-w1-complaint-03",
  "type": "letter",
  "task": 1,
  "letterType": "complaint",
  "register": "formal",
  "minWords": 120,
  "prompt": "You bought a laptop online but it arrived damaged… Write an email to the shop. In your email: describe the problem, explain how it affected you, say what you want the shop to do.",
  "requiredPoints": [
    "Mô tả vấn đề của laptop",
    "Ảnh hưởng đến người viết",
    "Yêu cầu cụ thể với cửa hàng"
  ],
  "modelAnswers": [{ "band": 5 }, { "band": 7 }, { "band": 8.5 }],
  "theoryTags": ["EN-WR-T1-FORMAL", "EN-WR-T1-COMPLAINT"]
}
```

#### g) Phân bổ vào lộ trình
- Module **S3** học sau unit 2 (trước khi viết luận đầu tiên ở unit 4), có thể quay lại bất cứ lúc nào.
- Unit 1–3, 6–7, 10, 12: mỗi unit luyện 1 dạng thư; unit 4–5, 8–9, 11: mỗi unit luyện 1 dạng luận; unit 13–16: đề tổng hợp có giờ.
- Từ tháng 3/2027: tối thiểu **2 bài Task 2 + 1 bài Task 1 mỗi tuần** có chấm, theo dõi điểm từng tiêu chí trên dashboard.

---

## 8. Kiến trúc kỹ thuật

### 8.1 Công nghệ

| Lớp | Lựa chọn | Lý do |
|---|---|---|
| Framework | **Next.js (bản ổn định mới nhất, App Router) + TypeScript** | Frontend + API trong 1 dự án, deploy Vercel miễn phí |
| Giao diện | Tailwind CSS + shadcn/ui, Recharts | Nhanh, đẹp, responsive |
| Dữ liệu người học | **Lưu trên máy (localStorage) + đồng bộ Supabase** (supabase-js, không Prisma) | Học được khi mất mạng; đồng bộ máy tính ↔ điện thoại; gói miễn phí |
| Lưu file | Supabase Storage | File ghi âm, ảnh đề, audio |
| Đăng nhập | Supabase Auth (link / mã qua email; tắt đăng ký mới sau lần đầu) — chỉ cần khi muốn đồng bộ | Đơn giản, an toàn |
| Kiểm tra dữ liệu | Zod | Bắt lỗi file nội dung ngay khi build |
| SRS | `ts-fsrs` | Thuật toán ôn tập hiện đại |
| Chữ Hán | `hanzi-writer` (nét viết), `pinyin-pro` (pinyin tự động) | |
| PWA | `app/manifest.ts` + service worker tự viết (`public/sw.js`) | Offline + cài lên điện thoại, không thêm thư viện |
| AI | **Claude API** (qua lớp provider trung gian) | Chấm viết/nói, giải thích, sinh bài tập |
| Giọng nói | Azure Speech (STT + Pronunciation Assessment en-US/zh-CN); dự phòng: Web Speech API | Chấm phát âm, thanh điệu |
| TTS (tạo audio đề) | Azure TTS hoặc Edge TTS (miễn phí) — chạy bằng script lúc soạn nội dung | Audio đa giọng cho bài nghe |
| Kiểm thử | Vitest (logic chấm điểm), Playwright (luồng thi thử) | |
| Deploy | Vercel (web) + Supabase (dữ liệu) | Miễn phí cho 1 người dùng |

### 8.2 Sơ đồ tổng thể
```
 Điện thoại / Máy tính (PWA)
        │  HTTPS
        ▼
 Next.js trên Vercel ──────────────► Claude API      (chấm viết/nói, giải thích, sinh câu)
   ├─ Trang (React Server Components)
   ├─ Route handlers /api/*  ──────► Azure Speech    (STT, chấm phát âm)
   └─ Đọc nội dung từ /content (build time)
        │
        ▼
 Supabase: Postgres (tiến độ, kết quả) · Storage (ghi âm) · Auth
```

### 8.3 Cấu trúc thư mục
```
WebStudyLanguage/
├─ plan.md
├─ content/                         # NỘI DUNG — tách theo khóa
│  ├─ vstep-b2/
│  │  ├─ course.json                # thông tin khóa, danh sách unit
│  │  ├─ exams/vstep.json           # cấu hình đề thi
│  │  ├─ lessons/u01-relationships/
│  │  │  ├─ lesson.mdx              # lý thuyết
│  │  │  ├─ theory.json             # danh sách TheoryPoint (ID)
│  │  │  ├─ exercises.json          # bài tập
│  │  │  └─ summary.json
│  │  ├─ strategies/                # module chiến thuật
│  │  ├─ question-bank/             # câu luyện theo dạng
│  │  ├─ mock-tests/                # đề thi thử
│  │  ├─ vocab.json
│  │  └─ media/                     # audio, hình
│  └─ hsk4/                         # cấu trúc y hệt
│     ├─ exams/hsk4-v3.json
│     ├─ exams/speaking-hskk-intermediate.json
│     └─ ...
├─ supabase/schema.sql             # bảng đồng bộ + RLS
├─ scripts/                         # sinh nội dung, TTS, validate
│  ├─ validate-content.ts
│  ├─ generate-audio.ts
│  └─ generate-questions.ts
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                   # chọn khóa
│  │  ├─ [course]/                  # course = vstep | hsk4
│  │  │  ├─ page.tsx                # dashboard
│  │  │  ├─ learn/  review/  mistakes/  vocab/  grammar/
│  │  │  ├─ practice/  speaking/  mock/  settings/
│  │  └─ api/ (grade, speech, sync, ...)
│  ├─ components/
│  │  ├─ questions/                 # 1 component / loại câu
│  │  ├─ exam-runner/               # máy trạng thái thi thử
│  │  ├─ audio/  recorder/  hanzi/
│  ├─ lib/
│  │  ├─ content/                   # đọc & validate nội dung
│  │  ├─ grading/                   # chấm khách quan + AI
│  │  ├─ scoring/                   # quy đổi điểm VSTEP, HSK
│  │  ├─ ai/                        # provider: claude | none
│  │  ├─ speech/                    # provider: azure | webspeech
│  │  └─ srs/
│  └─ schemas/                      # Zod schema nội dung
└─ tests/
```

### 8.4 Thiết kế giao diện
- **Bố cục:** điện thoại dùng thanh điều hướng dưới (Học · Ôn tập · Luyện thi · Nói · Thêm); máy tính dùng thanh bên trái. Nút đổi khóa ở góc trên.
- **Màu nhận diện khóa:** VSTEP xanh dương, HSK đỏ — nhìn là biết đang ở khóa nào.
- **Phông chữ:** tiếng Việt/Anh dùng Be Vietnam Pro hoặc Inter; tiếng Trung dùng Noto Sans SC (chữ giản thể), pinyin hiển thị phía trên chữ (ruby), cỡ chữ Hán lớn hơn ~1.25 lần.
- **Sáng/tối:** hỗ trợ cả hai, mặc định theo hệ thống.
- **Màn hình thi thử:** bố cục giống phần mềm thi trên máy (đồng hồ góc trên, bảng số câu bên phải, nút Tiếp/Trước), ẩn mọi menu.
- **Danh sách màn hình chính (để làm mockup ở GĐ 0):** Chọn khóa · Dashboard · Danh sách bài · Trang bài học · Màn làm bài tập/kết quả · Flashcard · Sổ lỗi sai · Sổ tay ngữ pháp · Từ vựng · Luyện theo dạng · Luyện nói · Thi thử (hướng dẫn/làm bài/kết quả) · Cài đặt.

### 8.5 Bảo mật & dữ liệu cá nhân
- Chỉ 1 email được đăng nhập; bật **Row Level Security** trên Supabase (mỗi dòng gắn `userId`).
- File ghi âm để ở bucket **riêng tư**, chỉ mở bằng link có hạn (signed URL).
- API key (Claude, Azure) chỉ nằm ở server (biến môi trường Vercel), không gửi xuống trình duyệt.
- Giới hạn số lần gọi AI/ngày (ví dụ 50 lần chấm) để tránh phát sinh chi phí bất ngờ.
- Sao lưu: xuất dữ liệu JSON thủ công (F19) + bản sao lưu tự động hằng tuần của Supabase.
- Mã nguồn quản lý bằng **git** (repo riêng tư trên GitHub) để không mất code/nội dung.

### 8.6 Môi trường cần cài đặt

**Trên máy tính (đã kiểm tra 30/11/2026):**

| Công cụ | Trạng thái | Ghi chú |
|---|---|---|
| Node.js 22 + npm 10 | ✅ Đã có | Chạy Next.js; mọi thư viện (Next, Tailwind, Zod, ts-fsrs, supabase-js…) tự cài bằng `npm install` |
| Git 2.48 | ✅ Đã có | Quản lý mã nguồn |
| Python 3.11 | ✅ Đã có | Chỉ dùng nếu chạy script TTS `edge-tts` (tùy chọn) |
| VS Code | ✅ Đang dùng | Nên thêm extension: Tailwind CSS IntelliSense, ESLint, Prettier |
| Trình duyệt cho Playwright | ⏳ GĐ 6 | `npx playwright install chromium` (tự tải, ~150MB) |
| Bộ gõ tiếng Trung (Microsoft Pinyin) | ⏳ Trước khi thi thử HSK | Windows: Cài đặt → Ngôn ngữ → thêm Tiếng Trung (giản thể); để tập gõ như thi trên máy |
| Database cài trên máy | ❌ Không cần | Dùng Supabase trên cloud, không cần cài Postgres/Docker |

**Tài khoản cần tạo (miễn phí, theo thời điểm cần):**

| Tài khoản | Khi nào cần | Dùng để |
|---|---|---|
| GitHub | GĐ 0 | Lưu code (repo riêng tư), kết nối Vercel |
| Supabase | GĐ 0–2 | Database, lưu ghi âm, đăng nhập |
| Vercel (đăng nhập bằng GitHub) | GĐ 2 | Đưa web lên mạng để dùng trên điện thoại |
| Anthropic Console (nạp trước) | GĐ 3 | Claude API chấm Viết/Nói |
| Azure (gói F0) | GĐ 4 | Chấm phát âm/thanh điệu |

**Trên điện thoại:** không cài gì; mở link web → "Thêm vào màn hình chính". Lưu ý ghi âm (micro) chỉ hoạt động qua **HTTPS** → khi phát triển, thử trên điện thoại bằng link Vercel (không dùng địa chỉ IP nội bộ).

---

## 9. Mô hình dữ liệu

> **Thay đổi ở GĐ 2:** bỏ Prisma + bảng quan hệ, chuyển sang **"lưu trên máy trước, đồng bộ sau"** (local-first).
> Lý do: chỉ 1 người dùng, cần học được khi mất mạng (F11, F20), và trình duyệt đồng bộ thẳng với Supabase
> (không cần máy chủ riêng) → ít code, ít lỗi, không tốn phí.

- **Nội dung** (bài học, câu hỏi, đề) nằm trong **file** `content/`; dữ liệu **người học** nằm trong trình duyệt (localStorage),
  mỗi khóa một kho riêng (`wsl:v2:vstep-b2`, `wsl:v2:hsk4`) → 2 khóa tách biệt.
- Mỗi kho gồm các nhóm bản ghi, mỗi bản ghi có `updatedAt` (định nghĩa trong `src/lib/store/types.ts`):

| Nhóm (collection) | Khóa bản ghi | Nội dung | Dùng cho |
|---|---|---|---|
| `lessons` | id bài | bước đã xong, điểm cao nhất/gần nhất, số lần làm, bài viết nháp, checklist | Lộ trình, khóa bài, tổng kết |
| `mistakes` | id câu (hoặc câu con) | số lần sai, số lần đúng liên tiếp, đã khắc phục, tag lý thuyết, kỹ năng | Sổ lỗi sai (F12) |
| `cards` | `v:<từ>` / `m:<câu>` | trạng thái FSRS (hạn ôn, độ ổn định, độ khó…) | Flashcard (F11), Từ vựng (F18) |
| `theoryStats` | id lý thuyết | số câu đúng / sai / lỗi AI phát hiện | Mức thành thạo, Sổ tay ngữ pháp (F21) |
| `skillStats` | kỹ năng | số câu đúng / sai | Dashboard (F02) |
| `studyLog` | ngày `YYYY-MM-DD` | số giây học, số câu, số thẻ ôn, số thẻ mới | Streak, phút/ngày, giới hạn thẻ mới |
| `settings` | `main` | ngày thi, thẻ mới/ngày, phút/ngày | Cài đặt, đếm ngược |

**Đồng bộ (Supabase, khi đã đăng nhập):** 1 bảng `sync_records(user_id, course_id, collection, record_id, data jsonb, server_updated_at)`
có bảo mật theo dòng (RLS: mỗi tài khoản chỉ thấy dữ liệu của mình) — xem `supabase/schema.sql`.
Thuật toán (`src/lib/sync/engine.ts`): tải về bản ghi mới từ máy chủ → áp dụng nếu mới hơn bản trên máy →
đẩy lên các bản ghi đã sửa trên máy. Hai thiết bị cùng sửa 1 bản ghi → **bản sửa sau cùng thắng**.
Tự đồng bộ khi đăng nhập, sau mỗi thay đổi (gom 5 giây), mỗi 2 phút, khi có mạng lại và khi rời trang.

**Sau này (GĐ 3–5):** ghi âm lưu ở Supabase Storage (bucket riêng tư); lịch sử bài thi thử / bài viết AI chấm thêm nhóm
`attempts` vào cùng cơ chế đồng bộ.

## 10. Định dạng file nội dung

### 10.1 Cấu hình đề thi (ví dụ HSK 4 – rút gọn)
```json
{
  "id": "hsk4-v3",
  "courseId": "hsk4",
  "name": "HSK 3.0 cấp 4",
  "source": "汉考国际 – 新版HSK考试结构与样题示例, 2025-12",
  "verified": true,
  "totalMinutes": 85,
  "sections": [
    {
      "id": "listening", "name": "听力", "minutes": 20, "lockOnFinish": true,
      "parts": [
        { "id": "L1", "type": "listening_group", "questions": 14, "audioPlays": 1, "desc": "Hội thoại ngắn, chọn A–D" },
        { "id": "L2", "type": "listening_group", "questions": 18, "audioPlays": 1, "desc": "Đoạn văn, 1–2 câu hỏi" }
      ]
    },
    {
      "id": "reading", "name": "阅读", "minutes": 30, "lockOnFinish": true,
      "parts": [
        { "id": "R1", "type": "word_bank_fill", "questions": 10 },
        { "id": "R2", "type": "reading_passage", "questions": 15 },
        { "id": "R3", "type": "passage_sentence_fill", "questions": 7 }
      ]
    },
    {
      "id": "writing", "name": "写作", "minutes": 25, "lockOnFinish": true,
      "parts": [
        { "id": "W1", "type": "sentence_with_word", "questions": 5 },
        { "id": "W2", "type": "short_writing", "questions": 1, "minChars": 80 }
      ]
    }
  ],
  "scoring": { "total": 300, "pass": 180, "passVerified": false }
}
```
> Lưu ý: số lần phát audio của HSK 3.0 sẽ xác nhận lại khi có đề mẫu kèm audio chính thức.

### 10.2 Câu hỏi (ví dụ VSTEP)
```json
{
  "id": "vstep-u05-ex-07",
  "type": "single_choice",
  "prompt": "If I ___ harder at school, I would have a better job now.",
  "options": ["studied", "had studied", "have studied", "would study"],
  "answer": 1,
  "explanation": "Vế 'if' nói về quá khứ (đã không học chăm), vế chính nói kết quả ở hiện tại → câu điều kiện hỗn hợp: If + quá khứ hoàn thành, would + V.",
  "optionNotes": { "0": "Đây là điều kiện loại 2 – chỉ hiện tại, không hợp với ý quá khứ." },
  "theoryTags": ["EN-GR-COND-MIXED"],
  "difficulty": 3,
  "skill": "grammar"
}
```

### 10.3 Điểm lý thuyết
```json
{
  "id": "ZH-GR-BA-02",
  "lessonId": "l02-school",
  "title": "把字句 với bổ ngữ kết quả",
  "anchor": "ba-bu-ngu-ket-qua",
  "summary": "S + 把 + O + V + bổ ngữ kết quả: nhấn mạnh tác động làm đối tượng thay đổi."
}
```

---

## 11. AI chấm bài & xử lý giọng nói

### 11.1 Lớp provider (chạy được khi chưa có key)
```
lib/ai/      provider = "gemini"  → gói free Google AI Studio (dùng thử; tự thử lại + model dự phòng khi quá tải)
             provider = "claude"  → Claude API (SDK chính thức, structured output, model mặc định claude-opus-5-5)
             provider = "none"    → hiện rubric + checklist tự đánh giá + bài mẫu
lib/speech/  provider = "azure"   → STT + chấm phát âm (en-US / zh-CN)
             provider = "browser" → Web Speech API (chỉ transcript, miễn phí)
```
Tự động chọn theo biến môi trường có key hay không.

### 11.2 Chấm bài viết
- **Đầu vào:** đề bài, bài làm, rubric của khóa, danh sách ID lý thuyết hợp lệ, trình độ mục tiêu.
- **Rubric VSTEP Viết:** Hoàn thành nhiệm vụ · Tổ chức bài · Từ vựng · Ngữ pháp (thang 10, Task 2 nhân đôi). Prompt chấm nhận thêm `requiredPoints`, `register`, `letterType`/`essayType` của đề (mục 7.4f) để kiểm tra đủ ý, đúng giọng văn, đúng dàn bài.
- **Rubric HSK Viết:** P1 – câu đúng ngữ pháp, dùng đúng từ cho sẵn, hợp nghĩa; P2 – đủ ≥80 chữ, đúng chủ đề, mạch lạc, ngữ pháp/chữ Hán.
- **Đầu ra (JSON bắt buộc theo schema):**
```json
{
  "criteria": [{ "name": "Ngữ pháp", "score": 6.5, "comment": "..." }],
  "overall": 6.5,
  "errors": [{ "quote": "...", "type": "grammar", "fix": "...", "explain": "...", "theoryTag": "EN-GR-..." }],
  "improvedVersion": "...",
  "nextSteps": ["..."]
}
```
- **Hiệu chỉnh:** chuẩn bị 5–10 bài mẫu đã biết điểm cho mỗi khóa, so điểm AI để chỉnh prompt; trên báo cáo ghi "điểm ước tính".
  *(GĐ 3)* Đề luyện thi gửi kèm 3 bài mẫu đã chấm (mức 5 / 7 / 8.5) làm **mốc** trong prompt; AI phải soi lỗi trước rồi mới cho điểm.
  Thử nghiệm đầu với Gemini free: bài mẫu mức 7 được chấm 9 (chưa có mốc) → 8.5 (có mốc) — vẫn chấm hơi dễ, cần tiếp tục đối chiếu.

### 11.3 Chấm bài nói

> **Đã làm (GĐ 4):** Gemini nghe trực tiếp file ghi âm của trình duyệt (WebM/MP4 — đã thử: model nhẹ chép lời chính xác trong vài giây),
> chép lời + chấm 5 tiêu chí (nhiệm vụ, trôi chảy, phát âm, từ vựng, ngữ pháp) trong MỘT lần gọi; shadowing so từng từ (tiếng Trung: thanh điệu).
> Nhận dạng giọng nói của trình duyệt dùng để so từng từ ngay lập tức (miễn phí) khi luyện shadowing.
> Azure Speech (chấm từng âm vị) **chưa làm** — có thể thêm sau như một nhà cung cấp khác.
> "Hội thoại với giám khảo" làm theo kịch bản đề (giám khảo đọc câu hỏi bằng giọng máy, tự ghi âm & tự dừng theo giờ), chấm cả phiên một lần
> — ít lượt gọi AI (hợp gói free), sát thi thật hơn hội thoại tự do. File ghi âm lưu trong IndexedDB của máy, không đồng bộ.

Thiết kế ban đầu:
```
Ghi âm → (Azure) transcript + điểm phát âm/thanh điệu/độ trôi chảy
       → (Claude) chấm nội dung, từ vựng, ngữ pháp, mạch lạc theo rubric VSTEP/HSKK
       → Gộp kết quả, gắn tag lý thuyết, lưu Answer.feedback
```
- **HSKK P1 (nhắc lại câu):** so khớp transcript với câu gốc (tỷ lệ đúng âm tiết + thanh điệu) — không cần AI.

### 11.4 Hội thoại với AI giám khảo
- Prompt hệ thống theo đúng kịch bản phần thi (VSTEP P1–P3 / HSKK), giới hạn độ dài câu hỏi theo trình độ.
- Vòng lặp: AI hỏi (đọc bằng TTS) → bạn nói → STT → AI hỏi tiếp → kết thúc → chấm tổng.

---

## 12. Nguồn nội dung & đảm bảo chất lượng

> **Không sao chép** đề thi thật / giáo trình có bản quyền lên web. Đề mẫu chính thức dùng để phân tích cấu trúc, độ khó và **hiệu chỉnh** (xem 12.4).

### 12.1 Các tầng nguồn

| Tầng | Vai trò | VSTEP B2 | HSK 4 (3.0) |
|---|---|---|---|
| **A. Văn bản chính thức** — "luật chơi" | Quyết định format đề, phạm vi kiến thức, rubric | • Định dạng đề thi VSTEP bậc 3–5 do Bộ GD&ĐT ban hành (QĐ 729/QĐ-BGDĐT, 2015)<br>• Khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam (TT 01/2014/TT-BGDĐT)<br>• Đề mẫu & tiêu chí chấm Nói/Viết do các đơn vị tổ chức thi công bố | • 《国际中文教育中文水平等级标准》GF0025-2021: **danh sách từ, chữ Hán, ngữ pháp từng cấp**<br>• 汉考国际: 新版HSK考试结构与样题示例 (12/2025)<br>• Đề mẫu/thông báo chính thức trên trang HSK |
| **B. Danh sách công khai uy tín** — "phạm vi từ" | Kiểm soát độ khó từ vựng | • English Vocabulary Profile (Cambridge, gắn nhãn A1–C2)<br>• Oxford 3000/5000 (gắn nhãn CEFR) | • Danh sách từ/chữ/ngữ pháp trong GF0025-2021 (như trên) |
| **C. Nội dung soạn mới** — bài học, bài tập, đề | Phần lớn nội dung trên web | Claude soạn **bám tầng A + B**, qua kiểm định 12.2–12.3 | như bên trái |
| **D. Dữ liệu từ điển mở** — tra từ, phiên âm | Tra nghĩa khi bấm vào từ, flashcard | Từ điển mở có phiên âm IPA (ví dụ dữ liệu Wiktionary); nghĩa tiếng Việt soạn + duyệt | CC-CEDICT (từ điển Trung–Anh mở), `pinyin-pro` (pinyin), dữ liệu âm Hán Việt mở, `hanzi-writer` (nét viết); nghĩa tiếng Việt soạn + duyệt |

**Tài liệu bạn nên mua/tải để đối chiếu (dùng ngoài web hoặc nhập riêng, không public):**
- VSTEP: bộ đề mẫu/đề luyện của các trường được cấp phép tổ chức thi (ĐHQG Hà Nội – ULIS, ĐH Sư phạm TP.HCM, ĐH Hà Nội…).
- HSK 3.0: giáo trình & đề luyện chính thức theo chuẩn mới của 汉考国际 / NXB Đại học Ngôn ngữ Bắc Kinh khi phát hành.

> Trước khi soạn nội dung mỗi khóa, mình sẽ **kiểm tra lại bản mới nhất** của từng văn bản ở tầng A (đường link, số hiệu, ngày ban hành) và ghi vào `content/<khóa>/SOURCES.md`.

### 12.2 Quy trình sản xuất
```
1. Khung (syllabus, danh sách từ, điểm ngữ pháp)       ← tầng A + B, ghi rõ nguồn từng mục
2. Script sinh bản nháp bằng Claude (theo schema JSON)  ← scripts/generate-questions.ts
3. Kiểm tra tự động (12.3)
4. Kiểm tra chéo bằng AI (12.3)
5. Sinh audio TTS cho câu nghe/ví dụ                    ← scripts/generate-audio.ts
6. Bạn duyệt nhanh trên trang "Duyệt nội dung" (chỉ hiện ở chế độ dev): Duyệt / Sửa / Bỏ
7. Lưu vào content/ (quản lý bằng git → xem lại lịch sử thay đổi)
```

### 12.3 Các lớp kiểm định trước khi vào web

| Lớp | Kiểm tra gì | Cách làm |
|---|---|---|
| 1. Cấu trúc | Đủ trường, đáp án nằm trong phương án, đủ số câu mỗi part, có tag lý thuyết, có giải thích | Zod schema, chạy tự động mỗi lần build |
| 2. Độ khó từ vựng | Từ trong câu hỏi/bài đọc không vượt cấp (VSTEP: ≤ B2, cho phép một ít C1 ở bài đọc 4; HSK: ≤ cấp 4) | Script đối chiếu với danh sách tầng B; từ vượt cấp bị đánh dấu |
| 3. Độ dài & format | Bài đọc đúng độ dài như đề mẫu, bài nghe đúng thời lượng, bài viết đúng yêu cầu số từ/chữ | Script đếm |
| 4. Giải độc lập | Một phiên AI khác **làm bài mà không xem đáp án**; nếu ra đáp án khác hoặc thấy có 2 đáp án đúng → đánh dấu | Script `verify-questions.ts` |
| 5. Ngôn ngữ tự nhiên | Câu tiếng Trung/tiếng Anh tự nhiên, đúng ngữ pháp, pinyin đúng (đa âm tự) | Kiểm tra chéo bằng AI + `pinyin-pro` + bạn duyệt |
| 6. Người duyệt | Bạn xem các câu bị đánh dấu ở lớp 2–5 (không cần đọc hết mọi câu) | Trang "Duyệt nội dung" |
| 7. Trong lúc học | Nút **"Báo lỗi câu này"** ở mọi câu hỏi → câu bị ẩn tạm và đưa vào danh sách sửa | Bảng `ContentReport` |

### 12.4 Hiệu chỉnh độ khó với đề thật
- Định kỳ (mỗi 3–4 tuần) bạn làm **1 đề mẫu chính thức** (từ tài liệu đã mua) trên giấy hoặc nhập vào chế độ "đề cá nhân".
- So sánh điểm đề chính thức với điểm đề thi thử trên web cùng thời điểm:
  - Lệch ≤ 0.5 điểm (VSTEP) / ≤ 15 điểm (HSK) → đề web đạt.
  - Đề web **dễ hơn** rõ rệt → tăng độ khó cho đợt sinh tiếp theo (bài đọc dài hơn, câu nhiễu khó hơn).
- Báo cáo thi thử hiển thị cả 2 đường: điểm đề web và điểm đề chính thức.

### 12.5 Giới hạn cần biết
- Nội dung soạn bằng AI **không phải đề thật**; độ chính xác về kiến thức được bảo đảm qua 7 lớp kiểm định, còn độ sát độ khó được bảo đảm qua hiệu chỉnh 12.4.
- Điểm AI chấm Viết/Nói là **ước tính**; nên nhờ giáo viên/người bản ngữ chấm 2–3 bài để đối chiếu nếu có điều kiện.

**Mục tiêu số lượng (đến khi hoàn thiện):**

| | VSTEP B2 | HSK 4 |
|---|---|---|
| Bài học | 16 unit + 4 chiến thuật | 20 bài + bài nền tảng + 4 chiến thuật |
| Câu hỏi bài tập | ~400 | ~500 |
| Ngân hàng luyện theo dạng | ≥30 câu/nhóm mỗi part | ≥30 câu/nhóm mỗi part |
| Đề tổng hợp | 10 | 10 |
| Đề thi thử đầy đủ | 5 | 5 (+5 đề thi nói) |
| Từ vựng | ~1.500 từ B1–B2 | ~3.245 từ (cấp 1–4) |

---

## 13. Lộ trình triển khai theo giai đoạn

> Thời gian ước tính cho việc làm bán thời gian. Sau **Giai đoạn 2** đã dùng để học được.

| GĐ | Tên | Công việc chính | Kết quả kiểm tra được | Ước tính |
|---|---|---|---|---|
| **0** | Nền tảng | Khởi tạo Next.js + TS + Tailwind + shadcn; Prisma; Zod schema nội dung; route `/[course]` cho 2 khóa; 3 file cấu hình đề; script validate; layout mobile-first | `npm run dev` chạy, chuyển được giữa 2 khóa, validate nội dung pass | 1 tuần |
| **1** | Học & bài tập | F04 lý thuyết (MDX, pinyin, tra từ), F05, F06, F07 (các loại câu khách quan), F08 (giải thích + link lý thuyết), F10 tổng kết; nội dung mẫu: 2 unit VSTEP + 2 bài HSK | Học trọn 1 bài từ lý thuyết đến tổng kết ở cả 2 khóa | 2–3 tuần |
| **2** | Ôn tập & dữ liệu | Supabase (DB + Auth), F11 flashcard FSRS, F12 sổ lỗi sai, F21 sổ tay ngữ pháp, F02 dashboard, F18 từ vựng; deploy Vercel; PWA cơ bản (F20) | Học trên điện thoại, dữ liệu đồng bộ với máy tính | 2 tuần |
| **3** | Nghe & Viết | Trình phát audio giới hạn lượt; script TTS; F13 luyện theo dạng; lớp AI provider + chấm viết (bật khi có key) | Luyện được mọi part Nghe/Đọc/Viết; chấm bài viết có rubric | 2 tuần |
| **4** | Nói | Ghi âm + upload; speech provider (browser → Azure); F14 shadowing, chấm phát âm/thanh điệu, luyện format VSTEP/HSKK, hội thoại AI | Luyện nói trọn bộ trên điện thoại | 2–3 tuần |
| **5** | Thi thử | F16 exam runner (state machine, đồng hồ, khóa phần, khôi phục khi mất kết nối), quy đổi điểm, báo cáo; F15 đề tổng hợp; F03 kiểm tra đầu vào | Thi thử trọn bộ cả 2 khóa, báo cáo đúng | 2 tuần |
| **6** | Kế hoạch & hoàn thiện | F17 kế hoạch học, F19 sao lưu, offline đầy đủ, tối ưu tốc độ, test Playwright | Dùng ổn định hằng ngày | 1–2 tuần |
| **7** | Nội dung hàng loạt | Pipeline sinh–duyệt nội dung; đạt mục tiêu số lượng mục 12 | Đủ nội dung toàn khóa | Liên tục, song song từ GĐ 2 |

> **Tiến độ GĐ 7:** đợt 1 (02/12/2026) — VSTEP bài 3–6 (Công việc, Công nghệ, Môi trường, Sức khỏe): mỗi bài 6–7 điểm lý thuyết, ~25 câu bài tập, 30 từ vựng, 2 bài áp dụng; đều ở trạng thái `draft` chờ bạn duyệt. Còn lại: VSTEP bài 7–16 + 4 bài chiến thuật + thêm đề thi thử/ngân hàng câu; HSK bài 2–20 (từ 02/2027).
>
> **Đợt soát (03/12/2026):** giải giấu đáp án toàn bộ câu hỏi bài học (944/945 khớp, không câu nào đánh dấu sai đáp án), sửa câu mơ hồ và lỗi lý thuyết; xáo lại vị trí đáp án (trước đó phần lớn là A) và token câu sắp xếp. Bài chiến thuật luôn mở. Định dạng đề đối chiếu tài liệu ULIS (`content/vstep-b2/SOURCES.md`). Thi thử: 3 đề, mỗi đề Nghe 35 + Đọc 40 (≈1.980–2.000 từ). Chưa có người chuyên môn duyệt; độ khó chưa được hiệu chỉnh bằng đề thật.
>
> **HSK 4 (03/12/2026):** nguồn chính thức 汉考国际 (đại cương 1000 từ cấp 4 + ngữ pháp; đề mẫu viết/nói) — `content/hsk4/SOURCES.md`. 25 bài (ôn HSK 1–3, 19 bài chủ đề, ôn tập, 4 chiến thuật), 10 hướng dẫn từng phần, 2 đề thi thử đủ Nghe/Đọc/Viết/Nói. Cấu hình thi nói đổi từ HSKK tạm dùng sang đúng đề nói HSK 3.0 cấp 4. Tranh là minh họa tự vẽ (đề thật dùng ảnh). Chưa có người bản ngữ duyệt.

**Thứ tự ưu tiên nếu thời gian gấp:** HSK/VSTEP Nghe–Đọc (chấm tự động, nhiều điểm) → Viết → Thi thử → Nói.

### 13.1 Lịch thực tế đến kỳ thi tháng 6/2027 (VSTEP trước)

| Thời gian | Phát triển web | Nội dung | Bạn học gì |
|---|---|---|---|
| **12/2026** | GĐ 0–1 | VSTEP: unit 1–4 + chiến thuật Nghe/Đọc | Làm kiểm tra đầu vào VSTEP, bắt đầu unit 1 |
| **01/2027** | GĐ 2–3 | VSTEP: unit 5–10 + chiến thuật Viết | VSTEP hằng ngày trên điện thoại |
| **02/2027** | GĐ 4 | VSTEP: unit 11–16 + chiến thuật Nói; **bắt đầu HSK: bài 0–6** | VSTEP + kiểm tra đầu vào HSK, ôn HSK 1–3 |
| **03/2027** | GĐ 5 | VSTEP: 5 đề thi thử; HSK: bài 7–14 | VSTEP thi thử 2 tuần/lần; HSK học bài mới |
| **04/2027** | GĐ 6 | HSK: bài 15–20 + chiến thuật + đề thi thử | VSTEP thi thử hằng tuần; HSK học bài mới |
| **05/2027** | GĐ 7 (bổ sung theo điểm yếu) | Bổ sung câu cho tag yếu | Thi thử cả 2 khóa hằng tuần, sổ lỗi sai |
| **06/2027** | Chỉ sửa lỗi | — | Ôn tổng kết, flashcard, thi thử cuối |

> Lưu ý: nên **đăng ký thi sớm** — VSTEP có lịch thi nhiều đợt tại các trường; HSK thi trên máy có hạn đăng ký khoảng 10 ngày trước ngày thi.

**Phân bổ thời gian học gợi ý khi học song song 2 khóa (từ 02/2027):** ~60 phút/ngày VSTEP + ~45 phút/ngày HSK (trong đó 15–20 phút flashcard có thể học trên điện thoại). Nếu 2 kỳ thi cùng tháng 6, nên **thi VSTEP trước HSK ít nhất 2 tuần** để có giai đoạn tập trung riêng cho từng kỳ.

### 13.2 Cách làm việc & nghiệm thu mỗi giai đoạn
1. **Đầu giai đoạn:** mình liệt kê việc sẽ làm (theo bảng trên) → bạn xác nhận.
2. **Trong giai đoạn:** commit code thường xuyên; nội dung mới đưa vào trang "Duyệt nội dung".
3. **Cuối giai đoạn:** mình chạy kiểm thử tự động (Vitest/Playwright) + hướng dẫn bạn chạy thử trên máy tính và điện thoại theo **checklist "Hoàn thành khi"** của từng chức năng (mục 6).
4. Bạn báo lỗi / góp ý → sửa xong mới sang giai đoạn sau.
5. Cập nhật `plan.md` (phiên bản, quyết định mới) khi có thay đổi.

---

## 14. Chi phí, rủi ro & cách xử lý

### 14.1 Chi phí (ước tính, dùng cá nhân)
| Mục | Chi phí |
|---|---|
| Vercel, Supabase (gói miễn phí) | 0đ |
| Claude API (nạp trước, tài khoản riêng tại console.anthropic.com — **không** trừ vào gói claude.ai) | Vài USD/tháng; đặt giới hạn chi tiêu |
| Azure Speech gói F0 | 0đ (~5 giờ nhận dạng/tháng) |
| TTS tạo audio (Edge TTS) | 0đ |

### 14.2 Rủi ro
| Rủi ro | Ảnh hưởng | Cách xử lý |
|---|---|---|
| Format HSK 3.0 (điểm đỗ, thi nói, số lần nghe) còn thay đổi | Thi thử lệch thực tế | Cấu hình đề dạng file + cờ `verified`; theo dõi thông báo 汉考国际 |
| Điểm AI chấm không chuẩn | Ảo tưởng về trình độ | Rubric chính thức, bài mẫu hiệu chỉnh, ghi "điểm ước tính" |
| Nội dung AI sinh có lỗi | Học sai | Bước duyệt thủ công bắt buộc; nút "Báo lỗi câu này" khi học |
| Sản xuất nội dung tốn thời gian | Chậm tiến độ | Pipeline tự động + ưu tiên phần nhiều điểm; dùng song song khi đang làm |
| Ghi âm trên iPhone (Safari) khác định dạng | Lỗi chấm nói | Chuẩn hóa audio phía server; test sớm ở GĐ 4 |
| Học song song 2 khóa từ tháng 2 → quá tải | Không theo kịp cả hai | F17 tự giảm bài mới khi chậm; ưu tiên khóa có ngày thi gần hơn |
| Khối lượng duyệt nội dung lớn (~900 câu + đề) | Bạn mất nhiều thời gian | Chỉ duyệt câu bị đánh dấu (12.3), duyệt theo lô 15 phút/ngày |
| Audio TTS không giống giọng thi thật | Nghe thật khó hơn | Dùng nhiều giọng/giọng địa phương (Anh–Mỹ–Úc), tốc độ chuẩn đề; bổ sung bằng audio đề mẫu chính thức khi hiệu chỉnh |
| Vượt hạn mức gói miễn phí | Phát sinh phí | Giới hạn chi tiêu API, cảnh báo dung lượng Storage, nén audio |

---

## 15. Quyết định đã chốt (review lần 1)

| # | Nội dung | Quyết định |
|---|---|---|
| 1 | Chức năng | Giữ đủ F01–F20, không bỏ chức năng nào; thêm F21 (chờ xác nhận) |
| 2 | Nền tảng tiếng Trung | Đã có HSK 1–3 → bài 0 là ôn nhanh & lấp lỗ hổng theo chuẩn 3.0 |
| 3 | Điều kiện mở khóa bài (≥70%) | Giữ |
| 4 | Ngôn ngữ giao diện | Tiếng Việt |
| 5 | Ngày thi | Tháng 6/2027 (lịch ở mục 13.1) |
| 6 | Khóa làm trước | VSTEP B2 |
| 7 | Nguồn nội dung | Theo mục 12 (các tầng nguồn + 7 lớp kiểm định + hiệu chỉnh với đề thật) |
| 8 | Ngữ pháp | Theo mục 7.3 (nguồn: English Grammar Profile, GF0025-2021) + chức năng mới F21 Sổ tay ngữ pháp — **chờ bạn xác nhận** |

**Còn mở (không chặn việc bắt đầu GĐ 0):**
- Ngày thi cụ thể của từng khóa (cùng tháng 6 hay khác đợt) — cập nhật trong cài đặt khóa khi đăng ký.
- Format thi nói HSK 3.0 cấp 4 và điểm đỗ chính thức — cập nhật khi 汉考国际 công bố.
- Thời điểm tạo tài khoản Supabase/Vercel (cần ở GĐ 2) và API key Claude/Azure (cần ở GĐ 3–4).
