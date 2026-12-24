/**
 * Pip's words never lie on the hill. In the built game every line Pip can say,
 * in every language there is, is put into his bubble on each size, and has to
 * stay out of the room the camera keeps for the hill. Where the words stand
 * above that room, upright, every level there is also has to stand below them,
 * the top tunnel and the picture of a goal included. On a screen on its side
 * they stand beside the room, so the height of the hill does not matter there.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { LEVELS } from '../../src/levels/index.js';
import { extentOf } from '../../src/render/scene/extent.js';
import { createFit } from '../../src/render/scene/fit.js';
import { arrowAt } from '../../src/render/scene/targets.js';
import { readLevel } from '../../src/shared/hill.js';
import { layoutOf } from '../../src/shared/layout.js';
import coach from '../../src/ui/play/coach-messages.js';
import { IDEAS } from '../../src/ui/play/ideas/index.js';
import play from '../../src/ui/play/messages.js';
import { key, opened, serveGame, shot } from './game.mjs';

const game = serveGame();

/** Small and common phones upright, one on its side, and a tablet both ways. */
const SIZES = [[320, 568], [360, 640], [375, 667], [390, 844], [667, 375], [768, 1024], [1024, 768]];
/** The play screen's own lines that go into the bubble; the rest is on buttons and cards. */
const SAID = ['badger', 'queue', 'tryBack', 'canWait', 'tired', 'restBreak', 'lastOne'];
/** From the floor of the top tunnel to the roof over it, and where the roof ends in front. */
const ROOF = 1.1;
const FRONT = 0.46;

/** @returns {{ name: string, language: string, text: string }[]} */
function everyLine() {
  const lines = [];
  const walk = (name, language, value) => {
    if (typeof value === 'string') lines.push({ name, language, text: value });
    else for (const [part, inner] of Object.entries(value)) walk(`${name}.${part}`, language, inner);
  };
  const books = [['coach', coach], ...IDEAS.map((idea) => [idea.name, idea.messages])];
  for (const [name, book] of books) for (const [language, list] of Object.entries(book)) walk(name, language, list);
  for (const [language, list] of Object.entries(play)) {
    for (const said of SAID) if (list[said]) walk(`play.${said}`, language, list[said]);
  }
  return lines;
}

/** The camera of the game on a screen of this size, with this room kept free. */
function cameraOn(width, height, insets) {
  const camera = new PerspectiveCamera(22, width / height, 1, 200);
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const fit = createFit(/** @type {any} */ ({ camera, canvas, width, height }));
  return (level) => {
    const layout = layoutOf(readLevel(level));
    // The made-up hills have a name for a number; the shape of their top needs a number.
    fit.frame(layout, extentOf(Number.isInteger(level.id) ? level : { ...level, id: 990 }, layout));
    fit.setInsets(insets);
    return { layout, fit };
  };
}

/** The highest hills with a board above them, one for each goal that hangs one, with and without a ladder
 *  that somebody climbs out of on top. The levels of those goals are checked here before they exist. */
const GOALS = [{ mixed: true }, { photos: ['rrr', 'mmm', 'hhh', 'ttt'] }, { bed: [0, 1] }, { queue: true, out: 'ps' }]
  .flatMap((goal) => [{}, { shafts: [1] }].map((shaft) => ({
    id: `${Object.keys(goal)[0]}${shaft.shafts ? ' with a shaft' : ''}`, place: 'meadow',
    rows: ['rrr', 'rmm', 'mmh', 'hht', 'ttt'], plan: [], role: 'show', dots: 1, ...goal, ...shaft,
  })));

/** How high up on the screen the hill of this level reaches: the roof over the top tunnel, or the board of a goal. */
function topOf({ layout, fit }) {
  const floor = layout.spots[0][1];
  const points = [-1, 0, 1].map((side) => [side * layout.size[0], floor + ROOF, FRONT]);
  if (layout.board) {
    const [[left, , back], [right, top]] = layout.board;
    points.push([left, top, back], [right, top, back]);
  }
  return Math.min(...points.map(([x, y, z]) => fit.toScreen(x, y, z).y));
}

test('Pip’s words stay off the hill, with every line in every language, on every size', { timeout: 300_000 }, async () => {
  const lines = everyLine();
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`;
    const { context, page, problems } = await game.open({ width, height });
    await page.tap(key('play'));
    await opened(page, LEVELS[0].id);
    await page.waitForSelector(key('bubble'));

    const seen = await page.evaluate((said) => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;visibility:hidden;'
        + 'padding:calc(var(--hud-top) + var(--safe-top)) calc(var(--hud-side) + var(--safe-right)) '
        + '0 calc(var(--hud-side) + var(--safe-left))';
      document.body.append(probe);
      const style = window.getComputedStyle(probe);
      const insets = {
        top: parseFloat(style.paddingTop), right: parseFloat(style.paddingRight), bottom: 0, left: parseFloat(style.paddingLeft),
      };
      probe.remove();
      const bubble = document.querySelector('[data-key="bubble"]');
      const words = bubble.querySelector('.play-line-text');
      // With a voice the speaker takes its room beside the words.
      bubble.querySelector('.play-speaker').style.display = '';
      const boxes = said.map(({ language, text }) => {
        document.documentElement.lang = language;
        document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
        words.textContent = text;
        const box = bubble.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, height: box.height };
      });
      return { insets, boxes };
    }, lines);
    await shot(page, `words-${size}`);

    // The room of the board is below the top inset and between the side ones.
    const { insets, boxes } = seen;
    boxes.forEach((box, i) => {
      const { name, language, text } = lines[i];
      assert.ok(box.height > 0, `${size}: ${language} ${name} is not on the screen`);
      assert.ok(box.bottom <= insets.top + 0.5 || box.right <= insets.left + 0.5 || box.left >= width - insets.right - 0.5,
        `${size}: ${language} ${name} reaches the hill (${Math.round(box.bottom)}px, room from ${insets.top}px): ${text}`);
      assert.ok(box.top >= 0 && box.left >= 0 && box.right <= width + 0.5, `${size}: ${language} ${name} leaves the screen`);
    });

    // Upright the words are above the room, so no hill may reach up out of it, as the game's own camera sees it.
    if (insets.left > 0) {
      assert.deepEqual(problems, []);
      await context.close();
      continue;
    }
    const place = cameraOn(width, height, { ...insets, bottom: await page.evaluate(() => (
      parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue('--hud-bottom')))) });
    const first = place(LEVELS[0]);
    const here = first.fit.toScreen(...arrowAt(first.layout, { way: 0, side: 0 }));
    const there = await page.evaluate(() => window.__pip.screenOf({ way: 0, side: 0 }));
    assert.ok(Math.hypot(here.x - there.x, here.y - there.y) < 1, `${size}: the camera of this test is not the game's`);
    for (const level of GOALS) assert.ok(place(level).layout.board, `${level.id} has no board`);
    for (const level of [...LEVELS, ...GOALS]) {
      const top = topOf(place(level));
      assert.ok(top >= insets.top, `${size}: level ${level.id} reaches ${Math.round(top)}px, above ${insets.top}px`);
    }
    assert.deepEqual(problems, []);
    await context.close();
  }
});
