/**
 * A child's way through the first levels in the built game: holding and sliding
 * on, wandering and stepping back, starting again, leaving through Home and
 * coming back after a reload. And the ten levels once more with a keyboard.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { arrived, hold, key, opened, press, rush, serveGame, shot, slide, solve, solved } from './game.mjs';

const game = serveGame();
const PHONE = { width: 375, height: 667 };
const [ONE, TWO, THREE, FOUR, FIVE, SIX] = LEVELS;

const other = (push) => ({ way: push.way, side: /** @type {0|1} */ (1 - push.side) });
const enabled = (page, name) => page.waitForSelector(`${key(name)}:enabled`);
const next = async (page) => {
  await page.waitForSelector(key('replay'));
  await page.tap(key('next'));
};

test('holding, sliding on, wandering, again, home and a reload', { timeout: 420_000 }, async () => {
  const { context, page, problems } = await game.open(PHONE);
  await page.tap(key('play'));

  // Level 1: the finger comes down on one side, slides to the other and lets go there.
  // Two pushes from the same side solve it, so the second one is from there too.
  await arrived(page, 1);
  await slide(page, ONE.plan[0], other(ONE.plan[0]));
  await arrived(page, 1);
  await hold(page, other(ONE.plan[1]));
  await next(page);

  // Level 2: a push that is not the plan's, a step back, and then the plan by holding.
  await arrived(page, 2);
  await hold(page, other(TWO.plan[0]));
  await arrived(page, 2);
  await enabled(page, 'undo');
  await page.tap(key('undo'));
  await solve(page, TWO, hold);
  await next(page);

  for (const level of [THREE, FOUR]) {
    await rush(page, level);
    await next(page);
  }

  // Level 5: two pushes astray, one back, the whole level again, then half of the plan and Home.
  await arrived(page, 5);
  await solve(page, { ...FIVE, plan: [other(FIVE.plan[0]), other(FIVE.plan[0])] });
  await arrived(page, 5);
  await page.tap(key('undo'));
  await arrived(page, 5);
  await page.tap(key('restart'));
  await solve(page, { ...FIVE, plan: [FIVE.plan[0]] });
  await arrived(page, 5);
  await page.tap(key('home'));
  await page.tap(key('play'));
  // It goes on where it was: there is something to take back.
  await arrived(page, 5);
  await enabled(page, 'undo');
  await shot(page, 'kept');
  await solve(page, { ...FIVE, plan: FIVE.plan.slice(1) });
  await page.waitForSelector(key('replay'));
  await page.tap(key('home'));

  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.tap(key('play'));
  await rush(page, SIX);
  await page.waitForSelector(key('replay'));
  assert.deepEqual(await solved(page), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(problems, []);
  await context.close();
});

test('ten levels with a keyboard alone', { timeout: 600_000 }, async () => {
  const { context, page, problems } = await game.open(PHONE);
  // Play has the focus on the start screen, and Next on a card.
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-key') === 'play');
  await page.keyboard.press('Enter');
  for (const level of LEVELS.slice(0, 10)) {
    await opened(page, level.id);
    // Escape takes a push back.
    if (level.id === 2) {
      await press(page, other(level.plan[0]));
      await arrived(page, level.id);
      await page.keyboard.press('Escape');
      await arrived(page, level.id);
    }
    for (const push of level.plan) await press(page, push);
    await page.waitForSelector(key('next'));
    // The card of a part has two ways on: the keyboard walks to the one that goes on.
    if (level.id === 10) await page.focus(key('next'));
    await page.keyboard.press('Enter');
  }
  await opened(page, 11);
  assert.deepEqual(await solved(page), LEVELS.slice(0, 10).map((level) => level.id));
  assert.deepEqual(problems, []);
  await context.close();
});
