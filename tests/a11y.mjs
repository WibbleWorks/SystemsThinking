import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'test-results');
mkdirSync(output, { recursive: true });
const course = loadCourse(root);
const lessons = flattenLessons(course);
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const useGeneratedBundle = process.env.COURSE_TEST_GENERATED === '1';
if (!useGeneratedBundle) {
  await context.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
    await route.fulfill({ response, body: html });
  });
}
const page = await context.newPage();
const reports = [];

async function scan(name) {
  await page.evaluate(async () => {
    await Promise.all(document.getAnimations()
      .filter((animation) => animation.effect?.getTiming?.().iterations !== Infinity)
      .map((animation) => animation.finished.catch(() => {})));
    await new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame)));
  });
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  writeFileSync(resolve(output, `${name}.json`), JSON.stringify(results, null, 2));
  reports.push({ name, violations: results.violations });
}

async function reset() {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    document.body.classList.remove('nav-open', 'certificate-mode');
    history.replaceState(null, '', '#lesson=ST-101-01');
  });
  await page.reload({ waitUntil: 'networkidle' });
}

async function setCompleted(ids, currentLessonId) {
  await page.evaluate((progress) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', `#lesson=${progress.currentLessonId}`);
  }, progressFixture(ids, currentLessonId, lessons));
}

try {
  await reset();
  await scan('01-desktop-light');

  await page.setViewportSize({ width: 375, height: 812 });
  await scan('02-mobile-light');
  await page.locator('#menu-toggle').click();
  await scan('03-mobile-navigation-open');
  await page.keyboard.press('Escape');

  await page.evaluate(async () => {
    const { renderQuiz } = await import('./js/quiz.js');
    const api = window.SystemsCourse;
    const lesson = api.lessons.find((item) => item.id === 'ST-101-01');
    renderQuiz(document.querySelector('#quiz-root'), lesson, api, { questionIds: ['ST-101-01-Q1', 'ST-101-01-Q2', 'ST-101-01-Q3', 'ST-101-01-Q4', 'ST-101-01-Q5'] });
  });
  await page.getByRole('button', { name: 'Start targeted formative check' }).click();
  assert.deepEqual(await page.locator('#quiz-root fieldset.quiz-question').evaluateAll((items) => items.map((item) => item.dataset.questionId)), ['ST-101-01-Q1', 'ST-101-01-Q2', 'ST-101-01-Q3', 'ST-101-01-Q4', 'ST-101-01-Q5']);
  await scan('04-quiz-form');

  await reset();
  await page.locator('#glossary-button').click();
  await scan('05-glossary-dialog');
  await page.locator('#glossary-close').click();

  await page.locator('#theme-toggle').click();
  await scan('06-dark-theme');
  await page.locator('#theme-toggle').click();

  await reset();
  const ordering = lessons.find((lesson) => lesson.id === 'ST-101-02');
  await setCompleted(['ST-101-01'], ordering.id);
  await page.goto(`${server.origin}/index.html#lesson=${ordering.id}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const { renderQuiz } = await import('./js/quiz.js');
    const api = window.SystemsCourse;
    const lesson = api.lessons.find((item) => item.id === 'ST-101-02');
    renderQuiz(document.querySelector('#quiz-root'), lesson, api, { questionIds: ['ST-101-02-Q5'] });
  });
  await page.getByRole('button', { name: 'Start targeted formative check' }).click();
  assert.equal(await page.locator('#quiz-root fieldset.quiz-question').getAttribute('data-question-id'), 'ST-101-02-Q5');
  await scan('07-ordering-question');

  await reset();
  const constructed = lessons.find((lesson) => lesson.id === 'ST-101-04');
  await setCompleted(lessons.slice(0, 3).map((lesson) => lesson.id), constructed.id);
  await page.goto(`${server.origin}/index.html#lesson=${constructed.id}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const { renderQuiz } = await import('./js/quiz.js');
    const api = window.SystemsCourse;
    const lesson = api.lessons.find((item) => item.id === 'ST-101-04');
    renderQuiz(document.querySelector('#quiz-root'), lesson, api, { questionIds: ['ST-101-04-Q8'] });
  });
  await page.getByRole('button', { name: 'Start targeted formative check' }).click();
  assert.equal(await page.locator('#quiz-root fieldset.quiz-question').getAttribute('data-question-id'), 'ST-101-04-Q8');
  await scan('08-constructed-response');

  await reset();
  const capstone = lessons.at(-1);
  await setCompleted([...lessons.slice(0, -1).map((lesson) => lesson.id), 'ST-NANO'], capstone.id);
  await page.goto(`${server.origin}/index.html#lesson=${capstone.id}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await scan('09-capstone-dossier');

  await page.setViewportSize({ width: 1280, height: 900 });
  await setCompleted([...lessons.filter((lesson) => lesson.id !== 'ST-PHD-30').map((lesson) => lesson.id), 'ST-NANO'], 'ST-101-01');
  await page.evaluate((dossierRequirements) => {
    const progress = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
    progress.selectedCase = { id: 'aster', label: 'Aster Health', source: 'course-pack' };
    progress.capstoneResult = {
      reviewer: 'Accessibility Reviewer (unverified local metadata)', reviewedAt: '2026-12-27T00:00:00Z',
      total: 24, riskScore: 4, passed: true, localAttestation: true,
      attestationStatus: 'unverified-local', independentVerification: 'external-required',
      noZero: true, criticalIssue: false,
      scores: { C1: 4, C2: 4, C3: 4, C4: 4, C5: 4, C6: 4 }, caseId: 'aster',
      dossierArtifacts: Object.fromEntries(dossierRequirements.map((requirement) => [requirement.id, `Fixture ${requirement.id} dossier artifact/reference with inspectable evidence (test data)`])),
      defenceArtifact: 'Fixture recorded 10-minute defence artifact/reference (test data)',
      defenceDurationMinutes: 10,
      reviewerFeedback: 'Fixture reviewer feedback addressing architecture, evidence, risk, and economics (test data)',
      revisionLog: 'Fixture capstone revision log recording feedback responses and decision rationale (test data)',
    };
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
  }, course.capstone.dossierRequirements);
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#certificate-button').click();
  await scan('10-certificate-dialog');
  await page.locator('#certificate-close').click();

  const total = reports.reduce((sum, report) => sum + report.violations.length, 0);
  for (const report of reports) {
    for (const violation of report.violations) {
      console.error(`${report.name}: ${violation.id} (${violation.impact}) — ${violation.help}`);
      for (const node of violation.nodes) console.error(`  ${node.target.join(', ')} :: ${node.failureSummary}`);
    }
  }
  assert.equal(total, 0, `Axe found ${total} accessibility violations across ${reports.length} states`);
  console.log(`Accessibility smoke passed: ${reports.length} desktop/mobile/dialog/theme states, 0 violations.`);
} finally {
  await context.close();
  await browser.close();
  await server.close();
}
