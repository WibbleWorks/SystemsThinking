import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

function scriptSteps(scriptName) {
  const script = pkg.scripts[scriptName];
  assert.equal(typeof script, 'string', `${scriptName} must be declared in package.json`);
  return script.split(/\s*&&\s*/).map((command) => command.trim());
}

function commandIndex(steps, command, scriptName) {
  const index = steps.indexOf(command);
  assert.notEqual(index, -1, `${scriptName} is missing the exact command: ${command}`);
  return index;
}

function isWritingTestOrBuild(command) {
  if (command === 'npm test' || command === 'npm run build' || command === 'npm run bundle') return true;
  if (/^npm run test:/.test(command)) return true;
  return /^node scripts\/build-/.test(command) && !/(?:^|\s)--check(?:\s|$)/.test(command);
}

test('validation and generated drift checks run before every writing test or build', () => {
  for (const [scriptName, validationCommand] of [
    ['check', 'npm run validate'],
    ['check:final', 'npm run validate:final'],
  ]) {
    const steps = scriptSteps(scriptName);
    const validationIndex = commandIndex(steps, validationCommand, scriptName);
    const driftIndex = commandIndex(steps, 'npm run build:check', scriptName);
    commandIndex(steps, 'npm test', scriptName);
    const writingIndexes = steps
      .map((command, index) => ({ command, index }))
      .filter(({ command }) => isWritingTestOrBuild(command));

    assert.ok(writingIndexes.length > 0, `${scriptName} must contain its real writing test commands`);
    for (const { command, index } of writingIndexes) {
      assert.ok(validationIndex < index, `${validationCommand} must run before ${command} in ${scriptName}`);
      assert.ok(driftIndex < index, `npm run build:check must run before ${command} in ${scriptName}`);
    }
  }
});

test('script command lookup rejects absent commands instead of comparing -1 positions', () => {
  assert.throws(
    () => commandIndex(['npm test'], 'npm run build:check', 'fixture'),
    /missing the exact command: npm run build:check/,
  );
  assert.throws(
    () => commandIndex(['npm run build:check'], 'npm test', 'fixture'),
    /missing the exact command: npm test/,
  );
});

test('declared Node engine satisfies the accessibility test dependency', () => {
  const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
  assert.equal(pkg.engines.node, '>=22.12.0');
  assert.equal(lock.packages[''].engines.node, pkg.engines.node);
  assert.equal(lock.packages['node_modules/@axe-core/playwright'].engines.node, '>=22.12.0');
});

test('clean-checkout CI installs Chromium and runs every required gate in order', () => {
  const workflowPath = resolve(root, '.github/workflows/course.yml');
  assert.equal(existsSync(workflowPath), true, 'course.yml workflow must exist');
  const workflow = readFileSync(workflowPath, 'utf8');

  assert.match(workflow, /- uses: actions\/checkout@v\d+/);
  assert.match(workflow, /\buses: actions\/setup-node@v\d+/);
  assert.match(workflow, /node-version:\s*['"]>=22\.12\.0['"]/);

  const runCommands = Array.from(
    workflow.matchAll(/^[ \t]*run:[ \t]*(\S.*?)[ \t]*$/gm),
    (match) => match[1],
  );
  assert.deepEqual(runCommands, [
    'npm ci',
    'npx playwright install --with-deps chromium',
    'npm run validate:final',
    'node scripts/build-course-data.mjs --check',
    'node scripts/build-browser-bundle.mjs --check',
    'npm run check:final',
  ]);
});
