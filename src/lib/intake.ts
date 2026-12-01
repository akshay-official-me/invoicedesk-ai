import { addAudit, addNotice, markStep, nowIso, type Channel, type InvRec, type State } from "./db";
import { blank, type Extraction, type Invoice } from "./extract";
import { confidenceFor, suggestGl } from "./confidence";
import { isFlagged } from "./queue";

/** Turn one extraction result into queue records and an audit trail. An empty extraction becomes one "unreadable" record so nothing silently disappears. */
export function addExtracted(s: State, name: string, kind: "text" | "csv", body: string, ex: Extraction, channel: Channel = "upload"): { s: State; ids: string[] } {
  let out = s; const ids: string[] = [];
  const list: (Invoice | null)[] = ex.invoices.length ? ex.invoices : [null];
  for (const inv of list) {
    const id = `INV-${String(out.nextId).padStart(3, "0")}`;
    const i = inv ? { ...inv, docId: id } : blank(id);
    const mv = inv && out.vendors.find((v) => v.name.toLowerCase() === i.vendor.trim().toLowerCase());
    if (mv) i.vendor = mv.name;
    const rec: InvRec = { id, docName: name.slice(0, 80) || "pasted-invoice.txt", docKind: kind, body, channel, receivedAt: nowIso(out), source: ex.source, inv: i, orig: JSON.parse(JSON.stringify(i)),
      conf: confidenceFor(i, body, ex.source), gl: inv ? suggestGl(i, out.vendors).code : "6900", status: inv ? "review" : "unreadable", assignee: null, notes: [], error: inv ? undefined : ex.error };
    out = { ...out, invoices: { ...out.invoices, [id]: rec }, order: [id, ...out.order], nextId: out.nextId + 1 };
    out = addAudit(out, id, inv ? "received" : "unreadable", `${rec.docName} via ${channel} · ${ex.source === "llm" ? "LLM (your key)" : "heuristic extractor"}${inv ? "" : ` · ${ex.error ?? "could not read"}`}`);
    if (isFlagged(out, rec)) out = addNotice(out, inv ? `${i.vendor || name} flagged` : `${name} could not be read`, inv ? `${id} has checks that need a person.` : "Needs a human.", `/app/invoices/?i=${id}`);
    ids.push(id);
  }
  return { s: markStep(out, "upload"), ids };
}
export const SAMPLES: { label: string; name: string; kind: "text" | "csv"; body: string }[] = [
  { label: "Clean invoice", name: "papertrail-PT-4410.txt", kind: "text", body: "Papertrail Stationers Ltd\nTax ID: GB220198456\nInvoice No: PT-4410\nInvoice Date: 2026-11-30\nDue Date: 2026-12-30\nCurrency: GBP\nItems:\nA4 paper, box | 10 | 18.00\nMarker set | 4 | 6.50\nSubtotal: 206.00\nVAT 20%: 41.20\nTotal: 247.20" },
  { label: "Total is wrong", name: "ironbridge-IB-311.txt", kind: "text", body: "Ironbridge Plumbing LLC\nTax ID: US-EIN 77-1029384\nInvoice No: IB-311\nInvoice Date: 2026-11-29\nDue Date: 2026-12-13\nCurrency: USD\nItems:\nBoiler service | 1 | 420.00\nParts | 1 | 85.00\nSubtotal: 505.00\nTax 0%: 0.00\nTotal: 550.00" },
  { label: "CSV with two invoices", name: "batch.csv", kind: "csv", body: "invoice_number,vendor,tax_id,date,due,currency,description,qty,unit_price,tax_rate\nQ-1,Quill & Co,GB100200300,2026-11-28,2026-12-28,GBP,Notebooks,10,4.50,20\nQ-2,Quill & Co,GB100200300,2026-11-29,2026-12-29,GBP,Pens,20,1.25,20" },
];
