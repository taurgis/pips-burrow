/**
 * Two fingers on two buttons do not zoom the page (docs/design.md section 5). Zoomed, every button
 * would be out of the picture and the board would not give it back. So the child's screens take no
 * pinch, they still scroll, and a page that was zoomed in the grown-ups corner can be pinched back.
 * The page of a phone is needed for this: without `isMobile` Chromium never zooms.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { PORTRAIT, card, key, opened, passGate, resume, rush, serveGame } from './game.mjs';

const game = serveGame();
const PHONE = { isMobile: true };
const SOLVED = Array.from({ length: 90 }, (_, i) => i + 1);

const scale = (page) => page.evaluate(() => window.visualViewport.scale);

/** Two fingers that start at `a` and `b` and move apart by `factor`, or together below 1. */
async function pinch(page, a, b, factor) {
  const session = await page.context().newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  });
  const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  await send('touchStart', [a, b]);
  for (let i = 1; i <= 12; i += 1) {
    const k = 1 + ((factor - 1) * i) / 12;
    await send('touchMove', [a, b].map(([x, y]) => [middle[0] + (x - middle[0]) * k, middle[1] + (y - middle[1]) * k]));
    await page.waitForTimeout(16);
  }
  await send('touchEnd', []);
  await page.waitForTimeout(400);
  await session.detach();
}

async function middleOf(page, name) {
  const box = await page.locator(key(name)).first().boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
}

/** One finger on each of two buttons, spread apart: the page stays as large as it was. */
async function twoOn(page, first, second) {
  await pinch(page, await middleOf(page, first), await middleOf(page, second), 2);
  assert.equal(await scale(page), 1, `two fingers on ${first} and ${second} zoomed the page`);
}

test('two fingers on two buttons zoom nothing: start, level, map and maker', { timeout: 200_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT, undefined, PHONE);
  await resume(page, SOLVED);
  await twoOn(page, 'play', 'map');
  await page.tap(key('play'));
  await opened(page, 91);
  await twoOn(page, 'home', 'help');
  await page.tap(key('home'));
  await page.tap(key('map'));
  await twoOn(page, 'back', 'mine');
  await page.tap(key('mine'));
  await page.tap(key('hill-1'));
  await page.waitForSelector(key('tunnel-1'));
  await twoOn(page, 'tool-rabbit', 'tool-mole');
  await twoOn(page, 'tunnel-1', 'tunnel-2');
  assert.deepEqual(problems, []);
  await context.close();
});

test('two fingers on the card after a level zoom nothing', { timeout: 200_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT, undefined, PHONE);
  await resume(page, SOLVED.slice(0, 12));
  await page.tap(key('play'));
  await rush(page, LEVELS[12]);
  await card(page, key('replay'));
  await twoOn(page, 'replay', 'next');
  assert.deepEqual(problems, []);
  await context.close();
});

test('the settings of a child take no pinch, the grown-ups corner does', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT, undefined, PHONE);
  await resume(page, SOLVED);
  await page.tap(key('settings'));
  await pinch(page, [130, 330], [250, 330], 2);
  assert.equal(await scale(page), 1, 'two fingers zoomed the settings');
  await page.tap(key('grownups'));
  await passGate(page);
  await page.waitForSelector(key('tab-game'));
  await pinch(page, [130, 330], [250, 330], 2);
  assert.ok(await scale(page) > 1.5, 'the grown-ups corner did not zoom');
  assert.deepEqual(problems, []);
  await context.close();
});

test('a list still scrolls under a finger', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(PORTRAIT, undefined, PHONE);
  await resume(page, SOLVED);
  await page.tap(key('map'));
  const field = page.locator('.home-field');
  const before = await field.evaluate((el) => el.scrollTop);
  const session = await context.newCDPSession(page);
  const send = (type, y) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x: 60, y }],
  });
  await send('touchStart', 250);
  for (let y = 270; y <= 450; y += 20) {
    await send('touchMove', y);
    await page.waitForTimeout(16);
  }
  await send('touchEnd');
  await page.waitForTimeout(500);
  assert.notEqual(await field.evaluate((el) => el.scrollTop), before);
  assert.deepEqual(problems, []);
  await context.close();
});

// As after a pinch in the corner for grown-ups, which keeps its own.
for (const where of ['on the start screen', 'in the level']) {
  test(`a page that is zoomed ${where} can be pinched back on the board`, { timeout: 120_000 }, async () => {
    const { context, page, problems } = await game.open(PORTRAIT, undefined, PHONE);
    await resume(page, SOLVED);
    const session = await context.newCDPSession(page);
    const zoomNow = async () => {
      await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 3 });
      await page.waitForTimeout(400);
      assert.ok(await scale(page) > 2.5, 'the page is not zoomed');
    };
    if (where === 'on the start screen') await zoomNow();
    // Play may be out of sight on a zoomed page.
    await page.locator(key('play')).evaluate((button) => button.click());
    await opened(page, 91);
    if (where === 'in the level') await zoomNow();
    assert.ok(await scale(page) > 2.5, 'the zoom did not come along');
    await pinch(page, [PORTRAIT.width * 0.15, PORTRAIT.height * 0.5], [PORTRAIT.width * 0.85, PORTRAIT.height * 0.5], 0.2);
    assert.ok(await scale(page) < 1.05, `still zoomed: ${await scale(page)}`);
    await twoOn(page, 'home', 'help');
    assert.deepEqual(problems, []);
    await context.close();
  });
}
