import type { Invoice } from "./extract";

/** Guard against spreadsheet formula injection: values starting with = + - @ tab or CR get a leading apostrophe. */
export function safeCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v === "string") s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const HEADER = ["InvoiceNo", "Vendor", "BillDate", "DueDate", "Terms", "Memo", "Account", "LineDescription", "LineAmount", "LineTaxCode", "Currency"];
const termDays = (i: Invoice) => (i.date && i.due ? Math.round((Date.parse(i.due) - Date.parse(i.date)) / 86_400_000) : 0);

/** QuickBooks-style bill import layout: one row per line item. Layout is generic, not a certified QuickBooks template. */
export function toCsv(invoices: Invoice[]): string {
  const rows = [HEADER.join(",")];
  for (const i of invoices) {
    const taxCode = i.taxRate ? `${i.taxRate}%` : "Exempt";
    const lines = i.items.length ? i.items : [{ desc: "Invoice total", qty: 1, unit: i.total ?? 0, amount: i.total ?? 0 }];
    for (const l of lines) rows.push([i.number, i.vendor, i.date, i.due, `Net ${termDays(i)}`, i.po ? `PO ${i.po}` : "", "Accounts Payable:Unmapped", l.desc, l.amount.toFixed(2), taxCode, i.currency].map(safeCell).join(","));
  }
  return rows.join("\r\n") + "\r\n";
}
