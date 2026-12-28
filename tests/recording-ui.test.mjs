import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';
import { flattenLessons } from '../js/course.js';

const root = resolve(import.meta.dirname, '..');
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });

async function sourceContext() {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
    await route.fulfill({ response, body: html });
  });
  return context;
}

const context = await sourceContext();
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const quotaContext = await sourceContext();
const backupContext = await sourceContext();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  const recording = await page.evaluate(() => {
    const api = window.SystemsCourse;
    try {
      api.recordAttempt('ST-101-01', { passed: true, score: 40, earned: 2, possible: 5, completedAt: '2026-12-27T00:00:00Z', questionIds: ['ST-101-01-Q1', 'ST-101-01-Q2', 'ST-101-01-Q3', 'ST-101-01-Q4', 'ST-101-01-Q5'], reviewResults: [{ questionId: 'ST-101-01-Q1', correct: false }] });
      return { error: null, completed: api.getProgress().completedLessons.includes('ST-101-01'), reviewQueue: api.getProgress().reviewQueue };
    } catch (error) {
      return { error: error.message, completed: api.getProgress().completedLessons.includes('ST-101-01'), reviewQueue: api.getProgress().reviewQueue };
    }
  });
  assert.match(recording.error ?? '', /raw ratio|pass flag/i);
  assert.equal(recording.completed, false, 'Invalid recording must not complete a lesson');
  assert.deepEqual(recording.reviewQueue, [], 'Rejected attempts must not leave partial review-queue mutations');
  const storedReview = await page.evaluate(() => {
    window.SystemsCourse.reviewResults([]);
    const stored = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
    return { queue: stored.reviewQueue, schedule: stored.reviewSchedule };
  });
  assert.deepEqual(storedReview, { queue: [], schedule: {} }, 'Later valid actions must not persist residual review state');

  await page.evaluate(() => window.SystemsCourse.getProgress().completedLessons.push('ST-101-01'));
  await page.locator('#export-button').click();
  await page.waitForFunction(() => /export|evidence|pass/i.test(document.querySelector('#status-message').textContent), null, { timeout: 2000 });
  assert.match(await page.locator('#status-message').textContent(), /export|evidence|pass/i);
  assert.deepEqual(errors, [], 'Strict export failures must be handled without uncaught page errors');

  const quotaPage = await quotaContext.newPage();
  await quotaPage.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await quotaPage.evaluate(() => {
    const original = Storage.prototype.setItem;
    window.__restoreStorage = () => { Storage.prototype.setItem = original; };
    Storage.prototype.setItem = function (key, value) {
      if (key === 'systemsThinkingCourseProgress') throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  const failed = await quotaPage.evaluate(() => {
    const api = window.SystemsCourse;
    const lesson = api.lessons[0];
    const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
    const possible = questions.reduce((total, question) => total + (question.type === 'constructed-response' ? question.rubric.reduce((sum, criterion) => sum + criterion.points, 0) : 1), 0);
    try {
      api.recordAttempt(lesson.id, {
        passed: true, score: 100, earned: possible, possible,
        completedAt: '2026-12-27T00:00:00Z',
        questionIds: questions.map((question) => question.id), conceptScores: {},
      });
      return { error: '', completed: api.getProgress().completedLessons.includes(lesson.id), attempts: api.getProgress().quizAttempts[lesson.id]?.length ?? 0 };
    } catch (error) {
      return { error: error.name, completed: api.getProgress().completedLessons.includes(lesson.id), attempts: api.getProgress().quizAttempts[lesson.id]?.length ?? 0 };
    }
  });
  const later = await quotaPage.evaluate(() => {
    window.__restoreStorage();
    window.SystemsCourse.reviewResults([]);
    const current = window.SystemsCourse.getProgress();
    const stored = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
    return {
      inMemoryCompleted: current.completedLessons.includes('ST-101-01'),
      storedCompleted: stored.completedLessons.includes('ST-101-01'),
      storedAttempts: stored.quizAttempts['ST-101-01']?.length ?? 0,
    };
  });
  assert.equal(failed.error, 'QuotaExceededError');
  assert.equal(failed.completed, false, 'Quota failure must not leave in-memory completion');
  assert.equal(failed.attempts, 0, 'Quota failure must not leave an in-memory attempt');
  assert.equal(later.inMemoryCompleted, false);
  assert.equal(later.storedCompleted, false, 'A later save must not persist residual completion');
  assert.equal(later.storedAttempts, 0, 'A later save must not persist a residual attempt');

  const notePage = await quotaContext.newPage();
  await notePage.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await notePage.locator('#notes-button').click();
  await notePage.locator('#notes-text').fill('Quota-failed private note');
  await notePage.evaluate(() => {
    const original = Storage.prototype.setItem;
    window.__restoreNoteStorage = () => { Storage.prototype.setItem = original; };
    Storage.prototype.setItem = function (key, value) {
      if (key === 'systemsThinkingCourseProgress') throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await notePage.locator('#save-note-button').click();
  await notePage.waitForFunction(() => /could not be saved/i.test(document.querySelector('#status-message').textContent));
  const failedNote = await notePage.evaluate(() => {
    window.__restoreNoteStorage();
    window.SystemsCourse.reviewResults([]);
    const memory = window.SystemsCourse.getProgress();
    const stored = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
    return { memoryNote: memory.notes['ST-101-01'] ?? null, storedNote: stored.notes['ST-101-01'] ?? null };
  });
  assert.equal(failedNote.memoryNote, null, 'A failed note save must not remain in memory');
  assert.equal(failedNote.storedNote, null, 'A later save must not persist a residual failed note');
  const failedEvidence = await quotaPage.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'systemsThinkingCourseProgress') throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return original.call(this, key, value);
    };
    let error = '';
    try {
      window.SystemsCourse.recordCaseSelection({ id: 'aster', label: 'Aster Health', source: 'course-pack' });
    } catch (caught) {
      error = caught.name;
    } finally {
      Storage.prototype.setItem = original;
    }
    return {
      error,
      selected: window.SystemsCourse.getProgress().selectedCase,
      status: document.querySelector('#status-message').textContent,
    };
  });
  assert.equal(failedEvidence.error, 'QuotaExceededError');
  assert.equal(failedEvidence.selected, null, 'Quota failure must not leave in-memory case selection');
  assert.match(failedEvidence.status, /could not be saved/i);
  await notePage.close();

  const backupPage = await backupContext.newPage();
  const backupErrors = [];
  backupPage.on('pageerror', (error) => backupErrors.push(error.message));
  await backupPage.addInitScript((key) => {
    localStorage.setItem(key, '{not-valid-json');
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (candidateKey, value) {
      if (candidateKey === `${key}:invalid-backup`) throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return original.call(this, candidateKey, value);
    };
  }, 'systemsThinkingCourseProgress');
  await backupPage.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  const recovery = await backupPage.evaluate(() => ({
    hasApi: Boolean(window.SystemsCourse),
    status: document.querySelector('#status-message').textContent,
    exportDisabled: document.querySelector('#export-button').disabled,
  }));
  assert.equal(recovery.hasApi, true, 'Backup failure must not crash initialization');
  assert.equal(recovery.exportDisabled, true);
  assert.match(recovery.status, /read-only|validated|backup/i);
  assert.match(recovery.status, /could not be written|not be written/i);
  assert.doesNotMatch(recovery.status, /was backed up/i);
  assert.deepEqual(backupErrors, []);
  const tabContext = await sourceContext();
  const tabA = await tabContext.newPage();
  const tabB = await tabContext.newPage();
  await tabA.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await tabB.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await tabA.locator('#notes-button').click();
  await tabA.locator('#notes-text').fill('Unsaved draft note in tab A');
  await tabA.locator('#lab-root textarea').first().fill('Unsaved lab draft evidence in tab A');
  await tabB.locator('#theme-toggle').click();
  await tabA.waitForFunction(() => /updated from another tab/i.test(document.querySelector('#status-message').textContent));
  assert.equal(await tabA.locator('#notes-text').inputValue(), 'Unsaved draft note in tab A', 'External updates must not wipe unsaved notes');
  assert.equal(await tabA.locator('#lab-root textarea').first().inputValue(), 'Unsaved lab draft evidence in tab A', 'External updates must not wipe unsaved lab inputs');
  await tabA.locator('#notes-text').fill('Note saved from tab A');
  await tabA.locator('#save-note-button').click();
  await tabB.waitForFunction(() => /updated from another tab/i.test(document.querySelector('#status-message').textContent));
  await tabB.locator('#theme-toggle').click();
  const synced = await tabA.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.equal(synced.notes['ST-101-01'], 'Note saved from tab A', 'A stale tab must not erase another tab’s saved note');
  assert.equal(synced.theme, 'light');
  const lessons = flattenLessons(loadCourse(root));
  const tabC = await tabContext.newPage();
  await tabC.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await tabC.evaluate(({ progress, id }) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', `#lesson=${id}`);
  }, { progress: progressFixture(['ST-101-01'], 'ST-101-02', lessons), id: 'ST-101-02' });
  await tabC.reload({ waitUntil: 'networkidle' });
  assert.equal(await tabC.locator('#lesson-title').textContent(), 'Elements, Interconnections, and Purposes');
  await tabB.evaluate(() => localStorage.removeItem('systemsThinkingCourseProgress'));
  await tabC.waitForFunction(() => document.querySelector('#lesson-title').textContent === 'Seeing Systems Rather Than Events');
  assert.equal(await tabC.evaluate(() => window.location.hash), '#lesson=ST-101-01');
  await tabContext.close();
  console.log('Recording UI smoke passed: validation, export, quota atomicity, multi-tab sync, later-save isolation, and backup-failure recovery.');
} finally {
  await Promise.all([context.close(), quotaContext.close(), backupContext.close()]);
  await browser.close();
  await server.close();
}
