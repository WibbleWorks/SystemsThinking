import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { evaluateCapstone } from '../js/capstone.js';

const root = resolve(import.meta.dirname, '..');
const capstone = JSON.parse(readFileSync(resolve(root, 'capstone.json'), 'utf8'));
const ids = capstone.rubric.criteria.map((criterion) => criterion.id);
const scores = (value) => Object.fromEntries(ids.map((id) => [id, value]));

test('capstone passes at 18 with no zero and risk criterion satisfied', () => {
  const result = evaluateCapstone(capstone, scores(3));
  assert.equal(result.total, 18);
  assert.equal(result.maximumTotal, 24);
  assert.equal(result.noZero, true);
  assert.equal(result.riskMinimumMet, true);
  assert.equal(result.passed, true);
});

test('capstone accepts a perfect score but never auto-passes the assessment mode', () => {
  const result = evaluateCapstone(capstone, scores(4));
  assert.equal(result.total, 24);
  assert.equal(result.passed, true);
  assert.equal(capstone.autoPassAllowed, false);
  assert.equal(capstone.assessmentMode, 'independent-human-review-required');
});

test('risk minimum and no-zero rules cannot be offset by a high total', () => {
  const lowRisk = { ...scores(4), C6: 1 };
  const riskResult = evaluateCapstone(capstone, lowRisk);
  assert.equal(riskResult.total, 21);
  assert.equal(riskResult.riskMinimumMet, false);
  assert.equal(riskResult.passed, false);
  const zero = { ...scores(4), C2: 0 };
  const zeroResult = evaluateCapstone(capstone, zero);
  assert.equal(zeroResult.noZero, false);
  assert.equal(zeroResult.passed, false);
});

test('total below 18 and critical issues require revision', () => {
  const low = evaluateCapstone(capstone, { ...scores(3), C1: 2, C2: 2, C3: 2 });
  assert.equal(low.total, 15);
  assert.equal(low.passed, false);
  const critical = evaluateCapstone(capstone, scores(4), { criticalIssue: true });
  assert.equal(critical.total, 24);
  assert.equal(critical.criticalRevisionRequired, true);
  assert.equal(critical.passed, false);
});

test('capstone rejects missing, extra, and invalid criterion scores', () => {
  assert.throws(() => evaluateCapstone(capstone, { C1: 3 }), /criterion/i);
  assert.throws(() => evaluateCapstone(capstone, { ...scores(3), EXTRA: 4 }), /criterion/i);
  assert.throws(() => evaluateCapstone(capstone, { ...scores(3), C1: 5 }), /0.*4|range/i);
  assert.throws(() => evaluateCapstone(capstone, { ...scores(3), C1: 2.5 }), /integer/i);
});
