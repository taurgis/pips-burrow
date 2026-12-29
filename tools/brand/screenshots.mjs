/**
 * @file Pictures of the game itself: the ones a browser shows before it installs
 * the game (`screenshots` in the manifest, vite.config.js) and the strip in the
 * README. Builds the game and plays it in a browser, so they show it as it is.
 * The idea comes from Pip's Penguins.
 */
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { picture, strip, withGame, writePicture } from 'pips-engine/brand/pictures.mjs';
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

/** A picture of the game for a child that is at level `next`: the figures arrive, the hill settles and the card is up. */
const take = (browser, url, { screen, next, go }) => picture(browser, url, {
  screen, go, saveKey: 'pip-burrow.v1',
  save: exportSave({ solved: LEVELS.filter((level) => level.id < next).map((level) => level.id), soundChosen: true, muted: true, quality: 'high' }),
});

/** @param {string} root the folder of the game @returns {Promise<number>} pictures for the manifest */
export async function takeScreenshots(root) {
  const inPublic = join(root, 'public');
  await withGame(root, async (browser, url) => {
    rmSync(join(inPublic, 'screenshots'), { recursive: true, force: true });
    mkdirSync(join(inPublic, 'screenshots'));
    for (const shot of SHOTS) writePicture(join(inPublic, shot.file), await take(browser, url, shot));
    const pictures = [];
    for (const shot of STRIP) pictures.push(await take(browser, url, { screen: SMALL, ...shot }));
    await strip(browser, pictures, join(root, 'docs/pictures/screens.jpg'), '#8a5a3b');
  });
  return SHOTS.length;
}
