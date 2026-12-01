"use client";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { Badge, Button, Card, Empty, PageHeader } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { can, me, addAudit } from "@/lib/db";
import { list, money, timeAgo, usd } from "@/lib/queue";
import { usdOf } from "@/lib/rules";
import { glName } from "@/lib/confidence";
import { quickbooksCsv, xeroCsv } from "@/lib/exports";
import { recordExport } from "@/lib/actions";
import { download } from "@/lib/download";
import { useWorkspace } from "../workspace";

export function ExportsPage() {
  const { s, update, now } = useWorkspace();
  const toast = useToast();
  const shared = useSearchParams().get("share");
  const allowed = can(me(s)?.role, "export");
  const approved = useMemo(() => list(s).filter((r) => r.status === "approved"), [s]);
  const fresh = approved.filter((r) => !r.exportedAt);
  const total = fresh.reduce((a, r) => a + usdOf(r), 0);
  const run = (kind: "quickbooks" | "xero", rows = fresh) => {
    if (!rows.length) { toast("Nothing new to export: approve some invoices first", { tone: "info" }); return; }
    const file = `invoicedesk-${kind}-${rows.length}.csv`;
    download(file, kind === "quickbooks" ? quickbooksCsv(rows) : xeroCsv(rows), "text/csv");
    update((x) => recordExport(x, rows.map((r) => r.id), kind, file));
    toast(`${rows.length} invoice${rows.length > 1 ? "s" : ""} exported as a ${kind === "quickbooks" ? "QuickBooks" : "Xero"}-style CSV`);
  };
  const share = () => {
    const token = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");
    const url = `${window.location.origin}/app/exports/?share=${token}`;
    void navigator.clipboard?.writeText(url);
    update((x) => addAudit(x, "—", "share link created", `read-only summary, ${approved.length} approved invoices (demo: opens only in this browser)`));
    toast("Demo share link copied. It only opens in this browser: there is no server.", { tone: "info" });
  };
  return (
    <>
      <PageHeader title="Exports" sub="Approved invoices go to your ledger as a CSV. The layouts are generic QuickBooks-style and Xero-style: check the column names against your import screen before relying on them."
        actions={<><Button variant="outline" onClick={() => window.print()}><Icon name="download" size={16} />Print / save as PDF</Button><Button variant="outline" onClick={share}>Create share link</Button></>} />
      {shared && <p role="status" className="mb-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Read-only shared summary (demo). Sharing needs a server in a real deployment.</p>}
      {!allowed && <p role="status" className="no-print mb-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Your role cannot export.</p>}
      <div className="no-print grid gap-3 sm:grid-cols-2">
        <Card><h2 className="font-display text-lg font-semibold">QuickBooks-style CSV</h2><p className="mt-1 text-sm text-muted-foreground">One row per line item with the reviewed GL account. {fresh.length} approved invoices ({usd(total)}) not yet exported.</p>
          <Button className="mt-3" disabled={!allowed} onClick={() => run("quickbooks")}><Icon name="download" size={16} />Export {fresh.length} new</Button></Card>
        <Card><h2 className="font-display text-lg font-semibold">Xero-style CSV</h2><p className="mt-1 text-sm text-muted-foreground">Bill-import columns with account codes and tax types. Same invoices, different layout.</p>
          <Button className="mt-3" variant="outline" disabled={!allowed} onClick={() => run("xero")}><Icon name="download" size={16} />Export {fresh.length} new</Button></Card>
      </div>
      <h2 className="mt-8 font-display text-xl font-semibold">Summary of approved invoices</h2>
      {approved.length === 0 ? <div className="mt-2"><Empty title="Nothing approved yet" body="Approve an invoice in the queue and it will appear here." /></div> : (
        <div className="relative mt-2 overflow-x-auto rounded-xl border border-border bg-card" tabIndex={0} role="region" aria-label="Approved invoices, scrollable">
          <table className="w-full min-w-[640px] text-left text-sm"><caption className="sr-only">Approved invoices</caption>
            <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="px-4 py-2.5">Invoice</th><th scope="col">Vendor</th><th scope="col">Account</th><th scope="col" className="text-right">Total</th><th scope="col" className="pr-4 text-right">Exported</th></tr></thead>
            <tbody>{approved.slice(0, 40).map((r) => <tr key={r.id} className="border-b border-border/60"><td className="px-4 py-2 font-medium">{r.inv.number}<span className="block text-xs text-muted-foreground">{r.id}</span></td><td>{r.inv.vendor}</td><td>{glName(r.gl)}</td><td className="tnum text-right">{money(r.inv.total, r.inv.currency)}</td><td className="pr-4 text-right">{r.exportedAt ? <Badge>{timeAgo(r.exportedAt, now)}</Badge> : <Badge tone="warn">New</Badge>}</td></tr>)}</tbody>
            <tfoot><tr><th scope="row" colSpan={3} className="px-4 py-2 text-left">Total approved (US$ at sample FX)</th><td className="tnum text-right font-semibold">{usd(approved.reduce((a, r) => a + usdOf(r), 0))}</td><td /></tr></tfoot></table>
        </div>)}
      <h2 className="no-print mt-8 font-display text-xl font-semibold">Export history</h2>
      <div className="no-print relative mt-2 overflow-x-auto rounded-xl border border-border bg-card" tabIndex={0} role="region" aria-label="Export history, scrollable">
        <table className="w-full min-w-[520px] text-left text-sm"><caption className="sr-only">Export history</caption>
          <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="px-4 py-2.5">When</th><th scope="col">Format</th><th scope="col">Invoices</th><th scope="col">File</th><th scope="col" className="pr-4">By</th></tr></thead>
          <tbody>{s.exports.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No exports yet.</td></tr>}{s.exports.map((e) => <tr key={e.id} className="border-b border-border/60"><td className="px-4 py-2">{timeAgo(e.at, now)}</td><td>{e.format === "audit" ? "Plain CSV" : e.format === "quickbooks" ? "QuickBooks-style" : "Xero-style"}</td><td className="tnum">{e.count}</td><td className="font-mono text-xs">{e.file}</td><td className="pr-4">{e.by}</td></tr>)}</tbody></table>
      </div>
    </>
  );
}
