/**
 * Levels 1 to 10 in the built game: tapped as fast as a program can on a small
 * upright phone, and tap by tap with the phone on its side. Also without a
 * network, and with a sound and a picture that fail.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { arrived, key, rush, serveGame, shot, solve, solved } from './game.mjs';

const game = serveGame();
const TEN = LEVELS.slice(0, 10);
const IDS = TEN.map((level) => level.id);
const ON_ITS_SIDE = { width: 667, height: 375 };

/** After a level the card offers Next; after the tenth, the card of the part offers to go on. */
async function onward(page, level) {
  await page.waitForSelector(level.id < TEN.length ? key('replay') : `.play-card--part ${key('next')}`);
  await page.tap(key('next'));
}

test('ten levels, tapped without waiting for anything: no tap is lost', { timeout: 240_000 }, async () => {
  const { context, page, problems } = await game.open({ width: 375, height: 667 });
  await page.tap(key('play'));
  for (const level of TEN) {
    await rush(page, level);
    await shot(page, `rush-${level.id}`);
    if (level.id < TEN.length) await onward(page, level);
  }
  // The newcomer sits beside Pip on the card, in a picture of their own.
  await page.waitForSelector('.play-card--part .play-picture canvas');
  await page.waitForTimeout(2500);
  await shot(page, 'part-card');
  assert.deepEqual(await solved(page), IDS);
  await onward(page, TEN.at(-1));
  await arrived(page, TEN.length + 1);
  await page.tap(key('home'));
  await page.tap(key('map'));
  await page.waitForSelector(key('part-2'));
  assert.deepEqual(problems, []);
  await context.close();
});

test('ten levels, tap by tap, with the phone on its side', { timeout: 600_000 }, async () => {
  const { context, page, problems } = await game.open(ON_ITS_SIDE);
  await shot(page, 'start-side');
  await page.tap(key('play'));
  for (const level of TEN) {
    await arrived(page, level.id);
    await shot(page, `side-${level.id}`);
    await solve(page, level);
    await page.waitForSelector(`.play-card ${key('next')}`);
    await shot(page, `side-solved-${level.id}`);
    await onward(page, level);
  }
  assert.deepEqual(await solved(page), IDS);
  assert.deepEqual(problems, []);
  await context.close();
});

test('after one visit the game starts and plays without a network', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await game.open({ width: 375, height: 667 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.tap(key('sound'));
  await page.tap(key('play'));
  await rush(page, TEN[0]);
  await page.waitForSelector(key('replay'));
  await page.tap(key('next'));
  await rush(page, TEN[1]);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(problems, []);
  await context.close();
});

test('a sound and a picture that fail do not end a level', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await game.open({ width: 375, height: 667 });
  await page.tap(key('sound'));
  await page.tap(key('play'));
  await rush(page, TEN[0]);
  await page.waitForSelector(key('replay'));
  await page.tap(key('next'));
  await arrived(page, 2);
  await page.evaluate(() => {
    const broken = () => { throw new Error('broken on purpose'); };
    for (const name of ['createOscillator', 'createBufferSource', 'createGain']) {
      window.BaseAudioContext.prototype[name] = broken;
    }
    window.WebGL2RenderingContext.prototype.drawElements = broken;
  });
  await rush(page, TEN[1]);
  await page.waitForSelector(key('replay'), { timeout: 30_000 });
  assert.deepEqual(await solved(page), [1, 2]);
  assert.ok(problems.some((line) => line.includes('broken on purpose')), 'and the fault is reported');
  assert.ok(problems.every((line) => line.includes('broken on purpose') || line.startsWith('THREE.')), problems.join('\n'));
  await context.close();
});
