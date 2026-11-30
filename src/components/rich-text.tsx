import { Fragment, type ReactNode } from "react";

/**
 * Hiển thị văn bản nội dung có định dạng đơn giản: **in đậm**, _in nghiêng_, xuống dòng.
 * Chỗ trống "___" không bị coi là in nghiêng.
 */
const TOKEN = /\*\*(.+?)\*\*|(?<![\w_])_([^_\s][^_]*?)_(?![\w_])/g;

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(<strong key={`${keyPrefix}-${i++}`}>{m[1]}</strong>);
    else out.push(<em key={`${keyPrefix}-${i++}`}>{m[2]}</em>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const lines = text.split("\n");
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {inline(line, String(i))}
        </Fragment>
      ))}
    </span>
  );
}
