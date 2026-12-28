import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const course = loadCourse(root);
const lessons = flattenLessons(course);
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ serviceWorkers: 'block' });
await context.route('**/index.html', async (route) => {
  const response = await route.fetch();
  const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
  await route.fulfill({ response, body: html });
});
const page = await context.newPage();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  const fixture = progressFixture([...lessons.slice(0, -1).map((lesson) => lesson.id), 'ST-NANO'], 'ST-PHD-30', lessons);
  fixture.selectedCase = { id: 'aster', label: 'Aster Health', source: 'course-pack' };
  await page.evaluate((progress) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', '#lesson=ST-PHD-30');
  }, fixture);
  await page.reload({ waitUntil: 'networkidle' });
  for (const criterion of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']) await page.locator(`#capstone-${criterion}`).fill('4');

  await page.locator('#capstone-root form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('#capstone-root .lab-output').textContent.includes('Self-audit total'));
  let progress = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.equal(progress.completedLessons.includes('ST-PHD-30'), false, 'Self-audit must never record a pass');

  await page.locator('#capstone-reviewer').fill('Dr Review');
  await page.locator('#capstone-attestation').check();
  await page.locator('#capstone-record-review').click({ timeout: 2000 });
  await page.waitForFunction(() => !document.querySelector('#capstone-root .lab-output').textContent.includes('Self-audit total'));
  assert.match(await page.locator('#capstone-root .lab-output').textContent(), /D1|dossier|defence|evidence/i, 'Scores and a checkbox must not record completion');
  progress = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.equal(progress.completedLessons.includes('ST-PHD-30'), false);

  await page.locator('#capstone-dossier-D1').fill('Unsaved Meridian dossier draft awaiting case reconciliation (test data)');
  const secondTab = await context.newPage();
  await secondTab.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await secondTab.evaluate(({ base, lessonsCount }) => {
    const stored = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
    stored.selectedCase = { id: 'meridian', label: 'Meridian Financial', source: 'course-pack' };
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(stored));
  }, { base: fixture, lessonsCount: lessons.length });
  await page.waitForFunction(() => document.querySelector('#case-selector').value === 'meridian');
  assert.match(await page.locator('#selected-case-guidance').textContent(), /Meridian Financial/);
  assert.match(await page.locator('#capstone-case-selection').textContent(), /Meridian Financial/);
  assert.match(await page.locator('#capstone-root').textContent(), /Meridian Financial/);
  assert.equal(await page.locator('#capstone-C1').inputValue(), '4', 'External case sync must preserve capstone score drafts');
  assert.equal(await page.locator('#capstone-dossier-D1').inputValue(), 'Unsaved Meridian dossier draft awaiting case reconciliation (test data)', 'External case sync must preserve capstone dossier drafts');
  await secondTab.close();

  for (const requirement of course.capstone.dossierRequirements) {
    await page.locator(`#capstone-dossier-${requirement.id}`).fill(`Fixture ${requirement.id} dossier artifact/reference with inspectable evidence (test data)`);
  }
  await page.locator('#capstone-defence-artifact').fill('Fixture recorded 10-minute defence artifact/reference (test data)');
  await page.locator('#capstone-defence-duration').fill('10');
  await page.locator('#capstone-reviewer-feedback').fill('Fixture reviewer feedback addressing architecture, evidence, risk, and economics (test data)');
  await page.locator('#capstone-revision-log').fill('Fixture capstone revision log recording feedback responses and decision rationale (test data)');
  await page.locator('#capstone-record-review').click({ timeout: 2000 });
  await page.waitForFunction(() => document.querySelector('#capstone-root .lab-output').textContent.includes('Local capstone review evidence recorded'));
  const output = await page.locator('#capstone-root .lab-output').textContent();
  assert.match(output, /unverified|external/i);
  assert.doesNotMatch(output, /Independent review recorded/);
  progress = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.equal(progress.completedLessons.includes('ST-PHD-30'), false, 'Local capstone evidence must not mark independent completion');
  assert.equal(progress.capstoneResult.reviewer, 'Dr Review');
  assert.equal(progress.capstoneResult.attestationStatus, 'unverified-local');
  assert.equal(progress.capstoneResult.independentVerification, 'external-required');
  assert.equal(progress.capstoneResult.independentAttestation, undefined);
  assert.equal(Object.keys(progress.capstoneResult.dossierArtifacts).length, 12);
  await page.reload({ waitUntil: 'networkidle' });
  const loaded = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')).capstoneResult);
  assert.equal(loaded.reviewer, 'Dr Review');
  assert.equal(await page.locator(`.lesson-link[data-lesson-id="ST-PHD-30"] .lesson-state`).textContent(), 'Review recorded');
  assert.equal(await page.locator('#capstone-C1').inputValue(), '4');
  assert.match(await page.locator('#capstone-dossier-D1').inputValue(), /Fixture/);
  assert.equal(await page.locator('#capstone-reviewer').inputValue(), 'Dr Review');
  assert.match(await page.locator('#capstone-record-review').textContent(), /Update local review evidence/i);
  console.log('Capstone UI smoke passed: self-audit is non-passing; complete local evidence is required, reloads, and remains unverified.');
} finally {
  await context.close();
  await browser.close();
  await server.close();
}
