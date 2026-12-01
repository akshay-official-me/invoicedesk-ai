// Workspace state (v2). Everything the app shows lives here and persists in localStorage.
// Sample data only: "Oakmoor Dental Group" (client) and "Hartwell & Pryce LLP" (firm) are made up; people are fictional.
import type { Invoice } from "./extract";

export type Role = "admin" | "agent" | "qa" | "viewer";
export const ROLE_LABEL: Record<Role, string> = { admin: "Controller", agent: "AP clerk", qa: "Auditor", viewer: "Viewer" };
export type Member = { id: string; name: string; email: string; role: Role; status: "active" | "invited"; lastActive: string };
export type Status = "review" | "approved" | "rejected" | "unreadable";
export type Channel = "email" | "upload" | "api";
export type Decision = { status: "approved" | "rejected"; at: string; by: string; note: string; flagged: boolean };
export type Note = { at: string; by: string; text: string };
export type InvRec = {
  id: string; docName: string; docKind: "text" | "csv"; body: string; channel: Channel; receivedAt: string; source: "heuristic" | "llm";
  inv: Invoice; orig: Invoice; conf: Record<string, number>; gl: string; status: Status; assignee: string | null;
  decision?: Decision; notes: Note[]; exportedAt?: string; starred?: boolean; error?: string;
};
export type Vendor = { id: string; name: string; taxId: string; gl: string; terms: string; approved: boolean; note: string };
export type ExportRec = { id: number; at: string; by: string; format: "quickbooks" | "xero" | "audit"; count: number; file: string };
export type AuditEntry = { id: number; at: string; ref: string; event: string; detail: string; actor: string };
export type Notice = { id: number; at: string; title: string; body: string; href?: string; read: boolean };
export type ApiKey = { id: string; name: string; prefix: string; createdAt: string; lastUsed: string | null; scope: "read" | "read-write" };
export type Integration = { id: string; name: string; blurb: string; connected: boolean };
export type Settings = {
  workspace: string; autoRun: boolean; sound: boolean; digest: boolean;
  /** An AP clerk may approve up to this many US$ (converted at sample FX rates); above it a Controller must. */
  clerkLimitUsd: number; poRequiredUsd: number; confidenceMin: number; requireNote: boolean;
};
export type Onboarding = { dismissed: boolean; steps: Record<string, boolean> };
export type State = {
  v: 2; seeded: boolean; clockOrigin: number; me: string | null;
  invoices: Record<string, InvRec>; order: string[]; vendors: Vendor[]; exports: ExportRec[]; audit: AuditEntry[]; notices: Notice[];
  members: Member[]; apiKeys: ApiKey[]; integrations: Integration[]; settings: Settings; onboarding: Onboarding; nextId: number;
};

export const KEY = "invoicedesk:v2";
export const MAX_AUDIT = 800;
/** The sample workspace clock starts here and then runs in real time, so due dates and "x ago" make sense. */
export const SAMPLE_START = Date.parse("2026-12-01T09:30:00Z");
/** Fixed sample FX rates to US$ (invented, for the demo's totals only). */
export const FX: Record<string, number> = { USD: 1, GBP: 1.27, EUR: 1.08 };
export const toUsd = (amount: number | null, cur: string) => (amount ?? 0) * (FX[cur] ?? 1);

export const emptyState = (): State => ({
  v: 2, seeded: false, clockOrigin: 0, me: null, invoices: {}, order: [], vendors: [], exports: [], audit: [], notices: [], members: [], apiKeys: [], integrations: [],
  settings: { workspace: "Oakmoor Dental Group", autoRun: true, sound: false, digest: true, clerkLimitUsd: 2000, poRequiredUsd: 1500, confidenceMin: 0.85, requireNote: true },
  onboarding: { dismissed: false, steps: {} }, nextId: 1,
});
export function parseState(raw: string | null): State {
  if (!raw) return emptyState();
  try {
    const j = JSON.parse(raw);
    if (j?.v !== 2 || typeof j.invoices !== "object" || !Array.isArray(j.order) || !Array.isArray(j.audit)) return emptyState();
    return { ...emptyState(), ...j, settings: { ...emptyState().settings, ...(j.settings ?? {}) } };
  } catch { return emptyState(); }
}
export const nowMs = (s: Pick<State, "clockOrigin">) => SAMPLE_START + (Date.now() - (s.clockOrigin || Date.now()));
export const nowIso = (s: Pick<State, "clockOrigin">) => new Date(nowMs(s)).toISOString();

export function addAudit(s: State, ref: string, event: string, detail: string, actor?: string): State {
  const id = (s.audit[s.audit.length - 1]?.id ?? 0) + 1;
  const who = actor ?? s.members.find((m) => m.id === s.me)?.name ?? "System";
  return { ...s, audit: [...s.audit, { id, at: nowIso(s), ref, event, detail: detail.slice(0, 300), actor: who }].slice(-MAX_AUDIT) };
}
export function addNotice(s: State, title: string, body: string, href?: string): State {
  const id = (s.notices[0]?.id ?? 0) + 1;
  return { ...s, notices: [{ id, at: nowIso(s), title, body, href, read: false }, ...s.notices].slice(0, 60) };
}
export const patchInv = (s: State, id: string, p: Partial<InvRec>): State => (s.invoices[id] ? { ...s, invoices: { ...s.invoices, [id]: { ...s.invoices[id], ...p } } } : s);
export const markStep = (s: State, step: string): State => (s.onboarding.steps[step] ? s : { ...s, onboarding: { ...s.onboarding, steps: { ...s.onboarding.steps, [step]: true } } });
export const me = (s: State) => s.members.find((m) => m.id === s.me) ?? null;

export type Action = "approve" | "assign" | "edit-vendors" | "export" | "manage-team" | "manage-keys" | "reset" | "edit-rules";
/** Mock role permissions, enforced in the UI. A real product would also enforce them on the server. */
export function can(role: Role | undefined, a: Action): boolean {
  if (!role) return false;
  if (role === "admin") return true;
  if (role === "agent") return a === "approve" || a === "assign" || a === "edit-vendors" || a === "export";
  if (role === "qa") return a === "export";
  return false;
}
/** Can this person approve an invoice of this US$ size? Clerks have a limit; Controllers do not. */
export const canApproveAmount = (s: State, role: Role | undefined, usd: number) => can(role, "approve") && (role === "admin" || usd <= s.settings.clerkLimitUsd);

export const MAX_DOC = 6000;
export function validateDoc(name: string, body: string): string | null {
  if (!body.trim()) return "Paste the invoice text or CSV first.";
  if (body.length > MAX_DOC) return `Document is too long (max ${MAX_DOC} characters).`;
  if (name.length > 80) return "Name is too long (max 80 characters).";
  return null;
}
export function validateNote(note: string, flagged: boolean, required = true): string | null {
  if (note.length > 300) return "Note is too long (max 300 characters).";
  if (flagged && required && note.trim().length < 5) return "This invoice has flags. Write a short note (5+ characters) on why you are approving it anyway.";
  return null;
}
