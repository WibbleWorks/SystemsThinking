import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const testResults = resolve(root, 'test-results');
mkdirSync(testResults, { recursive: true });

function makeBuilderFixture(t) {
  const fixtureRoot = mkdtempSync(resolve(testResults, 'browser-build-'));
  t.after(() => rmSync(fixtureRoot, { recursive: true, force: true }));
  mkdirSync(resolve(fixtureRoot, 'scripts'));
  copyFileSync(
    resolve(root, 'scripts/build-browser-bundle.mjs'),
    resolve(fixtureRoot, 'scripts/build-browser-bundle.mjs'),
  );
  writeFileSync(
    resolve(fixtureRoot, 'browser-entry.js'),
    'globalThis.SystemsCourse = { fixture: "browser-build" };\n',
  );
  return fixtureRoot;
}

function runBuilder(fixtureRoot, args = [], outfile) {
  const env = { ...process.env };
  delete env.COURSE_BUNDLE_OUTFILE;
  if (outfile) env.COURSE_BUNDLE_OUTFILE = outfile;
  return spawnSync(
    process.execPath,
    [resolve(fixtureRoot, 'scripts/build-browser-bundle.mjs'), ...args],
    { cwd: fixtureRoot, encoding: 'utf8', env },
  );
}

function assertBuildSucceeds(result) {
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

test('no-argument build writes the default bundle and --check leaves it byte-identical', (t) => {
  const fixtureRoot = makeBuilderFixture(t);
  const committedBundle = resolve(fixtureRoot, 'course-bundle.js');

  assertBuildSucceeds(runBuilder(fixtureRoot));
  assert.equal(existsSync(committedBundle), true);
  const before = readFileSync(committedBundle);

  assertBuildSucceeds(runBuilder(fixtureRoot, ['--check']));
  assert.deepEqual(readFileSync(committedBundle), before);
});

test('--check rejects a stale committed bundle even when COURSE_BUNDLE_OUTFILE is known-good', (t) => {
  const fixtureRoot = makeBuilderFixture(t);
  const committedBundle = resolve(fixtureRoot, 'course-bundle.js');
  const isolatedOutfile = resolve(fixtureRoot, 'known-good-bundle.js');

  assertBuildSucceeds(runBuilder(fixtureRoot, [], isolatedOutfile));
  assert.equal(existsSync(committedBundle), false, 'isolated writing must not create the committed bundle');
  const knownGoodBefore = readFileSync(isolatedOutfile);
  const stale = Buffer.from('// stale committed bundle\n');
  writeFileSync(committedBundle, stale);

  const result = runBuilder(fixtureRoot, ['--check'], isolatedOutfile);

  assert.equal(result.status, 1, result.stdout || result.stderr);
  assert.match(result.stderr, /generated file drift/i);
  assert.match(result.stderr, /out of date/i);
  assert.deepEqual(readFileSync(committedBundle), stale, '--check must not rewrite stale committed output');
  assert.deepEqual(readFileSync(isolatedOutfile), knownGoodBefore, '--check must not rewrite the isolated outfile');
});

test('an unknown argument is rejected instead of defaulting to a writing build', (t) => {
  const fixtureRoot = makeBuilderFixture(t);
  const committedBundle = resolve(fixtureRoot, 'course-bundle.js');

  const result = runBuilder(fixtureRoot, ['--chek']);

  assert.equal(result.status, 1, result.stdout || result.stderr);
  assert.match(result.stderr, /usage:.*\[--check\]/i);
  assert.equal(existsSync(committedBundle), false, 'an invalid argument must not write a bundle');
});

test('an unknown argument combined with --check is rejected without writing', (t) => {
  const fixtureRoot = makeBuilderFixture(t);
  const committedBundle = resolve(fixtureRoot, 'course-bundle.js');
  assertBuildSucceeds(runBuilder(fixtureRoot));
  const before = readFileSync(committedBundle);

  const result = runBuilder(fixtureRoot, ['--check', '--chek']);

  assert.equal(result.status, 1, result.stdout || result.stderr);
  assert.match(result.stderr, /usage:.*\[--check\]/i);
  assert.deepEqual(readFileSync(committedBundle), before);
});
