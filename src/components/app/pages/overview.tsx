"use client";
import Link from "next/link";
import { useMemo } from "react";
import { dueIn, filterInvoices, defaultFilters, isFlagged, list, money, timeAgo, usd } from "@/lib/queue";
import { checksFor, errorsOf, wholeUsd } from "@/lib/rules";
import type { InvRec } from "@/lib/db";
import { Button, PageHeader } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { cn } from "@/lib/cn";
import { useWorkspace } from "../workspace";

const STEPS = [
  { id: "review", title: "Check a field against its source", href: "/app/invoices/" },
  { id: "approve", title: "Approve or reject an invoice", href: "/app/invoices/?view=clean" },
  { id: "assign", title: "Assign invoices to a teammate", href: "/app/invoices/" },
  { id: "upload", title: "Add your own invoice", href: "/app/upload/" },
  { id: "export", title: "Export approved invoices", href: "/app/exports/" },
];
const BUCKETS: { label: string; test: (d: number | null) => boolean }[] = [
  { label: "Overdue", test: (d) => d !== null && d < 0 },
  { label: "0–7 days", test: (d) => d !== null && d >= 0 && d <= 7 },
  { label: "8–14 days", test: (d) => d !== null && d > 7 && d <= 14 },
  { label: "15–30 days", test: (d) => d !== null && d > 14 && d <= 30 },
  { label: "Later / none", test: (d) => d === null || d > 30 },
];

const sampleDay = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function OverviewPage() {
  const { s, update, now } = useWorkspace();
  const open = useMemo(() => filterInvoices(s, defaultFilters()), [s]);
  const val = (r: InvRec) => wholeUsd(r);
  const cols = BUCKETS.map((b) => { const rows = open.filter((r) => b.test(dueIn(r, now).days)).sort((x, y) => val(y) - val(x)); return { ...b, rows, sum: rows.reduce((a, r) => a + val(r), 0) }; });
  const max = Math.max(1, ...cols.map((c) => c.sum));
  const total = cols.reduce((a, c) => a + c.sum, 0);
  const flagged = open.filter((r) => isFlagged(s, r));
  const first = [...open].sort((x, y) => Number(dueIn(y, now).tone === "bad") - Number(dueIn(x, now).tone === "bad") || Number(isFlagged(s, y)) - Number(isFlagged(s, x)) || (x.inv.due || "9").localeCompare(y.inv.due || "9")).slice(0, 7);
  const ready = list(s).filter((r) => r.status === "approved" && !r.exportedAt);
  const todo = STEPS.find((x) => !s.onboarding.steps[x.id]);
  const feed = [...s.audit].reverse().slice(0, 6);
  return (
    <>
      <PageHeader title="Payables desk" sub={`Sample date ${sampleDay(now)}. ${open.length} bills waiting, ${usd(total)} at sample FX. ${flagged.length} carry flags and need a written reason.`}
        actions={<Link href={first[0] ? `/app/invoices/?i=${first[0].id}` : "/app/invoices/"} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"><Icon name="inbox" size={16} />Start reviewing</Link>} />
      {!s.onboarding.dismissed && todo && (
        <div role="region" aria-label="Getting started" className="mb-4 flex flex-wrap items-center gap-x-3 border border-border bg-card px-3 text-sm">
          <span className="label">Tour {STEPS.filter((x) => s.onboarding.steps[x.id]).length}/{STEPS.length}</span>
          <Link href={todo.href} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">Next: {todo.title}</Link>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => update((x) => ({ ...x, onboarding: { ...x.onboarding, dismissed: true } }))}>Dismiss</Button>
        </div>
      )}

      <section aria-labelledby="due-h" className="border border-foreground/80 bg-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-3"><h2 id="due-h" className="font-display text-lg font-bold">When the money falls due</h2>
          <p className="flex items-center gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><span aria-hidden className="size-3 bg-primary" />Clean</span><span className="flex items-center gap-1.5"><span aria-hidden className="hatch size-3 border border-bad" />Flagged</span><span>Each block is one bill; dashed means no amount was read</span></p></div>
        <ol className="grid grid-cols-5 divide-x divide-border">
          {cols.map((c, i) => (
            <li key={c.label} className="flex min-w-0 flex-col">
              <div className="flex h-44 flex-col-reverse gap-[3px] px-1.5 pt-3 sm:h-52 sm:px-4">
                {c.rows.map((r) => { const bad = isFlagged(s, r), blank = val(r) === 0; return (
                  <Link key={r.id} href={`/app/invoices/?i=${r.id}`} title={blank ? `${r.docName} · amount not read` : `${r.inv.vendor} · ${money(r.inv.total, r.inv.currency)}`} aria-label={blank ? `${r.id} ${r.docName}, amount not read` : `${r.id} ${r.inv.vendor} ${money(r.inv.total, r.inv.currency)}${bad ? ", flagged" : ""}`}
                    style={{ flexGrow: 0, height: blank ? 14 : `${(val(r) / max) * 100}%`, minHeight: 8, animationDelay: `${i * 70}ms` }}
                    className={cn("grow-up block w-full border hover:brightness-125", blank ? "border-dashed border-bad" : bad ? "hatch border-bad bg-bad-bg" : "border-primary bg-primary")} />
                ); })}
              </div>
              <div className="border-t-2 border-foreground/80 px-1.5 py-2 sm:px-4"><p className={cn("label !text-[10px] sm:!text-[11px]", i === 0 && c.rows.length > 0 && "!text-bad")}>{c.label}</p>
                <p className="num text-xs font-semibold sm:text-lg">{usd(c.sum)}</p><p className="text-[11px] text-muted-foreground">{c.rows.length} bill{c.rows.length === 1 ? "" : "s"}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section aria-labelledby="first-h" className="min-w-0 border border-border bg-card">
          <div className="flex items-baseline justify-between gap-2 border-b border-foreground/80 px-4 py-3"><h2 id="first-h" className="font-display text-lg font-bold">Review these first</h2><Link href="/app/invoices/" className="inline-flex min-h-9 items-center text-sm text-primary underline">Whole ledger</Link></div>
          {first.length === 0 ? <p className="p-6 text-sm text-muted-foreground">The queue is clear. Add invoices to keep going.</p> : (
            <ul className="banded">{first.map((r) => { const d = dueIn(r, now); const e = errorsOf(checksFor(s, r)); return (
              <li key={r.id}><Link href={`/app/invoices/?i=${r.id}`} className="grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-3 px-4 py-2 hover:bg-info-bg sm:grid-cols-[4.5rem_1fr_auto_8rem]">
                <span className="num hidden text-xs text-muted-foreground sm:block">{r.id}</span>
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{r.inv.vendor || r.docName}</span><span className={cn("block text-xs", e.length || r.status === "unreadable" ? "text-bad" : "text-muted-foreground")}>{r.status === "unreadable" ? "Could not be read" : e[0]?.message ?? "All checks passed"}</span></span>
                <span className={cn("hidden text-xs sm:block", d.tone === "bad" ? "text-bad" : "text-muted-foreground")}>{d.label}</span>
                <span className="text-right"><span className="num block text-sm font-semibold">{r.status === "unreadable" ? "–" : money(r.inv.total, r.inv.currency)}</span><span className={cn("block text-xs sm:hidden", d.tone === "bad" ? "text-bad" : "text-muted-foreground")}>{d.label}</span></span>
              </Link></li>); })}</ul>)}
        </section>
        <div className="min-w-0 space-y-5">
          <section aria-labelledby="exp-h" className="bg-rail p-5 text-rail-fg">
            <h2 id="exp-h" className="label !text-rail-dim">Approved, not yet exported</h2>
            <p className="num mt-2 text-3xl font-semibold">{usd(ready.reduce((a, r) => a + val(r), 0))}</p>
            <p className="text-sm text-rail-dim">{ready.length} bill{ready.length === 1 ? "" : "s"} ready for a QuickBooks-style or Xero-style file.</p>
            <Link href="/app/exports/" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-rail-fg px-4 text-sm font-semibold text-rail"><Icon name="download" size={16} />Prepare export</Link>
          </section>
          <section aria-labelledby="log-h" className="border border-border bg-card p-4">
            <div className="flex items-baseline justify-between"><h2 id="log-h" className="font-display text-lg font-bold">Day book</h2><Link href="/app/audit/" className="inline-flex min-h-9 items-center text-sm text-primary underline">Full audit log</Link></div>
            <ol className="mt-2 border-l-2 border-foreground/70 pl-3">{feed.map((e) => <li key={e.id} className="py-1.5 text-sm"><span className="font-medium">{e.event}</span> <span className="num text-xs text-muted-foreground">{e.ref}</span><span className="block text-xs text-muted-foreground">{e.actor} · {timeAgo(e.at, now)}</span></li>)}</ol>
          </section>
        </div>
      </div>
    </>
  );
}
