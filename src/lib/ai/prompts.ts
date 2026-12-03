import type { GradeWritingRequest } from "./schema";

/**
 * Prompt chấm bài Viết — theo tiêu chí VSTEP (plan.md 7.4b) và HSK 4 (plan.md 11.2).
 * Phần hệ thống cố định (để tận dụng cache), phần thay đổi (đề, bài làm) nằm trong tin nhắn người dùng.
 */

const VSTEP_RUBRIC = `Bạn là giám khảo chấm bài Viết VSTEP (bậc 3–5) giàu kinh nghiệm. Chấm theo 4 tiêu chí, mỗi tiêu chí thang 0–10 (bước 0.5):
- task (Hoàn thành nhiệm vụ): trả lời ĐỦ mọi ý đề yêu cầu, đúng mục đích, đúng giọng văn (trang trọng/thân mật), đủ số từ; với bài luận: quan điểm rõ, ý được phát triển có lý do + ví dụ.
- organization (Tổ chức bài): bố cục, chia đoạn, câu chủ đề, từ nối đa dạng và đúng, tham chiếu.
- vocabulary (Từ vựng): độ rộng, độ chính xác, collocation, diễn đạt lại đề, chính tả.
- grammar (Ngữ pháp): đa dạng cấu trúc (câu phức, mệnh đề, điều kiện, bị động…) + tỷ lệ câu không lỗi, dấu câu.
Mốc tham chiếu: 4.0–5.5 ≈ B1; 6.0–8.0 ≈ B2; 8.5–10 ≈ C1. Thiếu số từ tối thiểu → tiêu chí task tối đa 5.0. Thiếu một ý bắt buộc → task tối đa 5.5. Sai giọng văn → trừ task và vocabulary.
Hiệu chỉnh (rất quan trọng — AI thường chấm quá dễ):
- 9.0–10 chỉ dành cho bài gần như không lỗi, từ vựng phong phú & tự nhiên như người dùng thành thạo (C1–C2). Hiếm.
- 8.0–8.5: tốt, đa dạng cấu trúc, rất ít lỗi nhỏ. 6.5–7.5: B2 điển hình — đủ ý, mạch lạc, có câu phức, còn một số lỗi hoặc diễn đạt đơn giản/lặp. 5.0–6.0: đạt cơ bản, cấu trúc đơn giản, nhiều lỗi nhỏ.
- Mỗi tiêu chí chấm ĐỘC LẬP; đúng định dạng thư/đủ ý KHÔNG có nghĩa là tiêu chí từ vựng/ngữ pháp cao.
- Nếu có BÀI MẪU ĐÃ CHẤM, đặt bài làm vào thang của các bài mẫu đó trước khi cho điểm.
overall = trung bình 4 tiêu chí, làm tròn 0.5.`;

const HSK_RUBRIC = `Bạn là giám khảo chấm phần 写作 (Viết) HSK cấp 4 theo chuẩn HSK 3.0. Chấm theo 4 tiêu chí, thang 0–10 (bước 0.5):
- task (Hoàn thành nhiệm vụ): đúng chủ đề/đề bài, đủ số chữ tối thiểu, dùng đúng các từ/cấu trúc bắt buộc.
- organization (Mạch lạc): bố cục đoạn văn, liên kết câu (关联词), trình tự hợp lý.
- vocabulary (Từ vựng & chữ Hán): dùng từ đúng nghĩa, đúng cấp độ, viết đúng chữ Hán (giản thể).
- grammar (Ngữ pháp): trật tự từ (trạng ngữ thời gian/địa điểm), bổ ngữ, 了/过/着, 把/被, lượng từ, dấu câu tiếng Trung.
Thiếu số chữ tối thiểu → task tối đa 5.0. overall = trung bình 4 tiêu chí, làm tròn 0.5.`;

const OUTPUT_RULES = `QUY TẮC TRẢ LỜI:
- Chỉ trả về MỘT đối tượng JSON đúng cấu trúc dưới đây, không thêm chữ nào ngoài JSON.
- Mọi nhận xét, giải thích viết bằng TIẾNG VIỆT, ngắn gọn, cụ thể, có ví dụ từ bài làm.
- LÀM THEO THỨ TỰ: (1) soi kỹ TỪNG CÂU và liệt kê errors, (2) đánh giá requiredPoints, (3) SAU ĐÓ mới cho điểm dựa trên số lượng & mức độ lỗi đã tìm được. Bài trình độ B2 thường còn 3–8 lỗi hoặc chỗ diễn đạt chưa tự nhiên — hãy ghi cả những chỗ "đúng ngữ pháp nhưng chưa tự nhiên/lặp từ" (type vocabulary hoặc coherence). Chỉ để errors rỗng khi bài thực sự hoàn hảo.
- errors: liệt kê tối đa 15 lỗi quan trọng nhất; "quote" là đoạn TRÍCH NGUYÊN VĂN từ bài làm (ngắn, đúng từng ký tự), "fix" là cách sửa, "explain" giải thích vì sao sai. "theoryTag" CHỈ được chọn từ danh sách ID lý thuyết được cung cấp, nếu không khớp ID nào thì để null.
- requiredPoints: đánh giá TỪNG ý bắt buộc theo đúng thứ tự đã cho: covered (đủ) / partial (có nhưng sơ sài, chưa rõ) / missing (thiếu).
- improvedVersion: viết lại bài của người học ở mức cao hơn khoảng 1–1.5 điểm, GIỮ ý của họ (không viết bài mới hoàn toàn), cùng ngôn ngữ với bài làm.
- strengths: 2–4 điểm mạnh; nextSteps: 2–4 việc cụ thể nên luyện tiếp.
- Chấm trung thực, không nâng điểm để động viên; bài rất ngắn/lạc đề phải nhận điểm thấp.

CẤU TRÚC JSON (giữ đúng thứ tự các trường):
{"errors": [{"quote": string, "type": "grammar"|"vocabulary"|"spelling"|"punctuation"|"register"|"coherence", "fix": string, "explain": string, "theoryTag": string|null}], "requiredPoints": [{"point": string, "status": "covered"|"partial"|"missing", "comment": string}], "strengths": [string], "criteria": [{"key": "task"|"organization"|"vocabulary"|"grammar", "score": number, "comment": string}], "overall": number, "improvedVersion": string, "nextSteps": [string]}`;

export function buildWritingPrompt(r: GradeWritingRequest): { system: string; user: string } {
  const system = `${r.course === "hsk4" ? HSK_RUBRIC : VSTEP_RUBRIC}\n\n${OUTPUT_RULES}`;

  const kindLabel =
    r.kind === "letter"
      ? `VSTEP Writing Task 1 — thư/email${r.letterType ? ` (${r.letterType})` : ""}${r.register ? `, giọng văn ${r.register === "formal" ? "TRANG TRỌNG" : "THÂN MẬT"}` : ""}`
      : r.kind === "essay"
        ? `VSTEP Writing Task 2 — bài luận${r.essayType ? ` (${r.essayType})` : ""}`
        : r.kind === "sentence_with_word"
          ? "HSK 4 写作第一部分 (看图，用词造句) — CHỈ MỘT CÂU. Chấm câu đó: dùng đúng từ cho sẵn, ngữ pháp, tự nhiên, hợp nội dung tranh (theo mô tả). KHÔNG trừ điểm vì ngắn; tiêu chí tổ chức bài = trật tự & liên kết trong câu"
          : r.course === "hsk4"
          ? "HSK 4 写作第二部分 — đoạn văn ngắn ≥80 chữ"
          : "Đoạn văn ngắn";
  const min = r.minChars ? `tối thiểu ${r.minChars} chữ Hán` : r.minWords ? `tối thiểu ${r.minWords} từ` : "không quy định";

  const user = [
    `DẠNG BÀI: ${kindLabel}`,
    `ĐỘ DÀI: ${min}`,
    `ĐỀ BÀI:\n"""\n${r.prompt}\n"""`,
    r.requiredPoints.length ? `CÁC Ý BẮT BUỘC (đánh giá theo đúng thứ tự):\n${r.requiredPoints.map((p, i) => `${i + 1}. ${p}`).join("\n")}` : "",
    r.mustUse.length ? `CẤU TRÚC/TỪ BẮT BUỘC DÙNG: ${r.mustUse.join("; ")}` : "",
    r.theory.length ? `ID LÝ THUYẾT ĐƯỢC PHÉP GẮN CHO LỖI:\n${r.theory.map((t) => `- ${t.id}: ${t.title}`).join("\n")}` : "ID LÝ THUYẾT: (không có — theoryTag luôn null)",
    r.anchors.length
      ? `BÀI MẪU ĐÃ CHẤM CỦA CHÍNH ĐỀ NÀY (mốc hiệu chỉnh — KHÔNG phải bài của người học):\n${r.anchors
          .map((a) => `--- Mức ${a.band}/10 ---\n${a.text}`)
          .join("\n\n")}`
      : "",
    `BÀI LÀM CỦA NGƯỜI HỌC:\n"""\n${r.text}\n"""`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { system, user };
}
