import { AlertTriangle, Clock, Compass, Lightbulb, ListOrdered, MessageSquareQuote } from "lucide-react";
import type { PartGuide } from "@/schemas/practice";
import { RichText } from "./rich-text";

/** Hướng dẫn chiến thuật làm một phần thi (F13). */
export function PartGuideView({ guide }: { guide: PartGuide }) {
  return (
    <section id="chien-thuat" className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-7">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
          <Compass size={14} /> Chiến thuật làm bài
        </p>
        <h2 className="mt-1 text-xl font-bold">{guide.title}</h2>
        <p className="mt-2">
          <RichText text={guide.intro} />
        </p>
      </div>

      <div>
        <h3 className="inline-flex items-center gap-1.5 font-semibold text-accent">
          <ListOrdered size={16} /> Các bước làm bài
        </h3>
        <ol className="mt-2 list-decimal space-y-2 pl-6 marker:font-semibold marker:text-accent">
          {guide.steps.map((s, i) => (
            <li key={i}>
              <RichText text={s} />
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3 className="inline-flex items-center gap-1.5 font-semibold text-warn">
          <AlertTriangle size={16} /> Bẫy thường gặp
        </h3>
        <ul className="mt-2 grid gap-2.5 sm:grid-cols-2">
          {guide.traps.map((t, i) => (
            <li key={i} className="rounded-xl bg-warn-soft/60 p-3 text-sm">
              <p className="font-semibold">
                <RichText text={t.trap} />
              </p>
              <p className="mt-1">
                <span className="font-medium text-success">Cách tránh: </span>
                <RichText text={t.avoid} />
              </p>
            </li>
          ))}
        </ul>
      </div>

      <p className="flex gap-2 rounded-xl bg-accent-soft/60 p-3">
        <Clock size={18} className="mt-0.5 shrink-0 text-accent" />
        <span>
          <strong className="font-semibold">Thời gian: </strong>
          <RichText text={guide.timing} />
        </span>
      </p>

      {guide.outline.length > 0 && (
        <div>
          <h3 className="font-semibold text-accent">Khung dàn ý</h3>
          <ol className="mt-2 space-y-2">
            {guide.outline.map((o, i) => (
              <li key={i} className="rounded-xl border-l-4 border-accent bg-accent-soft/40 px-4 py-2.5 text-sm">
                <p className="font-semibold">{o.label}</p>
                <p className="mt-0.5">
                  <RichText text={o.hint} />
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {guide.tips.length > 0 && (
        <div>
          <h3 className="inline-flex items-center gap-1.5 font-semibold text-success">
            <Lightbulb size={16} /> Mẹo
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            {guide.tips.map((t, i) => (
              <li key={i}>
                <RichText text={t} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {guide.phrases.length > 0 && (
        <div>
          <h3 className="inline-flex items-center gap-1.5 font-semibold text-accent">
            <MessageSquareQuote size={16} /> Mẫu câu hữu ích
          </h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {guide.phrases.map((p, i) => (
              <li key={i} className="rounded-lg bg-accent-soft/40 px-3 py-2 text-sm italic">
                <RichText text={p} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
