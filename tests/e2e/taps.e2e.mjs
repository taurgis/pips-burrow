/**
 * A child taps again while the screen is already changing. The next screen has another button in
 * that place: Home and the way back lie where the start screen has the languages, and three quick
 * taps used to leave a child who cannot read in a list of languages.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { key, opened, PORTRAIT, resume, serveGame } from './game.mjs';

const game = serveGame();
const SOLVED = Array.from({ length: 12 }, (_, i) => i + 1);

/** Three taps on the place of this button, as fast as a child's. */
async function threeOn(page, name) {
  const box = await page.locator(key(name)).boundingBox();
  for (let i = 0; i < 3; i += 1) {
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(90);
  }
}

test('quick taps on Home and on the way back open nothing on the screen that follows', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT);
  await resume(page, SOLVED);
  await page.tap(key('play'));
  await opened(page, 13);
  await threeOn(page, 'home');
  await page.waitForSelector(key('play'));
  assert.equal(await page.locator('.modal').count(), 0, 'Home: a dialog came up');

  await page.tap(key('map'));
  await threeOn(page, 'back');
  await page.waitForSelector(key('play'));
  assert.equal(await page.locator('.modal').count(), 0, 'the way back: a dialog came up');

  // A tap that is meant still counts, on the same button.
  await page.waitForTimeout(600);
  await page.tap(key('language'));
  await page.waitForSelector('.modal');
  assert.deepEqual(problems, []);
  await context.close();
});

test('a palm that rests on the grass does not stop another finger', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT);
  await resume(page, SOLVED);
  await page.tap(key('play'));
  await opened(page, 13);
  const palm = { x: 14, y: PORTRAIT.height * 0.8, id: 0 };
  const way = await page.evaluate(() => window.__pip.screenOf({ way: 0, side: 0 }));
  const hand = await context.newCDPSession(page);
  const send = (type, points) => hand.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await send('touchStart', [palm]);
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__pip.busy()), false, 'the palm alone pushed');
  // A second finger taps and is lifted: `touchEnd` with a point lifts that one alone.
  await send('touchStart', [palm, { ...way, id: 1 }]);
  await send('touchEnd', [{ ...way, id: 1 }]);
  await page.waitForFunction(() => window.__pip.busy(), null, { timeout: 2000 });
  await send('touchEnd', [palm]);
  assert.deepEqual(problems, []);
  await context.close();
});
