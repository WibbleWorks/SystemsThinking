import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  certificateEligible,
  createCertificateModel,
  dueReviews,
  getReviewIds,
  normaliseReviewSchedule,
  reviewScheduled,
} from '../js/study-tools.js';

const root = resolve(import.meta.dirname, '..');
const course = { course: { title: 'Systems Thinking & Design' }, levels: [{ id: '101', lessons: [{ id: 'ST-101-01' }, { id: 'ST-101-02' }] }] };
const now = new Date('2026-12-27T00:00:00.000Z');
const Q1 = 'ST-101-01-Q1';
const Q2 = 'ST-101-01-Q2';
const Q3 = 'ST-101-01-Q3';

test('incorrect review is due immediately and correct answers advance 1/3/7-day intervals', () => {
  let schedule = {};
  schedule = reviewScheduled(schedule, Q1, false, now);
  assert.equal(schedule[Q1].intervalDays, 0);
  assert.equal(schedule[Q1].dueAt, now.toISOString());
  schedule = reviewScheduled(schedule, Q1, true, now);
  assert.equal(schedule[Q1].intervalDays, 1);
  assert.equal(schedule[Q1].dueAt, '2026-12-28T00:00:00.000Z');
  schedule = reviewScheduled(schedule, Q1, true, new Date('2026-12-28T00:00:00.000Z'));
  assert.equal(schedule[Q1].intervalDays, 3);
  assert.equal(schedule[Q1].dueAt, '2026-12-31T00:00:00.000Z');
  schedule = reviewScheduled(schedule, Q1, true, new Date('2026-12-31T00:00:00.000Z'));
  assert.equal(schedule[Q1].intervalDays, 7);
  assert.equal(schedule[Q1].dueAt, '2027-01-07T00:00:00.000Z');
});

test('due reviews and review IDs combine queue and schedule without duplicates', () => {
  let schedule = {};
  schedule = reviewScheduled(schedule, Q2, false, now);
  schedule = reviewScheduled(schedule, Q3, true, now);
  assert.deepEqual(dueReviews(schedule, now), [Q2]);
  assert.deepEqual(dueReviews(schedule, new Date('2026-12-28T00:00:00.000Z')), [Q2, Q3]);
  const progress = { reviewQueue: [Q1, Q2], reviewSchedule: schedule };
  assert.deepEqual(getReviewIds(progress, now), [Q1, Q2]);
  assert.deepEqual(getReviewIds(progress, new Date('2026-12-28T00:00:00.000Z')), [Q1, Q2, Q3]);
});

test('review schedule validation rejects invalid intervals and dates', () => {
  assert.throws(() => normaliseReviewSchedule({ [Q1]: { intervalDays: 99, repetitions: 1, dueAt: 'bad', lastReviewed: 'bad' } }), /interval|date/i);
  assert.throws(() => normaliseReviewSchedule({ [Q1]: { intervalDays: 1, repetitions: -1, dueAt: '2026-12-28', lastReviewed: '2026-12-27' } }), /repetitions/i);
  assert.throws(() => normaliseReviewSchedule({ [Q1]: { intervalDays: 3, repetitions: 1, dueAt: '2026-12-30', lastReviewed: '2026-12-27' } }), /inconsistent/i);
  assert.throws(() => normaliseReviewSchedule({ [Q1]: { intervalDays: 1, repetitions: 1, dueAt: '2026-12-30', lastReviewed: '2026-12-27' } }), /due date/i);
});

test('certificate requires every lesson and produces an accessible model', () => {
  const partial = { completedLessons: ['ST-101-01'], quizAttempts: { 'ST-101-01': [{ passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' }] } };
  assert.equal(certificateEligible(partial, course), false, 'A partial-course slice must never issue a completion certificate');
  const fullCourse = {
    course: { title: 'Systems Thinking & Design' },
    levels: [{ id: '101', name: 'Foundations', passingScore: 60, lessons: Array.from({ length: 30 }, (_, index) => ({ id: `ST-101-${String(index + 1).padStart(2, '0')}`, number: index + 1, prerequisites: [] })) }],
  };
  const attempts = Object.fromEntries(fullCourse.levels[0].lessons.map((lesson) => [lesson.id, [{ passed: true, score: 100, completedAt: '2026-12-27T00:00:00Z' }]]));
  const progress = {
    completedLessons: fullCourse.levels[0].lessons.map((lesson) => lesson.id),
    quizAttempts: attempts,
    completionEvidence: Object.fromEntries(Object.entries(attempts).map(([id, history]) => [id, history[0]])),
  };
  progress.completedLessons.pop();
  assert.equal(certificateEligible(progress, fullCourse), false);
  assert.throws(() => createCertificateModel(fullCourse, progress, { learnerName: 'A', issuedAt: now.toISOString() }), /complete/i);
  progress.completedLessons.push('ST-101-30');
  assert.equal(certificateEligible(progress, fullCourse), true);
  const model = createCertificateModel(fullCourse, progress, { learnerName: '  Ada Learner  ', issuedAt: now.toISOString() });
  assert.equal(model.learnerName, 'Ada Learner');
  assert.equal(model.courseTitle, 'Systems Thinking & Design');
  assert.equal(model.lessonsCompleted, 30);
  assert.equal(model.totalLessons, 30);
  assert.equal(model.issuedAt, now.toISOString());
  assert.equal(createCertificateModel(fullCourse, progress, { learnerName: ' ', issuedAt: now.toISOString() }).learnerName, 'Independent learner');
  assert.throws(() => createCertificateModel(fullCourse, progress, { learnerName: 'x'.repeat(81), issuedAt: now.toISOString() }), /name/i);
});
