import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const css = readFileSync(resolve(root, 'styles.css'), 'utf8');

test('shell provides accessible landmarks, labels, and local assets', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /name="viewport" content="width=device-width, initial-scale=1"/);
  assert.match(html, /class="skip-link" href="#main-content"/);
  assert.match(html, /<nav[^>]*aria-label="Course lessons"/);
  assert.match(html, /<main id="main-content" tabindex="-1"/);
  assert.match(html, /<label for="lesson-search"/);
  assert.match(html, /id="lesson-search" type="search"/);
  assert.match(html, /id="theme-toggle" type="button"/);
  assert.match(html, /id="menu-toggle" type="button" aria-expanded="false"/);
  assert.match(html, /src="\.\/course-data\.js"/);
  assert.match(html, /<script src="\.\/course-bundle\.js"><\/script>/);
  assert.doesNotMatch(html, /type="module"/);
  assert.doesNotMatch(html, /on(click|change|input|load)=/i);
});

test('styles implement the field-manual direction and responsive accessibility basics', () => {
  assert.match(css, /--paper:/);
  assert.match(css, /--ink:/);
  assert.match(css, /--teal:/);
  assert.match(css, /--orange:/);
  assert.match(css, /Playfair Display/);
  assert.match(css, /Source Serif 4/);
  assert.match(css, /JetBrains Mono/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(max-width: 800px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /min-height: 44px/);
  assert.match(css, /skip-link/);
});
