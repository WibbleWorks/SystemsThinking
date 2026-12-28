import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test, { after } from 'node:test';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const lessons = flattenLessons(loadCourse(root));
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });

after(async () => {
  await browser.close();
  await server.close();
});

async function openPage() {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 320, height: 900 } });
  await context.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
    await route.fulfill({ response, body: html });
  });
  const page = await context.newPage();
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate((progress) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', '#lesson=ST-101-01');
  }, progressFixture([], 'ST-101-01', lessons));
  await page.reload({ waitUntil: 'networkidle' });
  return { context, page };
}

test('ordinary beforeprint keeps course output visible and reflows 500 unbroken characters', async () => {
  const { context, page } = await openPage();
  try {
    await page.locator('#lesson-content .lesson-section').first().evaluate((element) => {
      element.append(document.createTextNode('X'.repeat(500)));
    });
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const result = await page.evaluate(() => ({
      certificateMode: document.body.classList.contains('certificate-mode'),
      appDisplay: getComputedStyle(document.querySelector('.app-shell')).display,
      dialogOpen: document.querySelector('#certificate-dialog').open,
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    assert.equal(result.certificateMode, false);
    assert.equal(result.dialogOpen, false);
    assert.notEqual(result.appDisplay, 'none', 'Ordinary printing must not blank the course');
    assert.ok(result.document <= result.viewport, JSON.stringify(result));
  } finally {
    await context.close();
  }
});

test('certificate print mode is enabled only while the certificate dialog is open', async () => {
  const { context, page } = await openPage();
  try {
    await page.evaluate(() => document.querySelector('#certificate-dialog').showModal());
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    assert.equal(await page.evaluate(() => document.body.classList.contains('certificate-mode')), true);
    assert.equal(await page.locator('.app-shell').isVisible(), false);
    assert.equal(await page.locator('#certificate-dialog').isVisible(), true);
    await page.evaluate(() => {
      window.dispatchEvent(new Event('afterprint'));
      document.querySelector('#certificate-dialog').close();
    });
    assert.equal(await page.evaluate(() => document.body.classList.contains('certificate-mode')), false);
  } finally {
    await context.close();
  }
});
