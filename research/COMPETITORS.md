# InvoiceDesk AI - Competitor Research

Date: 2026-12-01. Sources: public pricing pages, public docs and review-site snippets only. No logins, no spend.
All text is paraphrased. "(unverified)" = not confirmed on a page I could read. "unv" in the matrix means the same.
Review quotes come from search-result snippets of G2/Capterra/Software Advice/TrustRadius, not from full review pages.

## 1) Summary table

| Name | Link | Pricing starting point (US$, as listed) | Positioning |
|---|---|---|---|
| Rossum | https://rossum.ai/pricing/ | Starter from $18,000/yr; higher tiers by quote; 1-yr minimum; 14-day trial | Enterprise document AI for AP/order docs, queues and automation |
| Nanonets | https://nanonets.com/pricing | Free start with $50 credit; then $100/mo per 100 credits; $0.02/$0.10/$0.30 per block run | Workflow-builder style IDP for ops teams, usage priced |
| Docsumo | https://www.docsumo.com/pricing | No price listed; 14-day trial (1,000 pages, 10 users); custom quotes by page volume | IDP for lending/insurance/finance docs, invoices included |
| Veryfi | https://www.veryfi.com/pricing/ | Free 100 docs/mo; Starter $500/mo credit (invoices $0.16 each); Growth custom | Developer-first OCR API for receipts, invoices, expenses |
| Dext | https://dext.com/us/pricing/prepare | $25.21/mo billed annually (250 docs, 5 users); about $31.50/mo monthly per G2 | Bookkeeper/SMB receipt and bill capture feeding accounting software |
| BILL (AP) | https://www.bill.com/pricing | Essentials $49, Team $65, Corporate $89 per user/mo; Enterprise custom | Full AP suite: intake, approvals, payments, ERP sync |

## 2) Per-competitor notes

### Rossum
- Intake by email, API or upload; AI extraction; exceptions go to a human validation screen (pricing page).
- Docs describe per-field confidence scores (0 to 1) with a default auto-pass threshold of 0.975 for header fields, plus ticks on the validation screen.
- A docs page on "interactive bounding boxes" exists, so a split view with on-document highlighting is likely (page body not read; unverified detail).
- Business tier adds duplicate detection, master-data matching, custom workflows, webhooks and workflow reporting.
- Enterprise adds SSO, sandbox, branding; Ultimate adds multi-document transactions and an embeddable UI.
- Integrations: API, SFTP, certified SAP and Coupa; Workday and Oracle listed at Business.
- Onboarding: 14-day trial; sales-led for higher tiers. Approval chains and GL coding suggestions: not seen on the pricing page (unverified).
- Reviews: G2 about 4.5/5 (127). Praised: ease of use, extraction. Complained: some OCR corrections, API learning curve, price rises (Software Advice snippet).

### Nanonets
- Builds workflows from "blocks" (extract, validate, route, export) billed per run.
- Free tier up to 3 users; Growth adds ERP and database integrations, custom Python blocks, reporting.
- Enterprise adds RBAC, SSO/SCIM, audit logs with SIEM export, on-prem or private cloud, white-label UI.
- Review screen and approval features: pricing page is silent (unverified). G2 compare pages show "not enough data" for approvals.
- Integrations: email, cloud storage, ERPs (Growth); Salesforce, SAP, Oracle (Enterprise).
- Reviews: G2 about 4.8/5 (96). Praised: support, ease of use. Complained: cost for small firms, heavy initial setup, occasional OCR slips.

### Docsumo
- Extracts fields and tables with pre-trained models; "AI reviewer" is included even on the trial plan.
- Business adds classification and splitting, permission controls, test environment and audit logging.
- Enterprise adds workflow automation, case management, cross-document validation, real-time analytics, master-data lookup.
- API and webhooks on all plans; pre-built integrations (which ones: unverified).
- Pricing is quote-only by page volume; setup fees separate.
- Reviews: G2 about 4.7/5 (67). Praised: support, automation. Complained: setup takes time. Invoice review screen feedback: not verified.

### Veryfi
- API-first; free tier 100 docs/mo; invoices $0.16 per doc on Starter (up to 15 pages per doc).
- Growth adds fraud detection, classification, PDF splitter, custom models, SSO, on-prem.
- Free "Lens" camera capture for iOS, Android and web; add-ons include browser extension, WhatsApp bot, workflows.
- Review UI or approvals: not described on the pricing page (unverified).
- Integrations: SDKs on GitHub; QuickBooks mentioned by reviewers (page list unverified).
- Reviews: Capterra about 4.8 (190), G2 about 4.6 (58). Praised: OCR accuracy, ease of use, support. Complained: price, slightly busy UI (single reviews).

### Dext
- Capture by mobile photo, email forward or upload; extracts supplier, dates, totals, tax.
- Plans sized by users and monthly documents; practice plans priced per client.
- Reviewers mention supplier rules for bulk review and posting, and Xero/QuickBooks publishing.
- Approvals, PO matching, audit trail: not confirmed on pages read (unverified).
- Onboarding: 14-day trial, self-serve.
- Reviews: Capterra about 4.3. Praised: time saved on entry, mobile capture, integrations. Complained: price, tax and category mapping, limited reporting, some slow processing.

### BILL (Accounts Payable)
- Intake, approval policies, payment, and sync in one product; priced per user per month.
- Essentials uses manual CSV import/export to QuickBooks/Xero; Team and Corporate add two-way sync.
- 2-way match on Corporate; 2-way and 3-way with PO sync on Enterprise. Corporate offers cheaper approver-only seats.
- Duplicate detection: not on the pricing page; a G2 page says it compares invoice numbers and amounts.
- Mobile app listed. ERPs such as NetSuite and Sage Intacct at Enterprise.
- Reviews: G2 about 4.4/5 (1,809). Praised: easy approvals (G2 feature score 92%). Complained: vendor setup, duplicate handling, navigation (Software Advice summary).

## 3) Feature matrix

Legend: Yes / Part (partial or tier-gated) / No / unv (unverified). "Planned" = InvoiceDesk v2 target in browser demo.

| Feature | Rossum | Nanonets | Docsumo | Veryfi | Dext | BILL | InvoiceDesk v2 (planned) |
|---|---|---|---|---|---|---|---|
| Split-view review with field highlighting | Yes | unv | unv | unv | unv | unv | Yes |
| Per-field confidence | Yes | unv | unv | unv | unv | unv | Yes |
| Line-item table editing | unv | unv | Part (table extraction; editing unv) | unv | unv | unv | Yes |
| Duplicate detection | Part (Business tier) | unv | unv | Part (fraud detection, Growth) | unv | Part (per G2 page) | Yes |
| 3-way PO match | unv | unv | Part (cross-doc validation, Ent.) | unv | No (unv) | Part (Enterprise) | Yes (mock PO/receipt data) |
| Approval workflows / rules | unv | unv | unv | unv | unv | Yes | Yes |
| Vendor management | Part (master-data match) | unv | Part (master-data lookup, Ent.) | unv | Part (supplier rules, per reviews) | Yes (per reviews) | Part (vendor list, local) |
| GL / category coding suggestions | unv | unv | unv | unv | Part (category mapping, per reviews) | unv | Part (rule-based) |
| Bulk actions | unv | unv | unv | unv | Yes (bulk review per reviewer) | unv | Yes |
| Search / filters | Part (12-month archive search) | unv | unv | unv | unv | unv | Yes |
| Exports / ERP sync | Part (API, SFTP, SAP, Coupa) | Part (ERP at Growth) | Part (pre-built, list unv) | Part (SDKs; QuickBooks per reviews) | Yes (Xero, QuickBooks per reviews) | Yes (QB, Xero, more at Ent.) | Part (CSV only, no live sync) |
| Audit trail | unv | Part (audit logs, Enterprise) | Part (audit logging, Business) | unv | unv | unv | Yes |
| API / webhooks | Yes | Yes (API; webhooks unv) | Yes | Yes (API; webhooks unv) | unv | unv | No (demo has none) |
| Team roles | Part (unlimited users; roles unv) | Part (RBAC at Ent.) | Part (permission controls) | unv | Part (users per plan) | Yes (approver seats) | Part (simulated roles) |
| Analytics | Part (workflow reporting) | Part (AI reporting, Growth) | Part (real-time, Ent.) | unv | Part (limited per reviewers) | unv | Part (local dashboard) |
| Mobile | unv | unv | unv | Yes (Lens) | Yes (photo capture) | Yes (app listed) | Part (responsive web only) |

## 4) Adopt list (ranked by impact for a browser-only demo)

1. Split-view review with box highlighting - click a field, see the spot on the invoice. Core of every review tool.
2. Per-field confidence with a threshold - low-confidence fields flagged; an adjustable auto-pass level (idea from Rossum docs).
3. Validation panel listing every rule that fired - pass/fail with reason and the values compared.
4. Editable line-item table - live recalculation of subtotal, tax and total, with mismatch warnings.
5. Duplicate detection - vendor + invoice no. + amount + date proximity, with a side-by-side compare.
6. Rule-based approval routing - thresholds by amount, vendor or category; approve/reject/send back with comments.
7. 3-way PO match - invoice vs PO vs receipt, with tolerance setting, on sample data (BILL gates this at Enterprise).
8. Review queue with filters, search and bulk approve - status tabs, exception-first sorting.
9. Export to QuickBooks/Xero-style CSV - column mapping preview before download (BILL offers CSV on its lowest tier).
10. Audit log - who changed which field, old/new value, rule results, timestamp; downloadable.
11. Vendor list with default GL/category rules - rule-based coding suggestion, learned from approved invoices in local storage.
12. Simple analytics - exception rate, auto-pass rate, time-to-approve, top rules triggered.

## 5) Our edge (honest and defensible)

1. Deterministic checks are plain code, not the model. Totals math, tax ID format, duplicates and PO match give the same result every run, and each can be tested. The extraction step is the only AI part, and it is labelled as such.
2. Every rule that fired is shown, with inputs and outcome. We did not find this described on the pricing pages we read, though the vendors' review screens may do more than we could verify.
3. Free, no-signup demo mode with sample invoices, and a visible audit log of each edit and decision. Rossum, Docsumo and BILL are quote- or seat-priced; Rossum starts at $18,000/yr. Sandbox access there is gated to higher tiers (Rossum Enterprise) or needs a trial.

## 6) Fair limits (what a demo cannot match)

- No real OCR/extraction accuracy claims at scale; the demo uses sample or pre-extracted data. Competitors have trained models and volume.
- No live ERP sync (QuickBooks Online, Xero, NetSuite, SAP, Coupa); CSV export only.
- No payments, vendor onboarding, or bank integration (BILL's core).
- No real multi-user roles, SSO, SOC 2, data residency or on-prem options.
- No email-inbox intake, mobile camera capture, or API/webhooks.
- No learning from corrections across customers; any "learning" is local to one browser.
- No support, SLAs or compliance track record. Competitor ratings (G2 4.4 to 4.8) reflect real users; we have none yet.
- Pricing and feature tiers above were read on 2026-12-01 and can change; Dext's monthly price differs across sources.

## Sources
Pricing: rossum.ai/pricing, nanonets.com/pricing, docsumo.com/pricing, veryfi.com/pricing, dext.com/us/pricing/prepare-direct (via search), bill.com/pricing.
Docs: knowledge-base.rossum.ai (validation screen, confidence thresholds, interactive bounding boxes - search results only).
Reviews (snippets): g2.com/products/rossum, g2.com/products/nanonets, g2.com/products/docsumo-docsumo, g2.com/products/veryfi, capterra.com/p/160189/Dext, g2.com/products/bill-ap-ar, softwareadvice.com.
