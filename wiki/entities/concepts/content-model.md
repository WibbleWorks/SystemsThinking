# Content Model

Lesson JSON plus three root JSON specifications are the authoring source of truth; browser bundles are generated products.

## Source files

- **`lessons/manifest.json`** — ordering authority: course title/version, storage key `systemsThinkingCourseProgress`, and five levels (`101`, `201`, `301`, `401`, `PhD`) with name, pass mark, and six relative lesson paths.
- **`lessons/lesson.schema.json`** — JSON Schema for lesson/question documents. See [Lesson Structure](lesson-structure.md).
- **`lessons/{101,201,301,401,phd}/*.json`** — 30 authored lessons (`ST-101-01` … `ST-PHD-30`).
- **`capstone.json`** — independent **System Strategy and Design Dossier**: 12 dossier dimensions D1–D12, six 0–4 criteria C1–C6 (C6 risk), pass rule 18/24, no-zero, C6 ≥ 2, critical-revision rule, defence checklist, artifact options, case safety minimums; `assessmentMode: independent-human-review-required`, `autoPassAllowed: false`.
- **`nano-projects.json`** — five nano-projects NP1–NP5 anchored to ST-101-06, ST-201-12, ST-301-18, ST-401-24, ST-PHD-28; each defines artifact fields, checklist, failure signatures, extension, evidence options.
- **`diagnostic.json`** — ungraded non-locking starting diagnostic with four areas and option-specific support.

## Generated artifacts

- **`course-data.js`** — deterministic bundle from `scripts/build-course-data.mjs`, assigning `globalThis.SYSTEMS_COURSE` with levels, lessons, banks, labs, and optional capstone/nano/diagnostic.
- **`course-bundle.js`** — minified classic IIFE runtime built from `browser-entry.js` with esbuild so `file://` works without native-module CORS errors.

## Validation modes

`scripts/validate-course.mjs` supports level-local sparse partial authoring by default and strict `--final` totals: 30 lessons, 272 questions, 1,430 minutes, approved IDs/titles/prerequisites/lab types/question counts, six per level, and cognitive mix per bank. Builders support `--check` drift detection. Additional docs include `docs/plans/authoring-guide.md`, `docs/curriculum/`, and `docs/sources/`. See [Build and Authoring Scripts](../tools/build-scripts.md) and [Progress and Evidence](progress-evidence.md).

Last updated: 2027-01-01 | Sources: lessons/manifest.json, lessons/lesson.schema.json, capstone.json, nano-projects.json, diagnostic.json, docs/IMPLEMENTATION.md, docs/plans/authoring-guide.md
