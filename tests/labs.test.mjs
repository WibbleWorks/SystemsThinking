import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { flattenLessons } from '../js/course.js';
import { LAB_CONFIGS, evaluateLab } from '../js/labs.js';
import { loadCourse } from '../scripts/build-course-data.mjs';

const root = resolve(import.meta.dirname, '..');
const course = loadCourse(root);
const lessons = flattenLessons(course);

function defaultValues(type, data) {
  const values = {};
  for (const field of LAB_CONFIGS[type].fields(data, { course })) {
    if (field.type === 'checkgroup') {
      values[field.name] = [];
    } else {
      values[field.name] = field.default;
    }
  }
  return values;
}

function validValues(lesson) {
  const data = lesson.lab.data;
  const values = defaultValues(lesson.lab.type, data);
  if (lesson.lab.type === 'capstone-dossier') {
    values.revisions = [...data.requiredRevisions];
    for (const id of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']) values[id] = 3;
    for (let index = 1; index <= 12; index += 1) {
      values[`D${index}Artifact`] = `D${index} dossier artifact/reference with inspectable evidence, traceable decision rationale, and named ownership`;
    }
    values.critical = false;
    return values;
  }
  for (const decision of data.decisions ?? []) values[decision.id] = decision.expected;
  for (const calculation of data.calculations ?? []) values[calculation.id] = calculation.answer;
  for (const field of data.fields ?? []) {
    const words = ['Detailed', 'case', 'artifact', 'evidence', 'stakeholders', 'mechanism', 'accountable', 'owner', 'review', 'traceability', 'tradeoffs', 'safeguards', 'feedback', 'triggers', 'revision'];
    while (words.length < (field.minWords ?? 3) || words.join(' ').length < (field.minLength ?? 20)) {
      words.push(`detail${words.length + 1}`);
    }
    values[field.id] = `${words.join(' ')}.`;
  }
  return values;
}

test('all 30 labs have a valid observable-artifact path and fail closed by default', () => {
  assert.equal(new Set(lessons.map((lesson) => lesson.lab.type)).size, 30);
  for (const lesson of lessons) {
    const data = lesson.lab.data;
    const defaults = defaultValues(lesson.lab.type, data);
    const defaultResult = evaluateLab(lesson.lab.type, defaults, data, { course });
    assert.equal(defaultResult.warning, true, `${lesson.id} default`);
    const valid = validValues(lesson);
    const validResult = evaluateLab(lesson.lab.type, valid, data, { course });
    assert.equal(validResult.warning, false, `${lesson.id} valid: ${validResult.text}`);
    assert.ok(validResult.text.length > 20, lesson.id);
  }
});

test('capstone-dossier lab requires explicit scores, D1–D12 artifacts, and revisions and never auto-passes', () => {
  const lesson = lessons.find((item) => item.id === 'ST-PHD-30');
  const data = lesson.lab.data;
  const defaults = evaluateLab('capstone-dossier', defaultValues('capstone-dossier', data), data, { course });
  assert.equal(defaults.warning, true);
  assert.equal(defaults.ready, false);
  assert.match(defaults.text, /not a pass|never auto-passes|not ready/i);

  const valid = validValues(lesson);
  const ready = evaluateLab('capstone-dossier', valid, data, { course });
  assert.equal(ready.warning, false);
  assert.equal(ready.ready, true);
  assert.match(ready.text, /independent review/i);
  assert.match(ready.text, /not a pass|never auto-passes/i);

  const lowRisk = evaluateLab('capstone-dossier', { ...valid, C6: 1 }, data, { course });
  assert.equal(lowRisk.warning, true);
  assert.equal(lowRisk.ready, false);
  assert.match(lowRisk.text, /C6|risk/i);

  const missingArtifact = evaluateLab('capstone-dossier', { ...valid, D12Artifact: '' }, data, { course });
  assert.equal(missingArtifact.warning, true);
  assert.match(missingArtifact.text, /D12/);

  const missingRevisions = evaluateLab('capstone-dossier', { ...valid, revisions: [] }, data, { course });
  assert.equal(missingRevisions.warning, true);
  assert.match(missingRevisions.text, /revision/i);
});

test('representative labs reject wrong decisions and wrong calculations', () => {
  for (const [lessonId, expectedAnswer] of [
    ['ST-101-04', 120],
    ['ST-301-13', -10],
    ['ST-301-16', 15],
    ['ST-PHD-26', 52],
  ]) {
    const lesson = lessons.find((item) => item.id === lessonId);
    const valid = validValues(lesson);
    const calculation = (lesson.lab.data.calculations ?? []).find((item) => item.answer === expectedAnswer);
    assert.ok(calculation, `${lessonId} needs calculation with answer ${expectedAnswer}`);
    const result = evaluateLab(lesson.lab.type, { ...valid, [calculation.id]: expectedAnswer + 1 }, lesson.lab.data, { course });
    assert.equal(result.warning, true, `${lessonId} wrong numeric`);
  }
  const cld = lessons.find((item) => item.id === 'ST-201-07');
  const valid = validValues(cld);
  const decision = cld.lab.data.decisions[0];
  const wrong = decision.options.find((option) => option !== decision.expected);
  const wrongResult = evaluateLab(cld.lab.type, { ...valid, [decision.id]: wrong }, cld.lab.data, { course });
  assert.equal(wrongResult.warning, true);
});

test('artifact labs reject placeholder and repeated filler in required fields', () => {
  const lesson = lessons.find((item) => item.id === 'ST-101-06');
  const valid = validValues(lesson);
  const field = lesson.lab.data.fields[0].id;
  for (const placeholder of ['', 'x', 'placeholder placeholder placeholder', 'alpha beta gamma '.repeat(12), 'evidence '.repeat(15)]) {
    const result = evaluateLab(lesson.lab.type, { ...valid, [field]: placeholder }, lesson.lab.data, { course });
    assert.equal(result.warning, true, `${lesson.id} placeholder ${JSON.stringify(placeholder)}`);
  }
});
