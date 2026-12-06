// Seeds a believable workspace: 13 invoices waiting, 28 already decided over three weeks, vendors, team, exports, notices. All made up.
import { DOCS, type Doc } from "./data";
import { blank, extract, r2, type Invoice } from "./extract";
import { validate } from "./validate";
import { confidenceFor, suggestGl } from "./confidence";
import { SAMPLE_START, emptyState, nowMs, type ApiKey, type Channel, type Member, type InvRec, type State, type Vendor } from "./db";

const H = 3_600_000;
const iso = (msBefore: number) => new Date(SAMPLE_START - msBefore).toISOString();
const ymd = (msBefore: number) => iso(msBefore).slice(0, 10);

export const MEMBERS: Member[] = [
  { id: "m-nadia", name: "Nadia Okafor", email: "nadia.okafor@hartwellpryce.example", role: "admin", status: "active", lastActive: "now" },
  { id: "m-owen", name: "Owen Bellamy", email: "owen.bellamy@hartwellpryce.example", role: "agent", status: "active", lastActive: "2026-12-01T08:47:00Z" },
  { id: "m-ines", name: "Inês Carvalho", email: "ines.carvalho@hartwellpryce.example", role: "agent", status: "active", lastActive: "2026-12-01T07:12:00Z" },
  { id: "m-tobias", name: "Tobias Wren", email: "tobias.wren@hartwellpryce.example", role: "qa", status: "active", lastActive: "2026-11-30T15:30:00Z" },
  { id: "m-ravi", name: "Ravi Menon", email: "ravi.menon@oakmoordental.example", role: "viewer", status: "invited", lastActive: "never" },
];
export const DEMO_USER = "m-nadia";
export const API_KEYS: ApiKey[] = [
  { id: "k-1", name: "Mailbox forwarder (bills@)", prefix: "id_live_7c1e", createdAt: "2026-11-04T09:00:00Z", lastUsed: "2026-12-01T08:55:00Z", scope: "read-write" },
  { id: "k-2", name: "Month-end BI export", prefix: "id_live_e90a", createdAt: "2026-11-20T13:10:00Z", lastUsed: null, scope: "read" },
];

type Tpl = { name: string; tax: string; cur: string; rate: number; lines: [string, number, number][]; po?: string; known: boolean; gl: string; terms: number; tag: string };
const TPL: Tpl[] = [
  { name: "DENTALIS SUPPLY CO", tax: "US-EIN 52-7741093", cur: "USD", rate: 0, lines: [["Composite resin kit", 6, 84.5], ["Nitrile gloves, case", 12, 38], ["Prophy paste, 200 ct", 4, 29.9]], known: true, gl: "6200", terms: 30, tag: "DS" },
  { name: "AURUM DENTAL LAB LTD", tax: "GB318420951", cur: "GBP", rate: 20, lines: [["Zirconia crown", 5, 118], ["Night guard", 2, 64]], known: true, gl: "6500", terms: 30, tag: "AD" },
  { name: "KESTREL UNIFORMS LLC", tax: "US-EIN 20-6618437", cur: "USD", rate: 8, lines: [["Scrub set, navy", 14, 41.25], ["Embroidery setup", 1, 60]], known: true, gl: "6200", terms: 14, tag: "KU" },
  { name: "VERDANT WASTE SERVICES LLC", tax: "US-EIN 83-1942276", cur: "USD", rate: 0, lines: [["Clinical waste collection, Nov", 1, 412], ["Sharps bin exchange", 6, 18.5]], known: true, gl: "6310", terms: 30, tag: "VW" },
  { name: "MEDISAFE STERILISATION SERVICES LTD", tax: "GB204775116", cur: "GBP", rate: 20, lines: [["Autoclave service visit", 2, 185], ["Spore test kits", 4, 22.5]], known: true, gl: "6310", terms: 30, tag: "MS" },
  { name: "COBALT CLOUD HOSTING INC", tax: "US-EIN 47-1098265", cur: "USD", rate: 0, lines: [["Managed hosting", 1, 689], ["Backup storage 2 TB", 1, 58]], known: true, gl: "6120", terms: 30, tag: "CC" },
  { name: "BRIGHTLINE OFFICE SUPPLY LTD", tax: "GB402118733", cur: "GBP", rate: 20, lines: [["Copier paper, box", 8, 19.5], ["Whiteboard markers", 6, 4.2]], known: true, gl: "6200", terms: 30, tag: "BL" },
];
function build(t: Tpl, n: number, daysAgo: number, bad: boolean): string {
  const items = t.lines.map(([d, q, u], i) => [d, Math.max(1, q + ((n + i) % 3) - 1), u] as [string, number, number]);
  const sub = r2(items.reduce((a, [, q, u]) => a + q * u, 0)), tax = r2((sub * t.rate) / 100), total = r2(sub + tax + (bad ? 10 : 0));
  const num = `${t.tag}-${String(10200 + n * 7).padStart(5, "0")}`;
  return [t.name, `Tax ID: ${t.tax}`, `Invoice No: ${num}`, `Invoice Date: ${ymd(daysAgo * 24 * H)}`, `Due Date: ${ymd((daysAgo - t.terms) * 24 * H)}`, `Currency: ${t.cur}`, "Items:",
    ...items.map(([d, q, u]) => `${d} | ${q} | ${u.toFixed(2)}`), `Subtotal: ${sub.toFixed(2)}`, `${t.cur === "GBP" || t.cur === "EUR" ? "VAT" : "Tax"} ${t.rate}%: ${tax.toFixed(2)}`, `Total: ${total.toFixed(2)}`].join("\n");
}
const CHANNELS: Channel[] = ["email", "email", "upload", "email", "api", "email"];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24);

export function seedState(): State {
  const base = emptyState();
  const invoices: Record<string, InvRec> = {}; const order: string[] = [];
  let n = 0;
  const vendors0: Vendor[] = [];
  const put = (docName: string, kind: "text" | "csv", body: string, inv: Invoice | null, age: number, extra: Partial<InvRec> = {}, error?: string) => {
    n++; const id = `INV-${String(n).padStart(3, "0")}`;
    if (inv) { const mv = vendors0.find((v) => v.name.toLowerCase() === inv.vendor.trim().toLowerCase()); if (mv) inv.vendor = mv.name; }
    const i = inv ?? blank(id);
    invoices[id] = { id, docName, docKind: kind, body, channel: CHANNELS[n % 6], receivedAt: iso(age), source: "heuristic", inv: i, orig: JSON.parse(JSON.stringify(i)), conf: confidenceFor(i, body, "heuristic"),
      gl: inv ? suggestGl(i, vendors0).code : "6900", status: inv ? "review" : "unreadable", assignee: [null, "m-owen", "m-ines", null, "m-owen", null][n % 6], notes: [], error, ...extra };
    order.push(id); return id;
  };
  // 1) Vendor master (known vendors have a default account).
  const title = (s: string) => s.split(" ").map((w) => ({ LTD: "Ltd", LLC: "LLC", INC: "Inc", CO: "Co", GMBH: "GmbH", LLP: "LLP" } as Record<string, string>)[w] ?? w[0] + w.slice(1).toLowerCase()).join(" ");
  TPL.forEach((t, i) => vendors0.push({ id: `v-${i + 1}`, name: title(t.name), taxId: t.tax, gl: t.gl, terms: `Net ${t.terms}`, approved: true, note: "" }));
  vendors0.push(
    { id: "v-8", name: "Northgate Freight Co", taxId: "US-EIN 84-2201937", gl: "5100", terms: "Net 30", approved: true, note: "Quarterly PO-based account" },
    { id: "v-9", name: "Halden Software GmbH", taxId: "DE811223344", gl: "6120", terms: "Net 30", approved: true, note: "Annual licence on PO-7781" },
    { id: "v-10", name: "Meridian Print Works Ltd", taxId: "", gl: "6400", terms: "Net 30", approved: false, note: "New vendor: tax ID still needed" },
    { id: "v-11", name: "Lumen Lighting Ltd", taxId: "GB551870042", gl: "6310", terms: "Net 30", approved: false, note: "New vendor: onboarding not finished" },
    { id: "v-12", name: "Pinecrest Cleaning Services LLC", taxId: "US-EIN 61-3340178", gl: "6310", terms: "Net 30", approved: false, note: "New vendor" },
  );
  // 2) History: 28 decided invoices over the previous 3 weeks (the first ones are the oldest).
  const history: { id: string; at: number }[] = [];
  for (let i = 0; i < 28; i++) {
    const t = TPL[i % TPL.length], days = 3 + (i * 20) / 28, bad = i % 9 === 4;
    const body = build(t, i + 1, Math.round(days), bad);
    const ex = extract({ id: `H-${i}`, name: "", kind: "text", body }).invoices[0];
    const id = put(`${slug(t.name)}-${ex.number}.txt`, "text", body, ex, days * 24 * H);
    history.push({ id, at: days * 24 * H });
  }
  // 3) The 8 sample documents (newest, waiting) and 4 more generated pending invoices.
  const waiting: { doc: Doc; age: number }[] = DOCS.map((doc, i) => ({ doc, age: (0.6 + i * 3.9) * H }));
  for (const { doc, age } of waiting) {
    const ex = extract(doc);
    if (!ex.invoices.length) { put(doc.name, doc.kind, doc.body, null, age, {}, ex.error); continue; }
    for (const inv of ex.invoices) put(doc.name, doc.kind, doc.body, inv, age);
  }
  for (let k = 0; k < 4; k++) {
    const t = TPL[(k * 2 + 1) % TPL.length], body = build(t, 40 + k, [35, 27, 19, 4][k], false); // spread so the sample has overdue and due-soon bills
    const ex = extract({ id: `P-${k}`, name: "", kind: "text", body }).invoices[0];
    put(`${slug(t.name)}-${ex.number}.txt`, "text", body, ex, (9 + k * 7) * H);
  }
  // 4) Record decisions for the history, in order; approvals feed the ledger used for duplicate checks.
  let s: State = { ...base, seeded: true, nextId: n + 1, clockOrigin: Date.now(), me: DEMO_USER, members: MEMBERS, apiKeys: API_KEYS, vendors: vendors0, invoices, order,
    integrations: [
      { id: "quickbooks", name: "QuickBooks Online", blurb: "Push approved bills as drafts (simulated here: you download a CSV).", connected: true },
      { id: "xero", name: "Xero", blurb: "Alternative ledger export in Xero bill-import layout.", connected: false },
      { id: "mailbox", name: "bills@ mailbox", blurb: "Forward supplier emails into the review queue.", connected: true },
      { id: "slack", name: "Slack", blurb: "Post flagged invoices to #ap-review.", connected: false },
    ] };
  const approvedIds: string[] = [];
  history.forEach((h, k) => {
    const r = invoices[h.id]; const bad = k % 9 === 4; const by = (r.inv.total ?? 0) * (r.inv.currency === "GBP" ? 1.27 : 1) > 2000 ? "m-nadia" : k % 2 ? "m-owen" : "m-ines";
    const at = new Date(SAMPLE_START - h.at + (3 + (k * 7) % 28) * H).toISOString();
    invoices[h.id] = { ...r, status: bad ? "rejected" : "approved", assignee: by, decision: { status: bad ? "rejected" : "approved", at, by, note: bad ? "Total does not match the lines; asked vendor to reissue." : "", flagged: bad } };
    if (!bad) approvedIds.push(h.id);
    s = { ...s, invoices: { ...invoices } };
    s = { ...s, audit: [...s.audit, { id: s.audit.length + 1, at, ref: h.id, event: bad ? "invoice rejected" : "invoice approved", detail: `${r.inv.vendor} ${r.inv.number}${bad ? " (totals mismatch)" : ""}`, actor: MEMBERS.find((m) => m.id === by)!.name }] };
  });
  // Exports: the first 18 approved went out in two batches.
  const e1 = approvedIds.slice(0, 9), e2 = approvedIds.slice(9, 18);
  [e1, e2].forEach((ids) => ids.forEach((id) => (invoices[id] = { ...invoices[id], exportedAt: invoices[id].decision!.at })));
  s = { ...s, invoices: { ...invoices }, exports: [
    { id: 2, at: iso(5 * 24 * H), by: "Nadia Okafor", format: "quickbooks", count: e2.length, file: "quickbooks-bills-2026-11-26.csv" },
    { id: 1, at: iso(12 * 24 * H), by: "Nadia Okafor", format: "quickbooks", count: e1.length, file: "quickbooks-bills-2026-11-19.csv" },
  ] };
  s = { ...s, audit: [...s.audit].sort((a, b) => a.at.localeCompare(b.at)).map((a, i) => ({ ...a, id: i + 1 })) };
  // The workspace predates its history, so it sits at the bottom of the day book, not on top.
  s = { ...s, audit: [{ id: 0, at: iso(60 * 24 * H), ref: "—", event: "workspace created", detail: "Sample workspace seeded (made-up data)", actor: "System" }, ...s.audit].map((a, i) => ({ ...a, id: i + 1 })) };
  s = { ...s, notices: [
    { id: 3, at: iso(0.5 * H), title: "Flagged: Meridian Print Works", body: "No tax ID on MP-1180. It needs a vendor reply before approval.", href: "/app/invoices/?i=INV-032", read: false },
    { id: 2, at: iso(2 * H), title: "Possible duplicate: Cobalt Cloud Hosting", body: "CC-90417 is already booked in the ledger.", href: "/app/invoices/?i=INV-031", read: false },
    { id: 1, at: iso(26 * H), title: "Weekly digest ready", body: "Last week: 11 invoices, 9 approved, 1 rejected.", href: "/app/analytics/", read: true },
  ] };
  void nowMs; void validate;
  return s;
}
