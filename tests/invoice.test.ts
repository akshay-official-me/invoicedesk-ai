import { describe, expect, it } from "vitest";
import { DOCS, LEDGER } from "@/lib/data";
import { extract, extractCsv, splitCsv } from "@/lib/extract";
import { isFlagged, validate } from "@/lib/validate";
import { safeCell, toCsv } from "@/lib/export";
import { estimateHours, parseNum, DEFAULT_HOURS } from "@/lib/hours";
import { addAudit, emptyState, parseState, validateDoc, validateNote } from "@/lib/db";
import { parseLive } from "@/lib/live";
import { topWithOther } from "@/lib/analytics";

const doc = (id: string) => DOCS.find((d) => d.id === id)!;
const checks = (id: string) => { const inv = extract(doc(id)).invoices[0]; return validate(inv, [inv]).filter((c) => c.severity === "error").map((c) => c.id); };

describe("extraction", () => {
  it("reads a text invoice", () => {
    const i = extract(doc("D-01")).invoices[0];
    expect(i).toMatchObject({ vendor: "BRIGHTLINE OFFICE SUPPLY LTD", number: "BL-20391", po: "PO-7790", currency: "GBP", total: 375, taxRate: 20 });
    expect(i.items).toHaveLength(2);
  });
  it("groups CSV rows into invoices and computes totals", () => {
    const inv = extractCsv(doc("D-06"));
    expect(inv.map((i) => i.number)).toEqual(["LL-3301", "LL-3302"]);
    expect(inv[0]).toMatchObject({ subtotal: 646, tax: 129.2, total: 775.2 });
  });
  it("reports unreadable documents instead of guessing", () => {
    const r = extract(doc("D-07"));
    expect(r.invoices).toEqual([]);
    expect(r.error).toMatch(/needs a human/i);
  });
  it("handles quoted CSV cells", () => expect(splitCsv('a,"b,c","d ""e"""')).toEqual(["a", "b,c", 'd "e"']));
  it("CSV without header is rejected", () => expect(extract({ id: "x", name: "x", kind: "csv", body: "a,b\n1,2" }).error).toBeTruthy());
});

describe("validation", () => {
  it("passes clean invoices", () => { for (const id of ["D-01", "D-08"]) expect(checks(id)).toEqual([]); });
  it("flags total mismatch", () => expect(checks("D-02")).toEqual(["total_math"]));
  it("flags duplicate in ledger", () => expect(checks("D-03")).toContain("duplicate"));
  it("flags missing tax id", () => expect(checks("D-04")).toEqual(["tax_id"]));
  it("flags PO amount mismatch", () => expect(checks("D-05")).toEqual(["po_amount"]));
  it("flags duplicates within a batch", () => {
    const a = extract(doc("D-08")).invoices[0], b = { ...a, docId: "other" };
    expect(validate(a, [a, b]).some((c) => c.id === "duplicate")).toBe(true);
  });
  it("flags unknown PO and wrong vendor", () => {
    const a = extract(doc("D-01")).invoices[0];
    expect(validate({ ...a, po: "PO-0000" }).some((c) => c.id === "po_missing")).toBe(true);
    expect(validate({ ...a, vendor: "Someone Else" }).some((c) => c.id === "po_vendor")).toBe(true);
  });
  it("flags wrong tax math and bad dates", () => {
    const a = extract(doc("D-01")).invoices[0];
    expect(validate({ ...a, tax: 50, total: 362.5 }).some((c) => c.id === "tax_math")).toBe(true);
    expect(validate({ ...a, date: "26/11/2026" }).some((c) => c.id === "date")).toBe(true);
    expect(validate({ ...a, due: "2026-01-01" }).some((c) => c.id === "due")).toBe(true);
  });
  it("isFlagged only on errors", () => { expect(isFlagged(validate(extract(doc("D-01")).invoices[0]))).toBe(false); expect(LEDGER.length).toBeGreaterThan(0); });
});

describe("export", () => {
  it("writes QuickBooks-style rows, one per line item", () => {
    const rows = toCsv(extract(doc("D-01")).invoices).trim().split("\r\n");
    expect(rows[0]).toMatch(/^InvoiceNo,Vendor,BillDate/);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toContain("BL-20391");
  });
  it("neutralises spreadsheet formulas and escapes quotes", () => {
    expect(safeCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(safeCell("@cmd")).toBe("'@cmd");
    expect(safeCell('a,"b"')).toBe('"a,""b"""');
    expect(safeCell(-5)).toBe("-5");
  });
});

describe("hours + store + live", () => {
  it("estimates hours", () => { const e = estimateHours(DEFAULT_HOURS); expect(e.manual).toBe(80); expect(e.saved).toBeGreaterThan(0); });
  it("validates numbers", () => { expect(parseNum("", 0, 5)).toBeNull(); expect(parseNum("9", 0, 5)).toBeNull(); expect(parseNum("3", 0, 5)).toBe(3); });
  it("recovers from bad storage", () => { expect(parseState("{x")).toEqual(emptyState()); expect(parseState(JSON.stringify({ v: 1 }))).toEqual(emptyState()); });
  it("audit ids increase", () => expect(addAudit(addAudit(emptyState(), "D-01", "a", "b"), "D-02", "c", "d").audit.map((x) => x.id)).toEqual([1, 2]));
  it("validates inputs", () => {
    expect(validateDoc("n", " ")).toMatch(/first/); expect(validateDoc("n", "x".repeat(6001))).toMatch(/too long/);
    expect(validateNote("", true)).toMatch(/flags/); expect(validateNote("", false)).toBeNull(); expect(validateNote("checked with vendor", true)).toBeNull();
  });
  it("sanitises model output", () => {
    const inv = parseLive('```json\n{"invoices":[{"vendor":"Acme","number":"A-1","total":10,"items":[{"desc":"x","qty":2,"unit":5},{"desc":"bad","qty":"2"}],"taxRate":"20"}]}\n```', "D-9");
    expect(inv[0]).toMatchObject({ vendor: "Acme", total: 10, taxRate: null });
    expect(inv[0].items).toHaveLength(1);
    expect(() => parseLive('{"invoices":[]}', "x")).toThrow();
    expect(() => parseLive("no json", "x")).toThrow();
  });
});

describe("Design QA round 2", () => {
  it("folds the smaller vendors into Other so the list adds up", () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({ label: `V${i}`, n: 100 - i }));
    const out = topWithOther(rows, 7);
    expect(out).toHaveLength(8);
    expect(out[7].label).toBe("Other (3 vendors)");
    expect(out.reduce((a, r) => a + r.n, 0)).toBe(rows.reduce((a, r) => a + r.n, 0));
  });
  it("writes flag amounts with their currency", () => {
    const inv = { ...extract(doc(DOCS[0].id)).invoices[0], currency: "GBP", subtotal: 100, tax: 20, total: 150, items: [], po: "" };
    expect(validate(inv).find((c) => c.id === "total_math")?.message).toContain("£120.00");
  });
});
