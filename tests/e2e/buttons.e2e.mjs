/**
 * The buttons over the hill in the built game: they are named, a finger goes
 * through them, and a screen reader's double tap moves once. Solving with them
 * is in `keys-*.e2e.mjs`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { key, serveGame, shot, PORTRAIT } from './game.mjs';
import { into } from './keys.mjs';

const game = serveGame();

test('the buttons are named, a finger goes through them, and a double tap moves once', { timeout: 180_000 }, async () => {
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
    await page.waitForFunction(() => !window.__pip.busy());
    await page.waitForTimeout(800);
    const after = await names();
    assert.notDeepEqual(after, before, 'it moved');
    // One push back is where it started, so it was one push.
    await page.locator(key('undo')).press('Enter');
    await page.waitForFunction(() => !window.__pip.busy());
    await page.waitForTimeout(800);
    assert.deepEqual(await names(), before);
  };
  // What a screen reader may send for one double tap: the click and the touch, in either order.
  await moved(async () => {
    await first.evaluate((button) => button.click());
    await page.touchscreen.tap(at.x, at.y);
  });
  await moved(async () => {
    await page.touchscreen.tap(at.x, at.y);
    await first.evaluate((button) => button.click());
  });
  // And what happened is said, to somebody who pressed a button.
  await first.focus();
  await shot(page, 'board-button');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.board-status').textContent !== '', null, { timeout: 30_000 });
  assert.match(await page.locator('.board-status').textContent(), /^Eruit, rechts: mol$/);
  assert.deepEqual(problems, []);
  await context.close();
});
