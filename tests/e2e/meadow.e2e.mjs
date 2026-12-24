/**
 * The flower meadow past its first part in the built game, and a child who had
 * finished level 10 before these levels were there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { key, resume, rush, serveGame, solved } from './game.mjs';
import { before, playParts } from './parts.mjs';

playParts([2]);

const game = serveGame();

test('a child who had finished level 10 goes on at level 11', { timeout: 180_000 }, async () => {
  const { context, page, problems } = await game.open({ width: 375, height: 667 });
  await resume(page, before(11));
  await page.tap(key('play'));
  await rush(page, LEVELS[10]);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(await solved(page), before(12));
  assert.deepEqual(problems, []);
  await context.close();
});
