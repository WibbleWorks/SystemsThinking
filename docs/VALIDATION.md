# Systems Thinking & Design — Verification Evidence

**Date:** 2026-12-28  
**Command:** `npm run check:final`  
**Result:** **PASS — 210 Node tests, 30 lesson Chromium flows, security, focus, offline/direct-file, and 10 axe states with 0 violations; human release gates remain open.**

## Automated evidence

| Gate | Evidence | Result |
|---|---|---|
| Strict validation | `Valid final course: 30 lessons, 272 questions.` | Pass |
| Course-data drift | `course-data.js is up to date: 30 lessons, 272 questions.` | Pass |
| Browser bundle drift | `course-bundle.js is up to date.` | Pass |
| Node tests | `tests 210`, `pass 210`, `fail 0` | Pass |
| Security smoke | Locked navigation, sanitisation, tamper rejection, note safety, offline reload, coursework record print | Pass |
| Browser smoke | 30 lessons, 30 labs, 30 quizzes, review/retake loops, nano/proposal/capstone flows | Pass |
| Focus smoke | Mobile drawer and ordering keyboard focus | Pass |
| Accessibility smoke | 10 desktop/mobile/dialog/theme states, 0 axe violations | Pass |

Additional smoke scripts included in `npm run check:final`: mobile accessibility, capstone guidance UI, capstone UI, offline update, recording/quota atomicity, recovery read-only import failure, targeted formative quiz.

## Content and assessment checks

- 30 lessons in five levels of six; exact approved IDs, titles, prerequisites, minutes, lab types, question counts, and 1,430 total minutes.
- 272 questions with stable IDs; every bank meets recall/application/analysis/failure/artifact-or-numeric minima, type contracts, plausible option checks, and explanation requirements.
- Numeric spot checks: stock `100 + (12 - 10) × 10 = 120`; option net `0.5 × 50 + 0.5 × 10 - 40 = -10`; contribution `100 - 55 - 20 - 10 = 15`; simulation `50 + 12 - 10 = 52`.
- Labs: all 30 lab types are formative observable-artifact checks with a passing path, fail closed on defaults/blanks/placeholders/repeated filler, and redact expected answers/calculations/formulas/feedback from learner alternatives (including value-based regressions for ST-PHD-26 sensitivity, ST-401-22 net-time formula, and ST-401-24 option costs). Lab feedback is not persisted or required for completion/coursework record. The capstone lab requires explicit C1–C6 scores, D1–D12 artifact references, and required revisions; it never auto-passes.
- Capstone: 12 dossier dimensions, six 0–4 criteria with full criterion-level 0–4 descriptors, 18/24 pass rule, no-zero rule, C6 risk minimum 2, critical revision rule, no auto-pass.
- Nano-projects: five specs with anchor lessons, artifact fields, checklists, business/technical evidence options, and `ST-NANO` milestone requirement for ST-PHD-29; NP4 (`401`) evidence gates ST-PHD-25.
- Diagnostic: four ungraded areas with option-specific support for every option.
- Sources: S1–S22 register; every lesson citation resolves; lesson currency matrix covers all 30 lessons and keeps human/current-source review OPEN; current vendor pricing/limit/API/market claims excluded.

## Browser, offline, and security checks

- Central guarded navigation rejects direct hash/search/pagination locked bypasses.
- Quiz scoring covers multiple-choice, exact-set multi-select, ordering, numeric tolerance, objective-only five-question scored sampling at 80% boundaries, separate unscored formative constructed responses, pass boundary, review queue, and retakes. Targeted/review ordering options are shuffled; proposal-review defaults update at submission time so normal Lesson 29 → capstone flow does not fail chronology; capstone persisted evidence rehydrates after reload.
- Progress validation covers dates/chronology, raw totals, concept reconciliation when supplied, prerequisite closure (including NP1 gate for ST-201-07 and NP4 gate/chronology for ST-PHD-25), nano artifacts, proposal review and ST-PHD-30 attempt chronology, capstone local evidence, export/import, future dates, invalid storage backup, and read-only recovery.
- Every controller persistence path revalidates candidate state before writing; failed quota/evidence/import saves restore state and never report success. A storage-event listener and stale-write conflict check prevent old tabs from overwriting newer progress; read-only recovery offers download-original and confirmed reset controls.
- Service worker: versioned precache `systems-thinking-v1`; 22 local assets; online revalidation; shell-route-only HTML fallback; HTTP error/204/206/non-navigation-shell poisoning protections (including non-navigation HTML); uncached non-shell navigation fails instead of returning HTML.
- Classic IIFE `course-bundle.js` renders direct `file://` lessons/labs/quizzes without module CORS errors.

## Environment and limits

- Platform: macOS (darwin), Node v26.15.1 for local checks; project engine `>=22.12.0`; CI workflow `.github/workflows/course.yml` configured for clean checkout validation/drift/final gate.
- Automated tests and AI-assisted review do not prove pedagogical quality, learner usability, factual currency of future market claims, legal/regulatory compliance, manual assistive-technology usability, or independent capstone calibration.
- No live vendor API or web integration is used. No real personal, confidential, or regulated data is required.

## Human release gates (not claimed)

See `docs/RELEASE_GATE.md`. Open: mixed business/technical learner piloting, Wardley/dynamics expert review, negative-outcome effectiveness review, economic/evolution review, independent double-scored capstone calibration, qualified legal/regulatory/privacy/sector-safety and human security review, manual accessibility review, exact bibliographic/current-source/currency review, and human technical/release approval. No legal/regulatory certification is claimed.
