import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { flattenLessons } from '../js/course.js';
import { loadCourse } from '../scripts/build-course-data.mjs';

const root = resolve(import.meta.dirname, '..');
const register = readFileSync(resolve(root, 'docs/sources/source-register.md'), 'utf8');
const matrix = readFileSync(resolve(root, 'docs/sources/lesson-currency-matrix.md'), 'utf8');
const verification = readFileSync(resolve(root, 'docs/sources/verification-2026-12.md'), 'utf8');
const course = loadCourse(root);
const lessons = flattenLessons(course);

const registerIds = new Set([...register.matchAll(/^\|\s*(S\d+)\s*\|/gm)].map((match) => match[1]));

test('source register catalogs foundational references with claim types and review status', () => {
  assert.ok(registerIds.size >= 20);
  for (const id of ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11']) {
    assert.ok(registerIds.has(id), `missing register source ${id}`);
  }
  assert.match(register, /Claim type/);
  assert.match(register, /Review status/);
  assert.match(register, /Exclusions/);
});

test('every lesson citation resolves to a registered source', () => {
  for (const lesson of lessons) {
    assert.ok(lesson.sources.length >= 1, lesson.id);
    for (const source of lesson.sources) {
      assert.ok(registerIds.has(source.id), `${lesson.id} cites unknown source ${source.id}`);
      assert.ok(typeof source.title === 'string' && source.title.trim().length > 5, `${lesson.id} ${source.id} needs title`);
      const registerTitle = register.match(new RegExp(`^\\|\\s*${source.id}\\s*\\|\\s*(.*?)\\s*\\|`, 'm'))?.[1]?.replace(/\*/g, '');
      assert.equal(source.title, registerTitle, `${lesson.id} ${source.id} title must match the source register`);
    }
  }
});

test('currency matrix covers all 30 lessons and keeps human review explicit', () => {
  const rows = [...matrix.matchAll(/^\|\s*(ST-(?:101|201|301|401|PHD)-\d{2})\s*\|/gm)].map((match) => match[1]);
  assert.deepEqual(rows, lessons.map((lesson) => lesson.id));
  assert.match(matrix, /OPEN/);
  assert.match(matrix, /Currency rule/);
  assert.match(verification, /Open review gates/i);
  assert.match(verification, /100 \+ \(12 - 10\) × 10 = 120/);
  assert.match(verification, /0\.5 × 50 \+ 0\.5 × 10 - 40 = -10/);
  assert.match(verification, /100 - 55 - 20 - 10 = 15/);
  assert.match(verification, /50 \+ 12 - 10 = 52/);
  assert.match(verification, /does not claim completed external source-currency certification/i);
});

test('lesson data avoids unverified current vendor pricing, limits, and market claims', () => {
  const forbidden = [/\$\d+(?:\.\d+)?\s*(?:\/|per)\s*(?:million|1m|month|seat|user)/i, /guaranteed (?:market|regulatory|compliance)/i];
  for (const lesson of lessons) {
    const payload = JSON.stringify(lesson);
    for (const pattern of forbidden) assert.doesNotMatch(payload, pattern, lesson.id);
  }
});
