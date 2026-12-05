import { test, expect } from "@playwright/test";
import fs from "node:fs";

const axe = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const PAGES = ["", "invoices/?i=INV-030", "upload", "vendors", "rules", "analytics", "exports", "audit", "team", "integrations", "billing", "settings"];
type R = { violations: { id: string; nodes: { target: string[] }[] }[] };
for (const scheme of ["light", "dark"] as const) for (const width of [1280, 360]) {
  test(`axe + no horizontal scroll, ${scheme} ${width}px`, async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "axe runs in Chromium only");
    const page = await browser.newPage({ baseURL: "http://localhost:4391", colorScheme: scheme, viewport: { width, height: 900 } });
    await page.addInitScript((s) => localStorage.setItem("theme", s), scheme);
    await page.goto("/signin/");
    await page.getByRole("button", { name: /Continue as Nadia/ }).click();
    await expect(page).toHaveURL(/\/app\/$/);
    for (const p of ["/", ...PAGES.map((x) => `/app/${x ? x + (x.includes("?") ? "" : "/") : ""}`)]) {
      await page.goto(p);
      await page.waitForTimeout(500);
      await page.addScriptTag({ content: axe });
      const r = await page.evaluate(() => (window as unknown as { axe: { run: (d: Document, o: unknown) => Promise<R> } }).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] }));
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`), p).toEqual([]);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      // Name the elements sticking out, so a failure on another machine's fonts is diagnosable.
      const culprits = over > 0 ? await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); if (r.right <= innerWidth + 1 || !r.width) return false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) return false; return true; }).slice(0, 8).map((e) => `${e.tagName} ${Math.round(e.getBoundingClientRect().right)} ${e.getAttribute("class")?.slice(0, 80)} "${e.textContent?.slice(0, 40)}"`).join("\n")) : "";
      expect(over, `${p} horizontal overflow\n${culprits}`).toBeLessThanOrEqual(0);
    }
    await page.close();
  });
}
