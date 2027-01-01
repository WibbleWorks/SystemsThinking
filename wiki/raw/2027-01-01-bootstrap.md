# Raw Source Index — Bootstrap 2027-01-01

Repo: `SystemsThinking`
Source commit: `01f310cb38bb491984e6171c0136eefbc5f9b5e0`
Purpose: immutable record of files consulted when compiling the initial wiki.

## Files consulted

- `README.md` — course overview, level table, commands, offline/privacy notes, pathway relationship.
- `package.json` — scripts and dev dependencies.
- `docs/IMPLEMENTATION.md` — architecture, authoring/generated data, modules, navigation/evidence, assessment, cases/nano-projects, offline/accessibility.
- `docs/RELEASE_GATE.md` — decision, G1–G11 gate table, required human actions, release rule.
- `docs/VALIDATION.md` — 210-test gate evidence, content/assessment checks, browser/offline/security checks, limits.
- `docs/curriculum/systems-thinking-and-design-blueprint.md` — course contract, level model, lesson/assessment conventions.
- `docs/curriculum/assessment-framework.md` — shared assessment principles, bank design.
- `docs/curriculum/coverage-matrix.md` — requirement-to-lesson traceability.
- `docs/curriculum/shared-case-packs.md` — fictional case packs and evolution stages.
- `docs/curriculum/validation-report.md` — structural curriculum validation record.
- `docs/plans/2026-12-27-systems-thinking-course-design.md` — validated design and purpose.
- `docs/plans/authoring-guide.md` — lesson authoring contract, question/lab data contracts.
- `docs/sources/source-register.md` — S1–S22 foundational references and exclusions.
- `docs/sources/verification-2026-12.md` — arithmetic checks and open review gates.
- `docs/sources/lesson-currency-matrix.md` — per-lesson currency status.
- `lessons/manifest.json` — course metadata, five levels, pass marks, paths.
- `lessons/lesson.schema.json` — lesson JSON Schema fields, required keys, content/lab/question contracts.
- `lessons/*/*.json` — lesson IDs, titles, minutes, lab types, question counts, prerequisites.
- `capstone.json` — dossier requirements, rubric criteria/descriptors, pass rule.
- `nano-projects.json` — five nano-projects, anchors, artifact fields.
- `diagnostic.json` — ungraded diagnostic metadata.
- `scripts/validate-course.mjs` — validator and approved lesson table.
- `scripts/build-course-data.mjs` — deterministic data bundle builder.
- `scripts/build-browser-bundle.mjs` — esbuild IIFE runtime builder.
- `sw.js` — precache list, cache version, network-first/fallback logic.
- `js/labs.js`, `main.js`, `js/*` — module names and responsibilities.
- `.github/workflows/course.yml` — CI validation and gate steps.
- Git history (`git log`, HEAD `01f310c`) — repository state.

Last updated: 2027-01-01 | Sources: git commit 01f310cb38bb491984e6171c0136eefbc5f9b5e0
