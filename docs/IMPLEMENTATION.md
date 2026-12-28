# Systems Thinking & Design — Implementation Guide

## Architecture

The course is a static vanilla HTML/CSS/JavaScript application with no runtime framework, server, CDN, or account system. It is self-contained and has no technical dependency on Context Engineering.

### Authoring and generated data

- `lessons/manifest.json` is the ordering authority for five levels of six lessons.
- `lessons/lesson.schema.json` and `scripts/validate-course.mjs` define the lesson/question contract. Partial validation supports level-local sparse authoring; `--final` requires exactly 30 lessons, 272 questions, 1,430 minutes, approved IDs/titles/prerequisites/lab types/question counts, six lessons per level, and each bank's cognitive mix.
- Lesson JSON records outcomes, concepts, opening example, business/technical lenses, substantive content, why-focused worked example, guided/variation/transfer exercises, misconception/self-check, failure modes, business/technical evidence options, lab definition, assessment bank, sources, and case packs.
- `scripts/build-course-data.mjs` validates manifest identity/order and generates `course-data.js` with `globalThis.SYSTEMS_COURSE`.
- `browser-entry.js` is the single runtime entry; `scripts/build-browser-bundle.mjs` uses esbuild to generate classic IIFE `course-bundle.js` for direct `file://` use. `npm run build:check` compares committed output without writing.

### Runtime modules

| Module | Responsibility |
|---|---|
| `main.js` | DOM controller, search, notes, glossary, theme, case selection, diagnostic, import/export, coursework record dialog, extension registry |
| `js/course.js` | Flattening, search, duration formatting, HTML escaping, conservative allowlist rendering |
| `js/progress.js` | Durable attempt/completion evidence, selected case, proposal/nano artifact evidence, prerequisites, chronology, strict load/export/import validation |
| `js/evidence-dates.js` | Strict ISO calendar/timestamp validation and future-evidence rejection |
| `js/evidence-text.js` | Meaningful artifact text and repeated-character/placeholder rejection |
| `js/review.js` | Review schedule repetition/interval/due-date consistency, 1/3/7-day intervals, due-review selection |
| `js/navigation.js` | Hash parsing, adjacent lessons, central guarded navigator |
| `js/quiz.js` | Deterministic five-question objective sampling plus separate unscored formative constructed-response prompts, exact-set/order scoring, review/targeted mode, accessible forms |
| `js/labs.js` | 30 named formative artifact labs with data-driven decisions/calculations/artifact fields, protected-answer redaction, capstone studio evaluator, accessible renderer |
| `js/capstone-shared.js` | Authoritative six-criterion 0–4 rubric evaluation and capstone evidence validation |
| `js/capstone.js` | Self-audit and explicit local-review-evidence UI; never auto-passes |
| `js/study-tools.js` | Strict shared-normalizer coursework-record eligibility and local record rendering |
| `sw.js` | Versioned precache, old-cache cleanup, shell-route-only offline fallback |

## Navigation, completion, and evidence

`createNavigator.goTo` is the single lesson-opening path for startup, hash edits, sidebar/search, pagination, and review links. Unknown/locked lessons never render. The first lesson is open; every later lesson requires all prerequisites. Lesson ST-201-07 additionally requires recorded NP1 (`101`) nano-project/case-canvas evidence, and Lesson ST-PHD-25 requires recorded NP4 (`401`) evidence; these are declared in each lesson's `artifactPrerequisites` and checked for presence and chronology. Lesson ST-PHD-29 requires ST-PHD-28 plus the `ST-NANO` milestone recorded by NP5; Lesson ST-PHD-30 additionally requires an approved/revised Lesson 29 proposal review.

Only a passing objective quiz attempt completes an ordinary lesson. Five unique known objective questions are sampled; constructed-response prompts from PhD banks are presented separately as unscored formative self-assessment and never enter the scored sample or completion ratio. Raw earned/possible totals must reconcile to the sample and pass ratio (unrounded ratio, not rounded display score); concept scores reconcile when supplied. Constructed response feedback is formative, not an independent grade. Retaking an already-completed lesson appends history without moving the original completion timestamp or invalidating downstream chronology. Every controller persistence path revalidates the complete candidate with the strict loader before writing; quota/validation failures leave memory/storage unchanged and never report success. Failed evidence recordings and imports preserve read-only state and export eligibility. A storage-event listener plus stale-write conflict check reloads newer progress from another tab instead of overwriting it; read-only recovery offers download-original and confirmed reset controls.

The independent capstone (`ST-PHD-30`) is never completed locally; persisted capstone evidence rehydrates in the self-audit/review form after reload and the sidebar shows review-recorded state from stored evidence. The separate **Record local review evidence (unverified)** action requires all six criterion scores, all twelve dossier artifact references, defence artifact/duration (minimum 10 minutes), reviewer feedback, revision log, reviewer metadata, and explicit local attestation. It stores unverified local evidence only, with `independentVerification: external-required`. A local “Certificate of Coursework Completion” record is available for the 29 taught lessons plus valid local capstone evidence; it explicitly states independent capstone assessment remains external and unverified. Local attestations are declarations, not proof of reviewer identity or independence.

## Assessment and labs

- Level pass marks: 101 60%, 201 70%, 301 75%, 401 80%, PhD 80%; five questions sampled per attempt.
- Question banks contain 9 items (10 in ST-301-14 and ST-PHD-30), with at least two recall, three application, one analysis, one failure, and one artifact/numeric item; explanations and plausible distractors are required. Outcomes match the blueprint text and map to assessment questions through `outcomeAssessment`.
- Incorrect questions enter the review queue; correct reviews advance 1/3/7-day intervals. Targeted/missed-question review modes are explicitly formative, non-passing, and not recorded toward completion.
- Every lesson lab is a formative observable-artifact check: decisions (selects), optional numeric calculations, and substantive artifact fields with varied-text/placeholder rejection. Labs fail closed on defaults/blanks/repeated filler, and feedback is not persisted, exported, or required for lesson completion or the coursework record. Protected answer keys, expected options, calculation answers/formulas, and feedback are redacted from the learner data/text alternative; tests cover leaked-value regressions. The capstone-dossier lab requires explicit C1–C6 scores, D1–D12 artifact references, and required revisions before review-ready; it never auto-passes. Lesson-level progressive exercises, failure modes, and nano-project extension routes cover the assessment-framework lab planning fields.
- All lab data use fictional cases only; current vendor prices, limits, APIs, live market claims, and real personal/confidential/regulated data are excluded.

## Cases, nano-projects, diagnostic, and sources

- Case packs: Northstar Logistics, Aster Health, Meridian Financial, or an explicitly attested authorised/sanitised own-organisation case. Selection guides transfer guidance and capstone safety minimums; it is required before recording capstone local evidence (and therefore before the coursework record), while never gating individual lessons or quizzes.
- Nano-projects NP1–NP5 attach to ST-101-06, ST-201-12, ST-301-18, ST-401-24, and ST-PHD-28 with artifact fields/checklists (including the completed ten-field case canvas in NP1, negative-outcome visibility in NP2, and source-quality assessment in NP5) and business/technical evidence routes. Recording requires meaningful varied artifact text and confirmations; checklist clicks alone do not suffice. Existing nano evidence cannot be overwritten with different content.
- The ungraded diagnostic never locks content and provides option-specific support for every response.
- Foundational sources S1–S22 are registered in `docs/sources/source-register.md`; currency matrix and verification record keep human/current-source review doors open. No source is represented as endorsing the curriculum.

## Offline, privacy, and accessibility

- localStorage key: `systemsThinkingCourseProgress`; export file: `systems-thinking-progress.json`; service-worker cache: `systems-thinking-v1`. No accounts, tracking, analytics, cloud database, or external AI service are used.
- The service worker registers only on HTTP(S). Same-origin GETs use network-first updates; only status-200 HTML app-shell responses to navigation requests on shell routes replace the cached shell; 204/206 and non-navigation shell-route requests (including HTML responses) cannot poison it. Offline shell fallback is restricted to shell-route navigations; uncached non-shell navigations fail instead of receiving HTML. Direct `file://` use loads the classic bundle.
- The field-manual theme provides semantic landmarks, visible focus, 44px minimum control targets, reduced-motion rules, labelled tables/regions, text alternatives for lab data, and mobile drawer focus management with inert background regions. Automated axe scans and smoke tests are not a substitute for manual assistive-technology/accessibility review.

## Verification scope

Automated tests and command evidence are recorded in `docs/VALIDATION.md`; open human gates are recorded in `docs/RELEASE_GATE.md`. Course completion is not a certification, and no learner piloting, capstone calibration, legal/regulatory/privacy/security review, manual accessibility review, or human release approval is claimed.
