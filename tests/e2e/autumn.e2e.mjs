/**
 * The autumn wood in the built game, and a child who had finished level 110
 * before these levels were there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { key, resume, rush, serveGame, solved } from './game.mjs';
import { before, playParts } from './parts.mjs';

playParts([12, 13, 14]);

const game = serveGame();

test('a child who had finished level 110 goes on at level 111, also from the map', { timeout: 300_000 }, async () => {
  const { context, page, problems } = await game.open({ width: 375, height: 667 });
  await resume(page, before(111));
  await page.tap(key('play'));
  await rush(page, LEVELS[110]);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(await solved(page), before(112));
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.tap(key('map'));
  await page.tap(key('part-12'));
  await page.tap(key('level-112'));
  await rush(page, LEVELS[111]);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(await solved(page), before(113));
  assert.deepEqual(problems, []);
  await context.close();
});
