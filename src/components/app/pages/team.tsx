"use client";
import { useState } from "react";
import { PageHeader, Button, Badge, Dialog, Field, inputCls, Card } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { addAudit, can, me, ROLE_LABEL, type Role } from "@/lib/db";
import { useWorkspace } from "../workspace";

const ROLE_HELP: Record<Role, string> = { admin: "Controller: everything, including rules, approval limits, team, keys and reset. Can approve any amount.", agent: "AP clerk: review, edit, assign, export; approves up to the clerk limit set on Rules.", qa: "Auditor: reads everything including the audit log; cannot approve.", viewer: "Read only." };
export function TeamPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const admin = can(me(s)?.role, "manage-team");
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(""); const [role, setRole] = useState<Role>("agent"); const [err, setErr] = useState("");
  function invite() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr("Enter a valid email address.");
    if (s.members.some((m) => m.email === email)) return setErr("That person is already on the team.");
    update((x) => addAudit({ ...x, members: [...x.members, { id: `m-${Date.now()}`, name: email.split("@")[0], email, role, status: "invited", lastActive: "never" }] }, "—", "teammate invited", `${email} as ${ROLE_LABEL[role]}`));
    setOpen(false); setEmail(""); setErr(""); toast("Invite saved (no email is sent in this demo)");
  }
  const setRoleOf = (id: string, r: Role) => update((x) => addAudit({ ...x, members: x.members.map((m) => (m.id === id ? { ...m, role: r } : m)) }, "—", "role changed", `${x.members.find((m) => m.id === id)?.name} → ${ROLE_LABEL[r]}`));
  const remove = (id: string) => { const prev = s.members; update((x) => addAudit({ ...x, members: x.members.filter((m) => m.id !== id) }, "—", "teammate removed", s.members.find((m) => m.id === id)?.name ?? id)); toast("Teammate removed", { undo: () => update((x) => ({ ...x, members: prev })) }); };
  return (
    <>
      <PageHeader title="Team" sub={`${s.members.length} people. Roles are enforced in this demo's interface; a real deployment would enforce them on the server too.`} actions={admin && <Button onClick={() => setOpen(true)}><Icon name="plus" size={16} />Invite teammate</Button>} />
      {!admin && <p role="status" className="mb-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Only the Controller can change the team. Switch your demo role in Settings to try it.</p>}
      <div className="relative overflow-x-auto rounded-xl border border-border bg-card" tabIndex={0} role="region" aria-label="Team members, scrollable">
        <table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">Team members</caption>
          <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="px-4 py-2.5">Person</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col" className="pr-4"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{s.members.map((m) => (
            <tr key={m.id} className="border-b border-border/60"><td className="px-4 py-2.5"><p className="font-medium">{m.name}{m.id === s.me && <span className="text-xs text-muted-foreground"> (you)</span>}</p><p className="text-xs text-muted-foreground">{m.email}</p></td>
              <td>{admin && m.id !== s.me ? <><label className="sr-only" htmlFor={`r-${m.id}`}>Role for {m.name}</label><select id={`r-${m.id}`} value={m.role} onChange={(e) => setRoleOf(m.id, e.target.value as Role)} className="min-h-9 rounded-lg border border-border bg-background px-2 text-sm">{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></> : ROLE_LABEL[m.role]}</td>
              <td><Badge tone={m.status === "active" ? "ok" : "warn"}>{m.status === "active" ? "Active" : "Invited"}</Badge></td>
              <td className="pr-4 text-right">{admin && m.id !== s.me && <Button size="sm" variant="ghost" onClick={() => remove(m.id)}>Remove<span className="sr-only"> {m.name}</span></Button>}</td></tr>
          ))}</tbody></table>
      </div>
      <Card className="mt-5"><h2 className="font-display text-lg font-semibold">What each role can do</h2><dl className="mt-2 grid gap-2 sm:grid-cols-2">{(Object.keys(ROLE_HELP) as Role[]).map((r) => <div key={r}><dt className="text-sm font-medium">{ROLE_LABEL[r]}</dt><dd className="text-sm text-muted-foreground">{ROLE_HELP[r]}</dd></div>)}</dl></Card>
      <Dialog open={open} onClose={() => setOpen(false)} title="Invite a teammate">
        <form onSubmit={(e) => { e.preventDefault(); invite(); }} className="space-y-3">
          <Field label="Work email"><input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" /></Field>
          <Field label="Role"><select className={inputCls} value={role} onChange={(e) => setRole(e.target.value as Role)}>{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Send invite</Button></div>
        </form>
      </Dialog>
    </>
  );
}
