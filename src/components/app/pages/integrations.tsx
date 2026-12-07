"use client";
import { fmtDay } from "@/lib/format";
import { useState } from "react";
import { PageHeader, Button, Card, Badge, Dialog, Field, inputCls } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { addAudit, can, me } from "@/lib/db";
import { useWorkspace } from "../workspace";

const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
export function IntegrationsPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const admin = can(me(s)?.role, "manage-keys");
  const [open, setOpen] = useState(false); const [name, setName] = useState(""); const [scope, setScope] = useState<"read" | "read-write">("read");
  const [shown, setShown] = useState<string | null>(null); const [err, setErr] = useState("");
  const toggle = (id: string) => { const i = s.integrations.find((x) => x.id === id)!; update((x) => addAudit({ ...x, integrations: x.integrations.map((y) => (y.id === id ? { ...y, connected: !y.connected } : y)) }, "—", i.connected ? "integration disconnected" : "integration connected", i.name)); toast(`${i.name} ${i.connected ? "disconnected" : "connected (simulated)"}`); };
  function create() {
    if (!name.trim()) return setErr("Give the key a name.");
    const secret = `id_test_${rand()}`;
    update((x) => addAudit({ ...x, apiKeys: [...x.apiKeys, { id: `k-${Date.now()}`, name: name.trim().slice(0, 60), prefix: secret.slice(0, 12), createdAt: new Date().toISOString(), lastUsed: null, scope }] }, "—", "API key created", name.trim()));
    setShown(secret); setName(""); setErr("");
  }
  const revoke = (id: string) => { const prev = s.apiKeys; update((x) => addAudit({ ...x, apiKeys: x.apiKeys.filter((k) => k.id !== id) }, "—", "API key revoked", prev.find((k) => k.id === id)?.name ?? id)); toast("Key revoked", { undo: () => update((x) => ({ ...x, apiKeys: prev })) }); };
  return (
    <>
      <PageHeader title="Integrations" sub="Connections are simulated in this demo: nothing leaves your browser, and the keys below are random strings that unlock nothing." />
      <ul className="grid gap-3 sm:grid-cols-2">{s.integrations.map((i) => (
        <li key={i.id}><Card className="flex h-full flex-col justify-between gap-3"><div><div className="flex items-center justify-between"><h2 className="font-semibold">{i.name}</h2><Badge tone={i.connected ? "ok" : "neutral"}>{i.connected ? "Connected" : "Not connected"}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{i.blurb}</p></div>
          <div><Button size="sm" variant="outline" disabled={!admin} onClick={() => toggle(i.id)}>{i.connected ? "Disconnect" : "Connect"}<span className="sr-only"> {i.name}</span></Button></div></Card></li>
      ))}</ul>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-semibold">API keys</h2>{admin && <Button onClick={() => { setShown(null); setOpen(true); }}><Icon name="plus" size={16} />Create key</Button>}</div>
      {!admin && <p role="status" className="mt-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Only the Controller can connect apps or manage keys.</p>}
      <div className="relative mt-2 overflow-x-auto rounded-xl border border-border bg-card" tabIndex={0} role="region" aria-label="API keys, scrollable"><table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">API keys</caption>
        <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="px-4 py-2.5">Name</th><th scope="col">Key</th><th scope="col">Scope</th><th scope="col">Last used</th><th scope="col" className="pr-4"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{s.apiKeys.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No keys yet.</td></tr>}{s.apiKeys.map((k) => (
          <tr key={k.id} className="border-b border-border/60"><td className="px-4 py-2.5 font-medium">{k.name}</td><td className="font-mono text-xs">{k.prefix}…</td><td>{k.scope}</td><td className="text-muted-foreground">{k.lastUsed ? fmtDay(k.lastUsed) : "never"}</td><td className="pr-4 text-right">{admin && <Button size="sm" variant="ghost" onClick={() => revoke(k.id)}>Revoke<span className="sr-only"> {k.name}</span></Button>}</td></tr>
        ))}</tbody></table></div>
      <Dialog open={open} onClose={() => { setOpen(false); setShown(null); }} title={shown ? "Copy your key now" : "Create an API key"}>
        {shown ? <div className="space-y-3"><p className="text-sm text-muted-foreground">This is shown once. It is a demo key and unlocks nothing.</p><code className="block break-all rounded-lg bg-muted p-3 text-xs">{shown}</code>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => { void navigator.clipboard?.writeText(shown); toast("Key copied"); }}>Copy</Button><Button onClick={() => { setOpen(false); setShown(null); }}>Done</Button></div></div> :
          <form onSubmit={(e) => { e.preventDefault(); create(); }} className="space-y-3"><Field label="Key name"><input className={inputCls} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Scope"><select className={inputCls} value={scope} onChange={(e) => setScope(e.target.value as "read" | "read-write")}><option value="read">Read only</option><option value="read-write">Read and write</option></select></Field>
            {err && <p role="alert" className="text-sm text-bad">{err}</p>}<div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Create</Button></div></form>}
      </Dialog>
    </>
  );
}
