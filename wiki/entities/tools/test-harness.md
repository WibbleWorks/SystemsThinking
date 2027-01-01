# Test Harness

Verification uses Node’s built-in test runner plus Playwright/axe browser smokes, wired through npm scripts and GitHub Actions.

## Node tests

`npm test` runs `node --test tests/*.test.mjs` across ~35 test files covering content, authoring contract, labs (requirements, semantics, sensitivity, artifacts, hardening), sources, evidence/dates, progress, navigation, quiz, study tools, PWA, security, and build gates. `docs/VALIDATION.md` records **210 tests, 210 pass, 0 fail**.

## Browser and accessibility smokes

- `tests/browser-smoke.mjs` (`npm run test:browser`) — Playwright Chromium through 30 lessons, 30 labs, 30 quizzes, review/retake loops, nano/proposal/capstone flows.
- `tests/security.test.mjs` (`npm run test:security`) — locked navigation, sanitisation, tamper rejection, note safety, offline reload, coursework-record print.
- `tests/focus.test.mjs` (`npm run test:focus`) — mobile drawer and ordering keyboard focus.
- `tests/a11y.mjs` (`npm run test:a11y`) — axe WCAG A/AA scans across 10 desktop/mobile/dialog/theme states; recorded 0 violations.
- Additional smokes invoked by `check:final`: mobile accessibility, capstone guidance UI, capstone UI, offline update, recording/quota atomicity, recovery read-only import, targeted formative quiz.

## Dependencies and CI

`devDependencies`: `playwright`, `@axe-core/playwright`, `esbuild`; runtime has no package dependencies and requires Node `>=22.12.0`. `.github/workflows/course.yml` runs on push/PR with `permissions: contents: read`, installs Chromium with deps, then runs `validate:final`, data drift check, bundle drift check, and `npm run check:final`.

See [Validation and Release Gates](../concepts/validation-release-gates.md), [Build and Authoring Scripts](build-scripts.md), and [PWA and Offline](../concepts/pwa-offline.md).

Last updated: 2027-01-01 | Sources: package.json, docs/VALIDATION.md, README.md, .github/workflows/course.yml, tests/
