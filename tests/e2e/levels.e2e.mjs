/** The stand-in levels are won in a real browser on a small phone: once by tapping, once by holding. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { arrived, hold, key, LANDSCAPE, PORTRAIT, serveGame, shot, solve, solved, tap } from './game.mjs';

const game = serveGame();
const FIRST = LEVELS.slice(0, 3);

for (const [name, how] of [['tapping', tap], ['holding and letting go', hold]]) {
  test(`levels 1 to 3 are won by ${name}`, { timeout: 120_000 }, async () => {
    const { context, page, problems } = await game.open(PORTRAIT);
    await shot(page, 'start');
    await page.tap(key('play'));
    for (const level of FIRST) {
      await arrived(page, level.id);
      await shot(page, `level-${level.id}`);
      await solve(page, level, how);
      await page.waitForSelector(`${key('replay')}`);
      await shot(page, `solved-${level.id}`);
      if (level.id < FIRST.length) await page.tap(key('next'));
    }
    assert.deepEqual(await solved(page), [1, 2, 3]);
    assert.deepEqual(problems, []);
    await context.close();
  });
}

test('a tablet on its side shows the level, and the map opens it', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(LANDSCAPE);
  await shot(page, 'start-wide');
  await page.tap(key('map'));
  await page.tap(key('part-1'));
  await page.tap(key('level-1'));
  await arrived(page, 1);
  await shot(page, 'level-wide');
  await solve(page, FIRST[0]);
  await page.waitForSelector(key('replay'));
  await shot(page, 'solved-wide');
  assert.deepEqual(problems, []);
  await context.close();
});

test('after one visit the game starts and plays without a network', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.tap(key('play'));
  await solve(page, FIRST[0]);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(problems, []);
  await context.close();
});
