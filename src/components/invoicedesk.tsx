"use client";
import { useRef, useState } from "react";
import { CLIENT, DOCS, FIRM, type Doc } from "@/lib/data";
import { extract, type Extraction, type Invoice } from "@/lib/extract";
import { extractLive } from "@/lib/live";
import { isFlagged, validate } from "@/lib/validate";
import { toCsv } from "@/lib/export";
import { DEFAULT_HOURS, estimateHours, parseNum, type HoursInputs } from "@/lib/hours";
import { addAudit, MAX_DOC, validateDoc, validateNote } from "@/lib/store";
import { useStore } from "@/lib/use-store";
import { useAISettings } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { AIModePanel } from "./kit/ai-mode-panel";
import { Badge, Button, Card } from "./kit/ui";
import { CheckIcon, DownloadIcon, FlagIcon, HeroArt } from "./kit/icons";

const TABS = [["inbox", "Inbox"], ["export", "Export"], ["audit", "Audit log"], ["hours", "Hours saved"]] as const;
type Tab = (typeof TABS)[number][0];
const money = (n: number | null) => (n === null ? "—" : n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const field = "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm";

export function InvoiceDesk() {
  const ai = useAISettings();
  const [state, update] = useStore();
  const [tab, setTab] = useState<Tab>("inbox");
  const [custom, setCustom] = useState<Doc[]>([]);
  const [selId, setSelId] = useState<string | null>(null);
  const [ext, setExt] = useState<Record<string, Extraction>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [noteErr, setNoteErr] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ name: "", body: "" });
  const [formErr, setFormErr] = useState<string | null>(null);
  const [hours, setHours] = useState<Record<keyof HoursInputs, string>>(() => Object.fromEntries(Object.entries(DEFAULT_HOURS).map(([k, v]) => [k, String(v)])) as Record<keyof HoursInputs, string>);
  const abort = useRef<AbortController | null>(null);

  const docs = [...DOCS, ...custom];
  const sel = docs.find((d) => d.id === selId) ?? null;
  const live = ai.mode === "byok";
  const batch = Object.values(ext).flatMap((e) => e.invoices);

  const run = async (d: Doc) => {
    setError(null);
    if (live && !ai.config) { setError("Enter your API key in the AI mode panel first, or switch to Demo mode."); return; }
    if (!live) {
      const e = extract(d);
      setExt((p) => ({ ...p, [d.id]: e }));
      update((s) => addAudit(s, d.id, "extracted", `demo heuristic · ${e.invoices.length} invoice(s)${e.error ? " · needs a human" : ""}`));
      return;
    }
    setBusy(true);
    const ctl = new AbortController(); abort.current = ctl;
    try {
      const e = await extractLive(ai.config!, d, ctl.signal);
      setExt((p) => ({ ...p, [d.id]: e }));
      update((s) => addAudit(s, d.id, "extracted", `live LLM · ${e.invoices.length} invoice(s)`));
    } catch (err) {
      if (!ctl.signal.aborted) setError(err instanceof Error ? err.message : "Live extraction failed.");
    } finally { setBusy(false); abort.current = null; }
  };
  const select = (d: Doc) => { setSelId(d.id); setError(null); if (!live && !ext[d.id]) void run(d); };

  const edit = (docId: string, key: string, patch: Partial<Invoice>) =>
    setExt((p) => ({ ...p, [docId]: { ...p[docId], invoices: p[docId].invoices.map((i) => (i.docId === key ? { ...i, ...patch } : i)) } }));

  const decide = (inv: Invoice, status: "approved" | "rejected", flagged: boolean) => {
    const note = (notes[inv.docId] ?? "").trim();
    const err = status === "approved" ? validateNote(note, flagged) : note.length > 300 ? "Note is too long (max 300 characters)." : null;
    if (err) { setNoteErr((p) => ({ ...p, [inv.docId]: err })); return; }
    setNoteErr((p) => { const r = { ...p }; delete r[inv.docId]; return r; });
    const at = new Date().toISOString();
    update((s) => addAudit({ ...s, decisions: { ...s.decisions, [inv.docId]: { status, at, note, flagged, invoice: inv } } }, inv.number || inv.docId, status, `human reviewer${flagged ? ", approved despite flags" : ""}${note ? `: ${note}` : ""}`, at));
  };
  const reopen = (inv: Invoice) => update((s) => { const rest = { ...s.decisions }; delete rest[inv.docId]; return addAudit({ ...s, decisions: rest }, inv.number || inv.docId, "reopened", "human reviewer"); });

  const addDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateDoc(form.name, form.body);
    if (err) { setFormErr(err); return; }
    setFormErr(null);
    const name = form.name.trim() || `pasted-${custom.length + 1}.txt`;
    const kind: Doc["kind"] = /\.csv$/i.test(name) || /^\s*invoice_number\s*,/i.test(form.body) ? "csv" : "text";
    const d: Doc = { id: `U-${custom.length + 1}`, name, kind, body: form.body };
    setCustom([...custom, d]); setForm({ name: "", body: "" }); select(d);
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_DOC * 4) { setFormErr(`File is too large (max about ${MAX_DOC} characters of text).`); return; }
    setForm({ name: f.name.slice(0, 80), body: (await f.text()).slice(0, MAX_DOC + 1) }); setFormErr(null);
  };

  const approved = Object.values(state.decisions).filter((d) => d.status === "approved").map((d) => d.invoice);
  const csv = toCsv(approved);
  const download = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "invoicedesk-export.csv"; a.click(); URL.revokeObjectURL(url);
    update((s) => addAudit(s, "export", "exported CSV", `${approved.length} approved invoice(s)`));
  };
  const hn = Object.fromEntries(Object.entries(hours).map(([k, v]) => [k, parseNum(v, 0, k === "flaggedPct" ? 100 : 1e6)])) as Record<keyof HoursInputs, number | null>;
  const hv = Object.values(hn).every((v) => v !== null) ? estimateHours(hn as HoursInputs) : null;
  const ext1 = sel ? ext[sel.id] : undefined;

  return (
    <div className="space-y-6">
      <section className="ledger grid items-center gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-2">
        <div>
          <p className="num text-xs uppercase tracking-widest text-accent">Sample data · {FIRM}</p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">Every invoice read, checked and approved by a person.</h1>
          <p className="mt-3 text-sm text-muted-foreground">Payables inbox for {CLIENT} (a fictional client). Fields are extracted, totals and tax IDs are checked, suspect invoices are flagged with reasons, and nothing is exported until a partner approves it.</p>
        </div>
        <HeroArt className="w-full" />
      </section>

      {!state.onboarded && (
        <details className="rounded-xl border border-primary/40 bg-card p-4" aria-label="Quick start">
          <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold">Try it in 30 seconds</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li>Open a sample invoice in the Inbox. Fields are extracted and checked at once.</li>
            <li>Read the flags, fix a field if needed, then approve or reject. Flagged invoices need a note.</li>
            <li>Open Export to download the approved ones as a QuickBooks-style CSV.</li>
          </ol>
          <Button className="mt-3" variant="outline" onClick={() => update((s) => ({ ...s, onboarded: true }))}>Got it</Button>
        </details>
      )}

      <details className="rounded-xl border border-border bg-card px-4">
        <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold">AI mode: {live ? "your own key (live)" : "demo (rule-based heuristic, not an LLM)"}</summary>
        <div className="pb-4"><AIModePanel /></div>
      </details>

      <div role="tablist" aria-label="Sections" className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn("min-h-11 shrink-0 rounded-lg border px-3 text-sm", tab === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>{label}</button>
        ))}
      </div>

      {tab === "inbox" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-4">
            <Card className="p-3">
              <h2 className="px-2 pb-2 text-base font-semibold">Inbox · {docs.length} documents</h2>
              <ul className="space-y-1">
                {docs.map((d) => {
                  const e = ext[d.id];
                  const decided = e?.invoices.length ? e.invoices.every((i) => state.decisions[i.docId]) : false;
                  return (
                    <li key={d.id}>
                      <button onClick={() => select(d)} aria-current={selId === d.id} className={cn("flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted", selId === d.id && "bg-muted")}>
                        <span className="min-w-0"><span className="num block truncate text-xs text-muted-foreground">{d.id} · {d.kind}</span><span className="block truncate">{d.name}</span></span>
                        {decided ? <Badge className="text-ok">done</Badge> : e?.error ? <Badge className="text-bad">needs human</Badge> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
            <Card>
              <form onSubmit={addDoc} className="space-y-3" noValidate>
                <h2 className="text-base font-semibold">Add your own invoice</h2>
                <label className="block text-sm">Name (optional)<input className={cn(field, "mt-1")} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="my-invoice.txt" /></label>
                <label className="block text-sm">Invoice text or CSV<textarea className={cn(field, "mt-1 min-h-28 py-2 num")} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={"Vendor: Acme Ltd\nInvoice No: A-1"} /></label>
                <label className="block text-sm">…or load a .txt / .csv file<input type="file" accept=".txt,.csv,text/plain,text/csv" className="mt-1 block w-full min-h-11 text-sm" onChange={(e) => void onFile(e.target.files?.[0])} /></label>
                {formErr && <p role="alert" className="text-sm text-bad">{formErr}</p>}
                <Button type="submit" className="w-full">Extract</Button>
                <p className="text-xs text-muted-foreground">Text stays in this tab unless you switch to live mode, where it is sent to the provider you chose.</p>
              </form>
            </Card>
          </div>

          <div className="space-y-4" aria-live="polite">
            {!sel && <Card><p className="text-sm text-muted-foreground">Pick a document from the inbox to see the extracted fields and checks.</p></Card>}
            {sel && busy && <Card><p role="status" className="text-sm">Reading {sel.name} with your model…</p><Button className="mt-2" variant="outline" onClick={() => abort.current?.abort()}>Cancel</Button></Card>}
            {sel && error && <Card className="border-bad/50"><p role="alert" className="text-sm text-bad">{error}</p><Button className="mt-2" variant="outline" onClick={() => void run(sel)}>Retry</Button></Card>}
            {sel && live && !ext1 && !busy && !error && <Card><p className="text-sm">Live mode: this sends the document text to your chosen provider.</p><Button className="mt-2" onClick={() => void run(sel)}>Extract with my model</Button></Card>}
            {sel && ext1 && (
              <>
                <p className="text-sm"><Badge>{ext1.source === "llm" ? "extracted by your LLM (key stays in this tab)" : "extracted by rule-based heuristic · not an LLM"}</Badge></p>
                {ext1.error && <Card className="border-bad/50"><p role="alert" className="text-sm text-bad">{ext1.error}</p></Card>}
                {ext1.invoices.map((inv) => (
                  <InvoiceCard key={inv.docId} inv={inv} batch={batch} decision={state.decisions[inv.docId]} note={notes[inv.docId] ?? ""} err={noteErr[inv.docId]}
                    onNote={(v) => setNotes((p) => ({ ...p, [inv.docId]: v }))} onEdit={(patch) => edit(sel.id, inv.docId, patch)}
                    onDecide={(s, f) => decide(inv, s, f)} onReopen={() => reopen(inv)} />
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {tab === "export" && (
        <Card>
          <h2 className="text-lg font-semibold">QuickBooks-style CSV</h2>
          <p className="mt-1 text-sm text-muted-foreground">Only invoices a human approved are exported, one row per line item. Account mapping is a placeholder (&quot;Accounts Payable:Unmapped&quot;): this is a layout demo, not a QuickBooks integration.</p>
          {approved.length === 0 ? <p className="mt-4 rounded-lg bg-muted p-4 text-sm">Nothing approved yet. Approve an invoice in the Inbox and it appears here.</p> : (
            <>
              <pre tabIndex={0} aria-label="CSV preview" className="num mt-4 max-h-72 overflow-auto rounded-lg bg-muted p-3 text-xs">{csv}</pre>
              <Button className="mt-3" onClick={download}><DownloadIcon />Download CSV ({approved.length} invoice{approved.length === 1 ? "" : "s"})</Button>
            </>
          )}
        </Card>
      )}

      {tab === "audit" && (
        <Card>
          <h2 className="text-lg font-semibold">Audit log</h2>
          <p className="mt-1 text-sm text-muted-foreground">Stored in this browser only (localStorage). Last 500 events.</p>
          {state.audit.length === 0 ? <p className="mt-4 rounded-lg bg-muted p-4 text-sm">No events yet. Open an invoice to start.</p> : (
            <div tabIndex={0} role="region" aria-label="Audit log table" className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="py-2 pr-3">Time (UTC)</th><th className="pr-3">Ref</th><th className="pr-3">Event</th><th>Detail</th></tr></thead>
                <tbody>{[...state.audit].reverse().map((a) => <tr key={a.id} className="border-t border-border align-top"><td className="num whitespace-nowrap py-2 pr-3 text-xs">{a.at.slice(0, 19).replace("T", " ")}</td><td className="num pr-3 text-xs">{a.ref}</td><td className="pr-3">{a.event}</td><td className="min-w-48 text-muted-foreground">{a.detail}</td></tr>)}</tbody></table>
            </div>
          )}
          <Button className="mt-3" variant="outline" onClick={() => update(() => ({ v: 1, decisions: {}, audit: [], onboarded: true }))}>Reset demo data</Button>
        </Card>
      )}

      {tab === "hours" && (
        <Card>
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">Hours saved</h2><Badge className="text-accent">EXAMPLE, not a measurement</Badge></div>
          <p className="mt-1 text-sm text-muted-foreground">Illustrative arithmetic for a made-up month at a fictional firm. Change the assumptions to match yours. No real client or result is behind these numbers.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {([["invoices", "Invoices per month"], ["manualMinutes", "Manual minutes each"], ["reviewMinutes", "Review minutes each (assisted)"], ["flaggedPct", "Flagged share (%)"], ["flaggedExtra", "Extra minutes per flagged"], ["rate", "Hourly cost (US$)"]] as [keyof HoursInputs, string][]).map(([k, l]) => (
              <label key={k} className="block text-sm">{l}<input inputMode="decimal" className={cn(field, "mt-1 num")} aria-invalid={hn[k] === null} value={hours[k]} onChange={(e) => setHours({ ...hours, [k]: e.target.value })} /></label>
            ))}
          </div>
          {hv ? (
            <dl className="mt-5 grid gap-3 sm:grid-cols-4">
              {[["Manual", `${hv.manual.toFixed(0)} h`], ["Assisted", `${hv.assisted.toFixed(0)} h`], ["Saved", `${hv.saved.toFixed(0)} h`], ["Value (example)", `US$${Math.round(hv.value).toLocaleString("en-US")}`]].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-muted p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="num text-xl font-medium">{v}</dd></div>
              ))}
            </dl>
          ) : <p role="alert" className="mt-4 text-sm text-bad">Enter numbers only (0 or more; the flagged share is 0 to 100).</p>}
        </Card>
      )}
    </div>
  );
}

function InvoiceCard({ inv, batch, decision, note, err, onNote, onEdit, onDecide, onReopen }: {
  inv: Invoice; batch: Invoice[]; decision?: { status: "approved" | "rejected"; flagged: boolean; note: string }; note: string; err?: string;
  onNote: (v: string) => void; onEdit: (p: Partial<Invoice>) => void; onDecide: (s: "approved" | "rejected", flagged: boolean) => void; onReopen: () => void;
}) {
  const checks = validate(inv, batch);
  const flagged = isFlagged(checks);
  const locked = !!decision;
  const txt = (label: string, key: "vendor" | "taxId" | "number" | "date" | "due" | "po" | "currency") => (
    <label className="block text-sm">{label}<input className={cn(field, "mt-1 num")} maxLength={80} disabled={locked} value={inv[key]} onChange={(e) => onEdit({ [key]: e.target.value } as Partial<Invoice>)} /></label>
  );
  const nm = (label: string, key: "subtotal" | "tax" | "total") => (
    <label className="block text-sm">{label}<input inputMode="decimal" className={cn(field, "mt-1 num")} disabled={locked} value={inv[key] ?? ""} onChange={(e) => { const v = e.target.value.trim(); onEdit({ [key]: v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : inv[key] } as Partial<Invoice>); }} /></label>
  );
  return (
    <Card className="rise space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{inv.vendor || "Unknown vendor"} · <span className="num">{inv.number || "no number"}</span></h2>
        {decision ? <Badge className={decision.status === "approved" ? "text-ok" : "text-bad"}>{decision.status}{decision.flagged ? " with flags" : ""}</Badge>
          : flagged ? <Badge className="text-bad"><FlagIcon className="mr-1" />flagged</Badge> : <Badge className="text-ok"><CheckIcon className="mr-1" />checks passed</Badge>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {txt("Vendor", "vendor")}{txt("Tax / VAT ID", "taxId")}{txt("Invoice number", "number")}{txt("Invoice date (YYYY-MM-DD)", "date")}{txt("Due date", "due")}{txt("PO number", "po")}{txt("Currency", "currency")}{nm("Subtotal", "subtotal")}{nm("Tax", "tax")}{nm("Total", "total")}
      </div>
      {inv.items.length > 0 && (
        <div tabIndex={0} role="region" aria-label="Line items" className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="py-1 pr-3">Description</th><th className="pr-3 text-right">Qty</th><th className="pr-3 text-right">Unit</th><th className="text-right">Amount</th></tr></thead>
          <tbody>{inv.items.map((it, i) => <tr key={i} className="border-t border-border"><td className="py-1.5 pr-3">{it.desc}</td><td className="num pr-3 text-right">{it.qty}</td><td className="num pr-3 text-right">{money(it.unit)}</td><td className="num text-right">{money(it.amount)}</td></tr>)}</tbody></table></div>
      )}
      <div>
        <h3 className="text-sm font-semibold">Checks</h3>
        {checks.length === 0 ? <p className="mt-1 text-sm text-ok">Totals, tax ID, duplicates and PO match all passed.</p> : (
          <ul className="mt-1 space-y-1 text-sm">{checks.map((c) => <li key={c.id} className="flex gap-2"><span className={cn("num shrink-0 text-xs uppercase", c.severity === "error" ? "text-bad" : "text-accent")}>{c.severity}</span><span>{c.message}</span></li>)}</ul>
        )}
      </div>
      {locked ? (
        <div className="flex flex-wrap items-center gap-3"><p className="text-sm text-muted-foreground">Decision recorded{decision.note ? `: ${decision.note}` : "."}</p><Button variant="outline" onClick={onReopen}>Reopen</Button></div>
      ) : (
        <div className="space-y-2">
          <label className="block text-sm">Reviewer note{flagged ? " (required to approve a flagged invoice)" : " (optional)"}<input className={cn(field, "mt-1")} maxLength={300} value={note} onChange={(e) => onNote(e.target.value)} /></label>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <div className="flex flex-wrap gap-2"><Button onClick={() => onDecide("approved", flagged)}><CheckIcon />Approve</Button><Button variant="outline" onClick={() => onDecide("rejected", flagged)}>Reject</Button></div>
        </div>
      )}
    </Card>
  );
}
