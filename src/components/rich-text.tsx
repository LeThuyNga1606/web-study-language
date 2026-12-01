import { Fragment, type ReactNode } from "react";

/**
 * Định dạng đơn giản trong nội dung: **in đậm**, _in nghiêng_, xuống dòng, chỗ trống "___".
 * Dùng cho MỌI văn bản nội dung (lý thuyết, đề, phương án, giải thích) để không lộ ký hiệu ** hay _.
 */
const BLANK = /_{3,}/g;
const TOKEN = /\*\*(.+?)\*\*|(?<![\p{L}\p{N}_])_([^_\s][^_]*?)_(?![\p{L}\p{N}_])/gu;

/** Bỏ ký hiệu định dạng — dùng khi cần văn bản thuần (danh sách rút gọn, tiêu đề…). */
export function stripMarkup(s: string): string {
  const out = s.replace(TOKEN, (_m, b?: string, i?: string) => b ?? i ?? "");
  return out === s ? out : stripMarkup(out); // định dạng lồng nhau
}

function Blank() {
  return (
    <span aria-label="chỗ trống" className="mx-0.5 inline-block w-14 translate-y-0.5 border-b-2 border-current opacity-70">
      &nbsp;
    </span>
  );
}

type Wrap = (plain: string, key: string) => ReactNode;

/** Định dạng một dòng; `wrap` xử lý thêm phần chữ thường (vd. gạch chân từ vựng). */
export function renderInline(text: string, keyPrefix = "r", wrap: Wrap = (p) => p): ReactNode[] {
  const out: ReactNode[] = [];
  const pieces = text.split(BLANK);
  pieces.forEach((piece, pi) => {
    if (pi > 0) out.push(<Blank key={`${keyPrefix}-b${pi}`} />);
    let last = 0;
    let i = 0;
    for (const m of piece.matchAll(TOKEN)) {
      if (m.index > last) out.push(wrap(piece.slice(last, m.index), `${keyPrefix}-${pi}-t${i++}`));
      const k = `${keyPrefix}-${pi}-f${i++}`;
      // Cho phép lồng nhau: _nghiêng có **đậm** bên trong_
      if (m[1] !== undefined) out.push(<strong key={k} className="font-semibold">{renderInline(m[1], `${k}-in`, wrap)}</strong>);
      else out.push(<em key={k}>{renderInline(m[2], `${k}-in`, wrap)}</em>);
      last = m.index + m[0].length;
    }
    if (last < piece.length) out.push(wrap(piece.slice(last), `${keyPrefix}-${pi}-t${i++}`));
  });
  return out.map((n, idx) => (typeof n === "string" ? <Fragment key={`${keyPrefix}-s${idx}`}>{n}</Fragment> : n));
}

export function RichText({ text, className, wrap }: { text: string; className?: string; wrap?: Wrap }) {
  const lines = text.split("\n");
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {renderInline(line, String(i), wrap)}
        </Fragment>
      ))}
    </span>
  );
}
