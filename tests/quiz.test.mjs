import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  addReviewItems,
  clearReviewItem,
  createQuiz,
  sampleQuestions,
  scoreAttempt,
  scoreQuestion,
  shuffle,
} from '../js/quiz.js';

const root = resolve(import.meta.dirname, '..');
const lesson = JSON.parse(readFileSync(resolve(root, 'tests/fixtures/valid-lesson.json'), 'utf8'));
const [mc, multi, ordering, numeric, constructed, analysis, failure, artifact] = lesson.quiz.questions;

function seeded(seed = 1) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

test('shuffle and sampling are deterministic, bounded, and do not mutate the bank', () => {
  const bank = [...lesson.quiz.questions];
  const original = JSON.stringify(bank);
  const first = sampleQuestions(bank, 5, seeded(7));
  const second = sampleQuestions(bank, 5, seeded(7));
  assert.deepEqual(first.map((question) => question.id), second.map((question) => question.id));
  assert.equal(first.length, 5);
  assert.equal(new Set(first.map((question) => question.id)).size, 5);
  assert.equal(JSON.stringify(bank), original);
  assert.deepEqual(shuffle([1, 2, 3], seeded(7)), shuffle([1, 2, 3], seeded(7)));
  assert.throws(() => shuffle([1, 2], () => 2), /random/i);
});

test('createQuiz samples five and preserves answer keys while shuffling display options', () => {
  const quiz = createQuiz(lesson, seeded(11));
  assert.equal(quiz.questions.length, 5);
  for (const question of quiz.questions) {
    const source = lesson.quiz.questions.find((item) => item.id === question.id);
    assert.deepEqual(question.correctOptionIds, source.correctOptionIds);
    assert.deepEqual(question.correctOrder, source.correctOrder);
    if (source.options) assert.deepEqual([...question.options.map((option) => option.id)].sort(), [...source.options.map((option) => option.id)].sort());
  }
});

test('multiple-choice and multi-select scoring uses exact answers', () => {
  assert.deepEqual(scoreQuestion(mc, 'a'), { earned: 1, possible: 1, correct: true, selfAssessed: false, explanation: mc.explanation });
  assert.equal(scoreQuestion(mc, 'b').correct, false);
  assert.equal(scoreQuestion(multi, ['c', 'a']).correct, true);
  assert.equal(scoreQuestion(multi, ['a']).earned, 0);
  assert.equal(scoreQuestion(multi, ['a', 'b', 'c']).earned, 0);
});

test('ordering and numeric scoring handle sequence, strings, and tolerance', () => {
  assert.equal(scoreQuestion(ordering, ['collect', 'assemble', 'evaluate']).correct, true);
  assert.equal(scoreQuestion(ordering, ['assemble', 'collect', 'evaluate']).correct, false);
  assert.equal(scoreQuestion(numeric, 42).correct, true);
  assert.equal(scoreQuestion(numeric, '42.4').correct, true);
  assert.equal(scoreQuestion(numeric, 42.6).correct, false);
  assert.equal(scoreQuestion(numeric, 'not-a-number').correct, false);
});

test('constructed responses are explicitly formative and rubric-scored', () => {
  const full = scoreQuestion(constructed, { response: 'Missing current evidence makes the answer unsafe', criteria: [true, true] });
  assert.equal(full.earned, 2);
  assert.equal(full.possible, 2);
  assert.equal(full.selfAssessed, true);
  const partial = scoreQuestion(constructed, { response: 'Missing evidence', criteria: [true, false] });
  assert.equal(partial.earned, 1);
  const empty = scoreQuestion(constructed, { response: '', criteria: [true, true] });
  assert.equal(empty.earned, 0);
  assert.equal(scoreQuestion(artifact, { response: 'Add permissions and outcomes', criteria: [true, true, true] }).possible, 3);
});

test('attempt scoring computes percentage, pass status, concepts, and unanswered zeros', () => {
  const responses = {
    [mc.id]: 'a',
    [multi.id]: ['a', 'c'],
    [ordering.id]: ['collect', 'assemble', 'evaluate'],
    [numeric.id]: 42,
    [constructed.id]: { response: 'Fluency omits current permissioned evidence', criteria: [true, true] },
    [analysis.id]: 'a',
    [failure.id]: ['a', 'b'],
    [artifact.id]: { response: 'Add permission and decision outcomes', criteria: [true, true, true] },
  };
  const perfect = scoreAttempt(lesson, responses);
  assert.equal(perfect.percent, 100);
  assert.equal(perfect.passed, true);
  assert.equal(perfect.selfAssessed, true);
  assert.equal(perfect.details.length, 8);
  const partial = scoreAttempt(lesson, { [mc.id]: 'a' }, lesson.quiz.questions.slice(0, 5));
  assert.equal(partial.earned, 1);
  assert.equal(partial.possible, 6);
  assert.equal(partial.percent, 17);
  assert.equal(partial.passed, false);
  assert.equal(partial.details.filter((detail) => detail.earned === 0).length, 4);
});

test('constructed-response prompts are separated from scored objective sampling and pass boundaries', () => {
  for (const file of ['lessons/phd/ST-PHD-25.json', 'lessons/phd/ST-PHD-30.json']) {
    const lesson = JSON.parse(readFileSync(resolve(root, file), 'utf8'));
    const quiz = createQuiz(lesson, seeded(13));
    assert.equal(quiz.questions.length, 5, lesson.id);
    assert.equal(quiz.questions.some((question) => question.type === 'constructed-response'), false, `${lesson.id} scored sample must contain only objective questions`);
    assert.ok(quiz.formativeQuestions.length >= 1, `${lesson.id} keeps constructed-response prompts as separate formative practice`);
    const responses = Object.fromEntries(quiz.questions.map((question, index) => [question.id, index < 4 ? (question.type === 'numeric' ? question.answer : question.type === 'ordering' ? question.correctOrder : question.type === 'multi-select' ? question.correctOptionIds : question.correctOptionIds[0]) : (question.type === 'numeric' ? -999 : question.type === 'ordering' ? [...question.correctOrder].reverse() : question.type === 'multi-select' ? [] : 'wrong')]));
    const result = scoreAttempt(lesson, responses, quiz.questions);
    assert.equal(result.earned, 4);
    assert.equal(result.possible, 5);
    assert.equal(result.percent, 80);
    assert.equal(result.passed, true, `${lesson.id} must pass at 4/5 objective questions for an 80% threshold`);
    assert.equal(result.selfAssessed, false);
    assert.equal(result.details.some((detail) => detail.selfAssessed), false);
  }
});

test('pass comparison uses the unrounded percentage rather than a rounded display value', () => {
  const questions = Array.from({ length: 200 }, (_, index) => ({
    id: `Q${index}`,
    type: 'numeric',
    cognitiveLevel: 'application',
    question: 'Is the answer 1?',
    explanation: 'The answer is 1.',
    difficulty: 'easy',
    concept: 'boundary',
    answer: 1,
    tolerance: 0,
    unit: 'units',
  }));
  const boundaryLesson = { quiz: { passingScore: 60, questions } };
  const responses = Object.fromEntries(questions.map((question, index) => [question.id, index < 119 ? 1 : 0]));
  const result = scoreAttempt(boundaryLesson, responses, questions);
  assert.equal(result.earned, 119);
  assert.equal(result.possible, 200);
  assert.equal(result.percent, 60);
  assert.equal(result.passed, false);
});

test('review queue adds missed items once and clears them after a later correct answer', () => {
  let queue = [];
  queue = addReviewItems(queue, [{ questionId: mc.id, correct: false }, { questionId: multi.id, correct: false }, { questionId: mc.id, correct: false }], 500);
  assert.deepEqual(queue, [mc.id, multi.id]);
  queue = addReviewItems(queue, [{ questionId: mc.id, correct: true }], 500);
  assert.deepEqual(queue, [mc.id, multi.id]);
  queue = clearReviewItem(queue, mc.id, true);
  assert.deepEqual(queue, [multi.id]);
  queue = clearReviewItem(queue, multi.id, false);
  assert.deepEqual(queue, [multi.id]);
});
