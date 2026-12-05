"use client";
import { useMemo, useState } from "react";
import { PageHeader, Button, Card } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { Fig, HBars, LineChart, Stat } from "@/components/kit/charts";
import { useToast } from "@/components/kit/toast";
import { analyze } from "@/lib/analytics";
import { toCsv, usd } from "@/lib/queue";
import { download } from "@/lib/download";
import { addAudit, markStep } from "@/lib/db";
import { useWorkspace } from "../workspace";

export function AnalyticsPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const [days, setDays] = useState(14);
  const a = useMemo(() => analyze(s, days), [s, days]);
  const exportCsv = () => {
    download("invoicedesk-analytics.csv", toCsv(a.perDay.map((d) => ({ day: d.day, received: d.received, decided: d.decided }))), "text/csv");
    update((x) => addAudit(markStep(x, "export"), "—", "analytics exported", `${days} days`)); toast("Exported daily counts as CSV");
  };
  return (
    <>
      <PageHeader title="Analytics" sub="Computed from the invoices in this workspace (sample data plus anything you do). Hours saved is an editable estimate, not a measurement."
        actions={<><label className="sr-only" htmlFor="rng">Date range</label><select id="rng" value={days} onChange={(e) => setDays(Number(e.target.value))} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm"><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option><option value={30}>Last 30 days</option></select>
          <Button variant="outline" onClick={exportCsv}><Icon name="download" size={16} />Export CSV</Button></>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Approved" value={`${a.approvalRate}%`} sub={`${a.approved} approved, ${a.rejected} rejected`} />
        <Stat label="Approved with no flags" value={`${a.cleanRate}%`} sub="of all decided" />
        <Stat label="Average time to decision" value={a.turnaroundHours === null ? "–" : `${a.turnaroundHours} h`} sub="from receipt" />
        <Stat label="Approved spend" value={usd(a.approvedUsd)} sub="at sample FX rates" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Fig title="Invoices received and decided" note={`${a.perDay.reduce((x, d) => x + d.received, 0)} received, ${a.perDay.reduce((x, d) => x + d.decided, 0)} decided.`} table={{ head: ["Day", "Received", "Decided"], rows: a.perDay.map((d) => [d.day, d.received, d.decided]) }}>
          <LineChart label={`Invoices received and decided per day, last ${days} days`} aLabel="Received" bLabel="Decided" data={a.perDay.map((d) => ({ x: d.day, a: d.received, b: d.decided }))} />
        </Fig>
        <Fig title="Spend by vendor (US$)" note="Approved and pending, excluding rejected." table={{ head: ["Vendor", "US$"], rows: a.spendByVendor.map((i) => [i.label, usd(i.n)]) }}>
          <HBars label="Spend by vendor in US dollars" rows={a.spendByVendor} format={usd} />
        </Fig>
        <Fig title="Spend by GL account (US$)" note="By the reviewed account code." table={{ head: ["Account", "US$"], rows: a.spendByGl.map((i) => [i.label, usd(i.n)]) }}>
          <HBars label="Spend by GL account in US dollars" rows={a.spendByGl} format={usd} />
        </Fig>
        <Fig title="Why invoices were flagged" note={a.flagReasons.length ? "Count of checks that fired, all invoices." : "No flags yet."} table={{ head: ["Reason", "Invoices"], rows: a.flagReasons.map((o) => [o.label, o.n]) }}>
          <HBars label="Flag reasons" rows={a.flagReasons} />
        </Fig>
      </div>
      <Card className="mt-5"><h2 className="font-display text-lg font-semibold">Estimated effect</h2>
        <p className="mt-1 text-sm text-muted-foreground">If {a.approved + a.rejected} decided invoices took 6 minutes by hand and 1.5 assisted (plus 8 extra on flagged ones), the sample hours saved would be about <strong>{a.hoursSaved} h</strong> (about US${a.valueSaved.toLocaleString("en-US")} at an assumed $45/h). These are assumptions you can change on Usage &amp; billing. Not a measurement.</p></Card>
    </>
  );
}
