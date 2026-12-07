import type { InvRec, State } from "./db";
import { FX, nowMs } from "./db";
import { checksFor, errorsOf, usdOf } from "./rules";

export type View = "review" | "flagged" | "clean" | "mine" | "approved" | "rejected" | "all";
export const VIEWS: { id: View; label: string }[] = [
  { id: "review", label: "To review" }, { id: "flagged", label: "Flagged" }, { id: "clean", label: "Ready to approve" }, { id: "mine", label: "Assigned to me" },
  { id: "approved", label: "Approved" }, { id: "rejected", label: "Rejected" }, { id: "all", label: "All" },
];
export type SortKey = "received" | "due" | "amount" | "vendor";
export const SORTS: { id: SortKey; label: string }[] = [{ id: "received", label: "Last received" }, { id: "due", label: "Due soonest" }, { id: "amount", label: "Largest amount" }, { id: "vendor", label: "Vendor A to Z" }];
export type Filters = { view: View; q: string; sort: SortKey; currency: string; assignee: string; vendor: string };
export const defaultFilters = (): Filters => ({ view: "review", q: "", sort: "received", currency: "all", assignee: "all", vendor: "all" });

export const isFlagged = (s: State, r: InvRec) => r.status === "unreadable" || errorsOf(checksFor(s, r)).length > 0;
export const list = (s: State) => s.order.map((id) => s.invoices[id]).filter(Boolean);
export function filterInvoices(s: State, f: Filters): InvRec[] {
  const q = f.q.trim().toLowerCase();
  const pending = (r: InvRec) => r.status === "review" || r.status === "unreadable";
  const out = list(s).filter((r) => {
    if (f.view === "review" && !pending(r)) return false;
    if (f.view === "flagged" && !(pending(r) && isFlagged(s, r))) return false;
    if (f.view === "clean" && !(r.status === "review" && !isFlagged(s, r))) return false;
    if (f.view === "mine" && !(pending(r) && r.assignee === s.me)) return false;
    if (f.view === "approved" && r.status !== "approved") return false;
    if (f.view === "rejected" && r.status !== "rejected") return false;
    if (f.currency !== "all" && r.inv.currency !== f.currency) return false;
    if (f.assignee !== "all" && (f.assignee === "none" ? r.assignee : r.assignee !== f.assignee)) return false;
    if (f.vendor !== "all" && r.inv.vendor !== f.vendor) return false;
    if (q && !`${r.id} ${r.inv.vendor} ${r.inv.number} ${r.inv.po} ${r.docName}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const by: Record<SortKey, (a: InvRec, b: InvRec) => number> = {
    received: (a, b) => b.receivedAt.localeCompare(a.receivedAt), due: (a, b) => (a.inv.due || "9999").localeCompare(b.inv.due || "9999"),
    amount: (a, b) => usdOf(b) - usdOf(a), vendor: (a, b) => a.inv.vendor.localeCompare(b.inv.vendor),
  };
  return out.sort(by[f.sort]);
}
export function viewCounts(s: State, meId: string | null): Record<View, number> {
  const c = {} as Record<View, number>;
  for (const v of VIEWS) c[v.id] = filterInvoices(s, { ...defaultFilters(), view: v.id }).length;
  void meId; return c;
}
export function dueIn(r: InvRec, now: number): { days: number | null; label: string; tone: "bad" | "warn" | "neutral" } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.inv.due)) return { days: null, label: "No due date", tone: "neutral" };
  const days = Math.ceil((Date.parse(r.inv.due) - now) / 86_400_000);
  return days < 0 ? { days, label: `${-days}d overdue`, tone: "bad" } : days <= 7 ? { days, label: days === 0 ? "Due today" : `Due in ${days}d`, tone: "warn" } : { days, label: `Due in ${days}d`, tone: "neutral" };
}
export const money = (n: number | null, cur: string) => (n === null ? "–" : `${cur === "GBP" ? "£" : cur === "EUR" ? "€" : cur === "USD" ? "$" : ""}${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${FX[cur] ? "" : ` ${cur}`}`);
export const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export function timeAgo(iso: string, now: number): string {
  const m = Math.round((now - Date.parse(iso)) / 60000);
  if (m < 1) return "just now"; if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h} h ago`; return `${Math.round(h / 24)} d ago`;
}
/** CSV with formula-injection guard: cells starting with = + - @ get a leading apostrophe. */
export function toCsv(rows: Record<string, string | number>[]): string {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const cell = (v: string | number) => { let s = String(v ?? ""); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => cell(r[k])).join(","))].join("\r\n") + "\r\n";
}
export const invoiceRows = (s: State, rs: InvRec[]) => rs.map((r) => ({ id: r.id, vendor: r.inv.vendor, invoice_no: r.inv.number, date: r.inv.date, due: r.inv.due, currency: r.inv.currency, total: r.inv.total ?? "", usd: Math.round(usdOf(r) * 100) / 100, po: r.inv.po, status: r.status, flags: errorsOf(checksFor(s, r)).length, assignee: s.members.find((m) => m.id === r.assignee)?.name ?? "" }));
export const sampleNow = (s: State) => nowMs(s);
