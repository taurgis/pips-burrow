/**
 * @file Pictures of the game itself: the ones a browser shows before it installs
 * the game (`screenshots` in the manifest, vite.config.js) and the strip in the
 * README. Builds the game and plays it in a browser, so they show it as it is.
 * The idea comes from Pip's Penguins.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { LEVELS } from '../../src/levels/index.js';
import { exportSave } from '../../src/platform/store.js';
import { arrived, key, rush } from '../../tests/e2e/game.mjs';

const UPRIGHT = { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 };
const WIDE = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 };
/** The README shows its five side by side, so they are small. */
const SMALL = { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 };

const openMap = (page) => page.click(key('map'));
const openHill = (page) => page.click(key('hill'));
const play = (id) => async (page) => {
  await page.click(key('play'));
  await arrived(page, id);
};

/** Play, and a finger rests on the way in of the level's first push: everybody leans, one looks out. */
const held = (id) => async (page) => {
  await play(id)(page);
  const { way, side } = LEVELS[id - 1].plan[0];
  const at = await page.evaluate((target) => window.__pip.screenOf(target), { way, side });
  const finger = await page.context().newCDPSession(page);
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
};

/** Play, and the whole level is solved: everybody cheers behind the card. */
const solved = (id) => async (page) => {
  await page.click(key('play'));
  await rush(page, LEVELS[id - 1]);
  await page.waitForSelector(key('replay'), { timeout: 90_000 });
};

/** `next`: everything before this level is solved, so that Play opens it. */
const SHOTS = [
  { file: 'screenshots/level-upright.jpg', screen: UPRIGHT, next: 24, go: held(24) },
  { file: 'screenshots/start-upright.jpg', screen: UPRIGHT, next: 111 },
  { file: 'screenshots/level-wide.jpg', screen: WIDE, next: 71, go: play(71) },
  { file: 'screenshots/hill-wide.jpg', screen: WIDE, next: 141, go: openHill },
];
const STRIP = [
  { next: 111 },
  { next: 24, go: held(24) },
  { next: 182, go: solved(182) },
  { next: 141, go: openHill },
  { next: 156, go: openMap },
];

/** @returns {Promise<Buffer>} a picture of the game for a child that is at level `next` */
async function take(browser, url, { screen, next, go }) {
  const context = await browser.newContext({ ...screen, hasTouch: true, locale: 'en-GB' });
  const done = LEVELS.filter((level) => level.id < next).map((level) => level.id);
  await context.addInitScript((text) => {
    window.__PIP_TEST__ = { attach: (api) => { window.__pip = api; } };
    window.localStorage.setItem('pip-burrow.v1', text);
  }, exportSave({ solved: done, soundChosen: true, muted: true, quality: 'high' }));
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForFunction(() => window.__pip);
  await go?.(page);
  // The figures arrive, the hill settles and the card is up.
  await page.waitForTimeout(8000);
  const picture = await page.screenshot({ type: 'jpeg', quality: 85 });
  await context.close();
  return picture;
}

/** Five phone screens in one picture. */
async function strip(browser, pictures, file) {
  const width = 300;
  const page = await browser.newPage({ viewport: { width: pictures.length * (width + 16) + 16, height: 100 } });
  const images = pictures.map((picture) => `<img style="width:100%;border-radius:14px" src="data:image/jpeg;base64,${picture.toString('base64')}">`);
  await page.setContent(`<body style="margin:16px;background:#8a5a3b;display:grid;grid-template-columns:repeat(${pictures.length},${width}px);gap:16px">${images.join('')}</body>`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 82, fullPage: true });
  await page.close();
}

/** @param {string} root the folder of the game @returns {Promise<number>} pictures for the manifest */
export async function takeScreenshots(root) {
  await build({ root, logLevel: 'warn' });
  const server = await preview({ root, preview: { port: 4178, strictPort: false } });
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  const inPublic = join(root, 'public');
  rmSync(join(inPublic, 'screenshots'), { recursive: true, force: true });
  mkdirSync(join(inPublic, 'screenshots'));
  try {
    for (const shot of SHOTS) writeFileSync(join(inPublic, shot.file), await take(browser, url, shot));
    const pictures = [];
    for (const shot of STRIP) pictures.push(await take(browser, url, { screen: SMALL, ...shot }));
    const file = join(root, 'docs/pictures/screens.jpg');
    mkdirSync(dirname(file), { recursive: true });
    await strip(browser, pictures, file);
  } finally {
    await browser.close();
    await server.close();
  }
  return SHOTS.length;
}
