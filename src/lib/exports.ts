import type { InvRec } from "./db";
import { safeCell } from "./export";
import { glName } from "./confidence";

const termDays = (r: InvRec) => (r.inv.date && r.inv.due ? Math.round((Date.parse(r.inv.due) - Date.parse(r.inv.date)) / 86_400_000) : 0);
const lines = (r: InvRec) => (r.inv.items.length ? r.inv.items : [{ desc: "Invoice total", qty: 1, unit: r.inv.total ?? 0, amount: r.inv.total ?? 0 }]);
const row = (cells: (string | number)[]) => cells.map((c) => safeCell(c)).join(",");

/** QuickBooks-style bill import layout, one row per line item, with the reviewed GL account. A generic layout, not a certified template. */
export function quickbooksCsv(rs: InvRec[]): string {
  const out = [row(["InvoiceNo", "Vendor", "BillDate", "DueDate", "Terms", "Memo", "Account", "LineDescription", "LineAmount", "LineTaxCode", "Currency"])];
  for (const r of rs) for (const l of lines(r)) out.push(row([r.inv.number, r.inv.vendor, r.inv.date, r.inv.due, `Net ${termDays(r)}`, r.inv.po ? `PO ${r.inv.po}` : "", glName(r.gl), l.desc, l.amount.toFixed(2), r.inv.taxRate ? `${r.inv.taxRate}%` : "Exempt", r.inv.currency]));
  return out.join("\r\n") + "\r\n";
}
/** Xero-style bill import columns (also generic: check the column names against Xero's current template before importing). */
export function xeroCsv(rs: InvRec[]): string {
  const out = [row(["*ContactName", "*InvoiceNumber", "Reference", "*InvoiceDate", "*DueDate", "Description", "*Quantity", "*UnitAmount", "*AccountCode", "*TaxType", "Currency"])];
  for (const r of rs) for (const l of lines(r)) out.push(row([r.inv.vendor, r.inv.number, r.inv.po, r.inv.date, r.inv.due, l.desc, l.qty, l.unit.toFixed(2), r.gl, r.inv.taxRate ? `${r.inv.taxRate}% Tax` : "No Tax", r.inv.currency]));
  return out.join("\r\n") + "\r\n";
}
