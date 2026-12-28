/**
 * What the browser tests share: the built game on a fresh device, and a finger.
 * Buttons are found by their `data-key`. Set PIP_SHOTS to a folder to get a
 * picture of the steps that ask for one, and PIP_CHROMIUM to use a browser that
 * is there already.
 */
import { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { exportSave } from '../../src/platform/store.js';
import { challengeWords } from 'pips-engine/ui/base/parental-gate.js';

const SHOTS = process.env.PIP_SHOTS;
export const PORTRAIT = { width: 375, height: 667 };
export const LANDSCAPE = { width: 1024, height: 768 };

/**
 * The device says that its screen is a tablet's, also after the window changes size
 * (Playwright then makes the screen as large as the window). A low, wide window of this
 * screen is a tablet with the browser's bars; a phone on its side waits (turn.e2e.mjs).
 *
 * @param {import('playwright').BrowserContext} context
 */
export const onATablet = (context) => context.addInitScript(() => {
  Object.defineProperty(window.screen, 'width', { get: () => 768 });
  Object.defineProperty(window.screen, 'height', { get: () => 1024 });
});

/** The server and the browser for the tests of one file. */
export function serveGame() {
  const game = { url: '', open: null };
  let server;
  let browser;

  before(async () => {
    server = await preview({ preview: { port: 4180, strictPort: false } });
    game.url = server.resolvedUrls.local[0];
    browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  });
  after(async () => {
    await browser?.close();
    await server?.close();
  });

  /** A fresh device, with a record of anything that went wrong. @param {{ width: number, height: number }} viewport
   *  @param {import('playwright').BrowserContextOptions} [more] */
  game.open = async (viewport, more = {}) => {
    const context = await browser.newContext({ viewport, hasTouch: true, locale: 'nl-NL', ...more });
    if (viewport.width > viewport.height && viewport.height < 600) await onATablet(context);
    await context.addInitScript(() => {
      window.__PIP_TEST__ = { attach: (api) => { window.__pip = api; } };
    });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== new URL(game.url).origin) {
        problems.push(`request to another host: ${request.url()}`);
      }
    });
    await page.goto(game.url);
    await page.waitForFunction(() => window.__pip);
    return { context, page, problems };
  };
  return game;
}

export const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);

export const key = (name) => `[data-key="${name}"]`;

/** Every sum the gate can ask. */
const sums = () => {
  const all = [];
  for (let a = 6; a <= 58; a++) {
    for (let b = 6; b <= 58; b++) {
      if (a <= 9 && b <= 9) all.push({ kind: 'times', a, b, answer: a * b });
      if (a >= 13 && b >= 13) all.push({ kind: 'plus', a, b, answer: a + b });
    }
  }
  return all;
};

/** Do the sum, as the grown-up would, in Dutch. The keys are clicked without a place: on a low
 *  screen the browser scrolls each one to the same spot, faster than a finger could follow. */
export async function passGate(page) {
  const asked = (await page.locator('.gate-sum').textContent()).replace(/\s*=.*$/, '');
  const { answer } = sums().find((sum) => challengeWords(sum, 'nl').words === asked);
  const click = (name) => page.locator(key(name)).evaluate((button) => button.click());
  for (const digit of String(answer)) await click(`gate-${digit}`);
  await click('gate-ok');
}

/** The numbers of the levels that are solved, as the game stored them. */
export const solved = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-burrow.v1')).data.solved);

/** The same device later, with these levels solved and saved, as a version before would have left them.
 * @param {import('playwright').Page} page @param {number[]} ids @param {object} [settings] more of the save, such as `calm` */
export async function resume(page, ids, settings = {}) {
  const save = exportSave({ solved: ids, soundChosen: true, muted: true, ...settings });
  await page.evaluate((text) => window.localStorage.setItem('pip-burrow.v1', text), save);
  await page.reload();
  await page.waitForFunction(() => window.__pip);
}

/** A machine without a graphics card draws a picture a second or so, and game time runs that far
 *  behind: what takes a few seconds on a tablet takes a minute here. */
const SLOW_MS = 90_000;

/** The level is on the screen and nothing moves. */
export const arrived = (page, id) => page.waitForFunction((level) => window.__pip.level() === level && !window.__pip.busy(), id, { timeout: SLOW_MS });

/** Wait for a card after a level: the last push plays out and the party comes first. */
export const card = (page, selector) => page.waitForSelector(selector, { timeout: SLOW_MS });

/** Where a way in, or one of those outside, is on the screen, with nothing in front of it. */
async function targetAt(page, target) {
  const at = await page.evaluate((what) => window.__pip.screenOf(what), target);
  const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, at);
  assert.equal(under, 'scene', `${JSON.stringify(target)} is covered or off the screen`);
  return at;
}

const wayAt = (page, { way, side }) => targetAt(page, { way, side });

/** With two outside a push says who goes in: a tap on that one first, once they stand. */
async function choose(page, { who }) {
  if (who === undefined) return;
  await page.waitForFunction(() => !window.__pip.busy());
  const at = await targetAt(page, { who });
  await page.touchscreen.tap(at.x, at.y);
}

/** A tap on a way in, by whoever the push names. */
export async function tap(page, push) {
  await choose(page, push);
  const at = await wayAt(page, push);
  await page.touchscreen.tap(at.x, at.y);
}

/** A finger that rests there, rolls a little and lets go. */
export async function hold(page, push) {
  const at = await wayAt(page, push);
  const finger = await page.context().newCDPSession(page);
  const send = (type, point) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  await send('touchStart', at);
  await page.waitForTimeout(400);
  await shot(page, `hold-${push.way}-${push.side}`);
  await send('touchMove', { x: at.x + 3, y: at.y + 2 });
  await send('touchEnd');
  await finger.detach();
}

/** The level is on the screen and the camera stands still: a tap goes where it is aimed. */
export async function opened(page, id) {
  // Also when the wave of a level change is gone.
  await arrived(page, id);
  await page.waitForFunction(() => {
    const at = JSON.stringify(window.__pip.screenOf({ way: 0, side: 0 }));
    const still = at === window.__wayBefore;
    window.__wayBefore = at;
    return still;
  }, null, { polling: 120 });
}

/** The plan of a level, one tap upon the other: nothing is waited for. */
export async function rush(page, level) {
  await opened(page, level.id);
  for (const push of level.plan) await tap(page, push);
}

/** A finger that comes down on one way in, slides to another and lets go there. */
export async function slide(page, from, to) {
  const down = await wayAt(page, from);
  const up = await wayAt(page, to);
  const finger = await page.context().newCDPSession(page);
  const send = (type, point) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  await send('touchStart', down);
  await page.waitForTimeout(400);
  await send('touchMove', up);
  await page.waitForTimeout(300);
  await shot(page, `slide-${to.way}-${to.side}`);
  await send('touchEnd');
  await finger.detach();
}

/** Where the keyboard's ring stands, if it is up. */
const ringAt = (page) => page.evaluate(() => {
  const mark = document.querySelector('.tap-mark');
  return mark && !mark.hidden ? { x: parseFloat(mark.style.left), y: parseFloat(mark.style.top) } : null;
});

/** Walk the keyboard's ring to a way in or to one of the two outside, with the arrows, and press
 *  Enter there. An arrow that leads nowhere new from a stop is not tried there again: from one side
 *  of a short tunnel it takes a detour. */
async function walk(page, target) {
  const tried = new Set();
  for (let step = 0; step < 40; step++) {
    const at = await page.evaluate((what) => window.__pip.screenOf(what), target);
    const ring = await ringAt(page);
    if (ring && Math.hypot(ring.x - at.x, ring.y - at.y) < 8) return page.keyboard.press('Enter');
    if (!ring) {
      await page.keyboard.press('ArrowRight');
      continue;
    }
    const vertical = ring.y > at.y ? ['ArrowUp', 'ArrowDown'] : ['ArrowDown', 'ArrowUp'];
    const sideways = ring.x > at.x ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    const order = Math.abs(ring.y - at.y) > 20
      ? [vertical[0], sideways[0], sideways[1], vertical[1]]
      : [sideways[0], vertical[0], vertical[1], sideways[1]];
    const from = `${Math.round(ring.x)},${Math.round(ring.y)}`;
    const next = order.find((key) => !tried.has(`${from} ${key}`)) ?? order[step % 4];
    tried.add(`${from} ${next}`);
    await page.keyboard.press(next);
  }
  const level = await page.evaluate(() => window.__pip.level());
  assert.fail(`level ${level}: the keyboard does not reach ${JSON.stringify(target)}`);
}

/** Push with the keyboard alone, by whoever the push names. */
export async function press(page, push) {
  if (push.who !== undefined) {
    await page.waitForFunction(() => !window.__pip.busy());
    await walk(page, { who: push.who });
  }
  await walk(page, { way: push.way, side: push.side });
}

/** Play the plan of a level. @param {import('playwright').Page} page
 *  @param {import('../../src/contracts.js').Level} level @param {typeof tap} [how] */
export async function solve(page, level, how = tap) {
  for (const push of level.plan) {
    await arrived(page, level.id);
    await how(page, push);
  }
}
