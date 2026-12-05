# InvoiceDesk AI

**Source:** https://github.com/akshay-official-me/invoicedesk-ai

**Demo project** (portfolio, MIT). Invoice and document automation for accounting firms, shown with a **fictional** firm (Hartwell & Pryce LLP) and a fictional client (Oakmoor Dental Group). All invoices, vendors, tax IDs and POs are made up. No real clients, PII or results.

## What it does (v2, multi-page product)
- Landing page, one-click demo sign-in as one of 5 sample teammates (Controller, two AP clerks, Auditor, read-only client), guided onboarding checklist.
- Pages: Payables desk (due-date chart, review list), Invoice ledger and document review with source highlights (views, search, filters, sort, bulk approve/reject/assign, keyboard j/k/a/r), Upload, Vendors, Rules, Analytics (charts from the app's own data), Exports, Audit log, Team, Integrations and API keys, Billing (no payments), Settings, notifications, command palette (Ctrl/Cmd+K).
- Each invoice: field-to-source highlighting (the "citations"), rule-based confidence per field, checks run by code (arithmetic, duplicates, tax ID, PO match, low confidence), edit-and-recheck, notes, approver routing by amount, per-invoice history.
- Roles are enforced in the UI: clerks can approve only up to a limit (US$2,000 by default), flagged invoices need a note, unreadable ones cannot be approved, the read-only role cannot act.
- Exports: CSV, QuickBooks-style and Xero-style CSVs (generic layouts, **not** certified import templates), audit CSV, print/PDF, demo share link (works only in this browser). Formula-injection guard on every CSV.
- Seeded data (41 invoices, vendors, audit, notifications) persists in localStorage. Settings has Reset demo data.

## Two modes, stated honestly
| Mode | What runs | Cost |
|---|---|---|
| Demo (default) | A **rule-based heuristic extractor** in your browser (not an LLM). Streaming and step progress are simulated. Confidence is rule-based, not model-reported. | None |
| Bring your own key (**only mock-tested**, never run against a real provider) | Your key calls the provider directly from your browser to extract fields. Reply is validated; checks stay code. Keys are never persisted. | Your own |

Simulated: sign-in (no accounts), email/integration connections, notifications, share links, API keys (sample values), billing plans. Sample FX rates (GBP 1.27, EUR 1.08 to USD) are invented. PO matching is 2-way (invoice vs PO), not 3-way.

## Architecture
```mermaid
flowchart LR
  D[Invoice text / CSV] --> X[Extract: heuristic or your LLM]
  X --> V[Validate: code]
  V --> E[Editable fields + flags]
  E --> H{Human approval}
  H --> C[CSV export]
  H --> A[Audit log]
```

## Run it
```bash
export NODE_ENV=development && npm i --include=dev   # a NODE_ENV=production shell skips devDependencies
npm run dev            # http://localhost:3000
npm run lint && npm test && NODE_ENV=production npm run build && npm run e2e   # e2e serves out/ on :4391
```
Static export: the site is `out/`.

## Limits
- The heuristic reads only simple layouts; real invoices (PDF, images, odd layouts) need OCR and a model. No PDF/OCR support here.
- Live mode is only tested against mocked responses, not a real key. Models can misread amounts: the arithmetic checks and the human step exist for that reason.
- Sample FX only; no tax-rule engine; no real ledger, vendor master or bank/ERP connection.
- Roles and limits are enforced in the browser only; a real product would enforce them on a server.
- Firefox, WebKit and Lighthouse were not run.

## Post-deploy check
After every deploy, confirm the security headers are served (replace `<host>` with the deployed host):
```bash
curl -sI https://<host>/ | grep -iE "^HTTP|content-security-policy|x-frame-options|x-content-type-options"
```
Expect HTTP 200 and all three headers; retry once on a 5xx.

## License
MIT. Built by Akshay Kumar, available for freelance AI and full-stack work.

## Auto-deploy

Every push to `main` runs lint, tests, build and browser tests in [GitHub Actions](https://github.com/akshay-official-me/invoicedesk-ai/actions). If all pass, the build is deployed to https://invoicedesk-ai.pages.dev (Cloudflare Pages).
