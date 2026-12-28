import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { APPROVED_LESSONS, validateCourse } from '../scripts/validate-course.mjs';
import { loadCourse } from '../scripts/build-course-data.mjs';

const root = resolve(import.meta.dirname, '..');
const course = loadCourse(root);
const lessons = course.levels.flatMap((level) => level.lessons);
const validatorPath = resolve(root, 'scripts/validate-course.mjs');

function cloneLessons() { return structuredClone(lessons); }

function assertError(result, pattern) {
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => pattern.test(error)), `Expected ${pattern}, received:\n${result.errors.join('\n')}`);
}

test('validateCourse accepts the complete actual course and reports exact stats', () => {
  const result = validateCourse(lessons, { final: true });
  assert.equal(result.valid, true, result.errors.join('\n'));
  assert.deepEqual(result.stats, { lessons: 30, questions: 272 });
  assert.equal(APPROVED_LESSONS.length, 30);
  assert.equal(APPROVED_LESSONS.reduce((sum, item) => sum + item.minutes, 0), 1430);
});

test('final CLI validates the repository lessons directory', () => {
  const result = spawnSync(process.execPath, [validatorPath, '--final'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /30 lessons.*272 questions/i);
});

test('validator rejects partial lesson contract errors', () => {
  const clone = cloneLessons();
  clone[0].evidenceOptions = undefined;
  assertError(validateCourse([clone[0]]), /evidenceOptions/i);
  const missingLens = cloneLessons();
  delete missingLens[0].technicalLens;
  assertError(validateCourse([missingLens[0]]), /technicalLens/i);
  const badId = cloneLessons();
  badId[0].id = 'ST-201-01';
  assertError(validateCourse([badId[0]]), /expected ST-101-01|id.*expected/i);
});

test('validator rejects duplicate IDs, wrong level score, and unknown/forward prerequisites', () => {
  const duplicate = cloneLessons();
  duplicate[1].id = duplicate[0].id;
  assertError(validateCourse(duplicate), /duplicate lesson id/i);
  const wrongScore = cloneLessons();
  wrongScore[0].quiz.passingScore = 70;
  assertError(validateCourse([wrongScore[0]]), /expected 60/i);
  const forward = cloneLessons();
  forward[0].prerequisites = ['ST-101-02'];
  assertError(validateCourse(forward), /earlier lesson|unknown prerequisite/i);
  const unknown = cloneLessons();
  unknown[0].prerequisites = ['ST-101-99'];
  assertError(validateCourse(unknown), /unknown prerequisite/i);
});

test('validator rejects question type contract errors and cognitive distribution gaps', () => {
  const badMc = cloneLessons();
  badMc[0].quiz.questions[0].type = 'multiple-choice';
  badMc[0].quiz.questions[0].correctOptionIds = ['a', 'b'];
  assertError(validateCourse([badMc[0]]), /multiple-choice requires exactly one/i);
  const badNumeric = cloneLessons();
  badNumeric[0].quiz.questions[0] = { ...badNumeric[0].quiz.questions[0], type: 'numeric', options: undefined, correctOptionIds: undefined, answer: 'ten', tolerance: -1, unit: '' };
  assertError(validateCourse([badNumeric[0]]), /answer|tolerance|unit/i);
  const badDistribution = cloneLessons();
  for (const q of badDistribution[0].quiz.questions) q.cognitiveLevel = 'recall';
  assertError(validateCourse([badDistribution[0]]), /invalid cognitive distribution/i);
  const duplicateQuestion = cloneLessons();
  duplicateQuestion[0].quiz.questions[1].id = duplicateQuestion[0].quiz.questions[0].id;
  assertError(validateCourse([duplicateQuestion[0]]), /duplicate question id/i);
});

test('validator final invariants enforce expected lesson mapping, 1430 minutes, and question counts', () => {
  const wrongTitle = cloneLessons();
  wrongTitle[0].title = 'Generic lesson';
  assertError(validateCourse(wrongTitle, { final: true }), /approved title/i);
  const wrongMinutes = cloneLessons();
  wrongMinutes[0].estimatedMinutes = 10;
  assertError(validateCourse(wrongMinutes, { final: true }), /approved duration|1430/i);
  const short = cloneLessons().slice(0, 29);
  assertError(validateCourse(short, { final: true }), /exactly 30 lessons/i);
  const wrongCount = cloneLessons();
  wrongCount[13].quiz.questions.pop();
  assertError(validateCourse(wrongCount, { final: true }), /exactly 272 questions|expected 10 approved questions/i);
});

test('JSON schema identity pattern matches ST lesson IDs and requires evidenceOptions', () => {
  const schema = JSON.parse(readFileSync(resolve(root, 'lessons/lesson.schema.json'), 'utf8'));
  assert.match(schema.properties.id.pattern, /ST-/);
  assert.ok(schema.required.includes('evidenceOptions'));
  assert.match(schema.$defs.nonEmptyString.pattern, /\\S/);
});
