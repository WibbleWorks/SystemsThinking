# Systems Thinking & Design — Validation Report

**Date:** 2026-12-27  
**Scope:** Self-contained curriculum repository. This is not an application test report or external source-currency certification.

## Copy integrity

The blueprint, shared case packs, and assessment framework were copied from the validated workspace documents. SHA-256 comparison confirmed that all three destination files were identical to their sources at copy time.

**Copy failures: 0.**

## Structural validation

A Python validator parsed the repository blueprint and checked lesson sequence, unique IDs, level counts, required fields, outcome counts, assessment-bank item counts, progressive-exercise steps, timings, capstone rules, case-pack references, and shared-document presence.

| Check | Result |
|---|---:|
| Lessons | 30 |
| Level distribution | 6 per level × 5 |
| Lesson contracts checked | 30 |
| Lesson timings found | 30 |
| Total estimated minutes | 1,430 |
| Sequence and unique IDs | Pass |
| Required shared documents | Present |

**Structural failures: 0.**

The validator checks structure and internal counts; it does not prove pedagogical quality or external factual currency.

## Manual content review

The complete blueprint was reviewed for:

- Business and technical lenses in every lesson.
- Concrete examples, why-focused worked examples, and guided/variation/transfer exercises.
- Misconception checks, failure modes, and 8–10-item assessment-bank specifications.
- Dedicated Wardley Mapping coverage and its reuse in positioning and evolution lessons.
- Options building, market positioning, pre-mortems, and conditional commodity roadmapping.
- Independent capstone with six criteria and the shared 18/24, no-zero, risk-minimum rule.
- Equivalent use of Northstar Logistics, Aster Health, Meridian Financial, or an authorised sanitised case.

### Numeric spot checks

- Stock example: 100 + (12 − 10) × 10 = 120.
- Option example: expected benefit = 0.5 × 50 + 0.5 × 10 = 30; net = 30 − 40 = −10.
- Contribution example: 100 − 55 − 20 − 10 = 15.
- Simulation example: 50 + 12 − 10 = 52.

## Remaining gates

The following are intentionally **not** claimed as complete:

- Exact bibliographic verification and full foundational-source review.
- Fresh market, vendor, standards, legal, regulatory, and accessibility source review.
- Independent human answer-checking of every full quiz question (automated structural/arithmetic checks are recorded below; human review remains open).
- Mixed business/technical learner pilots and final interactive accessibility review.
- Human release approval of course software implementation, progress logic, and browser tests (automated implementation evidence is recorded below; human gates remain open).

These gates are recorded in the blueprint, design record, and coverage matrix.

## Interactive implementation verification (2026-12-28)

The static interactive course is implemented in this repository with 30 lessons, 272 authored questions, 1,430 minutes, 30 named artifact labs, five artifact-earned nano-projects, an ungraded option-specific diagnostic, and the independent System Strategy and Design Dossier.

Automated command evidence (`npm run check:final`):

- Strict final validation: 30 lessons, 272 questions, 1,430 minutes, approved IDs/titles/prerequisites/lab types/question counts, six lessons per level.
- Generated `course-data.js` and classic `course-bundle.js` drift checks pass; direct `file://` load works.
- 209 Node tests, all 30 Chromium lesson/lab/quiz flows, security, recording/recovery/quota atomicity, offline update/route, targeted quiz, focus, and 10 axe states with 0 violations.
- Evidence/chronology/capstone/nano/proposal boundaries, objective-only completion, protected lab answer redaction, and source/currency exclusions covered by tests.

This remains technical evidence, not human certification: all human gates in `docs/RELEASE_GATE.md` (mixed learner pilot, Wardley/dynamics and negative-outcome/economic expert reviews, capstone calibration, qualified legal/regulatory/privacy/security review, manual accessibility review, exact bibliographic/current-source review, and human release approval) remain OPEN and are not claimed complete.
