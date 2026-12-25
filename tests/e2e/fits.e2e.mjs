/**
 * Every button on the screen, whole, and none on top of another: the screens of a child on the
 * smallest and the lowest screens, and on a tablet on its side (docs/design.md section 5).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { localDay } from '../../src/shared/play-time.js';
import { key, opened, resume, rush, serveGame, shot } from './game.mjs';

const game = serveGame();
/** Ninety levels solved: every family and every extra of the maker but the bat and the duck. */
const SOLVED = Array.from({ length: 90 }, (_, i) => i + 1);
/** Everything there is to build with. */
const ALL = Array.from({ length: 200 }, (_, i) => i + 1);

/** The buttons that are not whole on the screen, and the pairs that lie over each other. */
const faults = (page, within) => page.evaluate((selector) => {
  const root = selector ? document.querySelector(selector) : document;
  const seen = [...root.querySelectorAll('button')].filter((button) => {
    const style = window.getComputedStyle(button);
    return button.getClientRects().length && style.visibility !== 'hidden' && Number(style.opacity) > 0.05;
  }).map((button) => ({ name: button.dataset.key ?? button.className, box: button.getBoundingClientRect() }));
  const found = [];
  for (const [i, { name, box }] of seen.entries()) {
    if (box.left < -1 || box.top < -1 || box.right > window.innerWidth + 1 || box.bottom > window.innerHeight + 1) {
      found.push(`${name} is partly off the screen (${Math.round(box.left)},${Math.round(box.top)} ${Math.round(box.width)}x${Math.round(box.height)})`);
    }
    for (const other of seen.slice(i + 1)) {
      const wide = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
      const high = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
      if (wide > 1 && high > 1) found.push(`${name} lies over ${other.name}`);
    }
  }
  return found;
}, within);

/** The maker on an empty place, with four tunnels. */
async function maker(page) {
  await page.tap(key('map'));
  await page.tap(key('mine'));
  await page.tap(key('hill-1'));
  await page.waitForSelector(key('tunnel-1'));
  await page.tap(key('more'));
  await page.tap(key('more'));
  await page.waitForSelector(key('tunnel-4'));
  await page.waitForTimeout(1500);
}

/** A phone on its side in the browser, with its bars: the smallest and a common one. */
const SIDEWAYS = [['the smallest phone on its side', 568, 232], ['a phone on its side', 667, 331]];

for (const [name, width, height] of [['a tablet on its side', 1024, 698], ['a small phone', 320, 454], ...SIDEWAYS]) {
  test(`the maker fits on ${name}`, { timeout: 120_000 }, async () => {
    const { context, page, problems } = await game.open({ width, height });
    await resume(page, ALL);
    await maker(page);
    await shot(page, `fits-maker-${width}x${height}`);
    assert.deepEqual(await faults(page), []);
    assert.deepEqual(problems, []);
    await context.close();
  });
}

for (const [name, width, height] of SIDEWAYS) {
  test(`the start screen and a level fit on ${name}`, { timeout: 120_000 }, async () => {
    const { context, page, problems } = await game.open({ width, height });
    await resume(page, SOLVED.slice(0, 12), { locale: 'fr', localeChosen: true });
    assert.deepEqual(await faults(page), []);
    await page.tap(key('play'));
    await opened(page, 13);
    // A push, so that Again and Step back are there too.
    await rush(page, { ...LEVELS[12], plan: LEVELS[12].plan.slice(0, 1) });
    await page.waitForFunction(() => !window.__pip.busy());
    assert.deepEqual(await faults(page), []);
    assert.deepEqual(problems, []);
    await context.close();
  });
}

/** The mouths of level 13 that are on the screen and not behind the card. */
async function seen(page) {
  // The camera has to stand still first.
  await page.waitForFunction(() => {
    const at = JSON.stringify(window.__pip.screenOf({ way: 0, side: 0 }));
    const still = at === window.__wayThen;
    window.__wayThen = at;
    return still;
  }, null, { polling: 250 });
  return page.evaluate(() => {
    const card = document.querySelector('.play-card').getBoundingClientRect();
    return [0, 1, 2].flatMap((way) => [0, 1].map((side) => window.__pip.screenOf({ way, side })))
      .filter(({ x, y }) => x >= 0 && x <= window.innerWidth && y >= 0 && y <= window.innerHeight
        && (x < card.left || x > card.right || y < card.top || y > card.bottom)).length;
  });
}

/** Longest words and lines. Level 13 gives a treasure, and with two levels played the third asks for a break. */
for (const [locale, width, height] of [['de', 667, 331], ['fr', 667, 331], ['ru', 667, 331], ['ja', 667, 331], ['nl', 568, 232], ['fr', 568, 232]]) {
  test(`the card with a treasure and a break fits, whole, on ${width}x${height} in ${locale}`, { timeout: 120_000 }, async () => {
    const { context, page, problems } = await game.open({ width, height });
    await resume(page, SOLVED.slice(0, 12), {
      locale, localeChosen: true, calm: true, parental: { limitMin: 0, breakEvery: 3 },
      playToday: { day: localDay(), seconds: 60, bonus: 0, levels: 2, sinceBreak: 2 },
    });
    await page.tap(key('play'));
    await rush(page, LEVELS[12]);
    await page.waitForSelector('.play-rest--break');
    await page.waitForTimeout(400);
    await shot(page, `fits-card-${locale}-${width}x${height}`);
    assert.deepEqual(await faults(page), []);
    const card = await page.locator('.play-card').evaluate((node) => ({ needs: node.scrollHeight, has: node.clientHeight }));
    assert.ok(card.needs <= card.has + 1, `the card scrolls: ${card.needs}px in ${card.has}px`);
    // The child sees the hill that was finished, beside the card.
    assert.equal(await seen(page), 6, 'the hill is behind the card or off the screen');
    assert.deepEqual(problems, []);
    await context.close();
  });
}
