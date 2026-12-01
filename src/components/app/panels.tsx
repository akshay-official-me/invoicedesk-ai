"use client";
import { useState } from "react";
import { Badge, Card, inputCls } from "@/components/kit/ui";
import { DEFAULT_HOURS, estimateHours, parseNum, type HoursInputs } from "@/lib/hours";

const FIELDS: [keyof HoursInputs, string][] = [["invoices", "Invoices per month"], ["manualMinutes", "Manual minutes each"], ["reviewMinutes", "Review minutes each (assisted)"], ["flaggedPct", "Flagged share (%)"], ["flaggedExtra", "Extra minutes per flagged"], ["rate", "Hourly cost (US$)"]];

/** Hours-saved estimator. Every figure is an editable assumption, not a measurement. */
export function HoursPanel({ invoicesDefault }: { invoicesDefault: number }) {
  const [v, setV] = useState<Record<keyof HoursInputs, string>>(() => Object.fromEntries(Object.entries({ ...DEFAULT_HOURS, invoices: invoicesDefault }).map(([k, x]) => [k, String(x)])) as Record<keyof HoursInputs, string>);
  const n = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, parseNum(x, 0, k === "flaggedPct" ? 100 : 1e6)])) as Record<keyof HoursInputs, number | null>;
  const r = Object.values(n).every((x) => x !== null) ? estimateHours(n as HoursInputs) : null;
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-lg font-semibold">Hours saved</h3><Badge tone="warn">EXAMPLE, not a measurement</Badge></div>
      <p className="mt-1 text-sm text-muted-foreground">Illustrative arithmetic. Change the assumptions to match your firm. No real client or result is behind these numbers.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {FIELDS.map(([k, l]) => (
          <label key={k} className="block text-sm"><span className="mb-1 block">{l}</span>
            <input inputMode="decimal" className={inputCls} aria-invalid={n[k] === null} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>
        ))}
      </div>
      {r ? (
        <dl className="mt-5 grid gap-3 sm:grid-cols-4">
          {[["Manual", `${r.manual.toFixed(0)} h`], ["Assisted", `${r.assisted.toFixed(0)} h`], ["Saved", `${r.saved.toFixed(0)} h`], ["Value (example)", `US$${Math.round(r.value).toLocaleString("en-US")}`]].map(([k, x]) => (
            <div key={k} className="rounded-lg bg-muted p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="tnum text-xl font-semibold">{x}</dd></div>
          ))}
        </dl>
      ) : <p role="alert" className="mt-4 text-sm text-bad">Enter numbers only (0 or more; the flagged share is 0 to 100).</p>}
    </Card>
  );
}
