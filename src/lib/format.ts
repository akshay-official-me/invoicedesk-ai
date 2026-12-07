/** One way to print dates and money everywhere. Sample dates are UTC. */
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parts = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso); return m ? { y: m[1], m: MON[Number(m[2]) - 1], d: Number(m[3]) } : null; };
/** "19 Nov 2026". Anything that is not an ISO date is returned unchanged. */
export const fmtDay = (iso: string) => { const p = parts(iso); return p?.m ? `${p.d} ${p.m} ${p.y}` : iso; };
/** "19 Nov", for axes and tight columns. */
export const fmtShort = (iso: string) => { const p = parts(iso); return p?.m ? `${p.d} ${p.m}` : iso; };
export const fmtStamp = (iso: string) => (parts(iso) ? `${fmtDay(iso)}, ${iso.slice(11, 16)}` : iso);
/** Accepts "19 Nov 2026" or "2026-11-19" and returns ISO; other text is kept so the checks can flag it. */
export function parseDay(text: string): string {
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(text.trim());
  const i = m ? MON.findIndex((x) => x.toLowerCase() === m[2].toLowerCase()) : -1;
  return m && i >= 0 ? `${m[3]}-${String(i + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : text.trim();
}
/** Grouped, two decimals: 4,200.00 */
/** Amount with its currency symbol (or code) for sentences and tables. */
export const sym = (cur: string) => (cur === "GBP" ? "£" : cur === "EUR" ? "€" : cur === "USD" ? "$" : cur ? `${cur} ` : "");
export const amt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
