"use client";
import Link from "next/link";
import { useMemo } from "react";
import { analyze } from "@/lib/analytics";
import { dueIn, filterInvoices, defaultFilters, isFlagged, list, money, timeAgo, usd } from "@/lib/queue";
import { markStep, me } from "@/lib/db";
import { Badge, Button, Card, Dialog, PageHeader } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { Fig, LineChart, Stat } from "@/components/kit/charts";
import { useWorkspace } from "../workspace";

const STEPS: { id: string; title: string; body: string; href: string; cta: string }[] = [
  { id: "review", title: "Open an invoice and check the fields", body: "Each field shows where it was found in the source and a rule-based confidence.", href: "/app/invoices/", cta: "Open invoices" },
  { id: "approve", title: "Approve or reject one", body: "Flagged invoices need a note. A clerk can approve up to the limit set on Rules.", href: "/app/invoices/?view=clean", cta: "Review one" },
  { id: "assign", title: "Assign invoices to a teammate", body: "Select a few invoices and use the bulk Assign menu.", href: "/app/invoices/", cta: "Assign" },
  { id: "upload", title: "Add your own invoice", body: "Paste text or CSV, or upload a .txt/.csv file. Nothing leaves the browser in demo mode.", href: "/app/upload/", cta: "Add invoices" },
  { id: "export", title: "Export approved invoices", body: "QuickBooks-style or Xero-style CSV, plus a printable summary.", href: "/app/exports/", cta: "Export" },
];

export function OverviewPage() {
  const { s, update, now } = useWorkspace();
  const user = me(s)!;
  const a = useMemo(() => analyze(s), [s]);
  const open = filterInvoices(s, defaultFilters());
  const attention = open.filter((r) => isFlagged(s, r) || (dueIn(r, now).days ?? 99) <= 3).sort((x, y) => (x.inv.due || "9").localeCompare(y.inv.due || "9")).slice(0, 5);
  const ready = list(s).filter((r) => r.status === "approved" && !r.exportedAt).length;
  const done = STEPS.filter((x) => s.onboarding.steps[x.id]).length;
  const welcome = !s.onboarding.steps.welcome && !s.onboarding.dismissed;
  const feed = [...s.audit].reverse().slice(0, 6);
  return (
    <>
      <PageHeader title={`Good morning, ${user.name.split(" ")[0]}`} sub={`${s.settings.workspace} · sample workspace. ${open.length} invoices are waiting and ${a.flagged} of them carry flags.`}
        actions={<Link href="/app/invoices/" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"><Icon name="inbox" size={16} />Open the queue</Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Waiting for review" value={String(a.pending)} sub={`${usd(a.pendingUsd)} at sample FX`} />
        <Stat label="Flagged" value={String(a.flagged)} sub="need a note to approve" tone={a.flagged ? "bad" : "ok"} />
        <Stat label="Approved, not exported" value={String(ready)} sub="ready for QuickBooks / Xero" />
        <Stat label="Due in 14 days" value={usd(a.dueSoonUsd)} sub={`${a.dueSoonCount} approved invoices`} />
      </div>

      {!s.onboarding.dismissed && (
        <Card className="mt-5" role="region" aria-label="Getting started">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-semibold">Getting started <span className="tnum text-base font-normal text-muted-foreground">{done}/{STEPS.length}</span></h2>
            <Button variant="ghost" size="sm" onClick={() => update((x) => ({ ...x, onboarding: { ...x.onboarding, dismissed: true } }))}>Hide checklist</Button></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full rounded-full bg-primary" style={{ width: `${(done / STEPS.length) * 100}%`, transition: "width 220ms ease" }} /></div>
          <ol className="mt-3 divide-y divide-border">
            {STEPS.map((st) => { const ok = !!s.onboarding.steps[st.id]; return (
              <li key={st.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${ok ? "border-ok bg-ok-bg text-ok" : "border-border"}`} aria-hidden>{ok && <Icon name="check" size={14} />}</span>
                <div className="min-w-0 flex-1"><p className={`text-sm font-medium ${ok ? "text-muted-foreground line-through" : ""}`}>{st.title}<span className="sr-only">{ok ? " (done)" : ""}</span></p><p className="text-xs text-muted-foreground">{st.body}</p></div>
                {!ok && <Link href={st.href} className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-[13px] hover:bg-muted">{st.cta}</Link>}
              </li>
            ); })}
          </ol>
        </Card>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Fig title="Invoices received and decided per day" note={`${a.perDay.reduce((x, d) => x + d.received, 0)} received in 14 days; ${a.perDay.reduce((x, d) => x + d.decided, 0)} decided.`}
          table={{ head: ["Day", "Received", "Decided"], rows: a.perDay.map((d) => [d.day, d.received, d.decided]) }}>
          <LineChart label={`Line chart of invoices received and decided per day over 14 days. Today ${a.perDay.at(-1)?.received} received.`} aLabel="Received" bLabel="Decided" data={a.perDay.map((d) => ({ x: d.day, a: d.received, b: d.decided }))} />
        </Fig>
        <Card>
          <h2 className="font-display text-lg font-semibold">Needs attention</h2>
          {attention.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing is flagged or due within three days.</p> :
            <ul className="mt-2 divide-y divide-border">{attention.map((r) => { const d = dueIn(r, now); return (
              <li key={r.id}><Link href={`/app/invoices/?i=${r.id}`} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm hover:underline"><span className="min-w-0"><span className="block truncate font-medium">{r.inv.vendor || r.docName}</span><span className="block text-xs text-muted-foreground">{r.id} · {r.status === "unreadable" ? "unreadable" : money(r.inv.total, r.inv.currency)}</span></span><Badge tone={isFlagged(s, r) ? "warn" : d.tone}>{isFlagged(s, r) ? "Flagged" : d.label}</Badge></Link></li>
            ); })}</ul>}
        </Card>
      </div>
      <Card className="mt-5">
        <div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Recent activity</h2><Link href="/app/audit/" className="text-sm text-accent underline">Full audit log</Link></div>
        <ul className="mt-2 divide-y divide-border">{feed.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span><span className="font-medium">{e.event}</span> <span className="text-muted-foreground">· {e.ref} · {e.actor}</span></span><span className="text-xs text-muted-foreground">{timeAgo(e.at, now)}</span></li>)}</ul>
      </Card>

      <Dialog open={welcome} onClose={() => update((x) => markStep(x, "welcome"))} title={`Welcome, ${user.name.split(" ")[0]}`}>
        <p className="text-sm text-muted-foreground">This is a sample workspace: a made-up firm processing bills for a made-up dental group. The model only reads the invoice; code checks it; a person approves. Three things to try:</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm"><li>Open a flagged invoice (the duplicate or the total mismatch) and see which check fired.</li><li>Press <kbd className="rounded border border-border px-1">⌘K</kbd> to jump anywhere.</li><li>Approve something, then look at Exports and the Audit log.</li></ol>
        <div className="mt-4 flex justify-end"><Button onClick={() => update((x) => markStep(x, "welcome"))}>Start exploring</Button></div>
      </Dialog>
    </>
  );
}
