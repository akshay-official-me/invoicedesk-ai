# QA — invoicedesk-ai v2 (multi-page rebuild) — **PASS**
Reviewer: QA Engineer 2 · 2026-12-01 · commit `084aa8e` · live https://invoicedesk-ai.pages.dev · spec: PRODUCT-UPGRADE.md min bar + DESIGN-BAR.md. Replaces the v1 verdict (v1 history at the bottom).

## Evidence
| Check | Result |
|---|---|
| Clean clone: lint / unit / build / audit | 0 errors, 39/39, 17 static routes OK, `npm audit` 0 vulns |
| e2e (clean clone, local) | 12/12 incl. axe + no horizontal scroll, light/dark × 1280/360px, all pages |
| Live pages | all 12 `/app` routes + `/signin` + landing: 200, h1 renders, 0 console errors, 0 third-party requests |
| Headers (live) | CSP (default-src self, object none, frame-ancestors none, form-action none), nosniff, X-Frame DENY, referrer-policy |
| Secrets / XSS | no key patterns in repo; `<img onerror>` as vendor from upload renders as text, 0 alerts |
| Roles | sign-in offers Controller (Nadia), AP clerk (Owen), Read-only (Ravi); Auditor (Tobias) via Settings → Viewing as (works: approve hidden, export enabled) |
| Clerk US$2,000 limit | Owen on INV-033 (over limit): Approve disabled + "over your $2,000 approval limit… Hand to Nadia"; INV-030 under limit: enabled; Controller can approve INV-033 |
| Read-only | decision card replaced by "read-only" notice; Team/Rules/Integrations controls disabled |
| Flagged-note rule | Approve with no note → "This invoice has flags. Write a short note (5+ characters)"; 2-char note still blocked |
| Unreadable invoice | Approve disabled (also for pasted gibberish → new unreadable invoice) |
| Queue | search (empty state + reset), sort (4 options), vendor filter (13 → 1), 7 view tabs with counts, bulk select + assign, reject persists after reload |
| Exports | Plain CSV 12 rows, QuickBooks-style and Xero-style (line-item rows, Xero `*` headers) all download; CSV formula escaping verified in v1 and code unchanged |
| Upload | sample → extract → opens new invoice tagged "Heuristic extractor (demo, no LLM)"; `.pdf` rejected with "Only .txt and .csv" message |
| Palette | Ctrl/⌘+K opens, focus in input, "audit" → Audit log, "INV-030" → that invoice, Esc closes; header button too |
| Keyboard | skip link first Tab stop; `/` focuses search; `j` moves between invoices; shortcuts a/x shown on buttons |
| Light/dark | toggle works, axe clean both |
| 360px | no overflow on any of 12 app pages; invoice detail screenshot clean |
| Simulated parts labelled | heuristic extractor, simulated stream/agent steps, sample FX (invoice detail, exports, analytics), "2-way… not 3-way" PO match, generic/not-certified QuickBooks/Xero layouts, demo-only share link toast + banner, billing "invented prices / nothing charged", integrations "simulated" |

## Minor, non-blocking
1. Sign-in lists 3 accounts; the Auditor role is reachable only via Settings → Viewing as. Consider a 4th card for discoverability.
2. `/app/queue/` does not exist (the queue is `/app/invoices/`); if any doc/link says "queue", fix the wording.
3. `NODE_ENV=production` shells skip devDependencies on `npm ci` (use `--include=dev`).
4. Palette opened right after a page load may not take typed text for ~1 s (hydration); not reproducible once settled.

## Not verified
Firefox/WebKit, Lighthouse, real BYOK (mocked only), true PDF output of Print, screen-reader beyond axe, server-side role enforcement (none exists; UI-only, disclosed).

---
# Earlier history (v1, superseded)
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
| Gates | lint clean, 26 unit pass, `npm audit --omit=dev` 0, no key patterns in git, live e2e 8/8 (chromium only), axe 0 violations light/dark × 1280/360 |
| 360px / 44px | scrollWidth = viewport in all 4 theme/size combos; tab heights ≥44 (e2e) |

## Design review: no generic AI look: **PASS**
Screenshots: `docs/design-review/` (view1 home, view2 flagged invoice review, view3 export; 1280/360 × light/dark).
- Identity: ledger/accounting feel — ink-teal palette on cool paper, designed dark theme, serif headings + mono data fields, ruled-ledger hero with a custom SVG invoice→fields illustration.
- Content: believable (Northgate Freight NF-5521, real-looking tax IDs/POs, specific error text "difference 40.00"); no lorem, no emoji icons.
- Layout: consistent grid and spacing; status chips and ERROR labels are text, not colour alone.
- Nits: at 1280 the onboarding card + AI-mode panel push the invoice below the fold; header title "InvoiceDesk AI" wraps to two lines at 360.

## Findings / fixes
1. Low — README should state that live (BYOK) mode is only mock-tested, if it does not already.
2. Low — at 360 the logo text wraps; shorten or reduce size.
3. Low — consider moving the "AI mode" panel below the first invoice view on desktop so the product is above the fold.

## Not verified
Real BYOK extraction against OpenAI/Anthropic/Gemini; importing the CSV into real QuickBooks/Excel (formula safety checked by file content only); PDF/image invoices (text/CSV only); Safari/WebKit; Lighthouse; reduced-motion.
