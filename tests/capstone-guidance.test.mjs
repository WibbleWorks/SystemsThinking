import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const capstone = JSON.parse(readFileSync(resolve(root, 'capstone.json'), 'utf8'));

test('capstone publishes full scale meanings and case-data protections', () => {
  assert.match(capstone.rubric.scale.labels['1'], /major gaps|unsupported claims/i);
  assert.match(capstone.rubric.scale.labels['2'], /partially sound|important omissions/i);
  assert.match(capstone.rubric.scale.labels['3'], /complete, justified, and feasible/i);
  assert.match(capstone.rubric.scale.labels['4'], /evidence-aware|robust to challenge/i);
  assert.match(capstone.dataUseRule, /fictional data/i);
  assert.match(capstone.dataUseRule, /authorisation and sanitisation/i);
  assert.match(capstone.dataUseRule, /own-organisation case.*equivalent protections/i);
});
