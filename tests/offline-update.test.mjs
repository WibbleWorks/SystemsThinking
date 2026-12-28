import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
mkdirSync(resolve(root, 'test-results'), { recursive: true });
const tempRoot = mkdtempSync(resolve(root, 'test-results', 'offline-update-'));
for (const file of ['index.html', 'styles.css', 'course-data.js', 'course-bundle.js', 'capstone.json', 'nano-projects.json', 'diagnostic.json', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'main.js']) {
  copyFileSync(resolve(root, file), resolve(tempRoot, file));
}
cpSync(resolve(root, 'js'), resolve(tempRoot, 'js'), { recursive: true });
const server = await startServer(tempRoot);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'networkidle' });
  writeFileSync(resolve(tempRoot, 'index.html'), readFileSync(resolve(tempRoot, 'index.html'), 'utf8').replace('</head>', '<meta name="fresh-marker" content="true"></head>'));
  writeFileSync(resolve(tempRoot, 'styles.css'), `${readFileSync(resolve(tempRoot, 'styles.css'), 'utf8')}\n/* fresh-marker */`);
  await page.reload({ waitUntil: 'networkidle' });
  const cached = await page.evaluate(async () => {
    const cache = await caches.open('systems-thinking-v1');
    const response = await cache.match('./index.html');
    return response ? response.text() : '';
  });
  assert.match(cached, /fresh-marker/, 'online revalidation must update the real offline cache');
  await context.setOffline(true);
  await page.goto(`${server.origin}/index.html?offline=1`, { waitUntil: 'domcontentloaded' });
  assert.match(await page.content(), /fresh-marker/, 'offline navigation must use the updated cached page');
  console.log('Offline update smoke passed: online revalidation updates Cache Storage and offline reload uses it.');
} finally {
  await context.close();
  await browser.close();
  await server.close();
  rmSync(tempRoot, { recursive: true, force: true });
}
