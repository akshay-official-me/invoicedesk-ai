# InvoiceDesk AI

**Demo project** (portfolio, MIT). Invoice and document automation for accounting firms, shown with a **fictional** firm (Hartwell & Pryce LLP) and a fictional client (Oakmoor Dental Group). All invoices, vendors, tax IDs and POs are made up. No real clients, PII or results.

## What it does
- Reads sample invoices (text, CSV, or your own pasted/loaded file) into fields: vendor, tax ID, number, dates, PO, line items, subtotal, tax, total.
- Runs deterministic checks and flags problems **with reasons**: total or tax arithmetic, duplicate invoice numbers (ledger and batch), missing VAT/tax ID, PO vendor or amount mismatch, bad dates.
- Fields are editable and re-checked live. A human approves or rejects; approving a flagged invoice needs a written note.
- Approved invoices export to a **QuickBooks-style CSV** (one row per line). It is a layout demo, not a QuickBooks integration; accounts are a placeholder.
- Audit log (browser localStorage only). Hours-saved panel is an **example** with editable assumptions, not a measurement.
- Light/dark, 360px layout, axe 0 violations in tests.

## Two modes, stated honestly
| Mode | What runs | Cost |
|---|---|---|
| Demo (default) | A **rule-based heuristic parser** in your browser ("Label: value" text and CSV with an `invoice_number` header). It is not an LLM. Unreadable scans are routed to a human. | None |
| Bring your own key (**only mock-tested**, never run against a real provider) | Your OpenAI/Anthropic/Gemini key calls the provider directly from your browser to extract fields. The reply is validated and sanitised; checks stay in code. The key lives in memory only. | Billed by your provider |

Nothing is persisted but the audit log and decisions (localStorage). CSV cells starting with `= + - @` are neutralised against spreadsheet formula injection.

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
export NODE_ENV=development && npm i
npm run dev            # http://localhost:3000
npm run lint && npm test && npm run build && npm run e2e
```
Static export: the site is `out/`.

## Limits
- The heuristic reads only simple layouts; real invoices (PDF, images, odd layouts) need OCR and a model. No PDF/OCR support here.
- Live mode is only tested against mocked responses, not a real key. Models can misread amounts: the arithmetic checks and the human step exist for that reason.
- Single currency per invoice; no tax-rule engine; no real ledger or vendor master (a tiny fake ledger and PO list stand in).
- Firefox, WebKit and Lighthouse were not run.

## Post-deploy check
After every deploy, confirm the security headers are served (replace `<host>` with the deployed host):
```bash
curl -sI https://<host>/ | grep -iE "^HTTP|content-security-policy|x-frame-options|x-content-type-options"
```
Expect HTTP 200 and all three headers; retry once on a 5xx.

## License
MIT. Built by Akshay Kumar, available for freelance AI and full-stack work.
