import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("/"); await page.evaluate(() => localStorage.clear()); await page.reload(); });
const open = (page: import("@playwright/test").Page, id: string) => page.getByRole("button", { name: new RegExp(`^${id} `) }).click();

test("value in 30s: clean invoice → approve → export CSV → audit", async ({ page }) => {
  await expect(page.locator("h1")).toContainText("read, checked and approved");
  await expect(page.getByText("Try it in 30 seconds")).toBeVisible();
  await open(page, "D-01");
  await expect(page.getByText("not an LLM").first()).toBeVisible();
  await expect(page.getByText("checks passed")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Decision recorded")).toBeVisible();
  await page.getByRole("tab", { name: "Export" }).click();
  await expect(page.getByLabel("CSV preview")).toContainText("BL-20391");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download CSV/ }).click();
  expect((await dl).suggestedFilename()).toBe("invoicedesk-export.csv");
  await page.reload();
  await page.getByRole("tab", { name: "Audit log" }).click();
  await expect(page.getByRole("cell", { name: "approved", exact: true })).toBeVisible();
});

test("flagged invoices show reasons and need a note to approve", async ({ page }) => {
  await open(page, "D-02");
  await expect(page.getByText("flagged", { exact: true })).toBeVisible();
  await expect(page.getByText(/total/i).first()).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("flags");
  await expect(page.getByText("Decision recorded")).toHaveCount(0);
  await page.getByLabel(/Reviewer note/).fill("Vendor confirmed corrected total by phone");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("approved with flags")).toBeVisible();
});

test("duplicate, missing tax ID, PO mismatch and unreadable scan are all caught", async ({ page }) => {
  await open(page, "D-03"); await expect(page.getByText(/already booked/i).first()).toBeVisible();
  await open(page, "D-04"); await expect(page.getByText(/tax ID/i).first()).toBeVisible();
  await open(page, "D-05"); await expect(page.getByText(/PO-7781/).first()).toBeVisible();
  await open(page, "D-07"); await expect(page.locator("main [role=alert]")).toContainText("Needs a human");
});

test("editing a field revalidates", async ({ page }) => {
  await open(page, "D-02");
  await expect(page.getByText("flagged", { exact: true })).toBeVisible();
  await page.getByLabel("Total", { exact: true }).fill("1180");
  await expect(page.getByText("checks passed")).toBeVisible();
});

test("custom invoice: validation and XSS-safe rendering", async ({ page }) => {
  await page.getByRole("button", { name: "Extract" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("Paste the invoice");
  await page.getByLabel(/Invoice text or CSV/).fill("<img src=x onerror=alert(1)> Ltd\nInvoice No: X-1\nInvoice Date: 2026-11-01\nTotal: 10");
  await page.getByRole("button", { name: "Extract" }).click();
  await expect(page.locator("main img")).toHaveCount(0);
  await expect(page.getByLabel("Vendor")).toHaveValue(/<img/);
});

test("hours saved is labelled as an example and validates input", async ({ page }) => {
  await page.getByRole("tab", { name: "Hours saved" }).click();
  await expect(page.getByText("EXAMPLE, not a measurement")).toBeVisible();
  await page.getByLabel("Invoices per month").fill("abc");
  await expect(page.locator("main [role=alert]")).toContainText("numbers only");
});

test("live mode without a key shows an error, key is not stored", async ({ page }) => {
  await page.getByText(/^AI mode:/).click();
  await page.getByRole("radio", { name: "Use my own key" }).click();
  await open(page, "D-01");
  await expect(page.getByRole("button", { name: "Extract with my model" })).toBeVisible();
  await page.getByRole("button", { name: "Extract with my model" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("API key");
  await page.getByLabel(/API key/i).fill("sk-test-not-real-123");
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain("sk-test");
});

test("360px: logo on one line, no horizontal overflow, 44px targets", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await page.getByText("InvoiceDesk AI", { exact: true }).first().boundingBox())!.height).toBeLessThan(30);
  await open(page, "D-06");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const b of await page.getByRole("tab").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("first invoice is above the fold at 1280x720", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, "D-01");
  const box = await page.getByRole("heading", { name: /Brightline/i }).first().boundingBox();
  expect(box!.y).toBeLessThan(720);
});
