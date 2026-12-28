import assert from 'node:assert/strict';
import test from 'node:test';
import { createNavigator, getAdjacentLessons, parseLessonHash } from '../js/navigation.js';

const lessons = [
  { id: 'ST-101-01', number: 1, prerequisites: [] },
  { id: 'ST-101-02', number: 2, prerequisites: ['ST-101-01'] },
  { id: 'ST-101-03', number: 3, prerequisites: ['ST-101-02'] },
];

test('adjacent lessons and hashes preserve course order', () => {
  assert.deepEqual(getAdjacentLessons(lessons, 'ST-101-02').previous.id, 'ST-101-01');
  assert.deepEqual(getAdjacentLessons(lessons, 'ST-101-02').next.id, 'ST-101-03');
  assert.equal(getAdjacentLessons(lessons, 'ST-101-01').previous, null);
  assert.equal(getAdjacentLessons(lessons, 'ST-101-03').next, null);
  assert.equal(parseLessonHash('#lesson=ST-101-02'), 'ST-101-02');
  assert.equal(parseLessonHash('#lesson=ST-101-02%20x'), null);
  assert.equal(parseLessonHash('#other'), null);
});

test('one navigator guard blocks direct hash, search, and previous/next bypasses', () => {
  const rendered = [];
  let hash = '';
  const completed = new Set();
  const navigator = createNavigator({
    lessons,
    canAccess: (id) => id === 'ST-101-01' || completed.has('ST-101-01') && id === 'ST-101-02' || completed.has('ST-101-02') && id === 'ST-101-03',
    render: (id) => rendered.push(id),
    getHash: () => hash,
    setHash: (value) => { hash = value; },
  });
  assert.deepEqual(navigator.goTo('ST-101-03', 'hash'), { ok: false, reason: 'locked', id: 'ST-101-03' });
  assert.deepEqual(navigator.goTo('ST-101-03', 'search'), { ok: false, reason: 'locked', id: 'ST-101-03' });
  assert.deepEqual(navigator.goTo('ST-101-03', 'next'), { ok: false, reason: 'locked', id: 'ST-101-03' });
  assert.deepEqual(rendered, []);
  assert.deepEqual(navigator.goTo('ST-101-01', 'hash'), { ok: true, id: 'ST-101-01' });
  completed.add('ST-101-01');
  assert.deepEqual(navigator.goTo('ST-101-02', 'search'), { ok: true, id: 'ST-101-02' });
  assert.deepEqual(rendered, ['ST-101-01', 'ST-101-02']);
  assert.equal(hash, '#lesson=ST-101-02');
  assert.deepEqual(navigator.goTo('UNKNOWN', 'hash'), { ok: false, reason: 'unknown', id: 'UNKNOWN' });
});

test('start resumes a valid accessible hash or falls back to the first lesson', () => {
  let hash = '#lesson=ST-101-02';
  const rendered = [];
  const navigator = createNavigator({
    lessons,
    canAccess: (id) => id === 'ST-101-01',
    render: (id) => rendered.push(id),
    getHash: () => hash,
    setHash: (value) => { hash = value; },
  });
  assert.deepEqual(navigator.start(), { ok: true, id: 'ST-101-01', reason: 'fallback' });
  assert.deepEqual(rendered, ['ST-101-01']);
});
