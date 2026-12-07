"use client";
import { fmtStamp } from "@/lib/format";
import { useMemo, useState } from "react";
import { PageHeader, Button, Empty, inputCls } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { toCsv } from "@/lib/queue";
import { download } from "@/lib/download";
import { useToast } from "@/components/kit/toast";
import { useWorkspace } from "../workspace";

export function AuditPage() {
  const { s } = useWorkspace();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("all");
  const [page, setPage] = useState(0);
  const rows = useMemo(() => [...s.audit].reverse().filter((a) => (actor === "all" || a.actor === actor) && (!q || `${a.ref} ${a.event} ${a.detail} ${a.actor}`.toLowerCase().includes(q.toLowerCase()))), [s.audit, q, actor]);
  const per = 25, pages = Math.max(1, Math.ceil(rows.length / per)), cur = Math.min(page, pages - 1);
  const actors = [...new Set(s.audit.map((a) => a.actor))];
  return (
    <>
      <PageHeader title="Audit log" sub="Every extraction, check, approval, edit, assignment and export, with who did it. Stored in this browser; a real deployment would write it to an append-only table."
        actions={<Button variant="outline" onClick={() => { download("invoicedesk-audit.csv", toCsv(rows.map((a) => ({ time: a.at, ref: a.ref, event: a.event, detail: a.detail, actor: a.actor }))), "text/csv"); toast(`Exported ${rows.length} audit entries`); }}><Icon name="download" size={16} />Export CSV</Button>} />
      <div className="mb-3 flex flex-wrap gap-2">
        <input aria-label="Search the audit log" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search events, invoice ids, people" className={`${inputCls} max-w-sm flex-1`} />
        <select aria-label="Filter by person" value={actor} onChange={(e) => { setActor(e.target.value); setPage(0); }} className={`${inputCls} w-auto`}><option value="all">Everyone</option>{actors.map((a) => <option key={a}>{a}</option>)}</select>
      </div>
      {rows.length === 0 ? <Empty title="No matching events" body="Try clearing the search or the person filter." /> : (
        <div className="relative overflow-x-auto rounded-xl border border-border bg-card" tabIndex={0} role="region" aria-label="Audit log table, scrollable">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Audit log, newest first</caption>
            <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="px-4 py-2.5">Time (UTC)</th><th scope="col">Ref</th><th scope="col">Event</th><th scope="col">Detail</th><th scope="col" className="pr-4">Who</th></tr></thead>
            <tbody>{rows.slice(cur * per, cur * per + per).map((a) => (
              <tr key={a.id} className="border-b border-border/60 align-top"><td className="tnum px-4 py-2 font-mono text-xs">{fmtStamp(a.at)}</td><td>{a.ref}</td><td className="font-medium">{a.event}</td><td className="text-muted-foreground">{a.detail}</td><td className="pr-4">{a.actor}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground"><span className="tnum">{rows.length} events</span>
        <span className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</Button><span className="tnum">Page {cur + 1} of {pages}</span><Button size="sm" variant="outline" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</Button></span></div>
    </>
  );
}
