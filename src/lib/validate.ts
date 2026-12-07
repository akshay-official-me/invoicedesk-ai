import { LEDGER, POS } from "./data";
import { r2, type Invoice } from "./extract";
import { amt, sym } from "./format";

export type Check = { id: string; severity: "error" | "warn"; message: string };
const EPS = 0.01;

/** Deterministic checks. Always rules, even when an LLM did the extraction. */
export function validate(inv: Invoice, batch: Invoice[] = [], booked = LEDGER): Check[] {
  const c: Check[] = [];
  const cash = (n: number) => `${n < 0 ? "-" : ""}${sym(inv.currency)}${amt(Math.abs(n))}`;
  const add = (id: string, severity: Check["severity"], message: string) => c.push({ id, severity, message });
  if (!inv.vendor) add("vendor", "error", "Vendor name not found.");
  if (!inv.number) add("number", "error", "Invoice number not found.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inv.date) || Number.isNaN(Date.parse(inv.date))) add("date", "error", "Invoice date missing or not a real date.");
  else if (/^\d{4}-\d{2}-\d{2}$/.test(inv.due) && inv.due < inv.date) add("due", "error", "Due date is before the invoice date.");
  if (!inv.taxId.trim()) add("tax_id", "error", "No VAT / tax ID on the invoice. Needed to reclaim tax and to onboard the vendor.");
  if (inv.total === null) add("total", "error", "Total not found.");
  const lines = r2(inv.items.reduce((s, i) => s + i.amount, 0));
  if (inv.items.length === 0) add("items", "warn", "No line items found.");
  if (inv.items.length && inv.subtotal !== null && Math.abs(lines - inv.subtotal) > EPS) add("subtotal", "error", `Line items add up to ${cash(lines)} but the subtotal says ${cash(inv.subtotal)}.`);
  const base = inv.subtotal ?? (inv.items.length ? lines : null);
  if (base !== null && inv.taxRate !== null && inv.tax !== null && Math.abs(r2((base * inv.taxRate) / 100) - inv.tax) > EPS) add("tax_math", "error", `${inv.taxRate}% of ${cash(base)} is ${cash(r2((base * inv.taxRate) / 100))}, invoice shows ${cash(inv.tax)}.`);
  if (base !== null && inv.total !== null) {
    const expect = r2(base + (inv.tax ?? 0));
    if (Math.abs(expect - inv.total) > EPS) add("total_math", "error", `Subtotal + tax = ${cash(expect)} but the total says ${cash(inv.total)} (difference ${cash(r2(inv.total - expect))}).`);
  }
  const key = (v: string, n: string) => `${v.trim().toLowerCase()}|${n.trim().toLowerCase()}`;
  if (inv.number && booked.some((b) => key(b.vendor, b.number) === key(inv.vendor, inv.number))) add("duplicate", "error", `Invoice ${inv.number} from this vendor is already booked in the ledger.`);
  else if (inv.number && batch.filter((b) => b !== inv && b.docId !== inv.docId && key(b.vendor, b.number) === key(inv.vendor, inv.number)).length) add("duplicate", "error", `Invoice ${inv.number} appears twice in this batch.`);
  if (inv.po) {
    const po = POS[inv.po.toUpperCase()];
    if (!po) add("po_missing", "error", `${inv.po} is not a known purchase order.`);
    else {
      if (po.vendor.toLowerCase() !== inv.vendor.trim().toLowerCase()) add("po_vendor", "error", `${inv.po} was issued to ${po.vendor}, not ${inv.vendor || "this vendor"}.`);
      if (base !== null && Math.abs(base - po.net) > Math.max(EPS, po.net * 0.01)) add("po_amount", "error", `Net ${cash(base)} does not match ${inv.po} (${cash(po.net)}); ${cash(Math.abs(r2(base - po.net)))} ${base > po.net ? "over" : "under"}.`);
    }
  }
  if (!inv.po) add("po_none", "warn", "No PO number. Fine for small recurring costs, otherwise ask the vendor.");
  if (!inv.currency) add("currency", "warn", "Currency not found.");
  return c;
}
export const isFlagged = (c: Check[]) => c.some((x) => x.severity === "error");
