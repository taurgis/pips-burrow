/**
 * The buttons over the hill in the built game: they are named, a finger goes
 * through them, and a screen reader's double tap moves once. Solving with them
 * is in `keys-*.e2e.mjs`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { key, serveGame, shot, PORTRAIT } from './game.mjs';
import { into, rest, SLOW } from './keys.mjs';

const game = serveGame();

test('the buttons are named, a finger goes through them, and a double tap moves once', { timeout: 600_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT);
  await into(page, 2);
  const [group, first] = [page.locator('.board-buttons'), page.locator('.board-button').first()];
  assert.equal(await group.getAttribute('aria-label'), 'Heuvel');
  assert.equal(await first.getAttribute('aria-label'), 'Tunnel 1, links: konijn, mol');
  const box = await first.boundingBox();
  assert.ok(box.width >= 48 && box.height >= 48);
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const under = () => page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, at);
  assert.equal(await under(), 'scene', 'a finger lands on the hill');

  const names = () => page.locator('.board-button').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
  const moved = async (press) => {
    const before = await names();
    await press();
    await rest(page);
    const after = await names();
    assert.notDeepEqual(after, before, 'it moved');
    // One push back is where it started, so it was one push.
    await page.locator(key('undo')).press('Enter');
    await rest(page);
    assert.deepEqual(await names(), before);
  };
  // What a screen reader may send for one double tap: the click and the touch, in either order.
  // It sends them at one moment. A slow runner may need longer between two calls of a test, so
  // the clock stands still for the pair.
  const click = () => first.evaluate((button) => button.click());
  const touch = () => page.touchscreen.tap(at.x, at.y);
  const atOnce = (one, other) => async () => {
    await page.evaluate(() => {
      const now = performance.now();
      performance.now = () => now;
    });
    await one();
    await other();
    await page.evaluate(() => { delete performance.now; });
  };
  await moved(atOnce(click, touch));
  await moved(atOnce(touch, click));
  // And what happened is said, to somebody who pressed a button.
  await first.focus();
  await shot(page, 'board-button');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.board-status').textContent !== '', null, SLOW);
  assert.match(await page.locator('.board-status').textContent(), /^Eruit, rechts: mol$/);
  assert.deepEqual(problems, []);
  await context.close();
});
