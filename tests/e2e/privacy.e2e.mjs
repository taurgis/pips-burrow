/**
 * The privacy page in a real browser: opened from the grown-ups corner, and by
 * its own address without a network.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { challengeWords } from '../../src/ui/base/parental-gate.js';
import { key, LANDSCAPE, PORTRAIT, serveGame, shot } from './game.mjs';

const game = serveGame();

/** Every sum the gate can ask. */
const sums = () => {
  const all = [];
  for (let a = 6; a <= 58; a++) {
    for (let b = 6; b <= 58; b++) {
      if (a <= 9 && b <= 9) all.push({ kind: 'times', a, b, answer: a * b });
      if (a >= 13 && b >= 13) all.push({ kind: 'plus', a, b, answer: a + b });
    }
  }
  return all;
};

/** Do the sum, as the grown-up would. */
async function answerGate(page) {
  const asked = (await page.locator('.gate-sum').textContent()).replace(/\s*=.*$/, '');
  const { answer } = sums().find((sum) => challengeWords(sum, 'nl').words === asked);
  for (const digit of String(answer)) await page.click(key(`gate-${digit}`));
  await page.click(key('gate-ok'));
}

for (const [name, viewport] of [['phone', PORTRAIT], ['tablet', LANDSCAPE]]) {
  test(`${name}: the privacy page opens from the corner and offline by its own address`, { timeout: 120_000 }, async () => {
    const { context, page, problems } = await game.open(viewport);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    // The reload puts the page under the worker's care.
    await page.reload();
    await page.waitForFunction(() => window.__pip);

    await page.click(key('settings'));
    await page.click(key('grownups'));
    await answerGate(page);
    await page.click(key('tab-about'));
    await shot(page, `privacy-about-${name}`);
    const [privacy] = await Promise.all([context.waitForEvent('page'), page.click(key('privacy'))]);
    await privacy.waitForSelector('section.current');
    const shown = privacy.locator('section.current');
    assert.equal(await shown.getAttribute('lang'), 'nl', 'in the language of the game');
    assert.equal(await shown.count(), 1);
    assert.ok(await privacy.locator('.contact a[href^="mailto:"]').isVisible());
    await shot(privacy, `privacy-page-${name}`);
    await privacy.close();

    // By its address, with no network: the worker must not answer with the game.
    await context.setOffline(true);
    const alone = await context.newPage();
    await alone.setViewportSize(viewport);
    await alone.goto(`${game.url}privacy.html#en`);
    assert.equal(await alone.locator('h1:visible').textContent(), 'Privacy · Pip’s Burrow');
    // This build has no Sentry address.
    assert.doesNotMatch(await alone.content(), /sentry/i);
    await alone.click('.back:visible');
    await alone.waitForSelector(key('settings'));
    assert.deepEqual(problems, []);
    await context.close();
  });
}
