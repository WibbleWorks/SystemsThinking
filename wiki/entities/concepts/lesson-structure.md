# Lesson Structure

Each lesson is one JSON file conforming to `lessons/lesson.schema.json` and `docs/plans/authoring-guide.md`.

## Required fields

Identity and framing: `id`, `number`, `level`, `title`, `subtitle`, `estimatedMinutes`, `difficulty`, `prerequisites`, 2–4 `outcomes`, `concepts`, `openingExample`, `businessLens`, `technicalLens`. Body: `content` (`{heading, body}` sections), `workedExample` `{scenario, steps[≥2], result}`, `exercise` `{guided, variation, transfer}`, `misconception` `{claim, selfCheck}`, `failureModes` `[{mode, signal, response}]`, `evidenceOptions` `{business, technical}`, `artifactPrerequisites` (levels `101`/`201`/`301`/`401`/`PhD`), `lab` `{type, title, description, data}`, `quiz`, `outcomeAssessment` (`outcomeIndex`, `questionIds`), `sources`, and `casePacks` (`northstar`, `aster`, `meridian`). ST lessons map outcomes to assessment through `outcomeAssessment` per the implementation guide.

⚠️ CONFLICT: `docs/plans/authoring-guide.md` requires `content` with ≥2 sections, but `lessons/lesson.schema.json` and `scripts/validate-course.mjs` accept a minimum of 1. See `wiki/contradiction_log.md`.

## Question banks

Each lesson bank has **9 items** except ST-301-14 and ST-PHD-30 with **10** (272 total). Items follow `<lesson-id>-Q1…` and carry `type`, `cognitiveLevel`, `question`, `explanation`, `difficulty`, `concept`. Types: `multiple-choice`, `multi-select` (≥4 options, ≥2 correct, plausible distractors), `ordering`, `numeric` (answer, tolerance, unit), and `constructed-response` (modelAnswer, positive possibly fractional rubric points; labeled formative self-assessment). Cognitive floors per bank: ≥2 recall, ≥3 application, ≥1 analysis, ≥1 failure, ≥1 artifact/numeric.

## Labs

Every lesson has a **distinct formative observable-artifact lab** (30 lab types) defined in `js/labs.js`: decisions/selects, optional calculations, and artifact fields. Labs fail closed on defaults, blanks, placeholders, and repeated filler; expected answers/formulas/feedback are redacted from learner-accessible data and text alternatives. Lab feedback is **not** persisted, exported, or required for lesson completion. The capstone lab requires explicit C1–C6 scores and D1–D12 references and never auto-passes.

## Sources and cases

`docs/sources/source-register.md` records S1–S22 foundational references; lesson `sources` arrays cite them. Current-state/vendor claims are excluded and the currency matrix marks review OPEN. Case packs supply fictional organisations with equivalent structures. See [Content Model](content-model.md) and [Assessment and Capstone](assessment-capstone.md).

Last updated: 2027-01-01 | Sources: lessons/lesson.schema.json, docs/plans/authoring-guide.md, docs/IMPLEMENTATION.md, docs/VALIDATION.md, js/labs.js, docs/sources/source-register.md
