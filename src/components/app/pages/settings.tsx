"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, Card, Button, Field, inputCls } from "@/components/kit/ui";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { useToast } from "@/components/kit/toast";
import { addAudit, can, me, ROLE_LABEL, type Role } from "@/lib/db";
import { resetDb } from "@/lib/use-db";
import { useWorkspace } from "../workspace";

export function SettingsPage() {
  const router = useRouter();
  const { s, update } = useWorkspace();
  const toast = useToast();
  const user = me(s)!;
  const [name, setName] = useState(s.settings.workspace);
  const admin = can(user.role, "reset");
  const tog = (k: "autoRun" | "digest" | "sound", label: string, hint: string) => (
    <label className="flex min-h-11 items-start gap-3 py-2"><input type="checkbox" className="mt-1 h-5 w-5" checked={s.settings[k]} onChange={(e) => update((x) => ({ ...x, settings: { ...x.settings, [k]: e.target.checked } }))} /><span><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span></label>);
  return (
    <>
      <PageHeader title="Settings" sub="Workspace, notifications, the extraction engine and the demo itself." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><h2 className="font-display text-lg font-semibold">Workspace</h2>
          <form className="mt-2 space-y-3" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; update((x) => addAudit({ ...x, settings: { ...x.settings, workspace: name.trim().slice(0, 60) } }, "—", "workspace renamed", name.trim())); toast("Workspace name saved"); }}>
            <Field label="Workspace name"><input className={inputCls} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} disabled={!admin} /></Field>
            <Button type="submit" disabled={!admin}>Save</Button>{!admin && <span className="ml-2 text-xs text-muted-foreground">Controllers only</span>}</form></Card>
        <Card><h2 className="font-display text-lg font-semibold">Behaviour and notifications</h2>
          {tog("autoRun", "Extract automatically when I add an invoice", "Turn off to press Extract yourself.")}
          {tog("digest", "Weekly digest notification", "A summary appears in your notifications.")}
          {tog("sound", "Alert on new flagged invoices", "Not wired in this demo.")}</Card>
        <Card className="lg:col-span-2"><h2 className="font-display text-lg font-semibold">Extraction engine</h2><div className="mt-2"><AIModePanel /></div></Card>
        <Card><h2 className="font-display text-lg font-semibold">Try another role</h2><p className="mt-1 text-sm text-muted-foreground">See how the app changes for each permission level.</p>
          <label className="mt-2 block text-sm" htmlFor="who">Viewing as</label>
          <select id="who" className={inputCls} value={s.me ?? ""} onChange={(e) => { update((x) => ({ ...x, me: e.target.value })); toast(`Now viewing as ${s.members.find((m) => m.id === e.target.value)?.name}`, { tone: "info" }); }}>
            {s.members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name} · {ROLE_LABEL[m.role as Role]}</option>)}</select></Card>
        <Card><h2 className="font-display text-lg font-semibold">Demo data</h2><p className="mt-1 text-sm text-muted-foreground">Everything is stored in this browser only. Reset to get the original sample workspace back.</p>
          <Button className="mt-3" variant="danger" disabled={!admin} onClick={() => { if (window.confirm("Reset all sample data in this browser?")) { resetDb(); router.push("/signin/"); } }}>Reset demo data</Button>{!admin && <p className="mt-1 text-xs text-muted-foreground">Controllers only.</p>}</Card>
      </div>
    </>
  );
}
