import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';
import { flattenLessons } from '../js/course.js';

const root = resolve(import.meta.dirname, '..');
const lessons = flattenLessons(loadCourse(root));
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });

const orderingLesson = lessons.find((lesson) => lesson.quiz.questions.some((question) => question.type === 'ordering'));
const orderingQuestion = orderingLesson.quiz.questions.find((question) => question.type === 'ordering');
const orderingIndex = lessons.indexOf(orderingLesson);
const completedBefore = lessons.slice(0, orderingIndex).map((lesson) => lesson.id);
if (orderingIndex >= 28) completedBefore.push('ST-NANO');

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.locator('#menu-toggle').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-toggle', 'Escape must restore focus to the menu button');

  await page.evaluate((progress) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
  }, progressFixture(completedBefore, orderingLesson.id, lessons));
  await page.goto(`${server.origin}/index.html#lesson=${orderingLesson.id}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(async ({ lessonId, questionId }) => {
    const { renderQuiz } = await import('./js/quiz.js');
    const api = window.SystemsCourse;
    const lesson = api.lessons.find((item) => item.id === lessonId);
    renderQuiz(document.querySelector('#quiz-root'), lesson, api, { questionIds: [questionId] });
  }, { lessonId: orderingLesson.id, questionId: orderingQuestion.id });
  await page.getByRole('button', { name: 'Start targeted formative check' }).click();
  await page.waitForSelector('#quiz-root fieldset.quiz-question');
  assert.equal(await page.locator('#quiz-root fieldset.quiz-question').count(), 1, 'Targeted ordering question must be deterministic');
  const optionId = await page.locator('.ordering-item').first().getAttribute('data-option-id');
  const downId = `${orderingQuestion.id}-${optionId}-down`;
  await page.locator(`#${downId}`).click();
  assert.equal(await page.evaluate(() => document.activeElement.id), downId, 'Ordering move must preserve focus on the same direction button');
  for (let index = 0; index < orderingQuestion.options.length; index += 1) {
    if (await page.locator(`#${downId}`).isDisabled()) break;
    await page.locator(`#${downId}`).click();
  }
  const upId = `${orderingQuestion.id}-${optionId}-up`;
  assert.equal(await page.evaluate(() => document.activeElement.id), upId, 'Disabled direction must move focus to the alternative direction');
  console.log('Focus smoke passed: mobile drawer and ordering keyboard focus.');
} finally {
  await browser.close();
  await server.close();
}
