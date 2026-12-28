import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { flattenLessons } from '../js/course.js';
import { loadCourse, progressFixture, startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const course = loadCourse(root);
const lessons = flattenLessons(course);
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
page.on('requestfailed', (request) => errors.push(`requestfailed: ${request.url()} ${request.failure()?.errorText}`));

async function setProgressAndGo(lesson, index) {
  const completedLessons = lessons.slice(0, index).map((item) => item.id);
  if (index >= 28) completedLessons.push('ST-NANO');
  const selectedCase = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress') ?? 'null')?.selectedCase ?? null);
  const fixture = progressFixture(completedLessons, lesson.id, lessons);
  fixture.selectedCase = selectedCase;
  await page.evaluate(({ progress, id }) => {
    localStorage.setItem('systemsThinkingCourseProgress', JSON.stringify(progress));
    history.replaceState(null, '', `#lesson=${id}`);
  }, { progress: fixture, id: lesson.id });
  await page.reload({ waitUntil: 'networkidle' });
}

async function fillRequiredLabInputs() {
  await page.locator('#lab-root input[required], #lab-root textarea[required]').evaluateAll((inputs) => {
    for (const input of inputs) if (!input.value) input.value = 'Test evidence with sufficient detail';
  });
}

async function submitLab(lesson) {
  await fillRequiredLabInputs();
  await page.locator('#lab-root form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('#lab-root .lab-output')?.textContent.trim().length > 0);
  const output = await page.locator('#lab-root .lab-output').textContent();
  assert.ok(output.trim().length > 0, `${lesson.id} lab produced no output`);
}

async function arrangeOrdering(fieldset, question, wrongFirst) {
  for (let targetIndex = 0; targetIndex < question.correctOrder.length; targetIndex += 1) {
    const desiredId = question.correctOrder[targetIndex];
    let ids = await fieldset.locator('.ordering-item').evaluateAll((items) => items.map((item) => item.dataset.optionId));
    let currentIndex = ids.indexOf(desiredId);
    while (currentIndex > targetIndex) {
      await fieldset.locator('.ordering-item').nth(currentIndex).getByRole('button', { name: / up$/ }).click();
      currentIndex -= 1;
    }
    while (currentIndex < targetIndex) {
      await fieldset.locator('.ordering-item').nth(currentIndex).getByRole('button', { name: / down$/ }).click();
      currentIndex += 1;
    }
  }
  if (wrongFirst) {
    const ids = await fieldset.locator('.ordering-item').evaluateAll((items) => items.map((item) => item.dataset.optionId));
    if (ids.length > 1 && ids.join('|') === question.correctOrder.join('|')) {
      await fieldset.locator('.ordering-item').first().getByRole('button', { name: / down$/ }).click();
    }
  }
}

async function fillQuiz(lesson, wrongFirst = false, expectedCount = 5) {
  try {
    await page.waitForSelector('#quiz-root fieldset.quiz-question', { timeout: 5000 });
  } catch (error) {
    console.log('QUIZ DEBUG', lesson.id, await page.locator('#quiz-root').innerHTML(), errors);
    throw error;
  }
  const fieldsets = page.locator('#quiz-root fieldset.quiz-question');
  const count = await fieldsets.count();
  assert.equal(count, expectedCount, `${lesson.id} should sample ${expectedCount} questions`);
  for (let index = 0; index < count; index += 1) {
    const fieldset = fieldsets.nth(index);
    const questionId = await fieldset.getAttribute('data-question-id');
    const question = lesson.quiz.questions.find((item) => item.id === questionId);
    assert.ok(question, `${lesson.id} missing ${questionId}`);
    const wrong = wrongFirst;
    if (question.type === 'multiple-choice') {
      const optionId = wrong ? question.options.find((option) => !question.correctOptionIds.includes(option.id)).id : question.correctOptionIds[0];
      await fieldset.locator(`input[value="${optionId}"]`).check();
    } else if (question.type === 'multi-select') {
      if (!wrong) {
        for (const optionId of question.correctOptionIds) await fieldset.locator(`input[value="${optionId}"]`).check();
      }
    } else if (question.type === 'ordering') {
      await arrangeOrdering(fieldset, question, wrong);
    } else if (question.type === 'numeric') {
      await fieldset.locator('input[type="number"]').fill(wrong ? '-999' : String(question.answer));
    } else if (question.type === 'constructed-response') {
      if (!wrong) {
        await fieldset.locator('textarea').fill('A complete response with evidence, ownership, triggers, and a reversal criterion.');
        for (const checkbox of await fieldset.locator('input[type="checkbox"]').all()) await checkbox.check();
      }
    } else {
      throw new Error(`Unsupported question type ${question.type}`);
    }
  }
}

async function submitQuiz(lesson, wrongFirst = false, expectedCount = 5) {
  await fillQuiz(lesson, wrongFirst, expectedCount);
  await page.locator('#quiz-root form button[type="submit"]').click();
  await page.waitForSelector('#quiz-root .lab-output h3');
  return page.locator('#quiz-root .lab-output h3').textContent();
}

async function completeQuiz(lesson, { wrongFirst = false, retake = false } = {}) {
  await page.getByRole('button', { name: 'Start knowledge check' }).click();
  const first = await submitQuiz(lesson, wrongFirst);
  if (!wrongFirst) assert.match(first, /100% · Pass/, `${lesson.id} first attempt: ${first}`);
  if (retake) {
    await page.getByRole('button', { name: 'Try another sample' }).click();
    await page.getByRole('button', { name: 'Start knowledge check' }).click();
    const second = await submitQuiz(lesson, false);
    assert.match(second, /100% · Pass/, `${lesson.id} retake: ${second}`);
  }
}

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  assert.match(await page.title(), /Systems Thinking & Design/);
  assert.equal(await page.locator('.lesson-link').count(), 30);
  await page.evaluate(() => { window.location.hash = '#lesson=ST-101-02'; });
  await page.waitForFunction(() => /locked/i.test(document.querySelector('#status-message').textContent));
  assert.equal(await page.locator('#lesson-title').textContent(), lessons[0].title, 'Direct hash edits must use the guarded navigator');
  assert.equal(await page.evaluate(() => window.location.hash), '#lesson=ST-101-01');

  for (let index = 0; index < lessons.length; index += 1) {
    const lesson = lessons[index];
    await setProgressAndGo(lesson, index);
    assert.equal(await page.locator('#lesson-title').textContent(), lesson.title, `${lesson.id} title`);
    assert.equal(await page.locator('#opening-example').count(), 1, `${lesson.id} opening example`);
    assert.ok((await page.locator('#opening-example').textContent()).includes(lesson.openingExample), `${lesson.id} opening example text`);
    assert.equal(await page.locator('#lab-root form.lab-form').count(), 1, `${lesson.id} lab form`);
    await submitLab(lesson);
    await completeQuiz(lesson, { retake: !lesson.quiz.questions.some((question) => question.type === 'constructed-response') });
    const completed = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')).completedLessons);
    if (lesson.id === 'ST-PHD-30') {
      assert.equal(completed.includes(lesson.id), false, 'Ordinary quiz must not complete the independent capstone');
      assert.equal(await page.locator('#certificate-button').isDisabled(), true, 'Ordinary quiz must not unlock the certificate');
      assert.match(await page.locator('#capstone-root').textContent(), /Aster Health/);
      assert.doesNotMatch(await page.locator('#capstone-root').textContent(), /Northstar Logistics|Meridian Financial/);
    } else {
      assert.ok(completed.includes(lesson.id), `${lesson.id} was not completed after passing`);
    }
    if (index === 0) {
      assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-101-02')), true, 'Lesson access must not depend on diagnostic responses');
      assert.equal(await page.locator('#diagnostic-panel').count(), 1);
      await page.locator('#diagnostic-terminology').selectOption('0');
      await page.locator('#diagnostic-form button[type="submit"]').click();
      assert.match(await page.locator('#diagnostic-support').textContent(), /glossary/i);
      assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-101-02')), true, 'Diagnostic support must not gate content');
      await page.locator('#case-selector').selectOption('aster');
      await page.waitForFunction(() => /case selection saved/i.test(document.querySelector('#status-message').textContent));
      assert.match(await page.locator('#selected-case-guidance').textContent(), /Aster Health|Synthetic\/sanitised/);
      const downloadEvent = page.waitForEvent('download');
      await page.locator('#export-button').click();
      const download = await downloadEvent;
      const exported = readFileSync(await download.path(), 'utf8');
      await page.reload({ waitUntil: 'networkidle' });
      let persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
      assert.ok(persisted.completedLessons.includes(lesson.id), 'Real attempt must survive reload');
      assert.ok(persisted.quizAttempts[lesson.id].length >= 1, 'Real attempt history must survive reload');
      assert.equal(persisted.selectedCase.id, 'aster', 'Case selection must survive reload');
      assert.equal(await page.locator('#case-selector').inputValue(), 'aster');
      await page.locator('#import-file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(exported) });
      await page.waitForFunction(() => document.querySelector('#status-message').textContent.includes('imported and validated'));
      persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
      assert.ok(persisted.quizAttempts[lesson.id].length >= 1, 'Exported attempt must survive import');
      assert.equal(persisted.selectedCase.id, 'aster', 'Case selection must survive export/import');
    }
  }

  // Independent capstone review is separate from the ordinary quiz.
  const capstoneProgress = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.equal(capstoneProgress.completedLessons.includes('ST-PHD-30'), false);
  for (const criterion of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']) await page.locator(`#capstone-${criterion}`).fill('4');
  for (const requirement of course.capstone.dossierRequirements) {
    await page.locator(`#capstone-dossier-${requirement.id}`).fill(`Fixture ${requirement.id} dossier artifact/reference with inspectable evidence (test data)`);
  }
  await page.locator('#capstone-defence-artifact').fill('Fixture recorded 10-minute defence artifact/reference (test data)');
  await page.locator('#capstone-defence-duration').fill('10');
  await page.locator('#capstone-reviewer-feedback').fill('Fixture reviewer feedback addressing architecture, evidence, risk, and economics (test data)');
  await page.locator('#capstone-revision-log').fill('Fixture capstone revision log recording feedback responses and decision rationale (test data)');
  await page.locator('#capstone-reviewer').fill('Dr Review');
  await page.locator('#capstone-attestation').check();
  await page.locator('#capstone-record-review').click();
  await page.waitForFunction(() => document.querySelector('#capstone-root .lab-output').textContent.includes('Local capstone review evidence recorded'));
  const independent = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.equal(independent.completedLessons.includes('ST-PHD-30'), false, 'Local self-attestation must not complete the independent capstone');
  assert.equal(independent.capstoneResult.reviewer, 'Dr Review');
  assert.equal(independent.capstoneResult.attestationStatus, 'unverified-local');
  assert.equal(Object.keys(independent.capstoneResult.dossierArtifacts).length, 12);
  assert.equal(await page.locator('#certificate-button').isEnabled(), true);

  // Artifact evidence is required before the proposal defence; clicks alone are insufficient.
  const nanoLesson = lessons.find((lesson) => lesson.id === 'ST-PHD-28');
  await setProgressAndGo(nanoLesson, lessons.indexOf(nanoLesson));
  assert.equal(await page.locator('#nano-project-panel').count(), 1);
  assert.equal(await page.locator('#nano-complete').isDisabled(), true);
  await completeQuiz(nanoLesson);
  await page.locator('#nano-project-panel textarea').evaluateAll((inputs) => inputs.forEach((input) => { input.value = `Fixture ${input.dataset.artifactField} includes evidence, provenance, limitations, and traceable reasoning`; input.dispatchEvent(new Event('input', { bubbles: true })); }));
  await page.locator('#nano-project-panel input[type="checkbox"]').evaluateAll((inputs) => inputs.forEach((input) => { input.checked = true; input.dispatchEvent(new Event('change', { bubbles: true })); }));
  assert.equal(await page.locator('#nano-complete').isEnabled(), true);
  await page.locator('#nano-complete').click();
  const milestoneProgress = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')));
  assert.ok(milestoneProgress.completedLessons.includes('ST-NANO'));
  assert.ok(milestoneProgress.nanoProjects.PhD.artifacts.inquiryQuestionEvidencePlan.length > 0);
  const proposal = lessons.find((lesson) => lesson.id === 'ST-PHD-29');
  await setProgressAndGo(proposal, lessons.indexOf(proposal));
  assert.equal(await page.locator('#lesson-title').textContent(), proposal.title);
  assert.equal(await page.locator('#proposal-review-panel').count(), 1);
  await completeQuiz(proposal);
  assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-PHD-30')), false, 'Lesson 29 completion without proposal evidence must not unlock Lesson 30');
  await page.locator('#proposal-artifact').fill('Fixture proposal artifact with architecture, risk, and evaluation evidence');
  await page.locator('#proposal-panel-feedback').fill('Fixture panel feedback with architecture, risk, and economic challenges');
  await page.locator('#proposal-revision-log').fill('Fixture revision log recording responses, decisions, and unresolved disagreements');
  await page.locator('#proposal-reviewer-name').fill('Fixture Reviewer (test data)');
  await page.locator('#proposal-reviewer-role').fill('Automated fixture metadata; not independent human review');
  await page.locator('#proposal-reviewed-at').evaluate((input) => { input.value = new Date().toISOString(); });
  await page.locator('#proposal-local-attestation').check();
  await page.locator('#proposal-review-save').click();
  await page.waitForFunction(() => /Local approved proposal review recorded/.test(document.querySelector('#status-message').textContent));
  assert.equal(await page.evaluate(() => window.SystemsCourse.canAccess('ST-PHD-30')), true);
  const proposalRecord = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')).proposalReview);
  assert.equal(proposalRecord.attestationStatus, 'unverified-local');

  // Dedicated missed-question review and retake on the constructed-response lesson.
  const reviewLesson = lessons.find((lesson) => lesson.id === 'ST-101-04');
  const reviewIndex = lessons.indexOf(reviewLesson);
  await setProgressAndGo(reviewLesson, reviewIndex);
  await page.getByRole('button', { name: 'Start knowledge check' }).click();
  const reviewSummary = await submitQuiz(reviewLesson, true);
  assert.doesNotMatch(reviewSummary, /100% · Pass/);
  const missed = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')).reviewQueue);
  assert.equal(missed.length, reviewLesson.quiz.sampleSize, 'Every objective answer is wrong in the deterministic negative attempt');
  await page.getByRole('button', { name: 'Try another sample' }).click();
  await page.getByRole('button', { name: 'Review missed questions' }).click();
  const reviewed = await submitQuiz(reviewLesson, false, missed.length);
  assert.match(reviewed, /100% · Review complete · not recorded/);
  assert.doesNotMatch(reviewed, /· Pass/);
  assert.match(await page.locator('#quiz-root .lab-output').textContent(), /does not complete the lesson/i);
  const cleared = await page.evaluate(() => JSON.parse(localStorage.getItem('systemsThinkingCourseProgress')).reviewQueue);
  assert.equal(cleared.length, 0);
  await page.getByRole('button', { name: 'Back to lesson' }).click();
  await page.getByRole('button', { name: 'Start knowledge check' }).click();
  const retake = await submitQuiz(reviewLesson, false);
  assert.match(retake, /100% · Pass/);

  assert.deepEqual(errors, [], `Browser errors:\n${errors.join('\n')}`);
  console.log(`Browser smoke passed: ${lessons.length} lessons, ${lessons.length} labs, ${lessons.length} quizzes, review and retake flows.`);
} finally {
  await context.close();
  await browser.close();
  await server.close();
}
