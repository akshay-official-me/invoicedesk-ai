"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { can, me, type InvRec } from "@/lib/db";
import { SORTS, VIEWS, defaultFilters, dueIn, filterInvoices, invoiceRows, isFlagged, money, timeAgo, toCsv, viewCounts, type Filters, type SortKey, type View } from "@/lib/queue";
import { assign, decide, recordExport, restore } from "@/lib/actions";
import { quickbooksCsv, xeroCsv } from "@/lib/exports";
import { checksFor, errorsOf } from "@/lib/rules";
import { download } from "@/lib/download";
import { cn } from "@/lib/cn";
import { Badge, Button, Dialog, Empty, Field, inputCls, PageHeader } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { useWorkspace } from "./workspace";
import { InvoiceDetail } from "./invoice-detail";

export function QueuePage() {
  const { s, update, setCrumb } = useWorkspace();
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const selId = params.get("i");
  const [f, setF] = useState<Filters>(() => { const v = params.get("view") as View | null; return { ...defaultFilters(), ...(v && VIEWS.some((x) => x.id === v) ? { view: v } : {}) }; });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [noteFor, setNoteFor] = useState<"approved" | "rejected" | null>(null);
  const [note, setNote] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const user = me(s)!;
  const rows = useMemo(() => filterInvoices(s, f), [s, f]);
  const counts = useMemo(() => viewCounts(s, s.me), [s]);
  const sel = selId ? s.invoices[selId] : undefined;
  const select = useCallback((id: string | null) => router.replace(id ? `/app/invoices/?i=${id}` : "/app/invoices/"), [router]);
  const vendors = useMemo(() => [...new Set(Object.values(s.invoices).map((r) => r.inv.vendor).filter(Boolean))].sort(), [s.invoices]);
  useEffect(() => { setCrumb(sel ? sel.id : null); return () => setCrumb(null); }, [sel, setCrumb]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "j" || e.key === "k") {
        const i = rows.findIndex((t) => t.id === selId);
        const next = rows[e.key === "j" ? Math.min(rows.length - 1, i + 1) : Math.max(0, i - 1)];
        if (next) select(next.id);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [rows, selId, select]);

  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOn = rows.length > 0 && rows.every((t) => picked.has(t.id));
  const chosen = rows.filter((t) => picked.has(t.id));
  const chosenIds = chosen.map((t) => t.id);

  const bulkAssign = (v: string) => {
    if (!v || !can(user.role, "assign")) return;
    update((x) => assign(x, chosenIds, v === "none" ? null : v));
    toast(`${chosen.length} invoice${chosen.length > 1 ? "s" : ""} assigned`); setPicked(new Set());
  };
  const bulkDecide = (status: "approved" | "rejected") => {
    const prev = chosen.map((t) => t);
    const res = decide(s, chosenIds, status, note);
    update((x) => decide(x, chosenIds, status, note).s);
    setNoteFor(null); setNote(""); setPicked(new Set());
    const verb = status === "approved" ? "approved" : "rejected";
    if (res.done.length === 0) { toast(`Nothing ${verb}: ${res.skipped[0]?.reason ?? "no invoices"}`, { tone: "bad" }); return; }
    toast(`${res.done.length} ${verb}${res.skipped.length ? `, ${res.skipped.length} skipped (${[...new Set(res.skipped.map((k) => k.reason))].slice(0, 2).join("; ")})` : ""}`,
      { tone: res.skipped.length ? "info" : "ok", undo: () => update((x) => restore(x, prev.filter((p) => res.done.includes(p.id)))) });
  };
  const needsNote = (status: "approved" | "rejected") => status === "rejected" || chosen.some((t) => t.status === "unreadable" || errorsOf(checksFor(s, t)).length > 0);
  const startDecide = (status: "approved" | "rejected") => { if (needsNote(status) || status === "rejected") setNoteFor(status); else bulkDecide(status); };
  const exportRows = chosen.length ? chosen : rows;
  const doExport = (kind: "csv" | "quickbooks" | "xero") => {
    const ok = exportRows.filter((r) => r.status !== "unreadable");
    if (!ok.length) { toast("Nothing exportable: unreadable invoices have no data", { tone: "bad" }); return; }
    const name = `invoicedesk-${kind}-${ok.length}.csv`;
    download(name, kind === "csv" ? toCsv(invoiceRows(s, ok)) : kind === "quickbooks" ? quickbooksCsv(ok) : xeroCsv(ok), "text/csv");
    update((x) => recordExport(x, ok.map((r) => r.id), kind === "csv" ? "audit" : kind, name));
    toast(`Exported ${ok.length} invoice${ok.length > 1 ? "s" : ""} (${kind === "csv" ? "plain CSV" : kind === "quickbooks" ? "QuickBooks-style CSV" : "Xero-style CSV"})`);
  };

  const listPane = (
    <section aria-label="Invoice list" className={cn("min-w-0", sel && "hidden lg:block")}>
      <div role="tablist" aria-label="Views" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
        {VIEWS.map((v) => (
          <button key={v.id} role="tab" aria-selected={f.view === v.id} onClick={() => { setF({ ...f, view: v.id }); setPicked(new Set()); }}
            className={cn("min-h-9 shrink-0 rounded-full border px-3 text-[13px]", f.view === v.id ? "border-primary bg-primary/12 font-semibold text-primary" : "border-border bg-card hover:bg-muted")}>
            {v.label} <span className="tnum text-muted-foreground">{counts[v.id]}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-40"><Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input ref={searchRef} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Search invoices" placeholder="Vendor, number, PO ( / )" className={cn(inputCls, "pl-9")} /></div>
        <select aria-label="Sort invoices" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value as SortKey })} className={cn(inputCls, "w-auto")}>{SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <select aria-label="Filter by vendor" value={f.vendor} onChange={(e) => setF({ ...f, vendor: e.target.value })} className={cn(inputCls, "w-auto min-w-0 flex-1 basis-32")}><option value="all">Any vendor</option>{vendors.map((v) => <option key={v}>{v}</option>)}</select>
        <select aria-label="Filter by currency" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} className={cn(inputCls, "w-auto flex-1 basis-24")}><option value="all">Any currency</option><option>USD</option><option>GBP</option><option>EUR</option></select>
        <select aria-label="Filter by assignee" value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })} className={cn(inputCls, "w-auto flex-1 basis-28")}>
          <option value="all">Anyone</option><option value="none">Unassigned</option>{s.members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
      </div>
      <div className="mt-3 flex min-h-9 flex-wrap items-center gap-2 text-sm">
        <label className="flex min-h-9 items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={allOn} onChange={() => setPicked(allOn ? new Set() : new Set(rows.map((t) => t.id)))} />{chosen.length ? `${chosen.length} selected` : `${rows.length} invoice${rows.length === 1 ? "" : "s"}`}</label>
        <div className="ml-auto flex flex-wrap gap-1.5">
          {chosen.length > 0 && <>
            <select aria-label="Assign selected invoices" value="" disabled={!can(user.role, "assign")} onChange={(e) => bulkAssign(e.target.value)} className="min-h-9 rounded-lg border border-border bg-background px-2 text-[13px]"><option value="">Assign to…</option><option value="none">Unassigned</option>{s.members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
            <Button size="sm" variant="outline" onClick={() => startDecide("approved")} disabled={!can(user.role, "approve")}>Approve</Button>
            <Button size="sm" variant="outline" onClick={() => startDecide("rejected")} disabled={!can(user.role, "approve")}>Reject</Button></>}
          <select aria-label="Export" value="" disabled={!can(user.role, "export") || !rows.length} onChange={(e) => { if (e.target.value) doExport(e.target.value as "csv" | "quickbooks" | "xero"); }} className="min-h-9 rounded-lg border border-border bg-background px-2 text-[13px]">
            <option value="">Export {chosen.length ? "selected" : "list"}…</option><option value="csv">Plain CSV</option><option value="quickbooks">QuickBooks-style CSV</option><option value="xero">Xero-style CSV</option></select>
        </div>
      </div>
      <ul className="mt-2 space-y-1.5">
        {rows.length === 0 && <li><Empty title="Nothing here" body={f.q ? "No invoice matches your search. Try a vendor name, invoice number or PO." : "This view is empty. Nice work, or try another view."} action={<Button variant="outline" onClick={() => setF(defaultFilters())}>Reset filters</Button>} /></li>}
        {rows.map((t) => <Row key={t.id} t={t} active={t.id === selId} checked={picked.has(t.id)} onCheck={() => toggle(t.id)} onOpen={() => select(t.id)} />)}
      </ul>
    </section>
  );

  return (
    <>
      <PageHeader title="Invoices" sub="Every invoice, extracted and checked. Open one to compare each field with its source, see the checks that fired and approve or reject." actions={<Button onClick={() => router.push("/app/upload/")}><Icon name="plus" size={16} />Add invoices</Button>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(320px,400px)_1fr]">
        {listPane}
        <div className={cn("min-w-0", !sel && "hidden lg:block")}>
          {sel ? <InvoiceDetail key={sel.id} rec={sel} onBack={() => select(null)} onNext={() => { const i = rows.findIndex((r) => r.id === sel.id); const n = rows[i + 1] ?? rows[i - 1]; select(n && n.id !== sel.id ? n.id : null); }} /> :
            <Empty title="Select an invoice" body="Pick one on the left (or press j to start). Fields below the confidence threshold are marked “check” and the source text is highlighted." action={rows[0] && <Button onClick={() => select(rows[0].id)}>Open the first invoice</Button>} />}
        </div>
      </div>
      <Dialog open={!!noteFor} onClose={() => setNoteFor(null)} title={noteFor === "approved" ? `Approve ${chosen.length} invoices` : `Reject ${chosen.length} invoices`}>
        <form onSubmit={(e) => { e.preventDefault(); if (noteFor) bulkDecide(noteFor); }} className="space-y-3">
          <p className="text-sm text-muted-foreground">{noteFor === "approved" ? "Some of these carry flags, so a short note is required. Invoices above your approval limit are skipped." : "Say why (for the audit log)."}</p>
          <Field label="Note"><textarea rows={3} className={cn(inputCls, "py-2")} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setNoteFor(null)}>Cancel</Button><Button type="submit" variant={noteFor === "rejected" ? "danger" : "primary"}>{noteFor === "approved" ? "Approve" : "Reject"}</Button></div>
        </form>
      </Dialog>
    </>
  );
}

function Row({ t, active, checked, onCheck, onOpen }: { t: InvRec; active: boolean; checked: boolean; onCheck: () => void; onOpen: () => void }) {
  const { s, now } = useWorkspace();
  const flagged = isFlagged(s, t);
  const errs = errorsOf(checksFor(s, t)).length;
  const due = dueIn(t, now);
  const who = s.members.find((m) => m.id === t.assignee);
  const pending = t.status === "review" || t.status === "unreadable";
  return (
    <li className={cn("flex items-start gap-2 rounded-xl border p-2.5", active ? "border-primary bg-primary/8" : "border-border bg-card")}>
      <label className="flex min-h-11 min-w-8 items-center justify-center"><input type="checkbox" className="h-4 w-4" checked={checked} onChange={onCheck} aria-label={`Select ${t.id} ${t.inv.vendor || t.docName}`} /></label>
      <button onClick={onOpen} aria-current={active ? "true" : undefined} className="min-h-11 min-w-0 flex-1 text-left">
        <span className="flex items-baseline justify-between gap-2"><span className="truncate text-sm font-semibold">{t.inv.vendor || t.docName}</span><span className="tnum shrink-0 text-sm font-semibold">{t.status === "unreadable" ? "–" : money(t.inv.total, t.inv.currency)}</span></span>
        <span className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground"><span className="truncate">{t.id} · {t.inv.number || "no number"}</span><span className="shrink-0">{timeAgo(t.receivedAt, now)}</span></span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {t.status === "approved" ? <Badge tone="ok">Approved</Badge> : t.status === "rejected" ? <Badge tone="bad">Rejected</Badge> : t.status === "unreadable" ? <Badge tone="bad">Unreadable</Badge> : flagged ? <Badge tone="warn">{errs} flag{errs > 1 ? "s" : ""}</Badge> : <Badge tone="info">Ready</Badge>}
          {pending && t.inv.due && due.tone !== "neutral" && <Badge tone={due.tone}><Icon name="clock" size={11} />{due.label}</Badge>}
          {t.exportedAt && <Badge>Exported</Badge>}
          {who && <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[10px] font-semibold" title={who.name} aria-label={`Assigned to ${who.name}`}>{who.name.split(" ").map((w) => w[0]).join("")}</span>}
        </span>
      </button>
    </li>
  );
}
