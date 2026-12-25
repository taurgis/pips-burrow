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
