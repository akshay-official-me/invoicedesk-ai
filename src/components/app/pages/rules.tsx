"use client";
import { useState } from "react";
import { Badge, Button, Card, Field, inputCls, PageHeader } from "@/components/kit/ui";
import { useToast } from "@/components/kit/toast";
import { addAudit, can, me, markStep, ROLE_LABEL } from "@/lib/db";
import { RULE_LIST } from "@/lib/rules";
import { parseNum } from "@/lib/hours";
import { useWorkspace } from "../workspace";

export function RulesPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const admin = can(me(s)?.role, "edit-rules");
  const [v, setV] = useState({ clerk: String(s.settings.clerkLimitUsd), po: String(s.settings.poRequiredUsd), conf: String(Math.round(s.settings.confidenceMin * 100)), note: s.settings.requireNote });
  const [err, setErr] = useState("");
  const save = () => {
    const clerk = parseNum(v.clerk, 0, 1e7), po = parseNum(v.po, 0, 1e7), conf = parseNum(v.conf, 0, 100);
    if (clerk === null || po === null || conf === null) return setErr("Enter numbers only: limits 0 or more, confidence 0 to 100.");
    setErr("");
    update((x) => markStep(addAudit({ ...x, settings: { ...x.settings, clerkLimitUsd: clerk, poRequiredUsd: po, confidenceMin: conf / 100, requireNote: v.note } }, "—", "rules changed", `clerk limit $${clerk}, PO over $${po}, confidence ${conf}%, flag note ${v.note ? "required" : "optional"}`), "rules"));
    toast("Rules saved. The queue re-checks every invoice now.");
  };
  return (
    <>
      <PageHeader title="Rules" sub="What the checks do, and the limits only a Controller can change. Checks are ordinary code: the same invoice always gets the same result." />
      {!admin && <p role="status" className="mb-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Only the {ROLE_LABEL.admin} can change limits. Switch your demo role in Settings to try it.</p>}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <h2 className="font-display text-lg font-semibold">Approval limits and thresholds</h2>
          <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
            <Field label="AP clerk approval limit (US$)" hint="Above this, only a Controller can approve. Other currencies are converted at fixed sample rates."><input inputMode="decimal" className={inputCls} value={v.clerk} disabled={!admin} onChange={(e) => setV({ ...v, clerk: e.target.value })} /></Field>
            <Field label="PO required above (US$)" hint="Invoices over this with no PO number are flagged."><input inputMode="decimal" className={inputCls} value={v.po} disabled={!admin} onChange={(e) => setV({ ...v, po: e.target.value })} /></Field>
            <Field label="Mark fields “check” below confidence (%)" hint="Confidence is rule-based, not a model score."><input inputMode="decimal" className={inputCls} value={v.conf} disabled={!admin} onChange={(e) => setV({ ...v, conf: e.target.value })} /></Field>
            <label className="flex min-h-11 items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-5 w-5" checked={v.note} disabled={!admin} onChange={(e) => setV({ ...v, note: e.target.checked })} /><span>Require a note to approve a flagged invoice</span></label>
            {err && <p role="alert" className="text-sm text-bad">{err}</p>}
            <Button type="submit" disabled={!admin}>Save rules</Button>
          </form>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-semibold">Who can do what</h2>
          <ul className="mt-2 space-y-2 text-sm">
            <li><strong>{ROLE_LABEL.admin}</strong>: approves any amount, edits rules, vendors, team, keys.</li>
            <li><strong>{ROLE_LABEL.agent}</strong>: reviews, edits, assigns, exports; approves up to ${s.settings.clerkLimitUsd.toLocaleString("en-US")}.</li>
            <li><strong>{ROLE_LABEL.qa}</strong>: reads everything, exports; cannot approve.</li>
            <li><strong>{ROLE_LABEL.viewer}</strong>: read only.</li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">Enforced in this demo&apos;s interface. A real deployment must enforce them on the server too.</p>
        </Card>
      </div>
      <h2 className="mt-8 font-display text-xl font-semibold">Checks that run on every invoice</h2>
      <ul className="mt-2 grid gap-3 md:grid-cols-2">{RULE_LIST.map((r) => (
        <li key={r.title}><Card className="h-full p-4"><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{r.title}</h3><Badge tone={r.kind === "error" ? "bad" : "warn"}>{r.kind === "error" ? "flags" : "note only"}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{r.text}</p></Card></li>))}</ul>
    </>
  );
}
