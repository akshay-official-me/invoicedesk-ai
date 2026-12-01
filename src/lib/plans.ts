// Sample plans for the demo billing page. Invented prices; nothing is charged anywhere.
export type Plan = { id: string; name: string; price: number; seats: number; invoices: number; blurb: string; features: string[] };
export const PLANS: Plan[] = [
  { id: "starter", name: "Starter", price: 39, seats: 3, invoices: 300, blurb: "For a small practice keeping its own books.", features: ["300 invoices / month", "3 seats", "Vendor master + GL suggestions", "Audit log, 30 days"] },
  { id: "growth", name: "Growth", price: 129, seats: 10, invoices: 2000, blurb: "For a finance team with approval limits.", features: ["2,000 invoices / month", "10 seats, approval limits", "Rules + analytics", "QuickBooks / Xero CSV", "Audit log, 1 year"] },
  { id: "scale", name: "Scale", price: 349, seats: 25, invoices: 10000, blurb: "For high volume and stricter controls.", features: ["10,000 invoices / month", "25 seats, auditor role", "API keys + webhooks", "SSO (not in this demo)", "Audit log, unlimited"] },
];
export const CURRENT_PLAN = "growth";
