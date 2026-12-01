// Hours-saved EXAMPLE. Every figure is an editable assumption, not a measurement.
export type HoursInputs = { invoices: number; manualMinutes: number; reviewMinutes: number; flaggedPct: number; flaggedExtra: number; rate: number };
export const DEFAULT_HOURS: HoursInputs = { invoices: 800, manualMinutes: 6, reviewMinutes: 1.5, flaggedPct: 15, flaggedExtra: 8, rate: 45 };
export function estimateHours(i: HoursInputs) {
  const manual = (i.invoices * i.manualMinutes) / 60;
  const flagged = i.invoices * (i.flaggedPct / 100);
  const assisted = (i.invoices * i.reviewMinutes + flagged * i.flaggedExtra) / 60;
  return { manual, assisted, saved: manual - assisted, value: (manual - assisted) * i.rate, flagged: Math.round(flagged) };
}
export function parseNum(s: string, min: number, max: number): number | null {
  if (s.trim() === "") return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
