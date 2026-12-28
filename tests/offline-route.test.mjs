import assert from 'node:assert/strict';
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { chromium } from 'playwright';
import { startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const worker = readFileSync(resolve(root, 'sw.js'), 'utf8');
const origin = 'https://course.test';

function mockResponse(body, {
  url = `${origin}/index.html`,
  contentType = 'text/html; charset=utf-8',
  ok = true,
  status = 200,
} = {}) {
  const response = {
    body,
    url,
    ok,
    status,
    headers: { get: (name) => name.toLowerCase() === 'content-type' ? contentType : null },
  };
  response.clone = () => mockResponse(body, { url, contentType, ok, status });
  return response;
}

function cacheKey(key) {
  return typeof key === 'string' ? key : key.url;
}

function createWorkerHarness(fetchImpl, initialEntries = {}, onPut) {
  const listeners = {};
  const entries = new Map(Object.entries(initialEntries));
  const puts = [];
  const cache = {
    addAll: async () => {},
    put: async (key, response) => {
      puts.push({ key: cacheKey(key), response });
      if (onPut) await onPut(key, response);
      entries.set(cacheKey(key), response);
    },
  };
  const context = {
    self: {
      location: { origin },
      registration: { scope: `${origin}/` },
      addEventListener: (type, callback) => { listeners[type] = callback; },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() },
    },
    caches: {
      open: async () => cache,
      match: async (key) => entries.get(cacheKey(key)),
      keys: async () => ['systems-thinking-v1'],
      delete: async () => true,
    },
    fetch: fetchImpl,
    Response: { error: () => ({ type: 'error', status: 0, body: '' }) },
    console,
    Promise,
    URL,
    setTimeout,
  };
  vm.runInNewContext(worker, context);

  return {
    entries,
    puts,
    async request(url, mode = 'navigate') {
      let responsePromise;
      listeners.fetch({
        request: { method: 'GET', url, mode },
        respondWith: (promise) => { responsePromise = promise; },
      });
      assert.ok(responsePromise, 'fetch handler must respond to same-origin GET requests');
      return responsePromise;
    },
  };
}

test('direct JSON navigation caches under its own URL and preserves the cached app shell', async () => {
  const url = `${origin}/capstone.json`;
  const cachedIndex = mockResponse('<html>cached course</html>');
  const json = mockResponse('{"id":"ST-CAPSTONE-01"}', { url, contentType: 'application/json' });
  const harness = createWorkerHarness(async () => json, { './index.html': cachedIndex });

  const response = await harness.request(url);

  assert.equal(response, json);
  assert.equal(harness.entries.get('./index.html'), cachedIndex);
  assert.equal(harness.entries.get(url).body, '{"id":"ST-CAPSTONE-01"}');
  assert.deepEqual(harness.puts.map(({ key }) => key), [url]);
});

test('non-navigation requests to the app-shell URL cannot poison the cached shell', async () => {
  const url = `${origin}/index.html`;
  const cachedIndex = mockResponse('<html>cached course</html>');
  const json = mockResponse('{"poisoned":true}', { url, contentType: 'application/json' });
  const harness = createWorkerHarness(async () => json, { './index.html': cachedIndex });

  const response = await harness.request(url, 'cors');

  assert.equal(response, json);
  assert.equal(harness.entries.get('./index.html'), cachedIndex);
  assert.equal(harness.puts.length, 0);
});

test('204 and 206 responses are returned without replacing or erasing the cached shell', async () => {
  const url = `${origin}/index.html`;
  for (const status of [204, 206]) {
    const cachedIndex = mockResponse('<html>cached course</html>');
    const response = mockResponse('', { url, contentType: 'text/html', ok: true, status });
    const harness = createWorkerHarness(async () => response, { './index.html': cachedIndex });
    const result = await harness.request(url);
    assert.equal(result, response);
    assert.equal(harness.entries.get('./index.html'), cachedIndex);
    assert.equal(harness.puts.length, 0);
  }
});

test('non-navigation HTML requests to the app-shell URL cannot overwrite the cached shell', async () => {
  const url = `${origin}/index.html`;
  const cachedIndex = mockResponse('<html>cached course</html>');
  const html = mockResponse('<html>poisoned shell</html>', { url, contentType: 'text/html' });
  const harness = createWorkerHarness(async () => html, { './index.html': cachedIndex });
  const response = await harness.request(url, 'cors');
  assert.equal(response, html);
  assert.equal(harness.entries.get('./index.html'), cachedIndex);
  assert.equal(harness.puts.length, 0);
});

test('app-shell cache replacement rejects a non-HTML response', async () => {
  const url = `${origin}/index.html`;
  const cachedIndex = mockResponse('<html>cached course</html>');
  const json = mockResponse('{"id":"not-html"}', { url, contentType: 'application/json' });
  const harness = createWorkerHarness(async () => json, { './index.html': cachedIndex });

  const response = await harness.request(url);

  assert.equal(response, json, 'the online response is returned without being cached as HTML');
  assert.equal(harness.entries.get('./index.html'), cachedIndex);
  assert.equal(harness.puts.length, 0);
});

test('app-shell cache replacement rejects HTML returned from a non-shell URL', async () => {
  const url = `${origin}/index.html`;
  const cachedIndex = mockResponse('<html>cached course</html>');
  const redirected = mockResponse('<html>wrong route</html>', { url: `${origin}/capstone.json` });
  const harness = createWorkerHarness(async () => redirected, { './index.html': cachedIndex });

  const response = await harness.request(url);

  assert.equal(response, redirected);
  assert.equal(harness.entries.get('./index.html'), cachedIndex);
  assert.equal(harness.puts.length, 0);
});

test('valid app-shell HTML awaits its cache write before resolving', async () => {
  const url = `${origin}/index.html`;
  const html = mockResponse('<html>fresh course</html>');
  let announcePut;
  let finishPut;
  const putStarted = new Promise((resolveStart) => { announcePut = resolveStart; });
  const putGate = new Promise((resolveFinish) => { finishPut = resolveFinish; });
  let putCompleted = false;
  const harness = createWorkerHarness(async () => html, {}, async () => {
    announcePut();
    await putGate;
    putCompleted = true;
  });

  const pendingResponse = harness.request(url);
  await putStarted;
  assert.equal(putCompleted, false);
  finishPut();
  const response = await pendingResponse;

  assert.equal(response, html);
  assert.equal(putCompleted, true);
  assert.equal(harness.entries.get('./index.html').body, '<html>fresh course</html>');
});

test('offline direct resource navigations never substitute the HTML app shell', async (t) => {
  const resources = [
    ['capstone.json', 'application/json', '{"id":"ST-CAPSTONE-01"}'],
    ['styles.css', 'text/css', 'body { color: navy; }'],
    ['main.js', 'text/javascript', 'globalThis.SystemsCourse = {};'],
    ['manifest.webmanifest', 'application/manifest+json', '{"name":"Systems Thinking & Design"}'],
    ['lessons/101/ST-101-01.json', 'application/json', '{"id":"ST-101-01"}'],
  ];
  for (const [path, contentType, body] of resources) {
    await t.test(path, async () => {
      const url = `${origin}/${path}`;
      const cachedResource = mockResponse(body, { url, contentType });
      const cachedIndex = mockResponse('<html>wrong app-shell fallback</html>');
      const harness = createWorkerHarness(
        async () => { throw new Error('offline'); },
        { './index.html': cachedIndex, [url]: cachedResource },
      );

      const response = await harness.request(url);

      assert.equal(response, cachedResource);
      assert.equal(response.body, body);
    });
  }
});

test('offline uncached non-shell navigations fail instead of substituting the HTML app shell', async () => {
  const url = `${origin}/lessons/101/ST-101-01.json`;
  const cachedIndex = mockResponse('<html>wrong app-shell fallback</html>');
  const harness = createWorkerHarness(
    async () => { throw new Error('offline'); },
    { './index.html': cachedIndex },
  );
  const response = await harness.request(url, 'navigate');
  assert.equal(response.type, 'error');
  assert.notEqual(response.body, '<html>wrong app-shell fallback</html>');
});

test('offline app-shell navigations still fall back to the cached shell', async () => {
  const url = `${origin}/index.html`;
  const cachedIndex = mockResponse('<html>cached app shell</html>');
  const harness = createWorkerHarness(
    async () => { throw new Error('offline'); },
    { './index.html': cachedIndex },
  );
  const response = await harness.request(url, 'navigate');
  assert.equal(response, cachedIndex);
});

async function withCourseBrowser(run) {
  mkdirSync(resolve(root, 'test-results'), { recursive: true });
  const tempRoot = mkdtempSync(resolve(root, 'test-results', 'offline-route-'));
  let server;
  let browser;
  let context;
  try {
    for (const file of [
      'index.html', 'styles.css', 'course-data.js', 'course-bundle.js', 'capstone.json',
      'nano-projects.json', 'diagnostic.json', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'main.js',
    ]) {
      copyFileSync(resolve(root, file), resolve(tempRoot, file));
    }
    cpSync(resolve(root, 'js'), resolve(tempRoot, 'js'), { recursive: true });
    cpSync(resolve(root, 'lessons'), resolve(tempRoot, 'lessons'), { recursive: true });
    server = await startServer(tempRoot);
    browser = await chromium.launch({ headless: true });
    context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)), true);
    await run({ page, context, origin: server.origin });
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    if (server) await server.close();
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

test('Chromium online JSON navigation cannot poison the offline app shell', async () => {
  await withCourseBrowser(async ({ page, context, origin: serverOrigin }) => {
    const online = await page.goto(`${serverOrigin}/capstone.json`, { waitUntil: 'domcontentloaded' });
    assert.equal(online.status(), 200);
    assert.match(online.headers()['content-type'], /application\/json/);
    assert.match(await online.text(), /ST-CAPSTONE-01/);

    await context.setOffline(true);
    const offline = await page.goto(`${serverOrigin}/index.html`, { waitUntil: 'domcontentloaded' });

    assert.equal(offline.status(), 200);
    assert.match(offline.headers()['content-type'], /text\/html/);
    assert.match(await offline.text(), /<div class="app-shell">/);
    await page.waitForSelector('.lesson-link');
    assert.equal(await page.locator('#lesson-title').textContent(), 'Seeing Systems Rather Than Events');
  });
});

test('Chromium direct resource navigations return the same resource online and offline', async () => {
  await withCourseBrowser(async ({ page, context, origin: serverOrigin }) => {
    const resources = [
      ['capstone.json', /application\/json/],
      ['styles.css', /text\/css/],
      ['main.js', /text\/javascript/],
      ['manifest.webmanifest', /application\/manifest\+json/],
      ['lessons/101/ST-101-01.json', /application\/json/],
    ];
    const onlineResources = [];
    for (const [path, contentType] of resources) {
      const response = await page.goto(`${serverOrigin}/${path}`, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, path);
      assert.match(response.headers()['content-type'], contentType, path);
      const body = await response.text();
      assert.doesNotMatch(body, /<div class="app-shell">/, path);
      onlineResources.push({ path, contentType, body });
    }

    await context.setOffline(true);
    for (const { path, contentType, body } of onlineResources) {
      const response = await page.goto(`${serverOrigin}/${path}`, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, `offline ${path}`);
      assert.match(response.headers()['content-type'], contentType, `offline ${path}`);
      assert.equal(await response.text(), body, `offline ${path} must return its own cached bytes`);
    }
  });
});
