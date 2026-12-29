/**
 * Every live level solved by tapping in the built game, one after the other, as a
 * child would go on. Too long for every push, so it is started by hand:
 *
 *   npm run build && node --import pips-engine/testing/register.mjs --test tests/e2e/every-level.hand.mjs
 *
 * `PIP_FROM` and `PIP_TO` choose the levels, `PIP_SIZE` the screen (`375x667`),
 * `PIP_SHOTS` a folder for a picture of every opening and of every card.
 * `PIP_BY=keys` pushes with the keyboard alone, `PIP_CALM=1` plays with less
 * motion, `PIP_OFFLINE=1` takes the network away after one visit.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { key, opened, press, resume, serveGame, shot, solved, tap } from './game.mjs';

const game = serveGame();
const FROM = Number(process.env.PIP_FROM || 1);
const TO = Number(process.env.PIP_TO || LEVELS.length);
const [width, height] = (process.env.PIP_SIZE || '375x667').split('x').map(Number);
const HOW = process.env.PIP_BY === 'keys' ? press : tap;
const CALM = process.env.PIP_CALM === '1';
const upTo = (id) => Array.from({ length: id }, (_, i) => i + 1);

test(`levels ${FROM} to ${TO} at ${width}x${height}`, { timeout: 3_600_000 }, async () => {
  const { context, page, problems } = await game.open({ width, height });
  if (process.env.PIP_OFFLINE === '1') {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
  }
  await resume(page, upTo(FROM - 1), { calm: CALM });
  await page.tap(key('play'));
  for (const level of LEVELS.slice(FROM - 1, TO)) {
    await opened(page, level.id);
    await page.waitForTimeout(600);
    await shot(page, `${width}-open-${level.id}`);
    for (const push of level.plan) await HOW(page, push);
    const onward = `.play-card ${key(level.id === LEVELS.length ? 'map' : 'next')}`;
    await page.waitForSelector(onward, { timeout: 60_000 });
    if (level.id % 10 === 0) {
      await page.waitForSelector('.play-card--part .play-picture canvas');
      await page.waitForTimeout(3000);
      await shot(page, `${width}-card-${level.id}`);
    }
    if (level.id < TO) await page.tap(onward);
  }
  assert.deepEqual(await solved(page), upTo(TO));
  assert.deepEqual(problems, []);
  await context.close();
});
