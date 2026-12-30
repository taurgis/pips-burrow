/**
 * Whoever walks on the grass comes towards the camera: on a screen on its side
 * their feet must stay on it. The picture moves up for that: the camera does not
 * turn, the top tunnel and a goal's board stay on the screen, and a hill without
 * a board is no smaller for it. Upright screens are framed as they were.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { act, pushes, start } from '../../../src/core/rules.js';
import { createFit } from '../../../src/render/scene/fit.js';
import { arrowAt } from '../../../src/render/scene/targets.js';
import { planPush } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { shaped } from '../../../tools/clip/boards.mjs';
import { worldBalls } from '../../../tools/clip/measure.mjs';
import { layoutFor, SHAPES } from '../places/sample.js';
import { engine } from './stage.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

/** Screens with the room their buttons take (ui/play/play.css). */
const phone = { top: 4, right: 124, bottom: 4, left: 124 };
const tablet = { top: 26, right: 188, bottom: 4, left: 188 };
const SIDEWAYS = [[667, 375, phone], [844, 390, phone], [1024, 768, tablet], [1366, 1024, tablet]];
const upright = { top: 76, right: 0, bottom: 96, left: 0 };
const UPRIGHT = [[320, 568, upright], [390, 844, upright], [768, 1024, { top: 92, right: 0, bottom: 112, left: 0 }]];
/** Pictures of a push that are looked at, a second. */
const RATE = 10;

/** Every place where somebody's feet are in front of the hill, in every first push of a level. */
function walked(level) {
  const hill = readLevel(level);
  const layout = layoutFor(level);
  const crew = crewOf(level);
  const state = start(hill);
  const feet = [];
  for (const push of pushes(hill, state)) {
    const plan = planPush(layout, act(hill, state, push), { crew });
    for (let i = 0; i <= Math.ceil(plan.end * RATE); i += 1) {
      for (const [id, pose] of plan.sample(Math.min(plan.end, i / RATE)).poses) {
        const balls = worldBalls(crew[id]?.animal ?? 'pip', pose);
        for (let k = 0; k < balls.length; k += 4) {
          const [x, y, z, r] = balls.slice(k, k + 4);
          if (z > 1 && y - r < layout.lawn + 0.3) feet.push([x, y - r, z]);
        }
      }
    }
  }
  return { level, layout, feet };
}

function framed(width, height, insets) {
  const stage = engine(width, height);
  const fit = createFit(/** @type {any} */ (stage));
  fit.setInsets(insets);
  return { fit, camera: stage.camera };
}

const down = (camera) => (-Math.asin(camera.getWorldDirection(new Vector3()).y) * 180) / Math.PI;

test('on a screen on its side the feet of whoever walks stay on it, and the top does too', () => {
  const walks = casesOf(import.meta.url, [...SHAPES, ...shaped(1)], 6).map(walked);
  for (const [width, height, insets] of SIDEWAYS) {
    const { fit, camera } = framed(width, height, insets);
    for (const { level, layout, feet } of walks) {
      fit.frame(layout);
      const where = `${width}x${height}, ${level.rows.join(' ')}`;
      const lowest = Math.max(...feet.map(([x, y, z]) => fit.toScreen(x, y, z).y));
      assert.ok(lowest <= height, `${where}: feet ${(lowest - height).toFixed(0)} px below the screen`);
      // The underside of the roof, and the board of a goal, are not pushed off the top.
      const ceiling = layout.spots.reduce((most, [, y]) => Math.max(most, y), -Infinity) + 1.1;
      assert.ok(fit.toScreen(0, ceiling, 0.46).y >= 0, `${where}: the top tunnel is cut off`);
      if (layout.board) assert.ok(fit.toScreen(0, layout.board[1][1], layout.board[1][2]).y >= 0, `${where}: the board is cut off`);
      assert.ok(Math.abs(down(camera) - 5) < 0.01, `${where}: the camera turned`);
    }
  }
});

test('and the hill is no smaller for it: five tunnels on a phone on its side', () => {
  // Framed without the walk in mind, the smallest of these tunnels was 56.6 px high.
  for (const out of [undefined, 'pr']) {
    const layout = layoutFor({ id: 990, place: 'meadow', rows: ['rrmm', 'hhmr', 'mrh.', 'hmr.', 'rhm.'], out, plan: [] });
    const { fit } = framed(667, 375, phone);
    fit.frame(layout);
    const at = [0, 1, 2, 3, 4].map((way) => fit.toScreen(...arrowAt(layout, { way, side: 0 })).y);
    const smallest = Math.min(...at.slice(1).map((y, way) => y - at[way]));
    assert.ok(smallest >= 56.5, `${out ?? 'p'} outside: a tunnel is ${smallest.toFixed(1)} px high`);
  }
});

test('an upright screen is framed as it was: nothing is moved', () => {
  for (const [width, height, insets] of UPRIGHT) {
    const { fit, camera } = framed(width, height, insets);
    for (const level of casesOf(import.meta.url, SHAPES, 6)) {
      fit.frame(layoutFor(level));
      assert.equal(camera.view?.offsetY, (insets.bottom - insets.top) / 2, `${width}x${height}, ${level.rows.join(' ')}`);
    }
  }
});
