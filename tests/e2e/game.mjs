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

const SHOTS = process.env.PIP_SHOTS;
export const PORTRAIT = { width: 375, height: 667 };
export const LANDSCAPE = { width: 1024, height: 768 };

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

  /** A fresh device, with a record of anything that went wrong. @param {{ width: number, height: number }} viewport */
  game.open = async (viewport) => {
    const context = await browser.newContext({ viewport, hasTouch: true, locale: 'nl-NL' });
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

/** The numbers of the levels that are solved, as the game stored them. */
export const solved = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-burrow.v1')).data.solved);

/** The level is on the screen and nothing moves. */
export const arrived = (page, id) => page.waitForFunction((level) => window.__pip.level() === level && !window.__pip.busy(), id);

/** Where a way in is on the screen, with nothing in front of it. */
async function wayAt(page, { way, side }) {
  const at = await page.evaluate((target) => window.__pip.screenOf(target), { way, side });
  const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, at);
  assert.equal(under, 'scene', `way ${way} side ${side} is covered or off the screen`);
  return at;
}

/** A tap on a way in. */
export async function tap(page, push) {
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

/** Play the plan of a level. @param {import('playwright').Page} page
 *  @param {import('../../src/contracts.js').Level} level @param {typeof tap} [how] */
export async function solve(page, level, how = tap) {
  for (const push of level.plan) {
    await arrived(page, level.id);
    await how(page, push);
  }
}
