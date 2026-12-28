import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test, { after } from 'node:test';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse as loadSourceCourse, renderCourseData } from '../scripts/build-course-data.mjs';
import { progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const course = loadSourceCourse(root);
const lessons = flattenLessons(course);
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ serviceWorkers: 'block' });
const useGeneratedBundle = process.env.COURSE_TEST_GENERATED === '1';
if (!useGeneratedBundle) {
  await context.route('**/course-data.js', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: renderCourseData(course) }));
  await context.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('<script src="./course-bundle.js"></script>', '<script type="module" src="./browser-entry.js"></script>');
    await route.fulfill({ response, body: html });
  });
}

after(async () => {
  await context.close();
  await browser.close();
  await server.close();
});

async function openWithProgress(progress, lessonId = 'ST-101-01') {
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(({ value, id }) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(value));
    history.replaceState(null, '', `#lesson=${id}`);
  }, { value: progress, id: lessonId });
  await page.reload({ waitUntil: 'networkidle' });
  return page;
}

test('Lesson 1 renders its existing opening example', async () => {
  const page = await openWithProgress(progressFixture([], 'ST-101-01', lessons));
  try {
    assert.equal(await page.locator('#opening-example').count(), 1);
    assert.ok((await page.locator('#opening-example').textContent()).includes(lessons[0].openingExample));
  } finally {
    await page.close();
  }
});

test('diagnostic gives support without gating navigation or completion', async () => {
  const page = await openWithProgress(progressFixture(['ST-101-01'], 'ST-101-01', lessons));
  try {
    assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-101-02')), true);
    assert.equal(await page.locator('#diagnostic-panel').count(), 1);
    for (const area of course.diagnostic.areas) {
      for (let index = 0; index < area.options.length; index += 1) {
        await page.locator(`#diagnostic-${area.id}`).selectOption(String(index));
        await page.locator('#diagnostic-form button[type="submit"]').click();
        const output = await page.locator('#diagnostic-support').textContent();
        assert.ok(output.includes(`Selected: ${area.options[index]} — ${area.optionSupport[index]}`), `${area.id} option ${index} must show exact option support: ${output}`);
        if (area.optionSupport[index] !== area.support) {
          assert.ok(!output.includes(area.support), `${area.id} option ${index} must not fall back to generic area support`);
        }
      }
      await page.locator(`#diagnostic-${area.id}`).selectOption('');
    }
    assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-101-02')), true);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
    assert.deepEqual(stored.completedLessons, ['ST-101-01']);
    assert.equal(stored.diagnosticResponses, undefined);
  } finally {
    await page.close();
  }
});

test('case selection persists and supplies shared transfer guidance', async () => {
  const page = await openWithProgress(progressFixture(['ST-101-01'], 'ST-101-01', lessons));
  try {
    await page.locator('#case-selector').selectOption('aster');
    await page.waitForFunction(() => /case selection saved/i.test(document.querySelector('#status-message').textContent));
    assert.match(await page.locator('#selected-case-guidance').textContent(), /Aster Health|Synthetic\/sanitised/);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('#case-selector').inputValue(), 'aster');
    assert.match(await page.locator('#selected-case-guidance').textContent(), /Aster Health|Synthetic\/sanitised/);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
    assert.deepEqual(stored.selectedCase, { id: 'aster', label: 'Aster Health', source: 'course-pack' });
  } finally {
    await page.close();
  }
});

test('own-case selection stores only unverified local protection attestations', async () => {
  const page = await openWithProgress(progressFixture(['ST-101-01'], 'ST-101-01', lessons));
  try {
    await page.locator('#case-selector').selectOption('own-organisation');
    await page.locator('#own-case-label').fill('Authorised sanitised fixture case');
    await page.locator('#own-case-authorised').check();
    await page.locator('#own-case-protections').check();
    await page.locator('#own-case-save').click();
    await page.waitForFunction(() => /Own-case selection saved/.test(document.querySelector('#status-message').textContent));
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
    assert.equal(stored.selectedCase.attestationStatus, 'unverified-local');
    assert.equal(stored.selectedCase.authorisedSanitised, true);
    assert.equal(stored.selectedCase.equivalentProtections, true);
  } finally {
    await page.close();
  }
});

test('capstone safety guidance reflects the selected case', async () => {
  const fixture = progressFixture([...lessons.slice(0, -1).map((lesson) => lesson.id), 'ST-NANO'], 'ST-PHD-30', lessons);
  fixture.selectedCase = { id: 'aster', label: 'Aster Health', source: 'course-pack' };
  const page = await openWithProgress(fixture, 'ST-PHD-30');
  try {
    assert.match(await page.locator('#capstone-root').textContent(), /Aster Health/);
    assert.doesNotMatch(await page.locator('#capstone-root').textContent(), /Northstar Logistics|Meridian Financial/);
  } finally {
    await page.close();
  }
});

test('every nano-project spec renders labelled artifact fields at its anchor', async () => {
  for (const spec of course.nanoProjects) {
    const index = lessons.findIndex((lesson) => lesson.id === spec.anchorLesson);
    const completed = lessons.slice(0, index).map((lesson) => lesson.id);
    const page = await openWithProgress(progressFixture(completed, spec.anchorLesson, lessons), spec.anchorLesson);
    try {
      assert.equal(await page.locator('#nano-project-panel').getAttribute('data-project-id'), spec.id);
      assert.equal(await page.locator('#nano-project-panel textarea').count(), spec.requiredArtifactFields.length);
      assert.equal(await page.locator('#nano-project-panel input[type="checkbox"]').count(), spec.checklist.length);
      for (const field of spec.requiredArtifactFields) {
        assert.equal(await page.locator(`label[for="nano-${spec.id}-artifact-${field.id}"]`).count(), 1);
      }
    } finally {
      await page.close();
    }
  }
});

test('nano-project UI rejects checkbox-only completion and records artifact evidence', async () => {
  const completed = lessons.slice(0, 28).map((lesson) => lesson.id);
  const page = await openWithProgress(progressFixture(completed, 'ST-PHD-28', lessons), 'ST-PHD-28');
  try {
    assert.equal(await page.locator('#nano-project-panel').count(), 1);
    await page.locator('#nano-project-panel input[type="checkbox"]').evaluateAll((inputs) => inputs.forEach((input) => { input.checked = true; input.dispatchEvent(new Event('change', { bubbles: true })); }));
    assert.equal(await page.locator('#nano-complete').isDisabled(), true, 'Checkbox clicks alone must not enable recording');
    await page.locator('#nano-project-panel textarea').evaluateAll((inputs) => inputs.forEach((input) => { input.value = `Fixture ${input.dataset.artifactField} includes evidence, provenance, limitations, and traceable reasoning`; input.dispatchEvent(new Event('input', { bubbles: true })); }));
    assert.equal(await page.locator('#nano-complete').isEnabled(), true);
    await page.locator('#nano-complete').click();
    await page.waitForFunction(() => Boolean(JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')).nanoProjects.PhD));
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
    assert.ok(stored.completedLessons.includes('ST-NANO'));
    assert.ok(stored.nanoProjects.PhD.artifacts.inquiryQuestionEvidencePlan.length > 0);
    assert.equal(stored.milestoneEvidence.completedAt, stored.nanoProjects.PhD.completedAt);
  } finally {
    await page.close();
  }
});

test('proposal UI requires valid unverified local evidence in addition to Lesson 29', async () => {
  const completed = [...lessons.slice(0, 29).map((lesson) => lesson.id), 'ST-NANO'];
  const page = await openWithProgress(progressFixture(completed, 'ST-PHD-29', lessons), 'ST-PHD-29');
  try {
    assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-PHD-30')), false);
    assert.equal(await page.locator('#proposal-review-panel').count(), 1);
    await page.locator('#proposal-artifact').fill('Fixture proposal artifact with architecture, risk, and evaluation evidence');
    await page.locator('#proposal-panel-feedback').fill('Fixture panel feedback with architecture, risk, and economic challenges');
    await page.locator('#proposal-revision-log').fill('Fixture revision log recording responses, decisions, and unresolved disagreements');
    await page.locator('#proposal-reviewer-name').fill('Fixture Reviewer (test data)');
    await page.locator('#proposal-reviewer-role').fill('Automated fixture metadata; not independent human review');
    await page.locator('#proposal-reviewed-at').fill('2026-12-27T00:00:00Z');
    await page.locator('#proposal-review-save').click();
    await page.waitForFunction(() => /Proposal review rejected/.test(document.querySelector('#status-message').textContent));
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')).proposalReview), null);
    await page.locator('#proposal-local-attestation').check();
    await page.locator('#proposal-review-save').click();
    await page.waitForFunction(() => /Local approved proposal review recorded/.test(document.querySelector('#status-message').textContent));
    assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-PHD-30')), true);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
    assert.equal(stored.proposalReview.attestationStatus, 'unverified-local');
  } finally {
    await page.close();
  }
});

test('real recordAttempt submissions separate review metadata from strict attempt evidence', async () => {
  const page = await openWithProgress(progressFixture([], 'ST-101-01', lessons), 'ST-101-01');
  try {
    const result = await page.evaluate(() => {
      const api = window.SystemsCourse;
      const lesson = api.lessons.find((item) => item.id === 'ST-101-01');
      const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
      const possible = questions.reduce((total, question) => total + (question.type === 'constructed-response'
        ? question.rubric.reduce((sum, criterion) => sum + criterion.points, 0)
        : 1), 0);
      const questionId = questions[0].id;
      api.recordAttempt(lesson.id, {
        passed: true,
        score: 100,
        earned: possible,
        possible,
        completedAt: '2026-12-27T00:00:00Z',
        questionIds: questions.map((question) => question.id),
        conceptScores: {},
        reviewResults: [{ questionId, correct: false }],
      });
      const stored = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
      return {
        completed: stored.completedLessons.includes(lesson.id),
        questionId,
        reviewQueue: stored.reviewQueue,
        persistedReviewResults: stored.quizAttempts[lesson.id][0].reviewResults,
      };
    });
    assert.equal(result.completed, true);
    assert.deepEqual(result.reviewQueue, [result.questionId]);
    assert.equal(result.persistedReviewResults, undefined);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => window.SystemsCourse.getProgress().completedLessons.includes('ST-101-01')), true);
    assert.deepEqual(await page.evaluate(() => window.SystemsCourse.getProgress().reviewQueue), [result.questionId]);
  } finally {
    await page.close();
  }
});

test('unknown review question IDs reject atomically through recording and review entry points', async () => {
  const page = await openWithProgress(progressFixture([], 'ST-101-01', lessons), 'ST-101-01');
  try {
    const result = await page.evaluate(() => {
      const api = window.SystemsCourse;
      const lesson = api.lessons.find((item) => item.id === 'ST-101-01');
      const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
      const possible = questions.reduce((total, question) => total + (question.type === 'constructed-response'
        ? question.rubric.reduce((sum, criterion) => sum + criterion.points, 0)
        : 1), 0);
      const unknown = { questionId: 'ST-101-01-Q999', correct: false };
      let attemptError = '';
      let reviewError = '';
      try {
        api.recordAttempt(lesson.id, {
          passed: true,
          score: 100,
          earned: possible,
          possible,
          completedAt: '2026-12-27T00:00:00Z',
          questionIds: questions.map((question) => question.id),
          conceptScores: {},
          reviewResults: [unknown],
        });
      } catch (caught) {
        attemptError = caught.message;
      }
      try {
        api.reviewResults([unknown]);
      } catch (caught) {
        reviewError = caught.message;
      }
      const current = api.getProgress();
      const stored = JSON.parse(localStorage.getItem('systemsThinkingCourseProgress'));
      return {
        attemptError,
        reviewError,
        completed: current.completedLessons.includes(lesson.id),
        attempts: current.quizAttempts[lesson.id] ?? [],
        reviewQueue: current.reviewQueue,
        reviewSchedule: current.reviewSchedule,
        storedCompleted: stored.completedLessons.includes(lesson.id),
        storedQueue: stored.reviewQueue,
      };
    });
    assert.match(result.attemptError, /unknown review question/i);
    assert.match(result.reviewError, /unknown review question/i);
    assert.equal(result.completed, false);
    assert.deepEqual(result.attempts, []);
    assert.deepEqual(result.reviewQueue, []);
    assert.deepEqual(result.reviewSchedule, {});
    assert.equal(result.storedCompleted, false);
    assert.deepEqual(result.storedQueue, []);
  } finally {
    await page.close();
  }
});

test('invalid recordAttempt evidence still rejects atomically after review metadata separation', async () => {
  const page = await openWithProgress(progressFixture([], 'ST-101-01', lessons), 'ST-101-01');
  try {
    const result = await page.evaluate(() => {
      const api = window.SystemsCourse;
      const lesson = api.lessons.find((item) => item.id === 'ST-101-01');
      const questions = lesson.quiz.questions.slice(0, lesson.quiz.sampleSize);
      const possible = questions.reduce((total, question) => total + (question.type === 'constructed-response'
        ? question.rubric.reduce((sum, criterion) => sum + criterion.points, 0)
        : 1), 0);
      let error = '';
      try {
        api.recordAttempt(lesson.id, {
          passed: true,
          score: 100,
          earned: 0,
          possible,
          completedAt: '2026-12-27T00:00:00Z',
          questionIds: questions.map((question) => question.id),
          conceptScores: {},
          reviewResults: [{ questionId: questions[0].id, correct: false }],
        });
      } catch (caught) {
        error = caught.message;
      }
      const current = api.getProgress();
      return {
        error,
        completed: current.completedLessons.includes(lesson.id),
        reviewQueue: current.reviewQueue,
        attempts: current.quizAttempts[lesson.id] ?? [],
      };
    });
    assert.match(result.error, /raw ratio|pass flag|score/i);
    assert.equal(result.completed, false);
    assert.deepEqual(result.reviewQueue, []);
    assert.deepEqual(result.attempts, []);
  } finally {
    await page.close();
  }
});

test('direct hash edits after startup use the guarded navigator', async () => {
  const page = await openWithProgress(progressFixture([], 'ST-101-01', lessons));
  try {
    await page.evaluate(() => { window.location.hash = '#lesson=ST-101-02'; });
    await page.waitForFunction(() => /locked/i.test(document.querySelector('#status-message').textContent), null, { timeout: 2000 });
    assert.equal(await page.locator('#lesson-title').textContent(), lessons[0].title);
    assert.equal(await page.evaluate(() => window.location.hash), '#lesson=ST-101-01');
  } finally {
    await page.close();
  }
});

test('locked missed questions are not rendered or accepted through review entry points', async () => {
  const fixture = progressFixture([], 'ST-101-01', lessons);
  fixture.reviewQueue = ['ST-101-02-Q1'];
  fixture.reviewSchedule['ST-101-02-Q1'] = { intervalDays: 0, repetitions: 0, dueAt: '2026-12-27T00:00:00Z', lastReviewed: '2026-12-27T00:00:00Z' };
  const page = await openWithProgress(fixture, 'ST-101-01');
  try {
    assert.equal(await page.getByRole('button', { name: 'Review missed questions' }).count(), 0);
    assert.deepEqual(await page.evaluate(() => window.SystemsCourse.getProgress().reviewQueue), []);
    const error = await page.evaluate(() => {
      try {
        window.SystemsCourse.reviewResults([{ questionId: 'ST-101-02-Q1', correct: false }]);
        return '';
      } catch (caught) {
        return caught.message;
      }
    });
    assert.match(error, /locked|prerequisite|access/i);
    assert.deepEqual(await page.evaluate(() => window.SystemsCourse.getProgress().reviewQueue), []);
  } finally {
    await page.close();
  }
});
