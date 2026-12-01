import type { Invoice } from "./extract";
export type Decision = { status: "approved" | "rejected"; at: string; note: string; flagged: boolean; invoice: Invoice };
export type AuditEntry = { id: number; at: string; ref: string; event: string; detail: string };
export type State = { v: 1; decisions: Record<string, Decision>; audit: AuditEntry[]; onboarded: boolean };
export const KEY = "invoicedesk:v1";
export const MAX_AUDIT = 500;
export const emptyState = (): State => ({ v: 1, decisions: {}, audit: [], onboarded: false });

export function parseState(raw: string | null): State {
  if (!raw) return emptyState();
  try {
    const j = JSON.parse(raw);
    if (j?.v !== 1 || typeof j.decisions !== "object" || j.decisions === null || !Array.isArray(j.audit)) return emptyState();
    return { v: 1, decisions: j.decisions, audit: j.audit.slice(-MAX_AUDIT), onboarded: !!j.onboarded };
  } catch { return emptyState(); }
}
export function addAudit(s: State, ref: string, event: string, detail: string, at = new Date().toISOString()): State {
  const id = (s.audit[s.audit.length - 1]?.id ?? 0) + 1;
  return { ...s, audit: [...s.audit, { id, at, ref, event, detail: detail.slice(0, 300) }].slice(-MAX_AUDIT) };
}
export const MAX_DOC = 6000;
export function validateDoc(name: string, body: string): string | null {
  if (!body.trim()) return "Paste the invoice text or CSV first.";
  if (body.length > MAX_DOC) return `Document is too long (max ${MAX_DOC} characters).`;
  if (name.length > 80) return "Name is too long (max 80 characters).";
  return null;
}
export function validateNote(note: string, flagged: boolean): string | null {
  if (note.length > 300) return "Note is too long (max 300 characters).";
  if (flagged && note.trim().length < 5) return "This invoice has flags. Write a short note (5+ characters) on why you are approving it anyway.";
  return null;
}
