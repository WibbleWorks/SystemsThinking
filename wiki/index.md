# SystemsThinking — Knowledge Wiki Index

**Systems Thinking & Design** is a self-contained curriculum and static interactive course of 30 lessons in five levels (101–PhD) for mixed business and technical learners. It moves from seeing systems and modelling problem systems through causal loops, Wardley mapping, options, positioning, service design, safety cases, metrics, adoption, and conditional evolution, ending in an independent **System Strategy and Design Dossier**. The repo contains authored lesson JSON, a vanilla HTML/CSS/JS runtime, generated offline bundles, and Node/Playwright verification tooling. It is the recommended first course in the pathway before Context Engineering, but standalone. Automated technical validation passes (210 Node tests per `docs/VALIDATION.md`); human release gates remain open.

## Concepts

| Entity | Description |
|---|---|
| [Course Overview](entities/concepts/course-overview.md) | Purpose, levels, workload, pathway, and status |
| [Content Model](entities/concepts/content-model.md) | Manifest, lesson schema, capstone/nano/diagnostic inputs, generated bundles |
| [Lesson Structure](entities/concepts/lesson-structure.md) | Required lesson fields, labs, evidence options, and question banks |
| [Assessment and Capstone](entities/concepts/assessment-capstone.md) | Objective sampling/scoring, formative constructed responses, nano-projects, ST-NANO, capstone rubric |
| [Progress and Evidence](entities/concepts/progress-evidence.md) | Local progress, artifact chronology gates, strict validation, multi-tab safety, recovery |
| [PWA and Offline](entities/concepts/pwa-offline.md) | Service-worker cache, shell-route-only fallback, `file://` support |
| [Validation and Release Gates](entities/concepts/validation-release-gates.md) | Automated evidence, G1–G11 gates, and open human actions |

## Tools

| Entity | Description |
|---|---|
| [Build and Authoring Scripts](entities/tools/build-scripts.md) | Validator, data builder, IIFE bundle builder, npm scripts |
| [Test Harness](entities/tools/test-harness.md) | Node tests, browser/security/focus/axe smokes, CI workflow |

## People

No named individuals or roles are documented in the repository; curriculum authority ownership is not recorded in repo files.

## Open questions / gaps

- Human gates remain open: learner piloting, expert review (Wardley/dynamics, negative outcomes, economics), capstone calibration, qualified legal/security/privacy review, manual accessibility review, and bibliographic/currency verification.
- Current vendor pricing, limits, APIs, and market/standards claims are excluded.
- `docs/plans/2026-12-27-systems-thinking-course-design.md` still says “No application code exists yet” although the implementation exists (see [Validation and Release Gates](entities/concepts/validation-release-gates.md)).

Last updated: 2027-01-01 | Sources: README.md, docs/IMPLEMENTATION.md, docs/RELEASE_GATE.md, docs/VALIDATION.md, package.json
