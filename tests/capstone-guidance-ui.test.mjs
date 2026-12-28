import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './server-helper.mjs';

const root = resolve(import.meta.dirname, '..');
const server = await startServer(root);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const { renderCapstoneAssessment } = await import('./js/capstone.js');
    const root = document.querySelector('#capstone-root');
    root.hidden = false;
    renderCapstoneAssessment(root, window.SystemsCourse.course.capstone, window.SystemsCourse);
  });
  const text = await page.locator('#capstone-root').textContent();
  for (const expected of ['Insuffici', 'major gaps', 'System problem brief', 'Context/dependency model', 'Both routes answer', 'Northstar', 'Aster', 'Meridian', 'Fictional data only', 'own-organisation case', 'Event/solution-led', 'stop/remedy conditions are robust']) {
    assert.ok(text.toLowerCase().includes(expected.toLowerCase()), `Missing capstone guidance: ${expected}`);
  }
  console.log('Capstone guidance UI smoke passed: scale, artifact routes, case safety, and data rule render.');
} finally {
  await browser.close();
  await server.close();
}
