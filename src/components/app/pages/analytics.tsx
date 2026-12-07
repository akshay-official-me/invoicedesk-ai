"use client";
import { useMemo, useState } from "react";
import { PageHeader, Button } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { DayBook, Fig, Ledger } from "@/components/kit/charts";
import { useToast } from "@/components/kit/toast";
import { analyze } from "@/lib/analytics";
import { toCsv, usd } from "@/lib/queue";
import { download } from "@/lib/download";
import { addAudit, markStep } from "@/lib/db";
import { DEFAULT_HOURS, estimateHours } from "@/lib/hours";
import { fmtDay, fmtShort } from "@/lib/format";
import { useWorkspace } from "../workspace";

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function AnalyticsPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const [days, setDays] = useState(14);
  const a = useMemo(() => analyze(s, days), [s, days]);
  const decided = a.approved + a.rejected;
  const monthly = estimateHours(DEFAULT_HOURS);
  const exportCsv = () => {
    download("invoicedesk-analytics.csv", toCsv(a.perDay.map((d) => ({ day: d.day, received: d.received, decided: d.decided }))), "text/csv");
    update((x) => addAudit(markStep(x, "export"), "—", "analytics exported", `${days} days`)); toast("Exported daily counts as CSV");
  };
  const lines: [string, string, string][] = [
    ["Approved for payment", usd(a.approvedUsd), `${plural(a.approved, "invoice")}, at sample FX`],
    ["Stopped before payment", usd(a.rejectedUsd), `${plural(a.rejected, "invoice")} rejected`],
    ["Approval rate", decided ? `${a.approvalRate}%` : "–", `of ${plural(decided, "decision")}`],
    ["Average time to decision", a.turnaroundHours === null ? "–" : `${a.turnaroundHours} h`, "from receipt to approve or reject"],
  ];
  return (
    <>
      <PageHeader title="Analytics" sub="Every figure on this page follows the period you pick. Sample data plus anything you do."
        actions={<><label className="sr-only" htmlFor="rng">Date range</label><select id="rng" value={days} onChange={(e) => setDays(Number(e.target.value))} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm"><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option><option value={30}>Last 30 days</option></select>
          <Button variant="outline" onClick={exportCsv}><Icon name="download" size={16} />Export CSV</Button></>} />

      <section aria-labelledby="stmt-h" className="border border-foreground/80 bg-card">
        <div className="rule-double flex flex-wrap items-baseline justify-between gap-2 px-4 py-3"><h2 id="stmt-h" className="font-display text-lg font-bold">Period statement</h2><p className="num text-xs text-muted-foreground">{fmtDay(a.from)} to {fmtDay(a.to)} (sample dates)</p></div>
        <dl className="banded">
          {lines.map(([k, v, note]) => (
            <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 px-4 py-2.5 sm:grid-cols-[16rem_minmax(0,1fr)_10rem]">
              <dt className="text-sm font-semibold">{k}</dt>
              <dd className="order-3 col-span-2 text-xs text-muted-foreground sm:order-none sm:col-span-1">{note}</dd>
              <dd className="num col-start-2 row-start-1 text-right text-xl font-semibold sm:col-start-3">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-5">
        <Fig title="Received and decided, day by day" note={`${a.receivedCount} received, ${decided} decided in this period.`} table={{ head: ["Day", "Received", "Decided"], rows: a.perDay.map((d) => [fmtDay(d.day), d.received, d.decided]) }}>
          <DayBook label={`Invoices received and decided per day, last ${days} days`} days={a.perDay.map((d) => ({ key: d.day, label: fmtShort(d.day), up: d.received, down: d.decided }))} />
        </Fig>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Fig title="Spend by vendor" note={"Invoices received in this period, rejected ones left out. Total " + usd(a.spendTotal) + "."} table={{ head: ["Vendor", "US$"], rows: a.spendByVendor.map((i) => [i.label, usd(i.n)]) }}>
          <Ledger label="Spend by vendor in US dollars" rows={a.spendByVendor} format={usd} />
        </Fig>
        <Fig title="Spend by GL account" note="Same invoices, by the reviewed account code. US$." table={{ head: ["Account", "US$"], rows: a.spendByGl.map((i) => [i.label, usd(i.n)]) }}>
          <Ledger label="Spend by GL account in US dollars" rows={a.spendByGl} format={usd} />
        </Fig>
        <Fig title="Why invoices were flagged" note={a.flagReasons.length ? "Checks that fire on invoices received in this period." : "No flags on invoices received in this period."} table={{ head: ["Reason", "Invoices"], rows: a.flagReasons.map((o) => [o.label, o.n]) }}>
          <Ledger label="Flag reasons" rows={a.flagReasons} />
        </Fig>
        <section aria-labelledby="eff-h" className="self-start bg-rail p-5 text-rail-fg">
          <h2 id="eff-h" className="label !text-rail-dim">Estimated time saved (assumption, not a measurement)</h2>
          <p className="num mt-3 text-4xl font-semibold">{a.hoursSaved} h <span className="text-base font-normal text-rail-dim">in this period, from {plural(decided, "decision")}</span></p>
          <p className="mt-2 text-sm text-rail-dim">Assumes {DEFAULT_HOURS.manualMinutes} minutes each by hand against {DEFAULT_HOURS.reviewMinutes} assisted, plus {DEFAULT_HOURS.flaggedExtra} extra on the {DEFAULT_HOURS.flaggedPct}% that get flagged. </p>
          <p className="mt-3 border-t border-rail-dim/40 pt-3 text-sm text-rail-dim">A fixed example for comparison: at {DEFAULT_HOURS.invoices} invoices a month this is {Math.round(monthly.saved)} h, about US${Math.round(monthly.value).toLocaleString("en-US")} at ${DEFAULT_HOURS.rate} an hour. Try your own volumes on Usage &amp; billing.</p>
        </section>
      </div>
    </>
  );
}
