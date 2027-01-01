# Build and Authoring Scripts

The authoring pipeline is three Node ESM scripts under `scripts/` plus npm script aliases in `package.json`.

## `scripts/validate-course.mjs`

Exports `APPROVED_LESSONS` (id, level, number, title, minutes, prerequisites, lab type, question count) and enforces lesson/question schema rules. Default validation accepts level-local sparse partial authoring slices; `--final` requires exactly 30 lessons, 272 questions, 1,430 minutes, approved IDs/titles/prerequisites/lab types/question counts, six lessons per level, and per-bank cognitive mix. Run with `npm run validate` or `npm run validate:final`.

## `scripts/build-course-data.mjs`

Defines level definitions (101/201/301/401/PhD, names, pass marks 60/70/75/80/80, start numbers), validates manifest identity/order/paths/duplicates, expands manifest paths in order, and writes deterministic `course-data.js` assigning `globalThis.SYSTEMS_COURSE` (levels, lessons, question banks, labs, optional capstone/nano/diagnostic). Generated header warns not to edit. `--check` compares fresh output against the committed file and fails on drift without writing.

## `scripts/build-browser-bundle.mjs`

Bundles `browser-entry.js` with esbuild into the minified classic IIFE `course-bundle.js` (`platform: browser`, `target: es2020`) so direct `file://` use works without module CORS restrictions. `COURSE_BUNDLE_OUTFILE` allows isolated test output; `--check` verifies drift only.

## Workflow

Author by editing `lessons/*.json`, `lessons/manifest.json`, `capstone.json`, `nano-projects.json`, or `diagnostic.json`; never edit generated bundles. Then run `npm run validate:final`, `npm run build`, `npm run build:check`, `npm test` (per `README.md`). See `docs/plans/authoring-guide.md` for the full lesson authoring contract. Related: [Content Model](../concepts/content-model.md), [Test Harness](test-harness.md), [Validation and Release Gates](../concepts/validation-release-gates.md).

Last updated: 2027-01-01 | Sources: scripts/validate-course.mjs, scripts/build-course-data.mjs, scripts/build-browser-bundle.mjs, package.json, README.md, docs/plans/authoring-guide.md
