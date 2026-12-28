import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { flattenLessons, formatMinutes, sanitizeHtml, searchLessons } from '../js/course.js';

const root = resolve(import.meta.dirname, '..');
const context = {};
vm.runInNewContext(readFileSync(resolve(root, 'course-data.js'), 'utf8'), context);
const course = JSON.parse(JSON.stringify(context.SYSTEMS_COURSE));
const lessons = flattenLessons(course);

test('flattenLessons preserves all 30 lessons and adds level metadata', () => {
  assert.equal(lessons.length, 30);
  assert.equal(lessons[0].levelId, '101');
  assert.equal(lessons[0].levelPassingScore, 60);
  assert.equal(lessons.at(-1).levelId, 'PhD');
  assert.equal(lessons.at(-1).levelPassingScore, 80);
});

test('search matches titles, concepts, and content case-insensitively', () => {
  assert.equal(searchLessons(lessons, '').length, 30);
  assert.ok(searchLessons(lessons, 'WARDLEY').some((lesson) => lesson.id === 'ST-301-14'));
  assert.ok(searchLessons(lessons, 'feedback').some((lesson) => lesson.id === 'ST-101-04'));
  assert.ok(searchLessons(lessons, 'ST-401-24').some((lesson) => lesson.id === 'ST-401-24'));
  assert.equal(searchLessons(lessons, 'no-such-concept-xyz').length, 0);
});

test('formatMinutes handles minutes, whole hours, and mixed durations', () => {
  assert.equal(formatMinutes(35), '35 min');
  assert.equal(formatMinutes(60), '1 hr');
  assert.equal(formatMinutes(90), '1 hr 30 min');
  assert.equal(formatMinutes(300), '5 hr');
});

test('sanitizeHtml preserves a small allowlist of formatting', () => {
  assert.equal(sanitizeHtml('<p><strong>Safe</strong></p><ul><li>One</li></ul>'), '<p><strong>Safe</strong></p><ul><li>One</li></ul>');
  assert.equal(sanitizeHtml(null), '');
});

test('sanitizeHtml neutralises scripts, event handlers, unknown tags, and javascript URLs', () => {
  const result = sanitizeHtml('<script>alert(1)</script><img src=x onerror=alert(1)><p onclick="evil()">Text</p><a href="javascript:alert(1)">Bad</a>');
  assert.doesNotMatch(result, /<script|<img|onclick|javascript:/i);
  assert.doesNotMatch(result, /alert\(1\)/);
  assert.match(result, /Text/);
  assert.match(result, /Bad/);
});

test('sanitizeHtml emits only strict safe links and drops other attributes', () => {
  const safe = sanitizeHtml('<a href="https://example.com/docs">Docs</a>');
  assert.equal(safe, '<a href="https://example.com/docs" rel="noopener noreferrer nofollow">Docs</a>');
  const attacked = sanitizeHtml('<a href="https://example.com" onclick="evil()">Docs</a>');
  assert.equal(attacked, '<a>Docs</a>');
  const mail = sanitizeHtml('<a href="mailto:course@example.com">Email</a>');
  assert.match(mail, /^<a href="mailto:course@example.com" rel="noopener noreferrer nofollow">Email<\/a>$/);
});
