/**
 * Solving the built game with Tab and Enter alone: one level of every idea,
 * shared out over the `keys-*.e2e.mjs` files so that no runner does them all.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { arrived, key, resume, serveGame, LANDSCAPE } from './game.mjs';

/** The first level of every idea: what it teaches is new there. */
const IDEAS = [...new Map(LEVELS.filter((level) => level.lesson).reverse().map((level) => [level.lesson.idea, level])).values()]
  .sort((a, b) => a.id - b.id);

const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);

/** From the start screen into level `id`, as somebody who has solved all before it. */
export async function into(page, id) {
  await resume(page, upTo(id - 1), { calm: true });
  await page.locator(key('play')).first().press('Enter');
  await arrived(page, id);
  // The buttons are looked at ten times a second.
  await page.waitForSelector('.board-button');
}

/** Whether the focus is on the button that lies over this place. */
const focusedOn = (page, what) => page.evaluate((target) => {
  const node = document.activeElement;
  if (!node?.classList.contains('board-button')) return false;
  const box = node.getBoundingClientRect();
  const at = window.__pip.screenOf(target);
  return Math.hypot(box.x + box.width / 2 - at.x, box.y + box.height / 2 - at.y) < 6;
}, what);

/** Tab to the button over a place, and Enter. */
async function pressWithKeys(page, what) {
  await page.waitForFunction(() => !window.__pip.busy());
  await page.waitForTimeout(150);
  for (let tabs = 0; tabs < 40; tabs++) {
    if (await focusedOn(page, what)) return page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
  }
  return assert.fail(`Tab does not reach ${JSON.stringify(what)}`);
}

async function solveWithKeys(page, level) {
  let chosen = 0;
  for (const push of level.plan) {
    if (push.who !== undefined && push.who !== chosen) {
      await pressWithKeys(page, { who: push.who });
      chosen = push.who;
    }
    await pressWithKeys(page, { way: push.way, side: push.side });
  }
}

/** One test for every `parts`th idea, from the `part`th on.
 *  @param {number} part @param {number} parts */
export function keysTest(part, parts) {
  const game = serveGame();
  test('every idea is solved with Tab and Enter alone', { timeout: 900_000 }, async () => {
    const { context, page, problems } = await game.open(LANDSCAPE);
    for (const level of IDEAS.filter((_, i) => i % parts === part)) {
      await into(page, level.id);
      await solveWithKeys(page, level);
      // The card takes the focus: Enter goes on from here.
      await page.waitForFunction(() => document.querySelector('.play-card')?.contains(document.activeElement), null, { timeout: 30_000 })
        .catch(() => assert.fail(`level ${level.id} (${level.lesson.idea}) is not solved with the keys`));
      // No button stays over a solved hill.
      await page.waitForSelector('.board-button', { state: 'detached' });
    }
    assert.deepEqual(problems, []);
    await context.close();
  });
}
