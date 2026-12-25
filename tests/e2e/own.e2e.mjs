/**
 * A hill of one's own in the built game (docs/design.md section 9): made, shaken, played, changed,
 * kept over a reload and emptied, by touch and by keyboard, and every button on the screen on a small
 * phone upright and on its side.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelOf } from '../../src/core/own-hill.js';
import { planFor } from '../../src/core/own-shake.js';
import { exportSave } from '../../src/platform/store.js';
import { key, PORTRAIT, press, serveGame, shot, tap } from './game.mjs';

const game = serveGame();
const SOLVED = Array.from({ length: 90 }, (_, i) => i + 1);

/** A device where the first ninety levels are solved, so that there is everything to build with. */
async function child(viewport, locale = 'nl', quality = 'auto') {
  const made = await game.open(viewport);
  const save = exportSave({ solved: SOLVED, soundChosen: true, muted: true, locale, localeChosen: true, quality });
  await made.page.evaluate((text) => window.localStorage.setItem('pip-burrow.v1', text), save);
  await reload(made.page);
  return made;
}

async function reload(page) {
  await page.reload();
  await page.waitForFunction(() => window.__pip);
}

const stored = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('pip-burrow.v1')).data);
const journey = ({ solved, feats, help, newest }) => ({ solved, feats, help, newest });

async function toList(page) {
  await page.tap(key('map'));
  await page.tap(key('mine'));
  await page.waitForSelector(key('hill-1'));
}

/** The board lies still: the finger goes where it aims. */
async function still(page) {
  await page.waitForFunction(() => {
    const at = JSON.stringify([window.__pip.screenOf({ way: 0, side: 0 }), window.__pip.busy()]);
    const same = at === window.__wayBefore && !window.__pip.busy();
    window.__wayBefore = at;
    return same;
  }, null, { polling: 150 });
}

/** The shaken hill is on the play screen; play it to its card. */
async function solveOwn(page, how = tap) {
  await page.waitForSelector(key('undo'));
  await still(page);
  const hill = (await stored(page)).hills[0];
  const plan = planFor(levelOf(hill, 0, { code: hill.mix }));
  assert.ok(plan.length > 0);
  for (const push of plan) {
    await still(page);
    await how(page, push);
  }
  await page.waitForSelector(key('change'));
}

test('made, shaken, played, changed, kept over a reload and emptied, by touch', { timeout: 420_000 }, async () => {
  const { context, page, problems } = await child(PORTRAIT);
  const before = journey(await stored(page));
  await toList(page);
  await page.tap(key('hill-1'));
  await page.waitForSelector(key('tunnel-1'));
  // Shaking with nobody in: a hand points at the tray, and nothing is kept.
  // The button is quiet (aria-disabled) but answers a finger.
  await page.tap(key('shake'), { force: true });
  await page.waitForSelector('.make.is-hinting');
  assert.equal((await stored(page)).hills[0], null);

  await page.tap(key('tunnel-1'));
  await page.tap(key('tool-mole'));
  await page.tap(key('tunnel-2'));
  await page.tap(key('more'));
  await page.tap(key('tool-otter'));
  await page.tap(key('tunnel-3'));
  await page.tap(key('end-1-left'));
  await page.tap(key('tool-mouse'));
  await page.tap(key('tunnel-2'));
  await shot(page, 'own-made');
  const made = (await stored(page)).hills[0];
  assert.equal(made.rows.length, 3);
  assert.match(made.rows.join(' '), /rrr.*\*.*oo/);

  await page.tap(key('shake'));
  await solveOwn(page);
  await shot(page, 'own-solved');
  assert.deepEqual(journey(await stored(page)), before, 'nothing of the journey changed');

  // Once more from the card, then back to the hill as it was built.
  await page.tap(key('replay'));
  await page.waitForSelector(`${key('undo')}:disabled`);
  await page.tap(key('home'));
  await page.waitForSelector(key('play'));
  await page.tap(key('back'));
  await page.waitForSelector(key('hill-1'));
  await reload(page);
  await toList(page);
  await page.tap(key('hill-1'));
  await page.waitForSelector(key('play'));
  await page.tap(key('play'));
  await solveOwn(page);

  // Change: the mix is gone with it.
  await page.tap(key('change'));
  await page.waitForSelector(key('end-1-left'));
  await still(page);
  await page.tap(key('end-1-right'));
  await page.waitForSelector(key('play'), { state: 'hidden' });
  assert.equal((await stored(page)).hills[0].mix, undefined);

  // Emptied, taken back, emptied again, and gone after a reload.
  await page.tap(key('back'));
  await page.tap(key('empty-1'));
  assert.equal((await stored(page)).hills[0], null);
  // Each comes where the other was: sooner than this it is the same tap (ui/base/ghost-taps.js).
  await page.waitForTimeout(500);
  await page.tap(key('restore-1'));
  assert.equal((await stored(page)).hills[0].rows.length, 3);
  await page.waitForTimeout(500);
  await page.tap(key('empty-1'));
  await reload(page);
  assert.equal((await stored(page)).hills[0], null);
  assert.deepEqual(journey(await stored(page)), before);
  assert.deepEqual(problems, []);
  await context.close();
});

test('made, shaken and played with the keyboard alone', { timeout: 420_000 }, async () => {
  const { context, page, problems } = await child({ width: 1024, height: 768 });
  const enter = async (name) => {
    await page.focus(key(name));
    await page.keyboard.press('Enter');
  };
  await enter('map');
  await enter('mine');
  await page.waitForSelector(key('hill-2'));
  await enter('hill-2');
  await page.waitForSelector(key('tunnel-1'));
  await enter('tunnel-1');
  await enter('tool-hedgehog');
  await enter('tunnel-2');
  await enter('tool-shaft');
  await enter('tunnel-1');
  const made = (await stored(page)).hills[1];
  assert.equal(typeof made.shaft, 'number');
  await enter('shake');
  await page.waitForSelector(key('undo'));
  await still(page);
  const hill = (await stored(page)).hills[1];
  for (const push of planFor(levelOf(hill, 0, { code: hill.mix }))) {
    await still(page);
    await press(page, push);
  }
  await page.waitForSelector(key('change'));
  // The device's back leaves the hill, then the list.
  await page.goBack();
  await page.waitForSelector(key('tunnel-1'));
  await page.goBack();
  await page.waitForSelector(key('hill-1'));
  await page.goBack();
  await page.waitForSelector(key('mine'));
  assert.deepEqual(problems, []);
  await context.close();
});

/** Four tunnels of four: the most that a child can make. */
async function fill(page) {
  await page.tap(key('more'));
  await page.tap(key('more'));
  for (let row = 1; row <= 4; row += 1) {
    await page.tap(key(`tunnel-${row}`));
    await page.tap(key(`end-${row}-left`));
    await page.tap(key(`end-${row}-right`));
    if (row === 1) await page.tap(key('tool-toad'));
  }
  assert.deepEqual((await stored(page)).hills[0].rows.map((row) => row.length), [4, 4, 4, 4]);
  await still(page);
}

test('the fullest hill is within budget, standing, behind its doors and shaken', { timeout: 420_000 }, async () => {
  const { context, page, problems } = await child({ width: 1024, height: 768 }, 'nl', 'high');
  await toList(page);
  await page.tap(key('hill-1'));
  await page.waitForSelector(key('tunnel-1'));
  await fill(page);
  // docs/architecture.md section 5, High
  const within = async (when) => {
    const { calls, triangles, quality } = await page.evaluate(() => window.__pip.drawn());
    assert.equal(quality, 'high');
    assert.ok(calls <= 80 && triangles <= 200_000, `${when}: ${calls} calls, ${triangles} triangles`);
  };
  await within('standing');
  await page.tap(key('shake'));
  await page.waitForTimeout(900);
  await within('behind the doors');
  await page.waitForSelector(key('undo'));
  await still(page);
  await within('shaken');
  assert.deepEqual(problems, []);
  await context.close();
});

/** Every button that can be seen is on the screen, and none lies over another. */
async function fits(page, name) {
  const said = await page.evaluate(() => {
    const seen = [...document.querySelectorAll('.make button, .make h1')].filter((one) => {
      const style = window.getComputedStyle(one);
      return style.visibility !== 'hidden' && style.display !== 'none' && !one.classList.contains('make-tunnel');
    }).map((one) => ({ name: one.dataset.key ?? one.textContent, box: one.getBoundingClientRect(), cut: one.scrollWidth > one.clientWidth + 1 }));
    const off = seen.filter(({ box }) => box.left < -1 || box.top < -1 || box.right > window.innerWidth + 1 || box.bottom > window.innerHeight + 1);
    const over = seen.flatMap((a, i) => seen.slice(i + 1)
      .filter((b) => Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 2
        && Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 2)
      .map((b) => `${a.name} on ${b.name}`));
    return { off: off.map((one) => one.name), over, cut: seen.filter((one) => one.cut).map((one) => one.name) };
  });
  assert.deepEqual(said, { off: [], over: [], cut: [] }, name);
}

// Arabic for the page that reads to the other side; the maker's words come in other languages later.
for (const locale of ['nl', 'ar']) {
  for (const viewport of [{ width: 320, height: 568 }, { width: 667, height: 375 }]) {
    const name = `${locale} ${viewport.width}x${viewport.height}`;
    test(`the fullest tray and hill fit at ${name}`, { timeout: 420_000 }, async () => {
      const { context, page, problems } = await child(viewport, locale);
      await toList(page);
      await fits(page, `list ${name}`);
      await page.tap(key('hill-1'));
      await page.waitForSelector(key('tunnel-1'));
      await fill(page);
      await shot(page, `own-fits-${locale}-${viewport.width}`);
      await fits(page, `maker ${name}`);
      assert.deepEqual(problems, []);
      await context.close();
    });
  }
}
