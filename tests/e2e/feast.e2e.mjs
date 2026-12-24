/** The party on the hill in the built game, and the end of the journey. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import words from '../../src/ui/play/messages.js';
import { key, resume, rush, serveGame, shot, solved } from './game.mjs';
import { before, playParts } from './parts.mjs';

playParts([18, 19, 20]);

const game = serveGame();
const LAST = LEVELS.length;

test('the last level of the journey ends it, and nothing promises more', { timeout: 300_000 }, async () => {
  assert.equal(LAST, 200);
  const { context, page, problems } = await game.open({ width: 375, height: 667 });
  await resume(page, before(LAST));
  await page.tap(key('play'));
  await rush(page, LEVELS[LAST - 1]);
  await page.waitForSelector('.play-card--part .play-picture canvas');
  const card = await page.locator('.play-card--part').innerText();
  assert.ok(card.includes(words.nl.allDone), card);
  assert.ok(card.includes(words.nl.everyone), card);
  assert.ok(!card.includes(words.nl.more), card);
  assert.equal(await page.locator(key('next')).count(), 0);
  await shot(page, 'journey-done');
  await page.tap(`.play-card ${key('map')}`);
  await page.waitForSelector(key('part-20'));

  // With everything solved, Play starts again at level 1, and the card after it
  // still has the map as its way on.
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await shot(page, 'journey-start');
  await page.tap(key('play'));
  await rush(page, LEVELS[0]);
  await page.waitForSelector(key('replay'));
  const again = await page.locator('.play-card').innerText();
  assert.ok(!again.includes(words.nl.more), again);
  assert.equal(await page.locator(key('next')).count(), 0);
  assert.deepEqual(await solved(page), before(LAST + 1));
  assert.deepEqual(problems, []);
  await context.close();
});
