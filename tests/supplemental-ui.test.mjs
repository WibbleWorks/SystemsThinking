import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test, { after } from 'node:test';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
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

async function openPage({ id = 'ST-101-01', completed = [], width = 1280 } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 900 } });
  await context.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
    await route.fulfill({ response, body: html });
  });
  const page = await context.newPage();
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(({ progress, lessonId }) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', `#lesson=${lessonId}`);
  }, { progress: progressFixture(completed, id, lessons), lessonId: id });
  await page.reload({ waitUntil: 'networkidle' });
  return { context, page };
}

async function dimensions(page) {
  return page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
}

function luminance(color) {
  const values = color.match(/[\d.]+/g).slice(0, 3).map(Number).map((value) => value / 255).map((value) => (
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  ));
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}

function contrast(left, right) {
  const a = luminance(left);
  const b = luminance(right);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test('skip link ignores non-lesson fragments and preserves unsaved lab, quiz, and note state', async () => {
  const { context, page } = await openPage();
  try {
    const lab = page.locator('#lab-root textarea').first();
    await lab.fill('Unsaved lab value');
    await page.locator('#notes-button').click();
    await page.locator('#notes-text').fill('Unsaved note value');
    await page.evaluate(async () => {
      const { renderQuiz } = await import('./js/quiz.js');
      const api = window.SystemsCourse;
      const question = api.lessons[0].quiz.questions.find((item) => item.type === 'multiple-choice');
      renderQuiz(document.querySelector('#quiz-root'), api.lessons[0], api, { questionIds: [question.id] });
    });
    await page.getByRole('button', { name: 'Start targeted formative check' }).click();
    await page.locator('#quiz-root input[type="radio"]').first().check();
    await page.evaluate(() => {
      window.__skipLab = document.querySelector('#lab-root textarea');
      window.__skipQuiz = document.querySelector('#quiz-root form');
    });
    await page.locator('.skip-link').focus();
    await page.keyboard.press('Enter');
    await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
    assert.equal(await page.evaluate(() => window.location.hash), '#main-content');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'main-content');
    assert.equal(await lab.inputValue(), 'Unsaved lab value');
    assert.equal(await page.locator('#notes-text').inputValue(), 'Unsaved note value');
    assert.equal(await page.locator('#quiz-root input[type="radio"]').first().isChecked(), true);
    assert.equal(await page.evaluate(() => window.__skipLab === document.querySelector('#lab-root textarea')), true);
    assert.equal(await page.evaluate(() => window.__skipQuiz === document.querySelector('#quiz-root form')), true);
  } finally {
    await context.close();
  }
});

test('malformed and empty lesson fragments preserve unsaved work', async () => {
  const { context, page } = await openPage();
  try {
    await page.locator('#lab-root textarea').first().fill('UNSAVED ROLE');
    await page.locator('#notes-button').click();
    await page.locator('#notes-text').fill('Unsaved note value');
    await page.evaluate(() => { window.location.hash = '#lesson=broken'; });
    await page.waitForFunction(() => /invalid lesson link/i.test(document.querySelector('#status-message').textContent));
    assert.equal(await page.locator('#lab-root textarea').first().inputValue(), 'UNSAVED ROLE');
    assert.equal(await page.locator('#notes-text').inputValue(), 'Unsaved note value');
    await page.evaluate(() => { window.location.hash = ''; });
    await page.waitForTimeout(100);
    assert.equal(await page.locator('#lab-root textarea').first().inputValue(), 'UNSAVED ROLE');
    assert.equal(await page.locator('#notes-text').inputValue(), 'Unsaved note value');
  } finally {
    await context.close();
  }
});

test('passing a lesson unlocks next pagination without reload', async () => {
  const { context, page } = await openPage();
  try {
    assert.equal(await page.locator('#next-lesson').isDisabled(), true);
    await page.evaluate(() => {
      const api = window.SystemsCourse;
      const lesson = api.lessons.find((item) => item.id === 'ST-101-01');
      const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
      const possible = questions.reduce((total, question) => total + (question.type === 'constructed-response' ? question.rubric.reduce((sum, criterion) => sum + criterion.points, 0) : 1), 0);
      api.recordAttempt(lesson.id, {
        passed: true, score: 100, earned: possible, possible,
        completedAt: new Date().toISOString(),
        questionIds: questions.map((question) => question.id), conceptScores: {},
      });
    });
    assert.equal(await page.locator('#next-lesson').isDisabled(), false, 'Passing a lesson must unlock next-lesson pagination immediately');
    assert.match(await page.locator('#next-lesson').textContent(), /What Counts as Context|Elements, Interconnections, and Purposes/);
  } finally {
    await context.close();
  }
});

test('Lesson 13 negative calculation answers pass native form validation and evaluate cleanly', async () => {
  const id = 'ST-301-13';
  const completed = lessons.slice(0, lessons.findIndex((lesson) => lesson.id === id)).map((lesson) => lesson.id);
  const { context, page } = await openPage({ id, completed });
  try {
    const result = await page.evaluate(() => {
      const lesson = window.SystemsCourse.lessons.find((item) => item.id === 'ST-301-13');
      const data = lesson.lab.data;
      for (const decision of data.decisions ?? []) {
        const field = document.getElementById(`ST-301-13-${decision.id}`);
        field.value = decision.expected;
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
      for (const calculation of data.calculations ?? []) {
        const field = document.getElementById(`ST-301-13-${calculation.id}`);
        field.value = String(calculation.answer);
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
      for (const fieldData of data.fields ?? []) {
        const field = document.getElementById(`ST-301-13-${fieldData.id}`);
        field.value = 'Scenario comparison with explicit assumptions, sensitivity, downside, reversibility, and decision owner evidence for each option';
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return { valid: document.querySelector('#lab-root form.lab-form').checkValidity() };
    });
    assert.equal(result.valid, true, 'authored negative answers must be valid native form inputs');
    await page.locator('#lab-root form.lab-form button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector('#lab-root .lab-output').textContent.includes('Checked:'));
    const output = await page.locator('#lab-root .lab-output').textContent();
    assert.match(output, /Issues: none/);
    assert.equal(await page.locator('#lab-root .lab-output').evaluate((element) => element.classList.contains('warning')), false);
  } finally {
    await context.close();
  }
});

test('default first lesson reflows at 320px including the case selector', async () => {
  const { context, page } = await openPage({ width: 320 });
  try {
    const size = await dimensions(page);
    assert.ok(size.document <= 320 && size.body <= 320, JSON.stringify(size));
    const selector = await page.locator('#case-selector').evaluate((element) => ({
      width: element.getBoundingClientRect().width,
      parent: element.parentElement.getBoundingClientRect().width,
    }));
    assert.ok(selector.width <= selector.parent, JSON.stringify(selector));
  } finally {
    await context.close();
  }
});

test('Lesson 16 default output and 500 unbroken characters reflow on desktop and mobile', async () => {
  const id = 'ST-301-16';
  const completed = lessons.slice(0, 15).map((lesson) => lesson.id);
  const { context, page } = await openPage({ id, completed, width: 1280 });
  try {
    await page.locator('#lab-root button[type="submit"]').click();
    let size = await dimensions(page);
    assert.ok(size.document <= 1280 && size.body <= 1280, `Default desktop output: ${JSON.stringify(size)}`);
    await page.locator('#lab-root .lab-output').evaluate((element) => { element.textContent = 'X'.repeat(500); });
    size = await dimensions(page);
    assert.ok(size.document <= 1280 && size.body <= 1280, `Adversarial desktop output: ${JSON.stringify(size)}`);
    await page.setViewportSize({ width: 320, height: 900 });
    size = await dimensions(page);
    assert.ok(size.document <= 320 && size.body <= 320, `Adversarial mobile output: ${JSON.stringify(size)}`);
  } finally {
    await context.close();
  }
});

test('failure table is labelled, keyboard focusable, and axe-clean at 320px', async () => {
  const { context, page } = await openPage({ width: 320 });
  try {
    const region = await page.locator('#lesson-failures').evaluate((element) => ({
      tabIndex: element.tabIndex,
      role: element.getAttribute('role'),
      labelledby: element.getAttribute('aria-labelledby'),
    }));
    const axe = await new AxeBuilder({ page }).withRules(['scrollable-region-focusable']).analyze();
    assert.equal(region.tabIndex, 0);
    assert.equal(region.role, 'region');
    assert.equal(region.labelledby, 'failures-heading');
    assert.deepEqual(axe.violations.map((violation) => violation.id), []);
    await page.locator('#case-selector').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'lesson-failures');
  } finally {
    await context.close();
  }
});

test('control boundaries and input/card distinctions meet computed contrast in light and dark themes', async () => {
  const { context, page } = await openPage();
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const theme of ['light', 'dark']) {
      await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
      const expected = theme === 'dark'
        ? { background: 'rgb(103, 109, 112)', border: 'rgb(237, 242, 239)', color: 'rgb(237, 242, 239)' }
        : { background: 'rgb(138, 138, 138)', border: 'rgb(23, 36, 43)', color: 'rgb(23, 36, 43)' };
      await page.waitForFunction((colors) => {
        const style = getComputedStyle(document.querySelector('#lesson-search'));
        return style.backgroundColor === colors.background
          && style.borderTopColor === colors.border
          && style.color === colors.color
          && getComputedStyle(document.querySelector('#lesson-search'), '::placeholder').color === colors.color;
      }, expected);
      await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
      const colors = await page.evaluate(() => {
        const read = (selector) => {
          const element = document.querySelector(selector);
          const style = getComputedStyle(element);
          let ancestor = element.parentElement;
          let parentBackground = 'rgba(0, 0, 0, 0)';
          while (ancestor) {
            const candidate = getComputedStyle(ancestor).backgroundColor;
            if (candidate && candidate !== 'transparent' && candidate !== 'rgba(0, 0, 0, 0)') {
              parentBackground = candidate;
              break;
            }
            ancestor = ancestor.parentElement;
          }
          return {
            border: style.borderTopColor,
            background: style.backgroundColor,
            parent: parentBackground,
            color: style.color,
            placeholder: getComputedStyle(element, '::placeholder').color,
          };
        };
        return {
          select: read('#case-selector'),
          input: read('#lesson-search'),
          button: read('#glossary-button'),
        };
      });
      for (const [control, pair] of Object.entries(colors)) {
        assert.ok(contrast(pair.border, pair.background) >= 3, `${theme} ${control} border/background: ${JSON.stringify(pair)}`);
        assert.ok(contrast(pair.border, pair.parent) >= 3, `${theme} ${control} border/parent: ${JSON.stringify(pair)}`);
        assert.ok(contrast(pair.color, pair.background) >= 4.5, `${theme} ${control} text/background: ${JSON.stringify(pair)}`);
        if (control !== 'button') {
          assert.ok(contrast(pair.background, pair.parent) >= 3, `${theme} ${control} background/parent: ${JSON.stringify(pair)}`);
          assert.ok(contrast(pair.placeholder, pair.background) >= 4.5, `${theme} ${control} placeholder/background: ${JSON.stringify(pair)}`);
        }
      }
    }
  } finally {
    await context.close();
  }
});
