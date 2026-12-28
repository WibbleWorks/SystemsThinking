import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const lessons = flattenLessons(loadCourse(root));
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('#course-sidebar').evaluate((element) => element.inert), true, 'Closed mobile drawer must be inert');
  await page.locator('#import-button').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.querySelector('#course-sidebar').contains(document.activeElement)), false, 'Closed drawer must not receive tab focus');

  await page.locator('#menu-toggle').click();
  assert.equal(await page.locator('#course-sidebar').evaluate((element) => element.inert), false);
  assert.equal(await page.locator('#main-content').evaluate((element) => element.inert), true, 'Background main content must be inert while drawer is open');
  const focusables = page.locator('#course-sidebar button:not(:disabled), #course-sidebar input:not(:disabled), #course-sidebar a[href]');
  await focusables.first().focus();
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => document.querySelector('#course-sidebar').contains(document.activeElement)), true, 'Shift+Tab must stay inside open drawer');
  await focusables.last().focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.querySelector('#course-sidebar').contains(document.activeElement)), true, 'Tab must stay inside open drawer');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-toggle');
  assert.equal(await page.locator('#course-sidebar').evaluate((element) => element.inert), true);
  assert.equal(await page.locator('#main-content').evaluate((element) => element.inert), false);

  const placeholder = await page.locator('#lesson-search').evaluate((element) => ({ opacity: getComputedStyle(element, '::placeholder').opacity, color: getComputedStyle(element, '::placeholder').color }));
  assert.equal(placeholder.opacity, '1', 'Placeholder opacity must not reduce contrast');

  const target = lessons.find((lesson) => lesson.id === 'ST-401-20');
  const completed = lessons.slice(0, lessons.indexOf(target)).map((lesson) => lesson.id);
  await page.evaluate(({ progress, id }) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', `#lesson=${id}`);
  }, { progress: progressFixture(completed, target.id, lessons), id: target.id });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.lab-alternative summary').click();
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    summaryHeight: document.querySelector('.lab-alternative summary').getBoundingClientRect().height,
  }));
  assert.ok(dimensions.document <= dimensions.viewport, `Mobile document must not overflow: ${JSON.stringify(dimensions)}`);
  assert.ok(dimensions.summaryHeight >= 44, `Summary target must be at least 44px: ${dimensions.summaryHeight}`);
  console.log('Mobile accessibility smoke passed: drawer focus, reflow, placeholder, and summary targets.');
} finally {
  await browser.close();
  await server.close();
}
