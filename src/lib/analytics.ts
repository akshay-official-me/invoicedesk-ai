import { nowMs, type State } from "./db";
import { checksFor } from "./rules";
import { usdOf } from "./rules";
import { list, isFlagged } from "./queue";
import { estimateHours, DEFAULT_HOURS } from "./hours";
import { glName } from "./confidence";

const DAY = 86_400_000;
export type Analytics = {
  total: number; pending: number; flagged: number; pendingUsd: number; approved: number; rejected: number; approvedUsd: number; approvalRate: number; cleanRate: number;
  turnaroundHours: number | null; perDay: { day: string; received: number; decided: number }[]; spendTotal: number; spendByVendor: { label: string; n: number }[]; spendByGl: { label: string; n: number }[];
  flagReasons: { label: string; n: number }[]; receivedCount: number; rejectedUsd: number; from: string; to: string; dueSoonUsd: number; dueSoonCount: number; hoursSaved: number; valueSaved: number; byChannel: { label: string; n: number }[];
};
const REASON: Record<string, string> = { total_math: "Total does not add up", subtotal: "Lines do not match subtotal", tax_math: "Tax maths wrong", duplicate: "Duplicate invoice", tax_id: "Missing tax ID", po_amount: "PO amount mismatch", po_vendor: "PO issued to another vendor", po_missing: "Unknown PO", po_required: "PO required over limit", vendor: "Vendor not found", number: "Invoice number not found", date: "Bad invoice date", due: "Due before invoice date", total: "Total not found" };

export function analyze(s: State, days = 14): Analytics {
  const now = nowMs(s), rs = list(s);
  const pending = rs.filter((r) => r.status === "review" || r.status === "unreadable");
  const end = Math.floor(now / DAY) * DAY, perDay: Analytics["perDay"] = [];
  // One window for every historical figure: decisions made in it, and invoices received in it.
  const start = end - (days - 1) * DAY, within = (iso: string) => Date.parse(iso) >= start && Date.parse(iso) < end + DAY;
  const received = rs.filter((r) => within(r.receivedAt)), decidedIn = rs.filter((r) => r.decision && within(r.decision.at));
  const approved = decidedIn.filter((r) => r.status === "approved"), rejected = decidedIn.filter((r) => r.status === "rejected");
  for (let i = days - 1; i >= 0; i--) {
    const d0 = end - i * DAY;
    perDay.push({ day: new Date(d0).toISOString().slice(0, 10), received: rs.filter((r) => Date.parse(r.receivedAt) >= d0 && Date.parse(r.receivedAt) < d0 + DAY).length,
      decided: rs.filter((r) => r.decision && Date.parse(r.decision.at) >= d0 && Date.parse(r.decision.at) < d0 + DAY).length });
  }
  const sum = (m: Map<string, number>) => [...m].map(([label, n]) => ({ label, n: Math.round(n) })).sort((a, b) => b.n - a.n);
  const sv = new Map<string, number>(), sg = new Map<string, number>(), fr = new Map<string, number>(), ch = new Map<string, number>();
  received.filter((r) => r.status !== "rejected" && r.status !== "unreadable").forEach((r) => { sv.set(r.inv.vendor, (sv.get(r.inv.vendor) ?? 0) + usdOf(r)); sg.set(glName(r.gl), (sg.get(glName(r.gl)) ?? 0) + usdOf(r)); });
  received.forEach((r) => { ch.set(r.channel === "api" ? "API" : r.channel === "email" ? "Email" : "Upload", (ch.get(r.channel === "api" ? "API" : r.channel === "email" ? "Email" : "Upload") ?? 0) + 1); checksFor(s, r).filter((c) => c.severity === "error").forEach((c) => fr.set(REASON[c.id] ?? c.id, (fr.get(REASON[c.id] ?? c.id) ?? 0) + 1)); });
  const hrs = approved.concat(rejected).map((r) => (Date.parse(r.decision!.at) - Date.parse(r.receivedAt)) / 3_600_000);
  const dueSoon = rs.filter((r) => r.status === "approved").filter((r) => { const d = Date.parse(r.inv.due); return d >= now && d - now <= 14 * DAY; });
  const decided = approved.length + rejected.length, clean = approved.filter((r) => !r.decision?.flagged).length;
  const est = estimateHours({ ...DEFAULT_HOURS, invoices: decided });
  return {
    receivedCount: received.length, rejectedUsd: rejected.reduce((a, r) => a + usdOf(r), 0), from: new Date(start).toISOString().slice(0, 10), to: new Date(end).toISOString().slice(0, 10),
    total: rs.length, pending: pending.length, flagged: pending.filter((r) => isFlagged(s, r)).length, pendingUsd: pending.reduce((a, r) => a + usdOf(r), 0), approved: approved.length, rejected: rejected.length,
    approvedUsd: approved.reduce((a, r) => a + usdOf(r), 0), approvalRate: decided ? Math.round((approved.length / decided) * 100) : 0, cleanRate: decided ? Math.round((clean / decided) * 100) : 0,
    turnaroundHours: hrs.length ? Math.round((hrs.reduce((a, b) => a + b, 0) / hrs.length) * 10) / 10 : null, perDay, spendByVendor: topWithOther(sum(sv), 7), spendTotal: sum(sv).reduce((a, i) => a + i.n, 0), spendByGl: sum(sg), flagReasons: sum(fr),
    dueSoonUsd: dueSoon.reduce((a, r) => a + usdOf(r), 0), dueSoonCount: dueSoon.length, hoursSaved: Math.round(est.saved * 10) / 10, valueSaved: Math.round(est.value), byChannel: sum(ch),
  };
}

/** The largest `n` rows, with the rest folded into one "Other" row so the list adds up to the total. */
export function topWithOther(rows: { label: string; n: number }[], n: number) {
  const rest = rows.slice(n);
  return rest.length ? [...rows.slice(0, n), { label: `Other (${rest.length} vendor${rest.length === 1 ? "" : "s"})`, n: rest.reduce((a, i) => a + i.n, 0) }] : rows;
}
