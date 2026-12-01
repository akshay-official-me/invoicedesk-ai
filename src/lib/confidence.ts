// Per-field confidence, source locating and GL coding. All rule-based and labelled as such in the UI.
import type { Invoice } from "./extract";
import type { Vendor } from "./db";

export const GL: { code: string; name: string }[] = [
  { code: "5100", name: "Freight and carriage" }, { code: "6120", name: "Software and hosting" }, { code: "6200", name: "Office supplies" },
  { code: "6310", name: "Facilities and cleaning" }, { code: "6400", name: "Print and marketing" }, { code: "6500", name: "Professional fees" }, { code: "6900", name: "Uncategorised" },
];
export const glName = (code: string) => { const g = GL.find((x) => x.code === code); return g ? `${g.code} ${g.name}` : code; };
const KEYWORDS: [RegExp, string][] = [
  [/freight|pallet|carriage|courier|delivery/i, "5100"], [/licen[cs]e|hosting|cloud|software|subscription|storage/i, "6120"],
  [/toner|chair|paper|stationery|office/i, "6200"], [/clean|janitor|maintenance|lighting|repair|install/i, "6310"], [/print|leaflet|brochure|signage/i, "6400"], [/consult|legal|audit|workshop/i, "6500"],
];
/** GL suggestion: the vendor's saved default first, then keywords in the vendor name and line items. */
export function suggestGl(inv: Invoice, vendors: Vendor[]): { code: string; why: string } {
  const v = vendors.find((x) => x.name.toLowerCase() === inv.vendor.trim().toLowerCase());
  if (v) return { code: v.gl, why: `Default account saved for ${v.name}` };
  const text = `${inv.vendor} ${inv.items.map((i) => i.desc).join(" ")}`;
  for (const [rx, code] of KEYWORDS) { const m = text.match(rx); if (m) return { code, why: `Keyword “${m[0].toLowerCase()}” in the vendor or line items` }; }
  return { code: "6900", why: "No vendor default and no keyword match" };
}

export type FieldKey = "vendor" | "taxId" | "number" | "date" | "due" | "po" | "currency" | "subtotal" | "tax" | "total";
export const FIELD_LABEL: Record<FieldKey, string> = { vendor: "Vendor", taxId: "Tax ID", number: "Invoice no.", date: "Invoice date", due: "Due date", po: "PO number", currency: "Currency", subtotal: "Subtotal", tax: "Tax", total: "Total" };
const val = (inv: Invoice, k: FieldKey): string => { const v = inv[k]; return v === null || v === undefined ? "" : typeof v === "number" ? v.toFixed(2) : String(v); };
export const fieldValue = val;

/** Demo confidence is rule-based, not a model score: a labelled exact match is high, an inferred value (vendor from the first line) is lower, a missing value is 0. */
export function confidenceFor(inv: Invoice, body: string, source: "heuristic" | "llm"): Record<FieldKey, number> {
  const out = {} as Record<FieldKey, number>;
  const noisy = (body.match(/[0-9][a-z]|[a-z][0-9]/gi)?.length ?? 0) > 6;
  (Object.keys(FIELD_LABEL) as FieldKey[]).forEach((k) => {
    const v = val(inv, k);
    if (!v) { out[k] = 0; return; }
    const present = locate(body, v, k).length > 0;
    let c = present ? 0.97 : 0.62;
    if (k === "vendor") c = present ? 0.9 : 0.55;
    if (source === "llm") c = Math.min(c, 0.9);
    if (noisy) c -= 0.25;
    out[k] = Math.max(0, Math.round(c * 100) / 100);
  });
  return out;
}

/** Where a value appears in the source text, as [start, end) character ranges, so the review screen can highlight it. */
export function locate(body: string, value: string, key?: FieldKey): [number, number][] {
  if (!value) return [];
  const find = (needle: string) => { const i = body.toLowerCase().indexOf(needle.toLowerCase()); return i < 0 ? null : ([i, i + needle.length] as [number, number]); };
  const direct = find(value);
  if (direct) return [direct];
  if (typeof key === "string" && /^\d+\.\d{2}$/.test(value)) { const n = Number(value); const alt = find(String(n)); if (alt) return [alt]; }
  return [];
}
export type Seg = { text: string; field?: FieldKey; low?: boolean };
/** Split the source into plain and highlighted segments. Overlaps resolve left to right; first field wins. */
export function segments(body: string, inv: Invoice, conf: Record<string, number>, min: number): Seg[] {
  const marks: { a: number; b: number; field: FieldKey }[] = [];
  const taken = (a: number, b: number) => marks.some((m) => a < m.b && b > m.a);
  const order: FieldKey[] = ["number", "taxId", "po", "date", "due", "currency", "total", "subtotal", "tax", "vendor"];
  for (const k of order) {
    const v = val(inv, k); if (!v) continue;
    // Search every occurrence start, skipping spans already taken (e.g. "1180.00" appears in the subtotal and PO lines).
    let from = 0; const low = body.toLowerCase(), nd = v.toLowerCase(), alt = /^\d+\.\d{2}$/.test(v) ? String(Number(v)).toLowerCase() : null;
    for (let guard = 0; guard < 20; guard++) {
      const needle = low.indexOf(nd, from) >= 0 || !alt ? nd : alt; const i = low.indexOf(needle, from);
      if (i < 0) break;
      const j = i + needle.length;
      if (!taken(i, j) && labelMatches(body, i, k)) { marks.push({ a: i, b: j, field: k }); break; }
      from = j;
    }
  }
  marks.sort((x, y) => x.a - y.a);
  const out: Seg[] = []; let pos = 0;
  for (const m of marks) { if (m.a > pos) out.push({ text: body.slice(pos, m.a) }); out.push({ text: body.slice(m.a, m.b), field: m.field, low: (conf[m.field] ?? 1) < min }); pos = m.b; }
  if (pos < body.length) out.push({ text: body.slice(pos) });
  return out;
}
/** Prefer the occurrence on the line that carries the field's own label (so "Total" is not matched inside "Subtotal"). */
function labelMatches(body: string, i: number, k: FieldKey): boolean {
  const ls = body.lastIndexOf("\n", i) + 1; const line = body.slice(ls, body.indexOf("\n", i) < 0 ? undefined : body.indexOf("\n", i)).toLowerCase();
  const pre = line.slice(0, i - ls);
  const need: Partial<Record<FieldKey, RegExp>> = { total: /^total\b/, subtotal: /^subtotal\b/, tax: /^(vat|tax)\b/, due: /due/, date: /invoice\s*date|^date|,20\d\d-\d\d-\d\d,/, po: /po|purchase/, number: /invoice\s*(no|number|#)|^[a-z]{1,3}-?\d/, taxId: /tax|vat/ };
  const rx = need[k];
  return !rx || rx.test(pre.trim()) || body.indexOf("|") < 0 && body.split("\n")[0].includes(",");
}
