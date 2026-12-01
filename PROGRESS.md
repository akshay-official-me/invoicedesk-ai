# invoicedesk-ai PROGRESS
Done (1 Dec 2026): v1 built locally, not pushed or deployed (Tech Lead pushes). Heuristic extractor, validation (totals, duplicates, tax ID, PO), edit + revalidate, approval with note rule, QuickBooks-style CSV, audit log, hours-saved EXAMPLE, BYOK extraction, own identity (ledger teal + brass, Source Serif 4 / IBM Plex).
Gates: lint, 26 unit, build, 8 e2e + 4 axe (light/dark x 1280/360, all tabs). Screenshots in docs/design-review/.
Decisions: checks are code, model only extracts; demo is a labelled heuristic; keys never persisted.
Known: BYOK only mock-tested; no PDF/OCR; Firefox/WebKit/Lighthouse not run;
Next: QA PASS, then push + deploy by Tech Lead; run the CSP check in README.
