# Systems Thinking & Design — Lesson Authoring Contract

Each lesson JSON in `lessons/` is the authoring source of truth and must validate with `node scripts/validate-course.mjs lessons/<level-directory>` and ultimately `--final`.

## Required fields

`id`, `number`, `level`, `title`, `subtitle`, `estimatedMinutes`, `difficulty`, `prerequisites`, `outcomes` (2–4), `concepts` (>=1), `openingExample`, `businessLens`, `technicalLens`, `content` (>=2 sections `{heading, body}`), `workedExample` (`{scenario, steps[>=2], result}`), `exercise` (`{guided>=1, variation>=1, transfer>=1}`), `misconception` (`{claim, selfCheck}`), `failureModes` (>=1 `{mode, signal, response}`), `evidenceOptions` (`{business, technical}`), `lab` (`{type, title, description, data}`), `quiz` (`{passingScore, sampleSize:5, questions}`), `sources` (>=1 `{id, title}` matching `docs/sources/source-register.md`), `casePacks` (`["northstar","aster","meridian"]`).

Use exact IDs/titles/prerequisites/minutes/question counts from `docs/curriculum/systems-thinking-and-design-blueprint.md`. Level pass marks: 101=60, 201=70, 301=75, 401=80, PhD=80. Question count is 9 for every lesson except ST-301-14 and ST-PHD-30 (10 each). Question IDs are `<lesson-id>-Q1` onward.

## Question contract

Question fields: `id`, `type`, `cognitiveLevel`, `question`, `explanation`, `difficulty`, `concept`, plus type fields.
- `multiple-choice`: `options:[{id,text}]`, `correctOptionIds:[one id]`.
- `multi-select`: `options:[>=4]`, `correctOptionIds:[>=2 ids]` with at least one plausible incorrect option.
- `ordering`: `options:[>=2 unique]`, `correctOrder` permutation of ids.
- `numeric`: `answer` finite number, `tolerance` >=0, `unit` string.
- `constructed-response` (use where blueprint specifies Q9/Q10): `modelAnswer`, `rubric:[{criterion, points}]` positive points; formative self-assessment.

Cognitive levels: `recall`, `application`, `analysis`, `failure`, `artifact`, `numeric`. Every bank requires at least 2 recall, 3 application, 1 analysis, 1 failure, and 1 artifact/numeric. Explanations must explain why the answer is best; distractors must be plausible misconceptions and unambiguous.

## Lab data contract

Labs are observable artifacts. Generic lab data shape:
```json
{
  "scenario": "Case-specific scenario text",
  "artifact": "What the learner produces",
  "evidence": ["Optional learner-usable case facts"],
  "decisions": [
    {"id":"decisionKey","prompt":"Question requiring a decision","options":["option A","option B","option C"],"expected":"option B","feedback":"Why wrong choices fail","explanation":"Why the correct choice fits evidence"}
  ],
  "calculations": [
    {"id":"calcKey","label":"Calculation label","answer":120,"tolerance":0,"unit":"units"}
  ],
  "fields": [
    {"id":"artifactKey","label":"Artifact field label","minLength":25,"minWords":4}
  ]
}
```
The evaluator renders one select per decision (with blank default), one numeric field per calculation (blank default), and one textarea per field (blank default), and fails closed on blank/placeholder/inaccurate inputs. `expected`, `answer`, `feedback`, `explanation`, and calculation answers are redacted from the learner text alternative. Include at least 2 decisions and 2 artifact fields in every lab; include calculations where the lesson has numeric reasoning. For `ST-PHD-30` (`capstone-dossier`) use data `{ "scenario": "...", "artifact": "...", "requiredRevisions": ["...", "...", "..."] }` and the evaluator supplies D1–D12 artifact inputs and C1–C6 self-audit scores from the capstone rubric.

Use only fictional case details or clearly labelled illustrative values; no current vendor prices, limits, APIs, live market claims, or real personal/confidential data.
