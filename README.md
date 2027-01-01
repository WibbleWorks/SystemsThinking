# Systems Thinking & Design

**Project knowledge wiki:** [`wiki/index.md`](wiki/index.md) — compiled architecture and domain context.

A self-contained curriculum and static interactive course for **30 lessons across 101–PhD**, serving mixed business and technical learners.

> **Status:** Interactive course implemented and validated at the technical level. Human release gates from the curriculum blueprint remain open and are not claimed; see [`docs/RELEASE_GATE.md`](docs/RELEASE_GATE.md).

## Start here

- [Curriculum blueprint](docs/curriculum/systems-thinking-and-design-blueprint.md) — all 30 lesson specifications and the independent capstone.
- [Course design record](docs/plans/2026-12-27-systems-thinking-course-design.md) — validated scope, structure, and implementation gates.
- [Shared case packs](docs/curriculum/shared-case-packs.md) — Northstar Logistics, Aster Health, and Meridian Financial.
- [Assessment framework](docs/curriculum/assessment-framework.md) — quiz, lab, completion, and capstone rules.
- [Coverage matrix](docs/curriculum/coverage-matrix.md) — requirement-to-lesson and assessment traceability.
- [Implementation guide](docs/IMPLEMENTATION.md) — architecture, persistence/evidence rules, labs, and offline behavior.
- [Validation evidence](docs/VALIDATION.md) — command evidence and review boundaries.
- [Release gate](docs/RELEASE_GATE.md) — open human gates and release rule.

## Course at a glance

| Level | Focus | Pass mark | Nano-project |
|---|---|---:|---|
| 101 — Foundations | Events, patterns, structures, boundaries, stocks, flows, feedback, and problem framing | 60% | NP1 — System Problem One-Pager |
| 201 — Intermediate Practice | Causal loops, archetypes, workshops, requirements, and divergent options | 70% | NP2 — Connected Options Pack |
| 301 — Advanced Decisions | Real options, Wardley Mapping, positioning, economics, service design, pre-mortems | 75% | NP3 — Decision and Risk Brief |
| 401 — Expert Delivery | Controls, metrics, organisations, adoption, roadmapping, and portfolio choices | 80% | NP4 — Operated Strategy Review |
| PhD — Research & Capstone | Evidence, simulation, governance, standards, and independent design | 80% | NP5 — Evidence and Model Critique Memo |

- **30 lessons** in five levels of six, **1,430 estimated minutes**.
- **272 authored quiz questions** (9 per lesson; 10 in ST-301-14 and ST-PHD-30), five sampled per attempt, with explanatory feedback and a spaced review queue.
- **30 formative observable-artifact labs** covering system mapping, causal loops, Wardley Mapping, positioning, unit economics, service blueprints, pre-mortems, safety cases, metrics governance, adoption, evolution roadmaps, portfolio choices, research evidence, simulation limits, governance, and capstone studio work. Lab feedback is checked in the browser but is not persisted or required for lesson completion.
- **Five artifact-earned nano-projects** at level anchors; the PhD nano-project (`NP5`) records the `ST-NANO` milestone required for Lesson 29.
- **Independent System Strategy and Design Dossier** with twelve dossier dimensions, six 0–4 rubric criteria (risk criterion C6), 18/24 pass rule, no-zero rule, C6 ≥ 2, and mandatory critical-revision rule. Case selection is required before recording capstone local evidence. Local review evidence is unverified and never marks the capstone complete; independent assessment remains external.
- Private notes, glossary, light/dark themes, JSON progress export/import, printable local coursework record, offline PWA, and direct `file://` support without a runtime CDN or account.

## Run and verify

Requires Node.js >= 22.12.0 for development tools (Node built-ins for runtime code; Playwright/axe/esbuild are development-only).

```bash
npm ci
npx playwright install chromium
npm run check:final
```

The final gate runs strict validation (`30 lessons, 272 questions`, blueprint mapping and `1,430` minutes), generated-data/bundle drift checks, Node tests, browser flows, security, focus, and accessibility checks.

Useful commands:

```bash
npm test                 # Node unit/content/lab/source/evidence/PWA tests
npm run validate:final   # Strict standalone validator
npm run build            # Regenerate course-data.js and course-bundle.js
npm run build:check      # Read-only drift check
npm run test:browser     # Every lesson/lab/quiz flow in Chromium
npm run test:security    # Hostile imports/navigation/XSS/offline/coursework record
npm run test:focus       # Mobile drawer and ordering keyboard focus
npm run test:a11y        # Axe scans in desktop/mobile/theme/dialog states
```

## Use offline or from disk

Open `index.html` via a static web server for service-worker offline support, or open `index.html` directly from disk (`file://`) — the classic IIFE `course-bundle.js` avoids native-module CORS restrictions. No account, tracking, analytics, cloud sync, or external AI service is used. Progress and private notes stay in `localStorage` under `systemsThinkingCourseProgress`; export/import is the portability boundary.

## Sources and human review gates

`docs/sources/source-register.md` records foundational references S1–S22 and claim types; `docs/sources/verification-2026-12.md` records arithmetic checks, exclusions, and open review gates; `docs/sources/lesson-currency-matrix.md` tracks every lesson and keeps current-state review OPEN. Do not paste real personal, confidential, or regulated data into artifacts; use fictional or authorised sanitised cases only.

Technical and automated checks do **not** replace: mixed business/technical learner piloting, independent capstone calibration, qualified legal/regulatory/privacy/sector-safety and human security review, manual accessibility review, current vendor/market/standards verification, or human release approval.

## Pathway relationship

This is the recommended first course in the pathway, followed by [Context Engineering](https://github.com/WibbleWorks/ContextEngineering). It is standalone; each repository keeps its own local copies of shared documents.
