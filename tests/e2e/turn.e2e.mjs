import test from 'node:test';
import assert from 'node:assert/strict';
import { key, onATablet, serveGame } from './game.mjs';

const game = serveGame();
const UPRIGHT = { width: 375, height: 667 };
const SIDEWAYS = { width: 667, height: 375 };

/** Whether the board's canvas has the shape of the place it has on the page. */
const unstretched = (page) => page.evaluate(() => {
  const canvas = document.getElementById('scene');
  return Math.abs((canvas.width / canvas.height) / (canvas.clientWidth / canvas.clientHeight) - 1) < 0.02;
});

test('a phone on its side asks to be held upright, and the level waits', async () => {
  const { context, page, problems } = await game.open(UPRIGHT, { screen: UPRIGHT });
  await page.locator(key('play')).click();
  await page.locator(key('home')).waitFor();
  await page.setViewportSize(SIDEWAYS);
  await page.locator('.turn').waitFor();
  assert.ok((await page.locator('.turn-words').textContent()).length > 5);
  assert.equal(await page.locator(key('home')).isVisible(), false);
  await page.setViewportSize(UPRIGHT);
  await page.locator('.turn').waitFor({ state: 'detached' });
  await page.locator(key('home')).waitFor();
  await page.waitForTimeout(500);
  assert.ok(await unstretched(page));
  assert.deepEqual(problems, []);
  await context.close();
});

test('a tablet on its side plays on, and its board gets the new shape', async () => {
  const screen = { width: 768, height: 1024 };
  const { context, page, problems } = await game.open(screen);
  await onATablet(context);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
  await page.locator(key('play')).click();
  await page.locator(key('home')).waitFor();
  await page.setViewportSize({ width: 1024, height: 521 });
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.turn').count(), 0);
  assert.ok(await unstretched(page));
  assert.deepEqual(problems, []);
  await context.close();
});

test('a canvas that gets a new size without a word from the window is drawn anew', async () => {
  const { context, page, problems } = await game.open(UPRIGHT);
  await page.locator(key('play')).click();
  await page.locator(key('home')).waitFor();
  await page.evaluate(() => { document.getElementById('scene').style.width = '60%'; });
  await page.waitForTimeout(500);
  assert.ok(await unstretched(page));
  assert.deepEqual(problems, []);
  await context.close();
});
