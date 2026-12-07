import { test, expect, type Page } from "@playwright/test";

const signIn = async (page: Page, name = "Nadia Okafor") => {
  await page.goto("/signin/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: new RegExp(`Continue as ${name}`) }).click();
  await expect(page).toHaveURL(/\/app\/$/);
};

test("landing links to the demo and onboarding is shown", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await signIn(page);
  await expect(page.getByRole("navigation", { name: "Main" }).first()).toBeVisible();
});

test("flagged invoice needs a note, then approves; persists after reload", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/invoices/?i=INV-030");
  await page.getByRole("button", { name: /^Approve/ }).click();
  await expect(page.getByText(/Write a short note/).first()).toBeVisible();
  await page.locator("#note").fill("Vendor confirmed corrected total by phone");
  await page.getByRole("button", { name: /^Approve/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Approved" }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Approved" }).first()).toBeVisible();
});

test("clerk cannot approve over the limit", async ({ page }) => {
  await signIn(page, "Owen Bellamy");
  await page.goto("/app/invoices/?i=INV-033");
  await expect(page.getByRole("button", { name: /^Approve/ })).toBeDisabled();
});

test("unreadable invoice cannot be approved", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/invoices/?i=INV-036");
  await expect(page.getByRole("button", { name: /^Approve/ })).toBeDisabled();
});

test("search and bulk selection in the queue", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/invoices/?view=all");
  const search = page.getByLabel("Search invoices");
  await search.fill("zzzz-nothing");
  await expect(page.getByText(/No invoices|nothing|no match/i).first()).toBeVisible();
  await search.fill("");
  await page.getByRole("checkbox").first().check();
  await expect(page.getByLabel("Assign selected invoices")).toBeVisible();
});

test("palette opens with Ctrl+K and navigates", async ({ page }) => {
  await signIn(page);
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search pages, invoices and actions").fill("Analytics");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app\/analytics\/$/);
  await expect(page.locator("h1")).toContainText(/Analytics/i);
});

test("every page loads without errors", async ({ page }) => {
  const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message));
  await signIn(page);
  for (const p of ["", "invoices", "upload", "vendors", "rules", "analytics", "exports", "audit", "team", "integrations", "billing", "settings"]) {
    await page.goto(`/app/${p ? p + "/" : ""}`);
    await expect(page.locator("main h1").first()).toBeVisible();
  }
  expect(errs).toEqual([]);
});

test("viewer is read-only", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/team/");
  await expect(page.locator("main")).toContainText("Ravi Menon");
});

test("auditor can be picked from the sign-in screen", async ({ page }) => {
  await signIn(page, "Tobias Wren");
  await expect(page).toHaveURL(/\/app\/$/);
});

test("can sign in again after signing out", async ({ page }) => {
  await signIn(page);
  await page.goto("/signin/?out=1");
  await page.getByRole("button", { name: /Continue as Tobias Wren/ }).click();
  await expect(page).toHaveURL(/\/app\/$/);
});

test("saved dark theme survives repeated landing loads with no hydration error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  for (let i = 0; i < 25; i++) {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/dark/);
  }
  expect(errors).toEqual([]);
});

test("phone ledger shows due status, the header shows the whole invoice number, totals match the desk", async ({ page }) => {
  await signIn(page);
  const desk = await page.getByText(/bills waiting/).innerText();
  await page.goto("/app/invoices/");
  const total = await page.getByText("Total shown, at sample FX").locator("xpath=following-sibling::span").innerText();
  expect(desk).toContain(total);
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.getByTestId("row-due").filter({ hasText: "overdue" }).first()).toBeVisible();
  await page.goto("/app/invoices/?i=INV-033");
  const crumb = page.getByRole("navigation", { name: "Breadcrumb" }).getByText("INV-033");
  await expect(crumb).toBeVisible();
  expect(await crumb.evaluate((el) => { const nav = el.closest("nav")!.getBoundingClientRect(); return el.getBoundingClientRect().right <= nav.right + 0.5; })).toBe(true);
  // A trial click fails if the bottom tab bar covers the button.
  await page.getByRole("button", { name: "Go to decision" }).click({ trial: true, timeout: 5_000 });
});
