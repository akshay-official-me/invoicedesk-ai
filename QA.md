# QA — invoicedesk-ai (commit 9f6f0f6, live https://invoicedesk-ai.pages.dev) — QA Engineer 2, 1 Dec 2026

**Verdict: PASS** (functional/security PASS; Design review PASS). 3 non-blocking fixes below.

## Functional / security (live, real Chromium)
| Check | Result |
|---|---|
| Extraction | D-01 opens in 63 ms: vendor, tax ID, number, dates, PO, currency, line items filled; tagged "extracted by rule-based heuristic · not an LLM" |
| Checks | D-02 total mismatch (1180+0 vs 1220, diff 40) = ERROR; D-03 "already booked" (duplicate); D-04 missing tax ID; D-05 PO-7781 mismatch; D-07 unreadable scan → "Needs a human"; editing a field revalidates (e2e live) |
| Approval note | Flagged invoice: Approve with no note → "This invoice has flags. Write a short note (5+ characters)…"; with note → "approved with flags" |
| CSV export | QuickBooks-style layout (labelled "generic, not certified"), CRLF, one row per line item; download `invoicedesk-export.csv` |
| CSV injection | Pasted vendor `=HYPERLINK(…)` and description `@SUM(1)` exported as `'=HYPERLINK(…)` and `'@SUM(1)` in both preview and downloaded file; `=`/`+`/`-`/`@`/tab/CR guarded (`export.ts:4-7`). Numbers are not prefixed (negatives stay valid) |
| Audit log | Correct and ordered: extracted (demo heuristic) → approved (human, with reviewer note) → exported CSV; survives reload |
| Hours saved | "EXAMPLE, not a measurement"; non-numeric input shows error |
| Demo labelling | "SAMPLE DATA · Hartwell & Pryce LLP", fictional client Oakmoor Dental Group, "not an LLM" on every extraction |
| BYOK | Key typed then reload: not in localStorage/sessionStorage; missing key shows clear error |
| XSS | `<img onerror>` in pasted vendor renders as text in the field, no img element (e2e live) |
| CSP | Present on live in 2 curls (200): default-src 'self', object-src none, frame-ancestors none, form-action none, plus nosniff/XFO |
| Network | no third-party requests in demo mode, 0 console errors |
| Gates | lint clean, 26 unit pass, `npm audit --omit=dev` 0, no key patterns in git, live e2e 8/8 (chromium; Firefox also run, all passed), axe 0 violations light/dark × 1280/360 |
| 360px / 44px | scrollWidth = viewport in all 4 theme/size combos; tab heights ≥44 (e2e) |

## Design review: no generic AI look: **PASS**
Screenshots: `docs/design-review/` (view1 home, view2 flagged invoice review, view3 export; 1280/360 × light/dark).
- Identity: ledger/accounting feel — ink-teal palette on cool paper, designed dark theme, serif headings + mono data fields, ruled-ledger hero with a custom SVG invoice→fields illustration.
- Content: believable (Northgate Freight NF-5521, real-looking tax IDs/POs, specific error text "difference 40.00"); no lorem, no emoji icons.
- Layout: consistent grid and spacing; status chips and ERROR labels are text, not colour alone.
- Nits: at 1280 the onboarding card + AI-mode panel push the invoice below the fold; header title "InvoiceDesk AI" wraps to two lines at 360.

## Findings / fixes
1. Low — `PROGRESS.md`/README: confirm both state that Live mode is mock-tested only (see Not verified).
2. Low — at 360 the logo text wraps; shorten or reduce size.
3. Low — consider moving the "AI mode" panel below the first invoice view on desktop so the product is above the fold.

## Not verified
Real BYOK extraction against OpenAI/Anthropic/Gemini; importing the CSV into real QuickBooks/Excel (formula safety checked by file content only); PDF/image invoices (text/CSV only); Safari/WebKit; Lighthouse; reduced-motion.
