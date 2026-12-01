import { addAudit, addNotice, canApproveAmount, can, me, markStep, nowIso, patchInv, validateNote, type InvRec, type State } from "./db";
import { checksFor, errorsOf, usdOf } from "./rules";

export type Skip = { id: string; reason: string };
/** Approve or reject one or many invoices, enforcing role, approval limit, flag and note rules. Pure: returns the new state and what was skipped. */
export function decide(s: State, ids: string[], status: "approved" | "rejected", note: string): { s: State; done: string[]; skipped: Skip[] } {
  const user = me(s), done: string[] = [], skipped: Skip[] = [];
  let out = s;
  for (const id of ids) {
    const r = out.invoices[id];
    if (!r) { skipped.push({ id, reason: "not found" }); continue; }
    if (r.status === "approved" || r.status === "rejected") { skipped.push({ id, reason: `already ${r.status}` }); continue; }
    if (!can(user?.role, "approve")) { skipped.push({ id, reason: "your role is read-only" }); continue; }
    const flagged = r.status === "unreadable" || errorsOf(checksFor(out, r)).length > 0;
    if (status === "approved") {
      if (r.status === "unreadable") { skipped.push({ id, reason: "unreadable, fix the source first" }); continue; }
      if (!canApproveAmount(out, user?.role, usdOf(r))) { skipped.push({ id, reason: `over your $${out.settings.clerkLimitUsd.toLocaleString("en-US")} limit, needs the Controller` }); continue; }
    }
    const err = validateNote(note, flagged, out.settings.requireNote);
    if (err) { skipped.push({ id, reason: err.startsWith("This invoice") ? "flags need a note" : err }); continue; }
    out = patchInv(out, id, { status, decision: { status, at: nowIso(out), by: user!.name, note: note.trim(), flagged } });
    out = addAudit(out, id, status, `${r.inv.vendor || r.docName} ${r.inv.number}${note.trim() ? ` · ${note.trim()}` : ""}${flagged && status === "approved" ? " · approved despite flags" : ""}`);
    if (status === "approved") out = markStep(out, "approve");
    done.push(id);
  }
  return { s: out, done, skipped };
}
export function reopen(s: State, ids: string[]): State {
  let out = s;
  for (const id of ids) {
    const r = out.invoices[id]; if (!r) continue;
    out = patchInv(out, id, { status: r.error ? "unreadable" : "review", decision: undefined });
    out = addAudit(out, id, "reopened", `${r.inv.vendor} ${r.inv.number}`);
  }
  return out;
}
/** Put previous copies of just these records back (used by Undo). */
export function restore(s: State, prev: InvRec[]): State {
  let out = s;
  for (const r of prev) out = { ...out, invoices: { ...out.invoices, [r.id]: r } };
  return addAudit(out, prev.map((p) => p.id).join(","), "undo", `${prev.length} invoice${prev.length === 1 ? "" : "s"} restored`);
}
export function assign(s: State, ids: string[], memberId: string | null): State {
  if (!can(me(s)?.role, "assign")) return s;
  const who = s.members.find((m) => m.id === memberId)?.name ?? "nobody";
  let out = s;
  for (const id of ids) if (out.invoices[id]) { out = patchInv(out, id, { assignee: memberId }); out = addAudit(out, id, "assigned", `to ${who}`); }
  if (memberId && memberId !== s.me) out = addNotice(out, `${ids.length} invoice${ids.length === 1 ? "" : "s"} assigned to ${who}`, `By ${me(s)?.name}. (Simulated: no email is sent.)`, `/app/invoices/?i=${ids[0]}`);
  return markStep(out, "assign");
}
export function recordExport(s: State, ids: string[], format: "quickbooks" | "xero" | "audit", file: string): State {
  let out: State = { ...s, exports: [{ id: (s.exports[0]?.id ?? 0) + 1, at: nowIso(s), by: me(s)?.name ?? "—", format, count: ids.length, file }, ...s.exports].slice(0, 50) };
  if (format !== "audit") for (const id of ids) out = patchInv(out, id, { exportedAt: nowIso(s) });
  out = addAudit(out, ids.length === 1 ? ids[0] : "—", "exported", `${ids.length} invoice${ids.length === 1 ? "" : "s"} as ${format} (${file})`);
  return markStep(out, "export");
}
