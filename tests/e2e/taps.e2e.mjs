/**
 * A child taps again while the screen is already changing. The next screen has another button in
 * that place: Home and the way back lie where the start screen has the languages, and three quick
 * taps used to leave a child who cannot read in a list of languages.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { arrived, key, opened, PORTRAIT, resume, serveGame, tap } from './game.mjs';
import { LEVELS } from '../../src/levels/index.js';

const game = serveGame();
const SOLVED = Array.from({ length: 12 }, (_, i) => i + 1);

/** Three taps on the place of this button, as fast as a child's. The times are given with the
 *  touches and nothing is waited for: a slow runner draws the next screen longer than a child takes
 *  to tap again, and a tap that waits for the page would come too late to be the same burst. */
async function threeOn(page, name) {
  const box = await page.locator(key(name)).boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const hand = await page.context().newCDPSession(page);
  const start = Date.now() / 1000;
  const sent = [0, 0.09, 0.18].flatMap((after) => [
    hand.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at], timestamp: start + after }),
    hand.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: start + after + 0.03 }),
  ]);
  await Promise.all(sent);
  await page.waitForTimeout(400);
  await hand.detach();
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

/** A finger that comes down on a button and slides so far before it lets go. */
async function slid(page, name, dx, dy = 0) {
  const box = await page.locator(key(name)).boundingBox();
  const from = { x: box.x + box.width / 2 - dx / 2, y: box.y + box.height / 2 - dy / 2 };
  const hand = await page.context().newCDPSession(page);
  const send = (type, at) => hand.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  await send('touchStart', from);
  for (const part of [0.5, 1]) await send('touchMove', { x: from.x + dx * part, y: from.y + dy * part });
  await send('touchEnd');
  await page.waitForTimeout(600);
  await hand.detach();
}

test('a tap that slides a little still counts, one that slides off does not', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT, undefined, { isMobile: true });
  await resume(page, SOLVED);
  await slid(page, 'play', 60);
  assert.equal(await page.locator(key('home')).count(), 0, 'slid far: nothing');
  await slid(page, 'play', 22);
  await opened(page, 13);
  await tap(page, LEVELS[12].plan[0]);
  await arrived(page, 13);
  const undo = () => page.locator(key('undo')).isEnabled();
  assert.equal(await undo(), true);
  await slid(page, 'undo', 0, 20);
  assert.equal(await undo(), false, 'the step was taken back');
  assert.deepEqual(problems, []);
  await context.close();
});

test('a child who keeps tapping after the last push sees the card before the next level', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT);
  // Level 1 is solved by two pushes from the same side.
  await page.tap(key('play'));
  await opened(page, 1);
  const [first, second] = LEVELS[0].plan;
  await tap(page, first);
  await arrived(page, 1);
  const at = await page.evaluate((push) => window.__pip.screenOf(push), second);
  const hand = await context.newCDPSession(page);
  // The times go with the touches, so that a slow runner sees the same hurried child.
  const start = Date.now() / 1000;
  const touch = (point, after) => Promise.all([
    hand.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point], timestamp: start + after }),
    hand.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: start + after + 0.03 }),
  ]);
  // The last push, and a tap that ends the walking: the card is there with the finger still going.
  await touch(at, 0);
  await touch(at, 0.3);
  await page.waitForSelector(key('next'));
  const next = await page.locator(key('next')).boundingBox();
  const onNext = { x: next.x + next.width - 8, y: next.y + next.height / 2 };
  for (const after of [0.6, 0.9, 1.2]) await touch(onNext, after);
  assert.equal(await page.evaluate(() => window.__pip.level()), 1, 'the next level did not open by itself');
  await page.waitForTimeout(2000);
  await page.tap(key('next'));
  await opened(page, 2);
  await hand.detach();
  assert.deepEqual(problems, []);
  await context.close();
});

test('a reload keeps the level: Play goes on where it was, with Step back', { timeout: 120_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT);
  await resume(page, SOLVED);
  await page.tap(key('play'));
  await opened(page, 13);
  await tap(page, LEVELS[12].plan[0]);
  await arrived(page, 13);
  const where = () => page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-burrow.v1')).data.halfway);
  const before = await where();
  assert.equal(before.level, 13);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.tap(key('play'));
  await opened(page, 13);
  assert.equal(await page.locator(key('undo')).isEnabled(), true);
  assert.deepEqual(await where(), before);
  await page.tap(key('undo'));
  await arrived(page, 13);
  assert.equal(await where(), null);
  assert.deepEqual(problems, []);
  await context.close();
});
