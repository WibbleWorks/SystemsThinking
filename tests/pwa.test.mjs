import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.webmanifest'), 'utf8'));
const worker = readFileSync(resolve(root, 'sw.js'), 'utf8');
const main = readFileSync(resolve(root, 'main.js'), 'utf8');

test('web manifest and service worker use unique local metadata and assets', () => {
  assert.equal(manifest.name, 'Systems Thinking & Design — Strategy & Design Field Manual');
  assert.equal(manifest.start_url, './index.html');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some((icon) => icon.src === './icon.svg'));
  assert.match(worker, /systems-thinking-v1/);
  assert.match(main, /serviceWorker\.register\('\.\/sw\.js'\)/);
  assert.match(main, /location\.protocol/);
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
});

test('all precache assets exist locally and no runtime CDN is required', () => {
  const match = worker.match(/const ASSETS = (\[[\s\S]*?\]);/);
  assert.ok(match, 'ASSETS array found');
  const assets = vm.runInNewContext(match[1]);
  assert.ok(assets.length >= 15);
  assert.ok(assets.includes('./course-bundle.js'), 'classic browser bundle is precached');
  for (const asset of assets) {
    assert.doesNotMatch(asset, /^https?:/);
    const path = asset === './' ? 'index.html' : asset.replace(/^\.\//, '');
    assert.ok(existsSync(resolve(root, path)), `Missing precache asset ${asset}`);
  }
});

test('service worker installs, removes old caches, and serves offline navigation fallback', async () => {
  const listeners = {};
  const installed = [];
  const deleted = [];
  const cache = {
    addAll: async (assets) => { installed.push(...assets); },
    put: async () => {},
  };
  const context = {
    self: {
      location: { origin: 'https://course.test' },
      addEventListener: (type, callback) => { listeners[type] = callback; },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() },
    },
    caches: {
      open: async () => cache,
      match: async (request) => {
        const url = typeof request === 'string' ? request : request.url;
        return url.includes('index.html') || url === './' ? { body: 'offline index', status: 200 } : undefined;
      },
      keys: async () => ['systems-thinking-v1', 'systems-thinking-v0'],
      delete: async (name) => { deleted.push(name); return true; },
    },
    fetch: async () => { throw new Error('offline'); },
    console,
    Promise,
    URL,
    setTimeout,
  };
  vm.runInNewContext(worker, context);

  let installPromise;
  listeners.install({ waitUntil: (promise) => { installPromise = promise; } });
  await installPromise;
  assert.ok(installed.includes('./index.html'));
  assert.ok(installed.includes('./course-data.js'));

  let activatePromise;
  listeners.activate({ waitUntil: (promise) => { activatePromise = promise; } });
  await activatePromise;
  assert.deepEqual(deleted, ['systems-thinking-v0']);

  let responsePromise;
  listeners.fetch({
    request: { method: 'GET', url: 'https://course.test/index.html', mode: 'navigate' },
    respondWith: (promise) => { responsePromise = promise; },
    waitUntil: () => {},
  });
  const response = await responsePromise;
  assert.equal(response.body, 'offline index');
  assert.equal(response.status, 200);
});

test('online requests revalidate stale cached assets instead of serving them indefinitely', async () => {
  const listeners = {};
  const puts = [];
  let fetches = 0;
  const context = {
    self: {
      location: { origin: 'https://course.test' },
      addEventListener: (type, callback) => { listeners[type] = callback; },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() },
    },
    caches: {
      open: async () => ({ put: async (request, response) => { puts.push({ request, response }); } }),
      match: async () => ({ body: 'stale asset', status: 200 }),
      keys: async () => ['systems-thinking-v1'],
      delete: async () => true,
    },
    fetch: async () => {
      fetches += 1;
      return { ok: true, status: 200, body: 'fresh asset', clone: () => ({ body: 'fresh asset', status: 200 }) };
    },
    console,
    Promise,
    URL,
    setTimeout,
  };
  vm.runInNewContext(worker, context);
  let responsePromise;
  listeners.fetch({
    request: { method: 'GET', url: 'https://course.test/js/course.js', mode: 'same-origin' },
    respondWith: (promise) => { responsePromise = promise; },
    waitUntil: () => {},
  });
  const response = await responsePromise;
  assert.equal(response.body, 'fresh asset');
  assert.equal(fetches, 1);
  assert.equal(puts.length, 1);
});

test('HTTP errors use cached navigation or assets without HTML asset substitution', async () => {
  const listeners = {};
  const context = {
    self: {
      location: { origin: 'https://course.test' },
      addEventListener: (type, callback) => { listeners[type] = callback; },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() },
    },
    caches: {
      open: async () => ({ put: async () => { throw new Error('HTTP errors must not be cached'); } }),
      match: async (request) => {
        const key = typeof request === 'string' ? request : request.url;
        if (key === './index.html') return { body: 'cached index', status: 200, ok: true };
        if (key === 'https://course.test/styles.css') return { body: 'cached css', status: 200, ok: true };
        return undefined;
      },
      keys: async () => ['systems-thinking-v1'],
      delete: async () => true,
    },
    fetch: async () => ({ ok: false, status: 503, body: 'unavailable' }),
    Response: { error: () => ({ type: 'error', status: 0 }) },
    console,
    Promise,
    URL,
    setTimeout,
  };
  vm.runInNewContext(worker, context);
  async function request(url, mode) {
    let responsePromise;
    listeners.fetch({ request: { method: 'GET', url, mode }, respondWith: (promise) => { responsePromise = promise; }, waitUntil: () => {} });
    return responsePromise;
  }
  const navigation = await request('https://course.test/index.html', 'navigate');
  assert.equal(navigation.body, 'cached index');
  const style = await request('https://course.test/styles.css', 'same-origin');
  assert.equal(style.body, 'cached css');
  const missing = await request('https://course.test/missing.js', 'same-origin');
  assert.equal(missing.status, 503);
  assert.equal(missing.body, 'unavailable');
});
