# Systems Thinking & Design — Release Gate

**Decision date:** 2026-12-28  
**Decision:** **AUTOMATED TECHNICAL GATE PASS — human implementation-review and release gates remain OPEN; human release approval is not claimed.**

The interactive course is implemented and `npm run check:final` passes locally. This is technical evidence only; the blueprint's human implementation gates and external review requirements remain open.

## Gate status

| Design / blueprint gate | Status | Evidence / remaining action |
|---|---|---|
| G1 — Outline and outcome coverage | **Automated coverage PASS — human review open** | Strict validator/content tests: 30 lessons in five levels of six, exact IDs/titles/outcomes/prerequisites/minutes/lab types/question counts, 272 questions, 1,430 minutes, outcomeAssessment trace, evidenceOptions/content contract. Human curriculum-owner review remains open. |
| G2 — Lesson-contract completeness | **Automated checks PASS — sampled human review open** | Tests check every lesson contract field, content sections, lenses, worked example, exercises, misconception, failure modes, evidence options, lab, sources, case packs. Human sampled review remains open. |
| G3 — Assessment validity | **Automated checks PASS — human assessment review/calibration open** | Bank counts/cognitive mix/types/explanations/options tested; objective five-question sampling, separate formative constructed responses, scoring/retake/review/objective completion, and numeric arithmetic tested. Human answer/difficulty/distractor review remains open. |
| G4 — Case equivalence and learner access | **Content present — pilot open** | Northstar/Aster/Meridian + own-case attestation implemented with shared flow and safety minimums; no mixed business/technical learner pilot has been run. |
| G5 — Wardley and dynamics integrity | **Content/tests present — expert review open** | Dedicated Wardley lesson, NP3/capstone fields, CLD/stock-flow/simulation lessons and tests exist; independent Wardley/dynamics expert review is not claimed. |
| G6 — Negative-outcome effectiveness | **Content/tests present — qualified review open** | Pre-mortem, safety-case, governance, capstone risk rules implemented; qualified safety/legal/regulatory/privacy review of case claims is not claimed. |
| G7 — Evolution and economic reasoning | **Automated arithmetic/contract PASS — expert review open** | Unit economics/options/roadmap/portfolio lessons/tests enforce calculations and remain-differentiated branches; independent economic/evolution review remains open. |
| G8 — Capstone calibration | **Open — human evidence required** | Rubric implements 18/24, no-zero, C6 ≥ 2, critical revision, six criteria; no independent double-scored dossiers or defence recordings have been calibrated. |
| G9 — Source and currency review | **OPEN — bounded foundational register; current-state review not claimed** | S1–S22 foundational register and 30-lesson currency matrix recorded; exact bibliography/edition checks and fresh vendor/market/standards/legal/regulatory reviews remain OPEN. |
| G10 — Artifact accessibility and safety | **Automated accessibility PASS — manual review open** | 10 axe states 0 violations; mobile focus/reflow/contrast/lab text alternatives tested; no manual screen-reader/dynamic-text/keyboard/mixed-audience review or facilitation pilot claimed. |
| G11 — Implementation readiness | **Technical implementation PASS — human release open** | Static local-first shell, unique progress/export/cache namespaces, central prerequisite enforcement, pass-only objective completion, offline/direct-file support, strict evidence/attachment boundaries, and CI workflow configured. Human release approval remains required. |

## Required human actions before release

1. Mixed business/technical learner pilot across at least two case packs; record completion, errors, accessibility issues, and changes.
2. Expert review of Wardley/dynamics integrity, negative-outcome controls, economic reasoning, and evolution/portfolio reasoning.
3. Independent capstone calibration with double-scored dossiers and defence recordings across business and technical routes.
4. Qualified legal/regulatory/privacy/sector-safety and human security review appropriate to deployment.
5. Manual accessibility and facilitation review (screen reader, dynamic text, keyboard/mobile, print).
6. Exact bibliographic verification and fresh current-source/currency review before adding or relying on any fast-moving claim; keep excluded claims excluded.
7. Human technical/release approval and merge decision.

## Release rule

Do not mark the course approved for human release until the required human gates have recorded evidence and all technical review findings are closed. Automated tests, AI-assisted review, and local attestations are not human approval or certification.
