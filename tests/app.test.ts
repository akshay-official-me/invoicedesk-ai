import { describe, expect, it } from "vitest";
import { seedState, DEMO_USER } from "@/lib/seed";
import { decide, reopen, assign } from "@/lib/actions";
import { filterInvoices, defaultFilters, viewCounts, toCsv } from "@/lib/queue";
import { analyze } from "@/lib/analytics";
import { checksFor, errorsOf } from "@/lib/rules";
import { quickbooksCsv, xeroCsv } from "@/lib/exports";
import { safeCell } from "@/lib/export";

const base = () => ({ ...seedState(), me: DEMO_USER });
const asRole = (id: string) => ({ ...base(), me: id });

describe("seed", () => {
  it("has 41 invoices with flagged examples", () => {
    const s = base();
    expect(s.order).toHaveLength(41);
    for (const id of ["INV-030", "INV-031", "INV-032", "INV-033"]) expect(errorsOf(checksFor(s, s.invoices[id])).length).toBeGreaterThan(0);
    expect(s.invoices["INV-036"].status).toBe("unreadable");
  });
});
describe("decide", () => {
  it("approves a clean invoice and audits it", () => {
    const s = base(); const id = s.order.find((i) => s.invoices[i].status === "review" && errorsOf(checksFor(s, s.invoices[i])).length === 0 && (s.invoices[i].inv.total ?? 0) < 1500)!;
    const r = decide(s, [id], "approved", "");
    expect(r.done).toEqual([id]); expect(r.s.invoices[id].status).toBe("approved");
    expect(r.s.audit.at(-1)?.event).toBe("approved");
  });
  it("requires a note for flagged invoices", () => {
    const s = base();
    expect(decide(s, ["INV-030"], "rejected", "").skipped[0].reason).toMatch(/note/);
    expect(decide(s, ["INV-030"], "rejected", "wrong total, asked vendor").done).toEqual(["INV-030"]);
  });
  it("blocks unreadable approval", () => expect(decide(base(), ["INV-036"], "approved", "ok ok ok").skipped[0].reason).toMatch(/unreadable/));
  it("viewer is read-only", () => {
    const viewer = base().members.find((m) => m.role === "viewer")!;
    expect(decide(asRole(viewer.id), ["INV-030"], "approved", "fine").skipped[0].reason).toMatch(/read-only/);
  });
  it("clerk limit applies, controller is exempt", () => {
    const s = base(); const big = s.order.find((i) => s.invoices[i].status === "review" && (s.invoices[i].inv.currency === "USD") && (s.invoices[i].inv.total ?? 0) > 2000 && errorsOf(checksFor(s, s.invoices[i])).length === 0);
    if (!big) return;
    expect(decide(s, [big], "approved", "").skipped[0].reason).toMatch(/limit/);
    const admin = s.members.find((m) => m.role === "admin")!;
    expect(decide(asRole(admin.id), [big], "approved", "").done).toEqual([big]);
  });
  it("reopen restores review state", () => {
    const s = base(); const r = decide(s, ["INV-030"], "rejected", "wrong total");
    expect(reopen(r.s, ["INV-030"]).invoices["INV-030"].status).toBe("review");
  });
  it("assign needs permission", () => {
    const viewer = base().members.find((m) => m.role === "viewer")!;
    const v = asRole(viewer.id); expect(assign(v, ["INV-030"], DEMO_USER)).toBe(v);
  });
});
describe("queue + analytics + exports", () => {
  it("counts match views", () => {
    const s = base(); const c = viewCounts(s, DEMO_USER);
    expect(filterInvoices(s, { ...defaultFilters(), view: "all" })).toHaveLength(c.all);
    expect(filterInvoices(s, { ...defaultFilters(), view: "flagged" })).toHaveLength(c.flagged);
  });
  it("searches by vendor", () => {
    const s = base(); const v = s.invoices["INV-001"].inv.vendor;
    expect(filterInvoices(s, { ...defaultFilters(), view: "all", q: v.slice(0, 5) }).length).toBeGreaterThan(0);
  });
  it("analytics are consistent", () => {
    const a = analyze(base(), 14); expect(a.pending + a.approved + a.rejected).toBeLessThanOrEqual(41); expect(a.perDay).toHaveLength(14);
  });
  it("csv guards formula injection", () => {
    expect(safeCell("=SUM(A1)")).toMatch(/^'/); expect(toCsv([{ a: "=1+1", b: 'x,"y"' }])).not.toMatch(/\n=1/);
  });
  it("accounting CSVs have headers and rows", () => {
    const s = base(); const rs = s.order.slice(0, 3).map((i) => s.invoices[i]);
    expect(quickbooksCsv(rs).trim().split("\r\n").length).toBeGreaterThanOrEqual(4); expect(xeroCsv(rs).trim().split("\n").length).toBeGreaterThanOrEqual(4);
  });
});
