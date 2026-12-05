import { FIELD_LABEL, type FieldKey, type Seg } from "@/lib/confidence";

/** The source text typeset as a sheet of paper. Text is never changed: only laid out line by line, with the found fields highlighted. */
export function SourceSheet({ segs, active, onPick }: { segs: Seg[]; active: FieldKey | null; onPick: (k: FieldKey) => void }) {
  const lines: Seg[][] = [[]];
  for (const g of segs) g.text.split("\n").forEach((text, i) => { if (i) lines.push([]); if (text) lines[lines.length - 1].push({ ...g, text }); });
  const draw = (g: Seg, i: number) => g.field
    ? <mark key={i} className="hl" data-low={!!g.low} data-on={active === g.field} title={FIELD_LABEL[g.field]} onClick={() => onPick(g.field!)} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>{g.text}</mark>
    : <span key={i}>{g.text}</span>;
  return (
    <div className="font-mono text-[12.5px] leading-[34px]">
      {lines.map((l, n) => {
        if (!l.length) return <div key={n} className="h-[17px]" />;
        const head = l[0];
        const m = !head.field ? /^([A-Za-z][A-Za-z .#/%0-9()]{0,24}):\s*/.exec(head.text) : null;
        if (m) {
          const rest = head.text.slice(m[0].length);
          const tail = [...(rest ? [{ ...head, text: rest }] : []), ...l.slice(1)];
          return <div key={n} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2 max-sm:grid-cols-[6.5rem_minmax(0,1fr)]"><span className="truncate text-muted-foreground">{m[1]}</span><span className="min-w-0 break-words">{tail.map(draw)}</span></div>;
        }
        return <div key={n} className={n === 0 ? "font-sans text-lg font-bold" : "whitespace-pre-wrap break-words"}>{l.map(draw)}</div>;
      })}
    </div>
  );
}
