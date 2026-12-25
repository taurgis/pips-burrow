/**
 * The very first visit: the page that brought the worker is not closed or
 * reloaded, and the network goes. What it had not loaded yet still comes.
 *
 * The name sorts last on purpose: GitHub deals the files out to its jobs in order,
 * and a new name in the middle put the heaviest ones together in one job.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

test('the first page gets what it had not loaded yet, without a network', { timeout: 90_000 }, async () => {
  const server = await preview({ preview: { port: 4174, strictPort: false } });
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
    await page.goto(server.resolvedUrls.local[0]);
    // The worker takes the page once it has stored all of the game.
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30_000 });
    await page.context().setOffline(true);
    // The licences in the grown-ups corner are asked for only when they are opened.
    const late = await page.evaluate(() => fetch('THIRD_PARTY_NOTICES.txt').then((response) => response.ok, () => false));
    assert.equal(late, true);
  } finally {
    await browser.close();
    await server.close();
  }
});
