"use client";
import { PageHeader, Card, Badge, Button } from "@/components/kit/ui";
import { Meter } from "@/components/kit/charts";
import { useToast } from "@/components/kit/toast";
import { PLANS, CURRENT_PLAN } from "@/lib/plans";
import { list } from "@/lib/queue";
import { analyze } from "@/lib/analytics";
import { HoursPanel } from "../panels";
import { useWorkspace } from "../workspace";

const BILLS = [["B-1011", "2026-11-01", 129], ["B-1004", "2026-10-01", 129], ["B-0997", "2026-09-01", 129]] as const;
export function BillingPage() {
  const { s } = useWorkspace();
  const toast = useToast();
  const used = list(s).length;
  const a = analyze(s, 14);
  const plan = PLANS.find((p) => p.id === CURRENT_PLAN)!;
  return (
    <>
      <PageHeader title="Usage and billing" sub="Sample plans with invented prices. No card is taken and nothing is charged anywhere." />
      <Card><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-semibold">Current plan: {plan.name} <Badge>${plan.price}/month</Badge></h2></div>
        <div className="mt-3 grid gap-4 sm:grid-cols-2"><Meter value={used} max={plan.invoices} label="Invoices processed (sample data)" /><Meter value={s.members.length} max={plan.seats} label="Seats" /></div></Card>
      <ul className="mt-5 grid gap-3 md:grid-cols-3">{PLANS.map((p) => (
        <li key={p.id}><Card className="flex h-full flex-col"><h2 className="font-semibold">{p.name} {p.id === CURRENT_PLAN && <Badge tone="ok">Current</Badge>}</h2><p className="tnum text-2xl font-bold">${p.price}<span className="text-sm font-normal text-muted-foreground">/month</span></p><p className="text-sm text-muted-foreground">{p.blurb}</p>
          <ul className="mt-2 flex-1 list-disc space-y-0.5 pl-5 text-sm">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
          <Button className="mt-3" variant="outline" disabled={p.id === CURRENT_PLAN} onClick={() => toast("Plan changes are disabled in this demo", { tone: "info" })}>{p.id === CURRENT_PLAN ? "Your plan" : `Switch to ${p.name}`}</Button></Card></li>
      ))}</ul>
      <h2 className="mt-8 font-display text-xl font-semibold">Past bills for this plan (sample)</h2>
      <div tabIndex={0} role="region" aria-label="Sample plan bills, scrollable" className="relative mt-2 overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full min-w-[360px] text-left text-sm"><caption className="sr-only">Sample plan bills</caption><tbody>{BILLS.map(([id, d, a]) => <tr key={id} className="border-b border-border/60 last:border-0"><th scope="row" className="px-4 py-2.5 font-medium">{id}</th><td>{d}</td><td className="tnum">${a}.00</td><td className="pr-4 text-right"><Badge tone="ok">Paid</Badge></td></tr>)}</tbody></table></div>
      <h2 className="mt-8 font-display text-xl font-semibold">What could this save?</h2>
      <div className="mt-2"><HoursPanel invoicesDefault={Math.max(100, a.total)} /></div>
    </>
  );
}
