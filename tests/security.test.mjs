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
let context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
let page = await context.newPage();
const errors = [];
const externalRequests = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('request', (request) => {
  if (!request.url().startsWith(server.origin) && !request.url().startsWith('blob:') && !request.url().startsWith('data:')) externalRequests.push(request.url());
});

async function importPayload(text) {
  await page.locator('#import-file').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await page.waitForFunction(() => document.querySelector('#status-message').textContent.length > 0);
  return page.locator('#status-message').textContent();
}

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => history.replaceState(null, '', '#lesson=ST-101-02'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#lesson-title').textContent(), lessons[0].title, 'Locked direct hash must not open Lesson 2');
  assert.match(await page.locator('#status-message').textContent(), /locked/i, 'Locked navigation should explain the fallback');

  const sanitized = await page.evaluate(() => window.SystemsCourse.sanitizeHtml('<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a><p onclick="evil()">Safe text</p>'));
  assert.doesNotMatch(sanitized, /<script|<img|onerror|onclick|javascript:/i);
  assert.match(sanitized, /Safe text/);

  const protoPayload = '{"format":"systems-thinking-progress","version":1,"courseId":"systems-thinking","exportedAt":"2026-12-27T00:00:00Z","progress":{"version":1,"completedLessons":[],"quizAttempts":{},"notes":{},"currentLessonId":null,"reviewQueue":[],"reviewSchedule":{},"theme":"light","lastVisited":null,"__proto__":{"polluted":true}}}';
  assert.match(await importPayload(protoPayload), /rejected|unsafe/i);
  assert.equal(await page.evaluate(() => ({}).polluted), undefined);

  const unknownPayload = JSON.stringify({ format: 'systems-thinking-progress', version: 1, courseId: 'systems-thinking', exportedAt: '2026-12-27T00:00:00Z', progress: { version: 1, completedLessons: ['ST-999-99'], quizAttempts: {}, notes: {}, currentLessonId: null, reviewQueue: [], reviewSchedule: {}, theme: 'light', lastVisited: null } });
  assert.match(await importPayload(unknownPayload), /rejected|unknown lesson/i);

  const notePayload = JSON.stringify({ format: 'systems-thinking-progress', version: 1, courseId: 'systems-thinking', exportedAt: '2026-12-27T00:00:00Z', progress: { version: 1, completedLessons: [], quizAttempts: {}, notes: { 'ST-101-01': '<img src=x onerror=alert(1)>' }, currentLessonId: 'ST-101-01', reviewQueue: [], reviewSchedule: {}, theme: 'light', lastVisited: null } });
  assert.match(await importPayload(notePayload), /imported and validated/i);
  await page.locator('#notes-button').click();
  assert.equal(await page.locator('#notes-panel img').count(), 0, 'Note HTML must not be rendered');
  assert.match(await page.locator('#notes-text').inputValue(), /<img src=x/);

  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  const cacheNames = await page.evaluate(() => caches.keys());
  assert.ok(cacheNames.includes('systems-thinking-v1'));
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#lesson-title').textContent(), lessons[0].title, 'Offline course shell should render');
  assert.equal(await page.locator('#lab-root form.lab-form').count(), 1, 'Offline lab module should be cached');
  await context.setOffline(false);

  await context.close();
  context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await context.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
    await route.fulfill({ response, body: html });
  });
  page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (!request.url().startsWith(server.origin) && !request.url().startsWith('blob:') && !request.url().startsWith('data:')) externalRequests.push(request.url());
  });
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate((progress) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
  }, progressFixture([...lessons.filter((lesson) => lesson.id !== 'ST-PHD-30').map((lesson) => lesson.id), 'ST-NANO'], 'ST-101-01', lessons));
  await page.evaluate((dossierRequirements) => {
    const progress = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
    progress.selectedCase = { id: 'aster', label: 'Aster Health', source: 'course-pack' };
    progress.capstoneResult = {
      reviewer: 'Security Reviewer (unverified local metadata)', reviewedAt: '2026-12-27T00:00:00Z',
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
  assert.equal(await page.locator('#certificate-button').isEnabled(), true);
  await page.locator('#certificate-button').click();
  await page.locator('#certificate-name').fill('Ada Lovelace');
  assert.match(await page.locator('#certificate-root').textContent(), /Ada Lovelace/);
  assert.match(await page.locator('#certificate-root').textContent(), /unverified|external/i);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.body.classList.add('certificate-mode'));
  assert.equal(await page.locator('.app-shell').isVisible(), false, 'App shell should be hidden in certificate print mode');
  assert.equal(await page.locator('#certificate-dialog').isVisible(), true);
  await page.emulateMedia({ media: 'screen' });
  await page.locator('#certificate-close').click();

  assert.deepEqual(externalRequests, [], `Unexpected external requests: ${externalRequests.join(', ')}`);
  assert.deepEqual(errors, [], `Browser errors: ${errors.join('\n')}`);
  console.log('Security smoke passed: locked navigation, sanitisation, tamper rejection, note safety, offline reload, and certificate print.');
} finally {
  await context.close();
  await browser.close();
  await server.close();
}
