# Progress and Evidence

Progress and notes stay in the browser; there is no account, tracking, analytics, cloud sync, or external AI service.

## Storage and portability

- **localStorage key:** `systemsThinkingCourseProgress`.
- **Export file:** `systems-thinking-progress.json`; Import validates before replacing.
- **Durable evidence:** attempt history, durable completion evidence, selected case, proposal/nano artifacts, review schedule, notes, theme, and capstone local evidence.
- **Recovery:** invalid stored data is preserved in backup and placed in read-only mode with download-original and confirmed-reset controls. Read-only recovery rejects writes rather than showing false success.
- **Multi-tab safety:** a storage-event listener plus stale-write conflict check reloads newer progress from another tab instead of overwriting it.

## Validation and chronology

Every controller persistence path revalidates the complete candidate through the strict loader before writing; quota or validation failures restore memory and storage unchanged. Checks cover dates and chronology, raw totals, concept reconciliation, prerequisite closure including artifact gates (NP1 for ST-201-07, NP4 for ST-PHD-25), nano artifacts, proposal review and ST-PHD-30 attempt chronology, capstone local evidence, export/import, future-date rejection, and unsafe keys. Existing nano evidence cannot be overwritten with different content, and later evidence cannot invalidate earlier downstream chronology.

## Navigation and gates

`js/navigation.js` guards every lesson-opening path (startup, hash edits, sidebar/search, pagination, review links); locked or unknown lessons never render. The first lesson is open and each later lesson requires prerequisites. Artifact prerequisites declared in lesson JSON (`artifactPrerequisites`) gate ST-201-07 and ST-PHD-25; `ST-NANO` gates ST-PHD-29; Lesson 29 proposal review gates ST-PHD-30. Constructed-response prompts and lab feedback are formative and never create completion evidence. Capstone persisted evidence rehydrates in the self-audit/review form and sidebar shows review-recorded state.

## Privacy

Case data are fictional or authorised sanitised examples; do not enter real personal, confidential, or regulated data. Notes remain plain textareas, lesson HTML is escaped/allowlisted, and no unexpected external requests are expected. See [Assessment and Capstone](assessment-capstone.md), [PWA and Offline](pwa-offline.md), and [Validation and Release Gates](validation-release-gates.md).

Last updated: 2027-01-01 | Sources: README.md, docs/IMPLEMENTATION.md, docs/VALIDATION.md, js/progress.js, js/evidence-dates.js, js/evidence-text.js, js/review.js, js/navigation.js, js/study-tools.js
