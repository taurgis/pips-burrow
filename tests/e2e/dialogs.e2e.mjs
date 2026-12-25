/**
 * A dialog that goes on below its foot says so (docs/design.md section 5): a phone draws no scroll
 * bar. And a tab of the grown-ups corner brings what it opens into view.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { key, passGate, serveGame, shot } from './game.mjs';

const game = serveGame();
const SMALL = { width: 320, height: 454 };
const LOW = { width: 568, height: 232 };
const TABLET = { width: 768, height: 954 };

const more = (page) => page.locator('.modal-more');
const toFoot = (page) => page.locator('.modal-card').evaluate((card) => { card.scrollTop = card.scrollHeight; });

test('settings that go on below the foot have a sign, until the foot is reached', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(SMALL);
  await page.click(key('settings'));
  await more(page).waitFor({ state: 'visible' });
  const card = await page.locator('.modal-card').boundingBox();
  const sign = await more(page).boundingBox();
  assert.ok(sign.y + sign.height <= card.y + card.height && sign.y > card.y + card.height - 80, 'the sign is not at the foot');
  await shot(page, 'settings-more');
  // It is a sign, not a thing in the way of a finger.
  assert.equal(await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('.modal-more')),
    { x: sign.x + sign.width / 2, y: sign.y + sign.height - 10 }), false);
  await toFoot(page);
  await more(page).waitFor({ state: 'hidden' });
  assert.deepEqual(problems, []);
  await context.close();
});

test('a dialog that fits has no sign, and one that no longer fits gets it', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(TABLET);
  await page.click(key('settings'));
  await page.waitForSelector(key('grownups'));
  await page.waitForTimeout(400);
  assert.equal(await more(page).isVisible(), false);
  await page.setViewportSize(SMALL);
  await more(page).waitFor({ state: 'visible' });
  assert.deepEqual(problems, []);
  await context.close();
});

test('a tab of the grown-ups corner brings what it opens into view', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(LOW);
  await page.click(key('settings'));
  await page.click(key('grownups'));
  await passGate(page);
  // Longer than a tap that is still the same finger going (ui/base/ghost-taps.js).
  await page.waitForTimeout(600);
  await page.click(key('tab-access'));
  await page.waitForSelector(`${key('tab-access')}[aria-selected="true"]`);
  const card = await page.locator('.modal-card').boundingBox();
  const heading = await page.locator('.settings-part h3').boundingBox();
  assert.ok(heading.y >= card.y && heading.y + heading.height <= card.y + card.height,
    `the heading is at ${heading.y}, the card ends at ${card.y + card.height}`);
  await shot(page, 'corner-tab');
  assert.deepEqual(problems, []);
  await context.close();
});
