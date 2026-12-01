import type { Doc } from "./data";

export type Item = { desc: string; qty: number; unit: number; amount: number };
export type Invoice = {
  docId: string; vendor: string; taxId: string; number: string; date: string; due: string; po: string; currency: string;
  items: Item[]; subtotal: number | null; taxRate: number | null; tax: number | null; total: number | null;
};
export type Extraction = { invoices: Invoice[]; error?: string; source: "heuristic" | "llm" };

export const r2 = (n: number) => Math.round(n * 100) / 100;
const num = (s: string | undefined) => {
  if (s === undefined) return null;
  const n = Number(s.replace(/[,$£€\s]/g, ""));
  return Number.isFinite(n) ? n : null;
};
export const blank = (docId: string): Invoice => ({ docId, vendor: "", taxId: "", number: "", date: "", due: "", po: "", currency: "", items: [], subtotal: null, taxRate: null, tax: null, total: null });

const LABELS: [keyof Invoice, RegExp][] = [
  ["taxId", /^(?:tax|vat)\s*id\s*[:#]\s*(.+)$/i], ["number", /^invoice\s*(?:no|number|#)\.?\s*[:#]\s*(.+)$/i],
  ["date", /^invoice\s*date\s*:\s*(\d{4}-\d{2}-\d{2})\s*$/i], ["due", /^due\s*date\s*:\s*(\d{4}-\d{2}-\d{2})\s*$/i],
  ["po", /^(?:po|purchase\s*order)(?:\s*number)?\s*[:#]\s*(.+)$/i], ["currency", /^currency\s*:\s*([A-Za-z]{3})\s*$/i],
];

/** Heuristic (rule-based) extractor for "Label: value" text invoices. Not an LLM. */
export function extractText(doc: Doc): Invoice | null {
  const lines = doc.body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const inv = blank(doc.id);
  let found = 0, inItems = false;
  if (lines.length && !lines[0].includes(":") && !lines[0].includes("|") && /[A-Za-z]{3}/.test(lines[0]) && /\b(LTD|INC|GMBH|LLC|CO|LLP|CORP|WORKS|SERVICES|SUPPLY|SOFTWARE)\b/i.test(lines[0])) { inv.vendor = lines[0].slice(0, 80); found++; }
  for (const l of lines.slice(inv.vendor ? 1 : 0)) {
    if (/^items\s*:?$/i.test(l)) { inItems = true; continue; }
    if (inItems && l.includes("|")) {
      const [d, q, u] = l.split("|").map((x) => x.trim());
      const qty = num(q), unit = num(u);
      if (d && qty !== null && unit !== null) { inv.items.push({ desc: d.slice(0, 120), qty, unit, amount: r2(qty * unit) }); found++; }
      continue;
    }
    const sub = l.match(/^subtotal\s*:\s*(.+)$/i), tot = l.match(/^total\s*:\s*(.+)$/i), tax = l.match(/^(?:vat|tax)\s*(\d+(?:\.\d+)?)\s*%\s*:\s*(.+)$/i);
    if (sub) { inv.subtotal = num(sub[1]); found++; inItems = false; continue; }
    if (tax) { inv.taxRate = num(tax[1]); inv.tax = num(tax[2]); found++; continue; }
    if (tot) { inv.total = num(tot[1]); found++; continue; }
    for (const [k, rx] of LABELS) {
      const m = l.match(rx);
      if (m) { (inv as Record<string, unknown>)[k] = k === "currency" ? m[1].toUpperCase() : m[1].trim().slice(0, 60); found++; break; }
    }
  }
  return found >= 4 && (inv.number || inv.total !== null) ? inv : null;
}

/** Split one CSV line, honouring double quotes. */
export function splitCsv(line: string): string[] {
  const out: string[] = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/** CSV: one row per line item; rows sharing invoice_number form one invoice. Totals are computed from the rows. */
export function extractCsv(doc: Doc): Invoice[] {
  const rows = doc.body.split(/\r?\n/).filter((l) => l.trim());
  if (rows.length < 2) return [];
  const head = splitCsv(rows[0]).map((h) => h.toLowerCase());
  const col = (r: string[], k: string) => r[head.indexOf(k)] ?? "";
  if (!head.includes("invoice_number")) return [];
  const by = new Map<string, Invoice>();
  for (const line of rows.slice(1)) {
    const r = splitCsv(line), n = col(r, "invoice_number");
    if (!n) continue;
    let inv = by.get(n);
    if (!inv) {
      inv = { ...blank(`${doc.id}/${n}`), number: n, vendor: col(r, "vendor").slice(0, 80), taxId: col(r, "tax_id"), date: col(r, "date"), due: col(r, "due"), po: col(r, "po"), currency: col(r, "currency").toUpperCase(), taxRate: num(col(r, "tax_rate")) };
      by.set(n, inv);
    }
    const qty = num(col(r, "qty")), unit = num(col(r, "unit_price"));
    if (qty !== null && unit !== null) inv.items.push({ desc: col(r, "description").slice(0, 120), qty, unit, amount: r2(qty * unit) });
  }
  for (const inv of by.values()) {
    inv.subtotal = r2(inv.items.reduce((s, i) => s + i.amount, 0));
    inv.tax = inv.taxRate === null ? null : r2((inv.subtotal * inv.taxRate) / 100);
    inv.total = r2(inv.subtotal + (inv.tax ?? 0));
  }
  return [...by.values()];
}

export function extract(doc: Doc): Extraction {
  if (doc.kind === "csv") {
    const invoices = extractCsv(doc);
    return invoices.length ? { invoices, source: "heuristic" } : { invoices: [], source: "heuristic", error: "No invoice rows found. CSV needs a header with invoice_number." };
  }
  const inv = extractText(doc);
  return inv ? { invoices: [inv], source: "heuristic" } : { invoices: [], source: "heuristic", error: "Could not read this document as an invoice (too few recognisable fields). Needs a human." };
}
