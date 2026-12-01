"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MAX_DOC, can, me, validateDoc } from "@/lib/db";
import { extract } from "@/lib/extract";
import { extractLive } from "@/lib/live";
import { addExtracted, SAMPLES } from "@/lib/intake";
import { useAISettings } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { Button, Card, ErrorBox, Field, inputCls, PageHeader } from "@/components/kit/ui";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { useToast } from "@/components/kit/toast";
import { useWorkspace } from "../workspace";

export function UploadPage() {
  const { s, update } = useWorkspace();
  const router = useRouter();
  const toast = useToast();
  const ai = useAISettings();
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<"text" | "csv">("text");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const allowed = can(me(s)?.role, "approve") || can(me(s)?.role, "assign");

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.(txt|csv)$/i.test(f.name)) { setErr("Only .txt and .csv files can be read here. PDF and image OCR are not part of this demo: paste the text instead."); return; }
    if (f.size > 60_000) { setErr("That file is over 60 KB. Split it or paste the invoice text."); return; }
    const t = await f.text();
    setName(f.name); setBody(t.slice(0, MAX_DOC + 1)); setKind(/\.csv$/i.test(f.name) ? "csv" : "text"); setErr(null);
  };
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const bad = validateDoc(name, body);
    if (bad) { setErr(bad); return; }
    setErr(null); setBusy(true);
    try {
      const doc = { id: "NEW", name: name || "pasted-invoice.txt", kind, body };
      const ex = ai.config ? await extractLive(ai.config, doc) : extract(doc);
      let ids: string[] = [];
      update((x) => { const r = addExtracted(x, doc.name, kind, body, ex); ids = r.ids; return r.s; });
      toast(ex.invoices.length ? `${ex.invoices.length} invoice${ex.invoices.length > 1 ? "s" : ""} added to the queue` : "Could not read it: added as unreadable for a person", { tone: ex.invoices.length ? "ok" : "info" });
      router.push(`/app/invoices/?i=${ids[0] ?? ""}`);
    } catch (x) { setErr(`Extraction failed: ${x instanceof Error ? x.message : "unknown error"}. Check your key or switch to demo mode.`); setBusy(false); }
  };
  return (
    <>
      <PageHeader title="Add invoices" sub="Paste invoice text or CSV, or load a .txt/.csv file. The invoice joins the queue with every field, check and confidence visible." />
      {!allowed && <p role="status" className="mb-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Your role is read-only here: you can look, but not add invoices.</p>}
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <form onSubmit={submit} noValidate className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="File name (optional)"><input className={inputCls} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="vendor-1234.txt" /></Field>
              <Field label="Format"><select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as "text" | "csv")}><option value="text">Text (“Label: value” lines)</option><option value="csv">CSV (header with invoice_number)</option></select></Field>
            </div>
            <Field label={`Invoice text (${body.length}/${MAX_DOC})`} hint="Text stays in your browser in demo mode. With your own key it goes only to the provider you choose.">
              <textarea rows={11} className={cn(inputCls, "py-2 font-mono text-xs")} value={body} maxLength={MAX_DOC + 1} onChange={(e) => setBody(e.target.value)} aria-invalid={!!err} /></Field>
            {err && <ErrorBox>{err}</ErrorBox>}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={busy || !allowed}>{busy ? "Extracting…" : ai.config ? "Extract with my model" : "Extract (demo heuristic)"}</Button>
              <input ref={fileRef} type="file" accept=".txt,.csv,text/plain,text/csv" className="sr-only" aria-label="Choose a .txt or .csv invoice file" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>Choose a file…</Button>
            </div>
          </form>
        </Card>
        <div className="space-y-4">
          <Card><h2 className="font-display text-lg font-semibold">Try a sample</h2><p className="mt-1 text-sm text-muted-foreground">Loads made-up text into the form. Then press Extract.</p>
            <ul className="mt-2 space-y-1.5">{SAMPLES.map((x) => <li key={x.label}><Button variant="outline" className="w-full justify-start" onClick={() => { setName(x.name); setBody(x.body); setKind(x.kind); setErr(null); }}>{x.label}</Button></li>)}</ul></Card>
          <AIModePanel />
          <p className="text-xs text-muted-foreground">Honest limits: the demo extractor is a rule-based parser for labelled text and CSV, not OCR and not a trained model. PDFs and scans are not read. Real accuracy would need a model plus review, which is what the confidence flags are for.</p>
        </div>
      </div>
    </>
  );
}
