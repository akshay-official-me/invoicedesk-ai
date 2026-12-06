# invoicedesk-ai PROGRESS
Wave 2 (2 Dec 2026 build): rebuilt as a multi-page product on the supportpilot kit. Landing, demo sign-in (5 roles), onboarding, 12 app pages, queue with bulk actions, role/limit enforcement, analytics, exports, audit, team, integrations, billing, settings, palette.
Gates: lint clean, 39 unit, build 17 routes, 8 e2e + 4 axe sweeps (all pages, light/dark, 1280/360, no h-scroll) all pass.
Research: research/COMPETITORS.md (unverified items marked).
Decisions: checks are code, model only extracts; demo extractor is a labelled heuristic; PO match 2-way; FX and CSV layouts are samples.
Known: BYOK mock-tested only; no PDF/OCR; Firefox/WebKit/Lighthouse not run; roles enforced in UI only.
Next: push, deploy to Pages project invoicedesk-ai (https://invoicedesk-ai.pages.dev), live click-through, QA PASS in QA.md (old PASS was for v1 9f6f0f6).
2 Dec: added Auditor demo sign-in, README env note, fixed sign-in-after-sign-out bounce (fd4f8d4); 14 e2e pass; deployed, fix verified live. Independent QA re-check of this fix not done.
5 Dec: ledger redesign (ink rail/tab bar, due-date desk, ledger table, typeset invoice with linked highlights + stamp, new landing). lint, tsc, 39 unit, 14 e2e (incl. axe) pass.
6 Dec: Design QA (7.2) fixes: typeset highlighted line items, stacked phone layouts (lines, comparison, desk list), removed internal notes, sample date shown, day book order. lint, tsc, 39 unit, 14 e2e pass.
- 6 Dec: Design QA 7.8 FAIL on 8093019. Next: Analytics range for top figures, source sheet stripes, clipped/raw dates, legend, money formats, $0 bar (see ../_qa/DESIGN-REVIEW-redesign.md).
