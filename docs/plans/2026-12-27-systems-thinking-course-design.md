# Systems Thinking & Design Course Design

**Date:** 2026-12-27  
**Status:** Validated design and curriculum blueprint; implementation and external source verification remain gated  
**Repository:** `WibbleWorks/SystemsThinking`  
**Scope:** Course curriculum and future interactive implementation. No application code exists yet.

## Purpose

Teach mixed business and technical learners to frame problem systems, generate strategic and technical options, position offerings, anticipate negative outcomes, design socio-technical controls, and plan conditional evolution from novel solutions and services toward productisation or possible commodity.

The course is the recommended predecessor to **Context Engineering**, but it is standalone and has no technical dependency on that course.

## Validated decisions

| Decision | Agreement |
|---|---|
| Audience | Mixed business and technical learners |
| Depth | 101 through PhD |
| Size | 30 lessons; five levels of six |
| Estimated workload | Approximately 1,430 minutes, including exercises and capstone |
| Cases | Learner-selected logistics, healthcare, financial-services, or authorised sanitised case |
| Special framework | Dedicated Wardley Mapping lesson, reused in positioning and evolution decisions |
| Assessment | Independent System Strategy and Design Dossier |
| Repository | Self-contained public project with local copies of shared documents |

## Level model

| Level | Purpose | Lessons |
|---|---|---|
| 101 — Foundations | Shared language, boundaries, feedback, and problem framing | 1–6 |
| 201 — Intermediate Practice | Modelling, workshops, requirements, and divergent options | 7–12 |
| 301 — Advanced Decisions | Uncertainty, Wardley Mapping, positioning, service design, and pre-mortems | 13–18 |
| 401 — Expert Delivery | Controls, metrics, organisations, adoption, and portfolio evolution | 19–24 |
| PhD — Research & Capstone | Evidence, simulation, governance, standards, and independent design | 25–30 |

## Curriculum threads

- Events → patterns → structures → mental models.
- Elements, interconnections, purposes, boundaries, stocks, flows, feedback, and delays.
- Causal-loop diagrams, system archetypes, rich pictures, and connected requirements.
- Divergent options and matched strategy, service, and architecture cards.
- Option evaluation under uncertainty and real options.
- Wardley Mapping: user needs, value chains, visibility, Genesis/Custom-Built/Product/Commodity, constraints, inertia, gameplay, multiple perspectives, and limitations.
- Market positioning, value propositions, business models, and unit economics.
- Service blueprints and socio-technical architecture.
- Pre-mortems leading to preventive, detective, and corrective controls with owners, triggers, residual risk, and decision changes.
- Metrics, incentives, adoption, operating models, conditional commodity roadmaps, and build/buy/partner/sunset choices.
- Research methods, system dynamics, model limits, externalities, standards, and platform economics.

Wardley Maps complement rather than replace causal-loop and system-dynamics models. Commoditisation is treated as an evidence-dependent hypothesis, never an inevitable endpoint.

## Lesson contract

Every lesson specifies stable ID, prerequisites, timing, 2–4 measurable outcomes, a concrete opening example, business and technical lenses, a why-focused worked example, guided/variation/transfer exercises, misconceptions and self-checks, failure modes, evidence options, an 8–10-item assessment-bank specification, and sources with currency-review notes where needed.

Each level includes a nano-project with business and technical evidence routes. Learners meet the same core standard while submitting role-appropriate artifacts.

## Assessment

- Five questions sampled from each 8–10-item bank.
- Level pass marks: 60%, 70%, 75%, 80%, and 80%.
- Only passing attempts complete lessons; retakes and explanatory feedback remain available.
- Labs require observable artifacts rather than clicks.
- Capstone: six criteria scored 0–4; pass at 18/24, no zero, and risk criterion at least 2/4.
- Critical unsafe, unlawful, or privacy-violating recommendations require revision regardless of total.

## Self-contained repository policy

`docs/curriculum/shared-case-packs.md` and `docs/curriculum/assessment-framework.md` are local copies so this repository does not depend on a parent workspace or sibling checkout. The Context Engineering repository has its own copies. Changes to common rules or case facts should be reviewed deliberately for cross-course consistency rather than assumed to synchronise automatically.

## Existing course implementation reference

Review of the existing GenAI, PBAC, and Quantum projects identified reusable patterns and known pitfalls:

- **PBAC** is the strongest general-purpose static-shell reference: search, notes, glossary, multiple quiz types, PWA, validation, and accessibility tests.
- **Quantum** provides the better pass-only lesson-completion behavior and all-lesson progress denominator.
- **GenAI** provides JSON-authoring, code-block action, and capstone presentation patterns that may be borrowed selectively.

Do not clone any course unchanged. Centralise prerequisite enforcement in the lesson controller rather than relying on sidebar locking; calculate progress against all lessons; use unique localStorage, export, service-worker, and optional cloud-sync namespaces; replace domain-specific tests and branding; and prevent the completion-logic and documentation drift found in the existing projects.

## Deferred implementation decisions

- Visual design and interactive lab technology.
- Authoring format and static-site structure.
- Optional accounts, certificates, and progress synchronisation.
- Final vendor, market, standards, legal, and regulatory examples.
- Full quiz questions, answer review, accessibility artifacts, and learner pilots.

## Review gate

Implementation requires the gates in the blueprint and `docs/curriculum/validation-report.md`: outcome coverage, assessment validity, case equivalence, Wardley/dynamics integrity, negative-outcome effectiveness, economic reasoning, capstone calibration, source currency, accessibility, and implementation readiness.
