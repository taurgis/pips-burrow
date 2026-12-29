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

// The sign is drawn by the card itself (pips-engine, ui/base/more-below.css).
const more = (page, on = true) => page.waitForSelector(on ? '.modal-card[data-more]' : '.modal-card:not([data-more])');
const signed = (page) => page.locator('.modal-card').evaluate((card) => {
  const sign = getComputedStyle(card, '::after');
  return sign.content !== 'none' && { stays: sign.position, taps: sign.pointerEvents, height: parseFloat(sign.height) };
});
const toFoot = (page) => page.locator('.modal-card').evaluate((card) => { card.scrollTop = card.scrollHeight; });

test('settings that go on below the foot have a sign, until the foot is reached', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(SMALL);
  await page.click(key('settings'));
  await more(page);
  // It stays at the foot, and is a sign, not a thing in the way of a finger.
  assert.deepEqual(await signed(page), { stays: 'sticky', taps: 'none', height: 44 });
  await shot(page, 'settings-more');
  await toFoot(page);
  await more(page, false);
  assert.equal(await signed(page), false);
  assert.deepEqual(problems, []);
  await context.close();
});

test('a dialog that fits has no sign, and one that no longer fits gets it', { timeout: 90_000 }, async () => {
  const { context, page, problems } = await game.open(TABLET);
  await page.click(key('settings'));
  await page.waitForSelector(key('grownups'));
  await page.waitForTimeout(400);
  assert.equal(await signed(page), false);
  await page.setViewportSize(SMALL);
  await more(page);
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
