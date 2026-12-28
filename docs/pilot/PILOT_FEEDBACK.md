# Systems Thinking & Design — Pilot Feedback Pack

**Course:** https://wibbleworks.github.io/SystemsThinking/  
**Status:** public pilot/preview for feedback — **not human-approved or certified**. Human release gates remain open in [`docs/RELEASE_GATE.md`](../RELEASE_GATE.md).

Use this pack to collect voluntary, privacy-respecting feedback without adding tracking to the local-first course. Replace every `[MAINTAINER ...]` placeholder before publishing a form.

## 1. Consent and privacy notice (paste into the form)

> This is a voluntary pilot feedback form for **Systems Thinking & Design**. You do not need to give your name or create an account. Please do not include personal data, confidential information, or real organisation case material; use the fictional course cases or describe your experience without identifying details.
>
> Course progress stays local in your browser. This form is separate from the course and does not read your saved progress. If you use a public form or GitHub issue, assume your response may be visible to others. You may skip any question. Responses will be used to improve the course and prioritise release-gate work.
>
> Do not use this form to report a security vulnerability or an urgent safety concern. Contact `[MAINTAINER CONTACT / PRIVATE SECURITY CHANNEL]` instead.
>
> Accessibility or participation questions: `[MAINTAINER ACCESSIBILITY CONTACT]`.

## 2. Short learner feedback form (5–8 minutes)

Copy these into an external form (Google Forms, Microsoft Forms, etc.) so learners are not required to have a GitHub account.

### A. Context (all optional unless marked)
1. **Which lesson(s) or level did you try?** (e.g. ST-101-01, ST-301-08, full 101 level)  
2. **What is your lens?** Business / Technical / Both / Other / Prefer not to say  
3. **Which case did you use?** Northstar / Aster / Meridian / Own organisation (authorised and sanitised) / Did not use one / Other  
4. **How did you access the course?** Desktop browser / Mobile / Tablet / Installed PWA / Offline / `file://` / Other  
5. **Device, browser, and assistive technology used (optional):**  

### B. Experience
6. **What were you trying to accomplish?** (short free text)  
7. **What worked well?** (short free text)  
8. **What was confusing, inaccurate, missing, or harder than expected?** Include a lesson ID if you can.  
9. **Assessment feedback:** Were the quiz questions clear and fair? Was the 80% pass mark appropriate? Did any lab or question feel ambiguous or trick-like?  
10. **Lab and artifact feedback:** Was the lab purpose clear, and did the output help you produce or evaluate an artifact?  
11. **Accessibility feedback:** Did anything block or hinder you with a screen reader, keyboard-only use, zoom/text resize, contrast, motion, mobile layout, or printing?  
12. **Source and currency feedback:** Did any claim, citation, or "current state" note look outdated or unsupported? Include the lesson ID and claim.  
13. **Time and pacing:** How long did the lesson(s) take compared with the estimate? Would you continue to the next level?  
14. **How serious is the main issue you reported?** Blocker (prevents completion or affects safety/privacy) / Major (wrong, misleading, or inaccessible with no workaround) / Minor (friction with a workaround) / Suggestion / No issue  
15. **Optional: may we contact you for follow-up?** If yes, provide an email address you are comfortable sharing. Otherwise leave blank.

### C. Capstone-only prompts (for learners or reviewers who reached ST-PHD-30)
16. Were the 12 dossier dimensions and the six 0–4 criteria understandable before you started?  
17. Did the 18/24 threshold, no-zero rule, C6 risk ≥ 2 rule, and critical-revision rule make sense?  
18. Were the business and technical artifact routes equally credible and achievable?  
19. Were the case-specific safety minimums clear, and did they differ meaningfully across Northstar, Aster, Meridian, and authorised own-organisation cases?  
20. Was the 10-minute defence expectation and local evidence-recording process clear? Local records are unverified and never auto-pass; did the interface make that clear?  
21. What would make the dossier rubric easier to apply consistently?

## 3. Facilitator observation sheet

Use a pseudonymous participant ID; do not record names, employers, or confidential case details.

| Field | Notes |
|---|---|
| Participant ID / date | |
| Lens and experience level | Business / Technical / Mixed |
| Case pack | Northstar / Aster / Meridian / Own-case |
| Lesson or task | Include ST ID and whether quiz, lab, or capstone |
| Device / browser / assistive technology | |
| Time on task vs estimate | |
| Completion outcome | Completed / stopped / blocked |
| Errors or confusion observed | Quote or paraphrase |
| Accessibility barriers observed | Keyboard, screen reader, zoom, contrast, mobile, print |
| Severity | Blocker / Major / Minor / Suggestion |
| Suggested follow-up | |

## 4. Triage and release-gate checklist

- [ ] Remove names, email addresses, employer details, and any confidential or real-case information before sharing or storing.
- [ ] Categorise each item: content accuracy, assessment validity, lab/artifact, accessibility, source/currency, privacy/security, UX/offline, or capstone calibration.
- [ ] Record the lesson ID, case pack, browser/device, steps, expected vs actual, and evidence.
- [ ] Assign severity:
  - **Blocker:** completion is impossible, data is lost, or privacy/safety is at risk.
  - **Major:** content is wrong or misleading, or an accessibility barrier has no workaround.
  - **Minor:** friction with a workaround.
  - **Suggestion:** improvement or enhancement.
- [ ] Map valid findings to the relevant section of [`docs/RELEASE_GATE.md`](../RELEASE_GATE.md) (G1–G11) and [`docs/curriculum/validation-report.md`](../curriculum/validation-report.md).
- [ ] For source/currency issues, check [`docs/sources/lesson-currency-matrix.md`](../sources/lesson-currency-matrix.md) and record the exact claim under review. Keep excluded vendor/market/legal claims excluded unless evidence is recorded.
- [ ] Fix content/runtime findings with a regression test, rerun `npm run check:final`, and update validation evidence.
- [ ] Do not mark a human gate complete based only on automated tests or AI-assisted review. Record who reviewed what, when, and with what evidence.
- [ ] Treat security vulnerabilities as private reports first; do not publish exploit details in a public issue.

## 5. Feedback channels

1. **External form (recommended for all learners):** use the form questions above; keep the privacy notice attached.
2. **GitHub issue form:** `.github/ISSUE_TEMPLATE/pilot-feedback.yml` is provided for public, non-sensitive course, assessment, accessibility, and source issues.
3. **Private channel:** for security, privacy, safeguarding, or legal/regulatory concerns, use `[MAINTAINER PRIVATE CHANNEL / SECURITY ADVISORY]` instead of a public issue.

## 6. Current open human gates to prioritise from feedback

The feedback should be used alongside, not instead of, the open gates in [`docs/RELEASE_GATE.md`](../RELEASE_GATE.md):

- Mixed business/technical learner pilot across at least two case packs
- Independent Wardley/dynamics, negative-outcome/safety, economic, and evolution review
- Independent capstone calibration with double-scored dossiers and defences
- Qualified legal/regulatory/privacy/sector-safety and human security review
- Manual accessibility and facilitation review
- Exact bibliographic and current-source verification
- Human technical/release approval

Publishing the course for feedback is not human release approval.
