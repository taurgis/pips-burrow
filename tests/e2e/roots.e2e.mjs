/**
 * The tree roots in the built game, and a child who had finished level 50 before
 * these levels were there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { key, resume, rush, serveGame, solved } from './game.mjs';
import { before, playParts } from './parts.mjs';

playParts([6, 7, 8]);

const game = serveGame();

test('a child who had finished level 50 goes on at level 51, also from the map', { timeout: 300_000 }, async () => {
  const { context, page, problems } = await game.open({ width: 375, height: 667 });
  await resume(page, before(51));
  await page.tap(key('play'));
  await rush(page, LEVELS[50]);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(await solved(page), before(52));
  // A level picked on the map is made ready while the map is still there.
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.tap(key('map'));
  await page.tap(key('part-6'));
  await page.tap(key('level-52'));
  await rush(page, LEVELS[51]);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(await solved(page), before(53));
  assert.deepEqual(problems, []);
  await context.close();
});
