/**
 * Everything of every hill has to be in view, on a small phone as on a large
 * tablet. Every level of every part file is measured, live or not, so that a new
 * one is held to it too.
 *
 * One thing cannot be had on a phone on its side: the crest of every mound
 * without making the animals smaller. There a hill of up to three tunnels steps
 * back for it, by at most 15%, and a taller one stays as large as it was.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { start } from '../../../src/core/rules.js';
import { extentOf } from '../../../src/render/scene/extent.js';
import { createFit } from '../../../src/render/scene/fit.js';
import { arrowsOf } from '../../../src/render/scene/targets.js';
import { readLevel } from '../../../src/shared/hill.js';
import { layoutOf, TUNNEL } from '../../../src/shared/layout.js';
import { engine, stage } from './stage.js';

const folder = new URL('../../../src/levels/', import.meta.url);
const LEVELS = [];
for (const file of readdirSync(folder).filter((name) => /^part-\d+\.js$/.test(name)).sort()) {
  LEVELS.push(...(await import(new URL(file, folder).href)).LEVELS);
}

/** The screens with the room their buttons take (ui/play/play.css). */
const upright = { top: 96, right: 0, bottom: 96, left: 0 };
const phone = { top: 4, right: 124, bottom: 4, left: 124 };
const tablet = { top: 26, right: 188, bottom: 4, left: 188 };
const SCREENS = [
  { width: 320, height: 568, insets: upright },
  { width: 375, height: 667, insets: upright },
  { width: 568, height: 320, insets: phone, sideways: true },
  { width: 667, height: 375, insets: phone, sideways: true },
  { width: 844, height: 390, insets: phone, sideways: true },
  { width: 768, height: 1024, insets: { top: 92, right: 0, bottom: 112, left: 0 }, tablet: true },
  { width: 1024, height: 768, insets: tablet, tablet: true },
  { width: 1366, height: 1024, insets: tablet, tablet: true },
];
/** CSS px: how far those outside may stand under the top of the buttons, their feet still seen. */
const TOES = 8;
/** Step back, the button in the middle, stands this much lower than the room kept for the bar. */
const BAR_SLACK = 12;

function framed({ width, height, insets }) {
  const fit = createFit(/** @type {any} */ (engine(width, height)));
  fit.setInsets(insets);
  return fit;
}

const tunnelHigh = (fit) => fit.toScreen(0, 0, 0).y - fit.toScreen(0, TUNNEL, 0).y;

for (const screen of SCREENS) {
  const { width, height, insets } = screen;
  test(`everything of every hill is in view at ${width}x${height}`, () => {
    const fit = framed(screen);
    // Buttons at the sides leave the foot of the screen free; else they are a bar along it.
    const foot = height - (insets.left ? 0 : insets.bottom);
    const button = height - (insets.left ? 0 : insets.bottom - BAR_SLACK);
    assert.ok(LEVELS.length >= 140, `only ${LEVELS.length} levels found`);
    for (const level of LEVELS) {
      const layout = layoutOf(readLevel(level));
      const extent = extentOf(level, layout);
      const where = `level ${level.id} at ${width}x${height}`;
      const seen = (x, y, z, what) => {
        const at = fit.toScreen(x, y, z);
        assert.ok(at.y >= 0, `${where}: ${what} is ${(-at.y).toFixed(0)} px above the screen`);
        assert.ok(at.x >= 0 && at.x <= width, `${where}: ${what} is off the side`);
        return at;
      };

      fit.frame(layout, { low: extent.low });
      const without = tunnelHigh(fit);
      fit.frame(layout, extent);
      const gives = screen.sideways && level.rows.length <= 3 ? 0.15 : 0;
      if (!screen.tablet) {
        assert.ok(tunnelHigh(fit) >= without * (1 - gives) - 0.3, `${where}: the animals are too small for the sake of the crest`);
      }

      const roof = Math.max(...layout.spots.map(([, y]) => y)) + 1.1;
      seen(0, roof, 0.46, 'the roof');
      // On a phone on its side: a low hill shows its crest, or has given all it may for it.
      // The camera goes back in small steps, and near things shrink a little less than far ones.
      const spent = gives > 0 && tunnelHigh(fit) <= without * (1 - gives + 0.015);
      if (!screen.sideways || (gives > 0 && !spent)) {
        seen(0, extent.crest, -0.6, 'the crest of the mound');
        seen(0, extent.crest + 0.24, -1.35, 'the grass behind the crest');
      }
      if (layout.board) seen(0, layout.board[1][1], layout.board[1][2], 'the goal\'s board');
      if (layout.shafts) seen(0, layout.lawn + layout.size[1], 0, 'who climbs out on top');
      for (const { at } of arrowsOf(layout)) assert.ok(seen(...at, 'an arrow').y <= foot, `${where}: an arrow is under the buttons`);
      for (const [x, y, z] of layout.outside) {
        assert.ok(seen(x, y, z, 'somebody outside').y <= foot + TOES, `${where}: somebody outside is under the buttons`);
      }
      const front = layout.outside.length > 1 ? 2.65 : 1.65;
      assert.ok(fit.toScreen(0, layout.lawn - 0.02, front).y <= height, `${where}: feet of who walks are below the screen`);
      for (const spot of extent.low) assert.ok(fit.toScreen(...spot).y <= button + 0.5, `${where}: the rope is under the buttons`);
    }
  });
}

test('the board frames with what it hangs in front: the rope of a queue as drawn is above the buttons', () => {
  // The tallest hill with a queue has the least room below it.
  const level = LEVELS.filter((one) => one.queue).sort((a, b) => b.rows.length - a.rows.length)[0];
  const stageEngine = engine(375, 667);
  const { board, scene } = stage(level, start(readLevel(level)), stageEngine);
  board.setInsets(upright);
  scene.updateMatrixWorld(true);
  const rope = scene.getObjectByName('queue rope wood');
  const spot = stageEngine.camera.position.clone();
  const points = rope.geometry.attributes.position;
  let lowest = -Infinity;
  for (let i = 0; i < points.count; i += 1) {
    spot.fromBufferAttribute(points, i).applyMatrix4(rope.matrixWorld).project(stageEngine.camera);
    lowest = Math.max(lowest, ((1 - spot.y) / 2) * 667);
  }
  const button = 667 - upright.bottom + BAR_SLACK;
  assert.ok(lowest <= button + 1, `the rope hangs ${(lowest - button).toFixed(0)} px under Step back`);
  board.dispose();
});
