"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addAudit, can, canApproveAmount, markStep, me, nowIso, patchInv, ROLE_LABEL, validateDoc, type InvRec } from "@/lib/db";
import { FIELD_LABEL, GL, confidenceFor, fieldValue, glName, segments, suggestGl, type FieldKey } from "@/lib/confidence";
import { approverFor, checksFor, errorsOf, usdOf } from "@/lib/rules";
import { assign, decide, reopen, restore } from "@/lib/actions";
import { dueIn, money, timeAgo, usd } from "@/lib/queue";
import { extract, r2, type Invoice } from "@/lib/extract";
import { extractLive } from "@/lib/live";
import { useAISettings } from "@/lib/ai-settings";
import { fakeStream } from "@/lib/stream";
import { cn } from "@/lib/cn";
import { Badge, Button, Card, ErrorBox, inputCls } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { SourceSheet } from "./source-sheet";
import { amt, fmtDay, parseDay, sym } from "@/lib/format";
import { useWorkspace } from "./workspace";

const NUMERIC: FieldKey[] = ["subtotal", "tax", "total"];
const FIELDS: FieldKey[] = ["vendor", "taxId", "number", "date", "due", "po", "currency", "subtotal", "tax", "total"];
const DATES: FieldKey[] = ["date", "due"];
const MONEY: FieldKey[] = ["subtotal", "tax", "total"];
/** How a field reads on screen; setField parses it back. */
const shown = (inv: Invoice, k: FieldKey) => { const v = fieldValue(inv, k); return !v ? v : DATES.includes(k) ? fmtDay(v) : MONEY.includes(k) && Number.isFinite(Number(v)) ? amt(Number(v)) : v; };
const STEPS = ["Reading the document", "Finding fields and line items", "Scoring each field", "Running the deterministic checks"];
type Phase = "idle" | "running" | "done" | "error";

export function InvoiceDetail({ rec, onNext }: { rec: InvRec; onNext: () => void }) {
  const { s, update, now } = useWorkspace();
  const toast = useToast();
  const ai = useAISettings();
  const user = me(s)!;
  const pending = rec.status === "review" || rec.status === "unreadable";
  const canEdit = pending && can(user.role, "approve");
  const checks = useMemo(() => checksFor(s, rec), [s, rec]);
  const errs = errorsOf(checks);
  const usdVal = usdOf(rec);
  const route = approverFor(s, rec);
  const allowed = canApproveAmount(s, user.role, usdVal);
  const min = s.settings.confidenceMin;
  const [active, setActive] = useState<FieldKey | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [src, setSrc] = useState(rec.body);
  const [srcErr, setSrcErr] = useState<string | null>(null);
  const [summary, setSummary] = useState("");
  const [note, setNote] = useState("");
  const [noteErr, setNoteErr] = useState<string | null>(null);
  const [newNote, setNewNote] = useState("");
  const abort = useRef<AbortController | null>(null);
  const live = !!ai.config;
  const segs = useMemo(() => segments(rec.body, rec.inv, rec.conf, min), [rec.body, rec.inv, rec.conf, min]);
  const glWhy = useMemo(() => suggestGl(rec.inv, s.vendors), [rec.inv, s.vendors]);
  const due = dueIn(rec, now);
  const history = s.audit.filter((a) => a.ref === rec.id).slice().reverse();
  useEffect(() => () => abort.current?.abort(), []);

  const runExtraction = useCallback(async (text: string, why: string) => {
    const bad = validateDoc(rec.docName, text);
    if (bad) { setSrcErr(bad); return; }
    setSrcErr(null); setErr(null); setPhase("running"); setStep(0); setSummary("");
    abort.current?.abort(); const ac = new AbortController(); abort.current = ac;
    try {
      const doc = { id: rec.id, name: rec.docName, kind: rec.docKind, body: text };
      const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const work = ai.config ? extractLive(ai.config, doc, ac.signal) : Promise.resolve(extract(doc));
      for (let i = 0; i < STEPS.length - 1; i++) { setStep(i); await pause(ai.config ? 250 : 380); if (ac.signal.aborted) return; }
      const ex = await work;
      if (ac.signal.aborted) return;
      if (!ex.invoices.length) throw new Error(ex.error ?? "No invoice found in this text.");
      setStep(STEPS.length - 1); await pause(300);
      const inv: Invoice = ex.invoices[0];
      update((x) => {
        const conf = confidenceFor(inv, text, ex.source);
        const gl = suggestGl(inv, x.vendors).code;
        let n = patchInv(x, rec.id, { body: text, inv, orig: inv, conf, gl, source: ex.source, status: "review", error: undefined, decision: undefined });
        n = addAudit(n, rec.id, "extracted", `${why} · ${ex.source === "llm" ? "LLM (your key)" : "heuristic extractor"}${ex.invoices.length > 1 ? ` · ${ex.invoices.length} invoices found, showing the first` : ""}`);
        return markStep(n, "review");
      });
      setPhase("done");
      const low = FIELDS.filter((k) => confidenceFor(inv, text, ex.source)[k] < min);
      for await (const chunk of fakeStream(`Read ${FIELDS.length - low.length} of ${FIELDS.length} fields with confidence.${low.length ? ` Check ${low.map((k) => FIELD_LABEL[k].toLowerCase()).join(", ")}.` : ""} The checks below are plain code, not the model.`, ac.signal, 12)) setSummary((p) => p + chunk);
    } catch (e) {
      if (ac.signal.aborted) return;
      const msg = e instanceof Error ? e.message : "Extraction failed";
      setErr(msg); setPhase("error");
      update((x) => addAudit(patchInv(x, rec.id, { error: msg, status: rec.status === "review" ? "review" : "unreadable" }), rec.id, "extraction failed", msg));
    }
  }, [ai.config, min, rec.docKind, rec.docName, rec.id, rec.status, update]);

  const setField = (k: FieldKey, raw: string) => {
    if (!canEdit) return;
    const cur = fieldValue(rec.inv, k);
    if (raw.trim() === cur || raw.trim() === shown(rec.inv, k)) return;
    let v: string | number | null = DATES.includes(k) ? parseDay(raw) : raw.trim();
    if (NUMERIC.includes(k)) { v = raw.trim() === "" ? null : Number(raw.replace(/[,$£€\s]/g, "")); if (v !== null && !Number.isFinite(v)) { toast(`${FIELD_LABEL[k]} must be a number`, { tone: "bad" }); return; } }
    if (k === "currency") v = String(v).toUpperCase().slice(0, 3);
    update((x) => { const r = x.invoices[rec.id]; const inv = { ...r.inv, [k]: v } as Invoice; const gl = k === "vendor" ? suggestGl(inv, x.vendors).code : r.gl;
      return addAudit(patchInv(x, rec.id, { inv, gl, conf: { ...r.conf, [k]: 1 } }), rec.id, "field edited", `${FIELD_LABEL[k]}: ${cur || "(empty)"} → ${String(v) || "(empty)"}`); });
  };
  const setItem = (i: number, p: { desc?: string; qty?: number; unit?: number }) => {
    if (!canEdit) return;
    update((x) => { const r = x.invoices[rec.id]; const items = r.inv.items.map((it, j) => { if (j !== i) return it; const n = { ...it, ...p }; return { ...n, amount: r2(n.qty * n.unit) }; });
      return addAudit(patchInv(x, rec.id, { inv: { ...r.inv, items } }), rec.id, "line edited", `Line ${i + 1}`); });
  };
  const recalc = () => update((x) => { const r = x.invoices[rec.id]; const sub = r2(r.inv.items.reduce((a, b) => a + b.amount, 0)); const tax = r2((sub * (r.inv.taxRate ?? 0)) / 100);
    return addAudit(patchInv(x, rec.id, { inv: { ...r.inv, subtotal: sub, tax, total: r2(sub + tax) }, conf: { ...r.conf, subtotal: 1, tax: 1, total: 1 } }), rec.id, "totals recalculated", "from the line items"); });

  const doDecide = useCallback((status: "approved" | "rejected") => {
    const res = decide(s, [rec.id], status, note);
    if (!res.done.length) { const r = res.skipped[0]?.reason ?? "not allowed"; setNoteErr(r.includes("note") ? "This invoice has flags. Write a short note (5+ characters) on why." : `Cannot ${status === "approved" ? "approve" : "reject"}: ${r}.`); return; }
    const prev = rec;
    update((x) => decide(x, [rec.id], status, note).s);
    setNote(""); setNoteErr(null);
    toast(`${rec.id} ${status}`, { undo: () => update((x) => restore(x, [prev])) });
  }, [s, rec, note, update, toast]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) || e.metaKey || e.ctrlKey || e.altKey || !pending) return;
      if (e.key === "a" && canEdit) doDecide("approved");
      if (e.key === "x" && canEdit) doDecide("rejected");
      if (e.key === "r" && canEdit && phase !== "running") void runExtraction(src, "re-run");
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [doDecide, pending, canEdit, phase, runExtraction, src]);

  const controller = s.members.find((m) => m.role === "admin" && m.status === "active");
  const confBadge = (k: FieldKey) => { const c = rec.conf[k] ?? 0; return c >= min ? <Badge tone="ok" title="Rule-based confidence, not a model score">{Math.round(c * 100)}%</Badge> : <Badge tone="warn" title="Below your confidence threshold: please check">{c === 0 ? "missing" : `check ${Math.round(c * 100)}%`}</Badge>; };

  return (
    <div className="space-y-4">
      <Card className="rule-double border-x-0 border-t-0 bg-transparent px-0 pb-3 pt-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold">{rec.inv.vendor || rec.docName}</h2>
            <p className="text-sm text-muted-foreground">{rec.id} · {rec.inv.number || "no number"} · received {timeAgo(rec.receivedAt, now)} via {rec.channel} · {rec.docName}</p>
          </div>
          <div className="sm:text-right"><p className="num text-3xl font-semibold">{rec.status === "unreadable" ? "–" : money(rec.inv.total, rec.inv.currency)}</p>
            <p className="text-xs text-muted-foreground">{rec.inv.currency && rec.inv.currency !== "USD" ? `≈ ${usd(usdVal)} at sample FX · ` : ""}{pending && rec.inv.due ? `${due.label} (from sample date ${new Date(now).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })})` : rec.inv.due ? `due ${fmtDay(rec.inv.due)}` : ""}</p></div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {rec.status === "approved" ? <Badge tone="ok">Approved</Badge> : rec.status === "rejected" ? <Badge tone="bad">Rejected</Badge> : rec.status === "unreadable" ? <Badge tone="bad">Unreadable</Badge> : errs.length ? <Badge tone="warn">{errs.length} flag{errs.length > 1 ? "s" : ""}</Badge> : <Badge tone="info">Ready to approve</Badge>}
          <Badge>{rec.source === "llm" ? "Extracted by LLM (your key)" : "Heuristic extractor (demo, no LLM)"}</Badge>
          {pending && <Badge tone={allowed ? "neutral" : "warn"}>Approver: {route.role}</Badge>}
          {rec.exportedAt && <Badge>Exported</Badge>}
        </div>
        {!!rec.decision && <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm" role="status"><strong>{rec.decision.status === "approved" ? "Approved" : "Rejected"}</strong> by {rec.decision.by} {timeAgo(rec.decision.at, now)}{rec.decision.note && ` · “${rec.decision.note}”`}{rec.decision.flagged && rec.decision.status === "approved" && " · approved despite flags"}
          {can(user.role, "approve") && <button className="ml-2 min-h-9 font-medium text-accent underline" onClick={() => { update((x) => reopen(x, [rec.id])); toast(`${rec.id} reopened`, { tone: "info" }); }}>Reopen</button>}
          <button className="ml-2 min-h-9 font-medium text-accent underline" onClick={onNext}>Next invoice</button></p>}
      </Card>

      {(phase === "running" || phase === "done" || summary) && (
        <Card className="p-4" aria-live="polite">
          <h3 className="text-sm font-semibold">Extraction {live ? "(your model)" : "(heuristic, simulated steps)"}</h3>
          <ol className="mt-2 space-y-1 text-sm">{STEPS.map((t, i) => <li key={t} className={cn("flex items-center gap-2", i > step && phase === "running" && "opacity-40")}><span aria-hidden>{i < step || phase === "done" ? "✓" : i === step ? "…" : "·"}</span>{t}</li>)}</ol>
          {summary && <p className="mt-2 text-sm">{summary}{phase !== "done" ? "" : ""}</p>}
        </Card>
      )}
      {(phase === "error" || (rec.error && rec.status === "unreadable")) && <ErrorBox onRetry={canEdit ? () => void runExtraction(src, "retry") : undefined}>{err ?? rec.error}. {live ? "Check your key and model, or edit the source and re-run." : "The demo extractor reads “Label: value” text and CSV. Edit the source and re-run, or paste a clearer copy."}</ErrorBox>}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
        <div className="sheet min-w-0 border border-border">
          <div className="perf" aria-hidden />
          <div className="px-4 pb-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Source document</h3><span className="text-xs text-muted-foreground">Highlights show where each field was found</span></div>
          <div className="relative mt-3 border-t border-foreground/70 pt-2" role="region" aria-label="Source text with highlighted fields">
            <SourceSheet segs={segs} active={active} onPick={(k) => document.getElementById(`f-${k}`)?.focus()} />
          </div>
          <div className="mt-3 flex min-h-12 justify-end overflow-x-clip py-1 pr-2" aria-hidden>
            {rec.status === "approved" ? <span key="a" className="stamp text-ok">Approved</span> : rec.status === "rejected" ? <span key="r" className="stamp text-bad">Rejected</span> : rec.status === "unreadable" ? <span className="stamp text-bad">Unreadable</span> : errs.length ? <span className="stamp text-bad">Hold · {errs.length} flag{errs.length > 1 ? "s" : ""}</span> : <span className="stamp text-primary">Checks pass</span>}
          </div>
          {canEdit && <details className="mt-3"><summary className="min-h-9 cursor-pointer py-1.5 text-sm font-medium text-accent">Edit the source and re-run extraction</summary>
            <label className="mt-1 block text-xs text-muted-foreground" htmlFor="src">Fix a typo or paste a cleaner copy ({src.length}/6000)</label>
            <textarea id="src" rows={7} value={src} maxLength={6000} onChange={(e) => setSrc(e.target.value)} className={cn(inputCls, "mt-1 py-2 font-mono text-xs")} />
            {srcErr && <p role="alert" className="mt-1 text-sm text-bad">{srcErr}</p>}
            <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" onClick={() => void runExtraction(src, src === rec.body ? "re-run" : "re-run after editing the source")} disabled={phase === "running"}><Icon name="refresh" size={14} />{phase === "running" ? "Extracting…" : "Re-run extraction"} (r)</Button>
              {live && <span className="self-center text-xs text-muted-foreground">Sends this text to your provider with your key.</span>}</div></details>}
          {!canEdit && pending && <p className="mt-2 text-xs text-muted-foreground">Read-only for your role.</p>}
        </div>
        </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Line items</h3>{canEdit && rec.inv.items.length > 0 && <Button size="sm" variant="outline" onClick={recalc}>Recalculate totals from lines</Button>}</div>
        {rec.inv.items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No line items were found{rec.status === "unreadable" ? " (the document could not be read)" : ""}.</p> : (
          <div className="relative mt-2 sm:overflow-x-auto" tabIndex={0} role="region" aria-label="Line items"><table className="w-full text-left text-sm max-sm:block sm:min-w-[460px]"><caption className="sr-only">Line items</caption>
            <thead className="max-sm:sr-only"><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="py-1.5">Description</th><th scope="col" className="px-1">Qty</th><th scope="col" className="px-1 text-right">Unit price</th><th scope="col" className="text-right">Amount</th></tr></thead>
            <tbody className="max-sm:block">{rec.inv.items.map((it, i) => (
              <tr key={`${i}-${it.desc}-${it.qty}-${it.unit}`} className="border-b border-border/60 max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-2 max-sm:py-2">
                <td className="pr-2 max-sm:col-span-3"><input aria-label={`Line ${i + 1} description`} defaultValue={it.desc} disabled={!canEdit} maxLength={120} onBlur={(e) => e.target.value !== it.desc && setItem(i, { desc: e.target.value })} className={cn(inputCls, "min-h-9 border-0 bg-transparent px-1")} /></td>
                <td className="w-20 max-sm:w-auto"><span aria-hidden className="label block sm:hidden">Qty</span><input aria-label={`Line ${i + 1} quantity`} defaultValue={it.qty} disabled={!canEdit} inputMode="decimal" onBlur={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n !== it.qty) setItem(i, { qty: n }); }} className={cn(inputCls, "tnum min-h-9 border-0 bg-transparent px-1")} /></td>
                <td className="w-28 max-sm:w-auto"><span aria-hidden className="label block sm:hidden">Unit</span><input aria-label={`Line ${i + 1} unit price`} defaultValue={`${sym(rec.inv.currency)}${amt(it.unit)}`} disabled={!canEdit} inputMode="decimal" onBlur={(e) => { const n = Number(e.target.value.replace(/[^0-9.-]/g, "")); if (Number.isFinite(n) && n !== it.unit) setItem(i, { unit: n }); }} className={cn(inputCls, "tnum min-h-9 border-0 bg-transparent px-1 sm:text-right")} /></td>
                <td className="tnum text-right"><span aria-hidden className="label block sm:hidden">Amount</span><span className="max-sm:inline-block max-sm:py-2">{money(it.amount, rec.inv.currency)}</span></td></tr>))}</tbody></table></div>)}
      </Card>

        </div>
        <div className="min-w-0 space-y-4">
        <Card className={cn("border-t-4 p-4", errs.length || rec.status === "unreadable" ? "border-t-bad" : "border-t-ok")}>
          <h3 className="text-sm font-semibold">Checks (plain code, not the model)</h3>
          <p className="text-xs text-muted-foreground">PO matching is 2-way (invoice against purchase order). No goods-receipt data here, so it is not 3-way.</p>
          <ul className="mt-2 space-y-1.5">
            {rec.status === "unreadable" && <li className="flex gap-2 text-sm"><Badge tone="bad">error</Badge><span>The document could not be read, so no checks can run.</span></li>}
            {checks.length === 0 && rec.status !== "unreadable" && <li className="text-sm text-ok">All checks passed.</li>}
            {checks.map((c) => <li key={c.id} className="flex gap-2 text-sm"><Badge tone={c.severity === "error" ? "bad" : "warn"} className="shrink-0 self-start">{c.severity === "error" ? "flag" : "note"}</Badge><span>{c.message}</span></li>)}
          </ul>
        </Card>
      {pending && (
        <Card id="decision" className="scroll-mt-20 p-4">
          <h3 className="text-sm font-semibold">Decision</h3>
          {!can(user.role, "approve") ? <p className="mt-2 text-sm text-muted-foreground" role="status">Your role ({ROLE_LABEL[user.role]}) is read-only: approving and editing are disabled.</p> : <>
            {!allowed && <p className="mt-2 rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn" role="status">This is over your ${s.settings.clerkLimitUsd.toLocaleString("en-US")} approval limit. A Controller has to approve it.{controller && s.me !== controller.id && <button className="ml-2 min-h-9 font-medium underline" onClick={() => { update((x) => assign(x, [rec.id], controller.id)); toast(`Handed to ${controller.name}`); }}>Hand to {controller.name}</button>}</p>}
            <label className="mt-2 block text-xs font-medium" htmlFor="note">Note {errs.length > 0 && s.settings.requireNote ? "(required: this invoice has flags)" : "(optional)"}</label>
            <textarea id="note" rows={2} value={note} maxLength={300} onChange={(e) => { setNote(e.target.value); setNoteErr(null); }} className={cn(inputCls, "mt-1 py-2")} aria-invalid={!!noteErr} />
            {noteErr && <p role="alert" className="mt-1 text-sm text-bad">{noteErr}</p>}
            <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => doDecide("approved")} disabled={!allowed || rec.status === "unreadable"}><Icon name="check" size={16} />Approve (a)</Button><Button variant="danger" onClick={() => doDecide("rejected")}>Reject (x)</Button></div></>}
        </Card>
      )}

        <Card className="min-w-0 p-4">
          <h3 className="text-sm font-semibold">Extracted fields</h3>
          <p className="text-xs text-muted-foreground">Confidence is rule-based (exact match in the source, inferred, or missing), not a model score. Below {Math.round(min * 100)}% is marked “check” (change on Rules).</p>
          <dl className="mt-3 grid gap-x-3 gap-y-2.5 sm:grid-cols-2" onFocus={(e) => { const id = (e.target as HTMLElement).id; if (id.startsWith("f-")) setActive(id.slice(2) as FieldKey); }} onBlur={() => setActive(null)}>
            {FIELDS.map((k) => { const cur = fieldValue(rec.inv, k); const changed = cur !== fieldValue(rec.orig, k); return (
              <div key={k} className={cn("min-w-0", k === "vendor" && "sm:col-span-2")} onMouseEnter={() => setActive(k)} onMouseLeave={() => setActive(null)}><dt className="flex items-center justify-between gap-2 text-xs"><label htmlFor={`f-${k}`} className="font-medium">{FIELD_LABEL[k]}</label>{changed ? <Badge tone="info">edited</Badge> : confBadge(k)}</dt>
                <dd><input id={`f-${k}`} key={`${k}-${cur}`} defaultValue={shown(rec.inv, k)} disabled={!canEdit} inputMode={NUMERIC.includes(k) ? "decimal" : undefined} maxLength={80} onBlur={(e) => setField(k, e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  className={cn(inputCls, "mt-1 min-h-10", (rec.conf[k] ?? 0) < min && !changed && "border-warn")} /></dd></div>); })}
          </dl>
        </Card>
        <Card className="p-4">
          <h3 className="text-sm font-semibold">Coding and routing</h3>
          <label className="mt-2 block text-xs font-medium" htmlFor="gl">GL account</label>
          <select id="gl" value={rec.gl} disabled={!canEdit} onChange={(e) => update((x) => addAudit(patchInv(x, rec.id, { gl: e.target.value }), rec.id, "GL changed", `${glName(rec.gl)} → ${glName(e.target.value)}`))} className={cn(inputCls, "mt-1")}>
            {GL.map((g) => <option key={g.code} value={g.code}>{g.code} {g.name}</option>)}</select>
          <p className="mt-1 text-xs text-muted-foreground">Suggested {glName(glWhy.code)}: {glWhy.why}. Rule-based, not a model.</p>
          <p className="mt-3 text-sm"><strong>Approver:</strong> {route.role}. <span className="text-muted-foreground">{route.why}.</span></p>
          {pending && <label className="mt-3 block text-xs font-medium" htmlFor="asg">Assigned to</label>}
          {pending && <select id="asg" value={rec.assignee ?? ""} disabled={!can(user.role, "assign")} onChange={(e) => { update((x) => assign(x, [rec.id], e.target.value || null)); toast("Assignment saved"); }} className={cn(inputCls, "mt-1")}>
            <option value="">Unassigned</option>{s.members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name} · {ROLE_LABEL[m.role]}</option>)}</select>}
        </Card>
        </div>
      </div>

      {pending && can(user.role, "approve") && (
        <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-3 flex items-center justify-between gap-3 border-t-2 border-foreground/80 bg-background px-3 py-2 lg:hidden">
          <span className="text-xs text-muted-foreground">{errs.length ? `${errs.length} flag${errs.length > 1 ? "s" : ""} to explain` : "Checks pass"}</span>
          <Button onClick={() => document.getElementById("decision")?.scrollIntoView({ block: "start" })}>Go to decision</Button>
        </div>
      )}

      <Card className="p-4">
        <h3 className="text-sm font-semibold">Notes and history</h3>
        {can(user.role, "assign") && <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = newNote.trim(); if (!t) return; update((x) => addAudit(patchInv(x, rec.id, { notes: [...rec.notes, { at: nowIso(x), by: user.name, text: t.slice(0, 300) }] }), rec.id, "note added", t.slice(0, 80))); setNewNote(""); }}>
          <label className="sr-only" htmlFor="nn">Add a note</label><input id="nn" value={newNote} maxLength={300} onChange={(e) => setNewNote(e.target.value)} placeholder="Add an internal note" className={inputCls} /><Button type="submit" variant="outline">Add</Button></form>}
        {rec.notes.length > 0 && <ul className="mt-2 space-y-1 text-sm">{rec.notes.map((n, i) => <li key={i}><strong>{n.by}</strong> <span className="text-xs text-muted-foreground">{timeAgo(n.at, now)}</span><br />{n.text}</li>)}</ul>}
        <ol className="mt-3 space-y-1 border-l border-border pl-3 text-xs text-muted-foreground">{history.length === 0 && <li>No history yet.</li>}{history.slice(0, 12).map((a) => <li key={a.id}><span className="font-medium text-foreground">{a.event}</span> · {a.detail} · {a.actor} · {timeAgo(a.at, now)}</li>)}</ol>
      </Card>
    </div>
  );
}
