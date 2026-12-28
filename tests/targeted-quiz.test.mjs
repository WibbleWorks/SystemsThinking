import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const lessons = flattenLessons(loadCourse(root));
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate((progress) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', '#lesson=ST-101-02');
  }, progressFixture(['ST-101-01'], 'ST-101-02', lessons));
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const { renderQuiz } = await import('./js/quiz.js');
    const api = window.SystemsCourse;
    const lesson = api.lessons.find((item) => item.id === 'ST-101-02');
    renderQuiz(document.querySelector('#quiz-root'), lesson, api, { questionIds: ['ST-101-02-Q1'] });
  });
  await page.getByRole('button', { name: 'Start targeted formative check' }).click();
  const correct = await page.evaluate(() => window.SystemsCourse.lessons.find((lesson) => lesson.id === 'ST-101-02').quiz.questions.find((question) => question.id === 'ST-101-02-Q1').correctOptionIds);
  for (const option of correct) await page.locator(`input[value="${option}"]`).check();
  await page.locator('#quiz-root form button[type="submit"]').click();
  await page.waitForSelector('#quiz-root .lab-output h3', { timeout: 3000 });
  const heading = await page.locator('#quiz-root .lab-output h3').textContent();
  assert.match(heading, /Formative check · not recorded/);
  assert.doesNotMatch(heading, /· Pass/);
  assert.match(await page.locator('#quiz-root .lab-output').textContent(), /does not complete the lesson/i);
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.equal(progress.completedLessons.includes('ST-101-02'), false, 'Targeted formative helper must not complete a lesson');
  assert.equal(progress.quizAttempts['ST-101-02'], undefined, 'Targeted helper must not create completion attempt history');
  assert.ok(progress.reviewSchedule['ST-101-02-Q1'], 'Targeted feedback should use the formative review path');
  console.log('Targeted quiz smoke passed: fixed-question helpers are formative, non-passing, and non-completing.');
} finally {
  await browser.close();
  await server.close();
}
