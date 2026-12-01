"use client";
import { useMemo, useState } from "react";
import { Badge, Button, Dialog, Empty, Field, inputCls, PageHeader } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { GL, glName } from "@/lib/confidence";
import { addAudit, can, me, type Vendor } from "@/lib/db";
import { list } from "@/lib/queue";
import { useWorkspace } from "../workspace";

const blank = (): Vendor => ({ id: "", name: "", taxId: "", gl: "6900", terms: "Net 30", approved: false, note: "" });
export function VendorsPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const can_ = can(me(s)?.role, "edit-vendors");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Vendor | null>(null);
  const [err, setErr] = useState("");
  const counts = useMemo(() => { const m = new Map<string, number>(); list(s).forEach((r) => m.set(r.inv.vendor, (m.get(r.inv.vendor) ?? 0) + 1)); return m; }, [s]);
  const rows = s.vendors.filter((v) => !q || `${v.name} ${v.taxId}`.toLowerCase().includes(q.toLowerCase()));
  const save = () => {
    if (!edit) return;
    const name = edit.name.trim();
    if (name.length < 2) return setErr("Vendor name is required.");
    if (s.vendors.some((v) => v.id !== edit.id && v.name.toLowerCase() === name.toLowerCase())) return setErr("A vendor with that name already exists.");
    const isNew = !edit.id, v = { ...edit, name, id: edit.id || `v-${Date.now()}` };
    update((x) => addAudit({ ...x, vendors: isNew ? [...x.vendors, v] : x.vendors.map((y) => (y.id === v.id ? v : y)) }, "—", isNew ? "vendor added" : "vendor edited", v.name));
    setEdit(null); setErr(""); toast(isNew ? "Vendor added" : "Vendor saved");
  };
  const remove = (v: Vendor) => { const prev = s.vendors; update((x) => addAudit({ ...x, vendors: x.vendors.filter((y) => y.id !== v.id) }, "—", "vendor removed", v.name)); toast(`${v.name} removed`, { undo: () => update((x) => ({ ...x, vendors: prev })) }); };
  return (
    <>
      <PageHeader title="Vendors" sub="The vendor master: a saved GL account and terms per vendor feed the coding suggestion; vendors without a tax ID are flagged on every invoice."
        actions={can_ && <Button onClick={() => { setErr(""); setEdit(blank()); }}><Icon name="plus" size={16} />Add vendor</Button>} />
      {!can_ && <p role="status" className="mb-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Your role can look but not edit the vendor master.</p>}
      <input aria-label="Search vendors" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or tax ID" className={`${inputCls} mb-3 max-w-sm`} />
      {rows.length === 0 ? <Empty title="No vendors match" body="Clear the search or add a vendor." /> : (
        <div className="relative overflow-x-auto rounded-xl border border-border bg-card" tabIndex={0} role="region" aria-label="Vendor master, scrollable">
          <table className="w-full min-w-[720px] text-left text-sm"><caption className="sr-only">Vendor master</caption>
            <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="px-4 py-2.5">Vendor</th><th scope="col">Tax ID</th><th scope="col">Default account</th><th scope="col">Terms</th><th scope="col">Invoices</th><th scope="col">Status</th><th scope="col" className="pr-4"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{rows.map((v) => (
              <tr key={v.id} className="border-b border-border/60 align-top"><td className="px-4 py-2.5"><p className="font-medium">{v.name}</p>{v.note && <p className="text-xs text-muted-foreground">{v.note}</p>}</td>
                <td className="font-mono text-xs">{v.taxId || <Badge tone="warn">missing</Badge>}</td><td>{glName(v.gl)}</td><td>{v.terms}</td><td className="tnum">{counts.get(v.name) ?? 0}</td>
                <td><Badge tone={v.approved ? "ok" : "warn"}>{v.approved ? "Approved" : "Onboarding"}</Badge></td>
                <td className="whitespace-nowrap pr-4 text-right">{can_ && <><Button size="sm" variant="ghost" onClick={() => { setErr(""); setEdit(v); }}>Edit<span className="sr-only"> {v.name}</span></Button><Button size="sm" variant="ghost" onClick={() => remove(v)}>Remove<span className="sr-only"> {v.name}</span></Button></>}</td></tr>
            ))}</tbody></table>
        </div>
      )}
      <Dialog open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit vendor" : "Add vendor"}>
        {edit && <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <Field label="Name"><input className={inputCls} value={edit.name} maxLength={80} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <Field label="Tax ID (VAT / EIN)"><input className={inputCls} value={edit.taxId} maxLength={40} onChange={(e) => setEdit({ ...edit, taxId: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Default GL account"><select className={inputCls} value={edit.gl} onChange={(e) => setEdit({ ...edit, gl: e.target.value })}>{GL.map((g) => <option key={g.code} value={g.code}>{g.code} {g.name}</option>)}</select></Field>
            <Field label="Payment terms"><select className={inputCls} value={edit.terms} onChange={(e) => setEdit({ ...edit, terms: e.target.value })}>{["Net 7", "Net 14", "Net 30", "Net 45", "Net 60"].map((t) => <option key={t}>{t}</option>)}</select></Field></div>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={edit.approved} onChange={(e) => setEdit({ ...edit, approved: e.target.checked })} />Approved vendor (onboarding complete)</label>
          <Field label="Note"><input className={inputCls} value={edit.note} maxLength={120} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit">Save</Button></div></form>}
      </Dialog>
    </>
  );
}
