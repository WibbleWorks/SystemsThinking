# Validation and Release Gates

The repo distinguishes automated technical evidence from open human gates.

## Automated evidence

- **Strict validation:** `node scripts/validate-course.mjs --final` requires 30 lessons, 272 questions, 1,430 minutes, exact IDs/titles/outcomes/prerequisites/minutes/lab types/question counts, six lessons per level, outcomeAssessment trace, and evidenceOptions/content contract.
- **Drift checks:** `build-course-data.mjs --check` and `build-browser-bundle.mjs --check` fail on stale generated files without rewriting.
- **Tests:** `docs/VALIDATION.md` records **210 Node tests**, 30 lesson Chromium flows, security, focus, offline/direct-file, and 10 axe states with 0 violations via `npm run check:final`.
- **Additional smokes:** mobile accessibility, capstone guidance/UI, offline update, recording/quota atomicity, recovery read-only import, and targeted formative quiz.
- **CI:** `.github/workflows/course.yml` runs validate, both drift checks, and `check:final` on push/PR with Chromium installed.

## Release gate (`docs/RELEASE_GATE.md`)

Decision (2026-12-28): **automated technical gate PASS — human implementation-review and release gates remain OPEN**. Tables G1–G11 mark coverage: G1–G3 automated checks pass with human review open; G4 case equivalence pilot open; G5 Wardley/dynamics expert review open; G6 negative-outcome qualified review open; G7 economic/evolution expert review open; G8 capstone calibration open; G9 source/currency open; G10 accessibility manual review open; G11 technical implementation pass, human release open. Required human actions include mixed learner pilot, expert reviews, double-scored capstone calibration, legal/security/privacy review, manual accessibility review, exact bibliographic/current-source verification, and human release approval.

⚠️ CONFLICT: `docs/plans/2026-12-27-systems-thinking-course-design.md` says “No application code exists yet” and describes a “future interactive implementation”, while the repo contains the implemented runtime, tests, and passing validation. Treat that plan line as stale; logged in `wiki/contradiction_log.md`.

See [Test Harness](../tools/test-harness.md), [Build and Authoring Scripts](../tools/build-scripts.md), and [PWA and Offline](pwa-offline.md).

Last updated: 2027-01-01 | Sources: docs/RELEASE_GATE.md, docs/VALIDATION.md, docs/IMPLEMENTATION.md, docs/plans/2026-12-27-systems-thinking-course-design.md, package.json, .github/workflows/course.yml
