import type { InvRec, State } from "./db";
import { toUsd } from "./db";
import type { Check } from "./validate";
import { validate } from "./validate";
import { LEDGER } from "./data";

/** Whole dollars per bill, so every total built from bills adds up the same way on every page. */
export const wholeUsd = (r: Parameters<typeof usdOf>[0] & { status: string }) => (r.status === "unreadable" ? 0 : Math.round(usdOf(r)));
export const usdOf = (r: InvRec) => toUsd(r.inv.total ?? r.inv.subtotal, r.inv.currency);
/** All checks for a record: the base invoice rules plus the workspace's own rules (PO required above a threshold). */
export function checksFor(s: State, r: InvRec): Check[] {
  const others = s.order.map((id) => s.invoices[id]).filter((x) => x && x.id !== r.id);
  const booked = [...LEDGER, ...others.filter((x) => x.status === "approved").map((x) => ({ vendor: x.inv.vendor, number: x.inv.number }))];
  const batch = others.filter((x) => x.status === "review").map((x) => x.inv);
  const c = validate(r.inv, batch, booked);
  if (!r.inv.po && usdOf(r) > s.settings.poRequiredUsd) {
    const i = c.findIndex((x) => x.id === "po_none");
    const chk: Check = { id: "po_required", severity: "error", message: `No PO, and the invoice is over the $${s.settings.poRequiredUsd.toLocaleString("en-US")} workspace limit for PO-less spend.` };
    if (i >= 0) c[i] = chk; else c.push(chk);
  }
  return c;
}
export const errorsOf = (c: Check[]) => c.filter((x) => x.severity === "error");
/** Who has to approve this invoice under the workspace's limits. */
export function approverFor(s: State, r: InvRec): { role: "AP clerk" | "Controller"; why: string } {
  const usd = usdOf(r);
  return usd <= s.settings.clerkLimitUsd ? { role: "AP clerk", why: `About $${Math.round(usd).toLocaleString("en-US")} is within the $${s.settings.clerkLimitUsd.toLocaleString("en-US")} clerk limit` }
    : { role: "Controller", why: `About $${Math.round(usd).toLocaleString("en-US")} is over the $${s.settings.clerkLimitUsd.toLocaleString("en-US")} clerk limit` };
}
export const RULE_LIST: { id: string; title: string; kind: "error" | "warn"; text: string }[] = [
  { id: "vendor / number / date", title: "Required fields", kind: "error", text: "Vendor, invoice number, a valid date and a total must be present. Due date may not be before the invoice date." },
  { id: "tax_id", title: "Tax ID present", kind: "error", text: "A VAT / tax ID is needed to reclaim tax and to onboard a new vendor." },
  { id: "subtotal / tax_math / total_math", title: "Totals add up", kind: "error", text: "Line items add up to the subtotal, tax equals rate times subtotal, subtotal plus tax equals total (1 cent tolerance)." },
  { id: "duplicate", title: "No duplicates", kind: "error", text: "Same vendor and invoice number as one already booked, or twice in the pending queue." },
  { id: "po_*", title: "PO match (2-way)", kind: "error", text: "A quoted PO must exist, be issued to the same vendor, and the net amount must be within 1% of the PO. (No goods-receipt data, so this is 2-way, not 3-way.)" },
  { id: "po_required", title: "PO required over a limit", kind: "error", text: "Set on the Rules page: invoices above the limit with no PO are flagged." },
  { id: "currency / items / po_none", title: "Soft warnings", kind: "warn", text: "Missing currency, no line items, or no PO number on a small invoice. Warnings never block approval." },
];
