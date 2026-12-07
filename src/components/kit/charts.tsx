"use client";

/** Small dependency-free SVG charts. Colours come from CSS tokens so light and dark are both designed. */
export function Fig({ title, note, children, table }: { title: string; note?: string; children: React.ReactNode; table?: { head: string[]; rows: (string | number)[][] } }) {
  return (
    <figure className="rounded-xl border border-border bg-card p-5">
      <figcaption className="mb-3"><span className="block font-display text-lg font-semibold">{title}</span>{note && <span className="mt-0.5 block text-sm text-muted-foreground">{note}</span>}</figcaption>
      {children}
      {table && (
        <details className="mt-3 text-sm">
          <summary className="min-h-9 cursor-pointer py-1.5 text-muted-foreground underline-offset-4 hover:underline">Show the numbers</summary>
          <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label={`${title}: data table`}>
            <table className="tnum w-full min-w-[260px] text-left text-xs">
              <thead><tr className="border-b border-border text-muted-foreground">{table.head.map((h) => <th key={h} scope="col" className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead>
              <tbody>{table.rows.map((r, i) => <tr key={i} className="border-b border-border/60">{r.map((c, j) => <td key={j} className="py-1.5 pr-3">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

/** Cash-book columns: received stacks up from the rule, decided hangs below it. HTML, so labels never scale or clip. */
export function DayBook({ days, label }: { days: { key: string; label: string; up: number; down: number }[]; label: string }) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.up, d.down)));
  const every = Math.ceil(days.length / 5);
  const num = (n: number) => n > 0 && <span className={`num text-[10px] leading-4 ${days.length > 14 ? "max-sm:hidden" : ""}`}>{n}</span>;
  return (
    <div role="img" aria-label={label}>
      <p className="mb-2 flex flex-wrap gap-x-4 text-xs text-muted-foreground" aria-hidden><span className="flex items-center gap-1.5"><span className="size-3 bg-primary" />Received, above the line</span><span className="flex items-center gap-1.5"><span className="size-3 bg-accent" />Decided, below</span></p>
      <div aria-hidden className="grid gap-px" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {days.map((d) => (
          <span key={d.key} className="min-w-0" title={`${d.label}: ${d.up} received, ${d.down} decided`}>
            <span className="flex h-20 flex-col items-center justify-end">{num(d.up)}<span className="grow-up block w-full max-w-7 bg-primary" style={{ height: `${(d.up / max) * 62}px` }} /></span>
            <span className="block border-t-2 border-foreground/80" />
            <span className="flex h-20 flex-col items-center"><span className="block w-full max-w-7 bg-accent" style={{ height: `${(d.down / max) * 62}px` }} />{num(d.down)}</span>
          </span>
        ))}
      </div>
      <div aria-hidden className="relative mt-1 h-4">
        {days.map((d, i) => (days.length - 1 - i) % every === 0 && (
          <span key={d.key} className="num absolute whitespace-nowrap text-[10px] text-muted-foreground" style={i === days.length - 1 ? { right: 0 } : i === 0 ? { left: 0 } : { left: `${((i + 0.5) / days.length) * 100}%`, transform: "translateX(-50%)" }}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

/** Ledger lines: name and figure on one ruled row, a measure bar under them. Names wrap instead of being cut. */
export function Ledger({ rows, label, format = String }: { rows: { label: string; n: number }[]; label: string; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length) return <p className="border-y border-border py-6 text-center text-sm text-muted-foreground">Nothing in this period.</p>;
  return (
    <ul aria-label={label} className="border-t border-foreground/70">
      {rows.map((r) => (
        <li key={r.label} className="border-b border-border py-2 text-sm">
          <span className="flex items-baseline justify-between gap-3"><span className="min-w-0 break-words">{r.label}</span><span className="num shrink-0 font-semibold">{format(r.n)}</span></span>
          <span aria-hidden className="mt-1.5 block h-1.5"><span className="block h-1.5 bg-primary" style={{ width: `${(r.n / max) * 100}%`, transition: "width 220ms ease" }} /></span>
        </li>
      ))}
    </ul>
  );
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const p = Math.min(100, (value / max) * 100);
  return <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${p}%`, background: p > 90 ? "var(--bad)" : "var(--primary)" }} /></div>;
}
