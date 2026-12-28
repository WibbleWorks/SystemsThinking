import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.setItem('systemsThinkingCourseProgress', '{invalid-json'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.match(await page.locator('#status-message').textContent(), /backed up|read-only/i);
  assert.equal(await page.locator('#export-button').isDisabled(), true, 'Read-only mode must not offer an empty backup as a valid export');
  const error = await page.evaluate(() => {
    try {
      window.SystemsCourse.recordAttempt('ST-101-01', { passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' });
      return null;
    } catch (caught) {
      return caught.message;
    }
  });
  assert.match(error ?? '', /read-only|valid backup/i, 'Read-only mode must reject a reported quiz save');
  const stored = await page.evaluate(() => ({
    original: localStorage.getItem('systemsThinkingCourseProgress'),
    backup: localStorage.getItem('systemsThinkingCourseProgress:invalid-backup'),
  }));
  assert.equal(stored.original, '{invalid-json');
  assert.equal(stored.backup, '{invalid-json');
  await page.evaluate(() => {
    window.__originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'systemsThinkingCourseProgress') throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return window.__originalSetItem.call(this, key, value);
    };
  });
  const payload = JSON.stringify({
    format: 'systems-thinking-progress',
    version: 1,
    courseId: 'systems-thinking',
    exportedAt: '2026-12-27T00:00:00Z',
    progress: {
      version: 1,
      completedLessons: [],
      quizAttempts: {},
      notes: {},
      currentLessonId: null,
      reviewQueue: [],
      reviewSchedule: {},
      theme: 'light',
      lastVisited: null,
    },
  });
  await page.locator('#import-file').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(payload) });
  await page.waitForFunction(() => /import rejected|could not be saved/i.test(document.querySelector('#status-message').textContent));
  const afterFailedImport = await page.evaluate(() => ({
    status: document.querySelector('#status-message').textContent,
    exportDisabled: document.querySelector('#export-button').disabled,
    original: localStorage.getItem('systemsThinkingCourseProgress'),
  }));
  assert.match(afterFailedImport.status, /import rejected|could not be saved/i);
  assert.equal(afterFailedImport.exportDisabled, true, 'A failed import while read-only must not unlock Export');
  assert.equal(afterFailedImport.original, '{invalid-json', 'A failed import must not mutate stored invalid data');
  await page.evaluate(() => { Storage.prototype.setItem = window.__originalSetItem; });
  assert.equal(await page.locator('#download-original-button').isVisible(), true);
  assert.equal(await page.locator('#reset-progress-button').isVisible(), true);
  await page.evaluate(() => localStorage.setItem('systemsThinkingCourseProgress:invalid-backup', 'STALE-OLDER-BACKUP'));
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#download-original-button').click();
  const download = await downloadPromise;
  const downloaded = await download.path().then((file) => readFileSync(file, 'utf8'));
  assert.equal(downloaded, '{invalid-json', 'Download original must return the current stored record, not a stale backup');
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('#reset-progress-button').click();
  await page.waitForFunction(() => /Local progress was reset/i.test(document.querySelector('#status-message').textContent));
  const resetState = await page.evaluate(() => ({
    original: localStorage.getItem('systemsThinkingCourseProgress'),
    backup: localStorage.getItem('systemsThinkingCourseProgress:invalid-backup'),
    exportDisabled: document.querySelector('#export-button').disabled,
  }));
  assert.equal(resetState.backup, null);
  const resetProgress = JSON.parse(resetState.original);
  assert.deepEqual(resetProgress.completedLessons, []);
  assert.equal(resetProgress.notes['ST-101-01'], undefined);
  assert.equal(resetState.exportDisabled, false);
  assert.equal(await page.locator('#download-original-button').isVisible(), false);
  console.log('Recovery UI smoke passed: invalid storage is preserved, downloadable, resettable, and read-only saves are rejected.');
} finally {
  await browser.close();
  await server.close();
}
