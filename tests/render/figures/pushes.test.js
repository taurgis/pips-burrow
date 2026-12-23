/**
 * @file The bat and the little ones through the pushes of the game, as
 * tests/render/travel/paws.test.js follows the others, in hills with every way:
 * a foot that stands does not slide while its animal walks or turns, and going
 * over from one pose into another it moves no further than the others do.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { act, pushes, start } from '../../../src/core/rules.js';
import { createDrawing } from '../../../src/render/figures/drawing.js';
import { planPush, restOf } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf, SPRING } from '../../../src/shared/layout.js';

/** @typedef {import('../../../src/contracts.js').Figure} Figure */

/** Sixty pictures a second. */
const STEP = 1 / 60;
/** A foot stands while it is no higher than this above what is under it. */
const DOWN = 0.01;
/** After a new pose the figure goes over into it for this long; the bat's flip takes longest. */
const CHANGING = 0.65;
/** The limits of paws.test.js. They are never loosened. */
const LIMITS = { walking: 0.02, changing: 0.055 };

const level = (/** @type {number} */ id, /** @type {string[]} */ rows, more = {}) => (
  { id, place: /** @type {const} */ ('meadow'), rows, plan: [], role: /** @type {const} */ ('easy'), dots: /** @type {const} */ (1), ...more });
const HILLS = [
  level(1, ['bbr', 'MbH', 'hmR']),
  level(2, ['bRm', 'Mbb', 'bHr'], { shafts: [1] }),
  level(3, ['bbM', 'Hbr', 'RbR'], { bends: ['right', ''] }),
  level(4, ['bMb', 'HbR'], { out: 'ps' }),
];

/** One animal as the board draws it. */
function figure(/** @type {Figure} */ who) {
  const at = new Vector3();
  const drawing = createDrawing([who], { preset: 'balanced' });
  const mesh = /** @type {import('three').SkinnedMesh} */ (drawing.object.children.find((child) => 'isSkinnedMesh' in child));
  const paws = mesh.skeleton.bones.filter((bone) => bone.name.startsWith('paw'));
  return {
    step(/** @type {import('../../../src/contracts.js').Pose} */ pose, calm = false) {
      drawing.set(0, pose);
      drawing.update(STEP, calm);
    },
    feet() {
      drawing.object.updateMatrixWorld(true);
      return paws.map((bone) => bone.getWorldPosition(at).toArray());
    },
    dispose: () => drawing.dispose(),
  };
}

/** The top of whatever is under a place: a floor, the grass, or a mushroom cap as far as it is pressed. */
function under(layout, springs, x, y, z) {
  const caps = layout.springs.map(([cx, cy, cz], side) => [[cx - SPRING.halfX, cy, cz - SPRING.halfZ],
    [cx + SPRING.halfX, cy + SPRING.top - SPRING.press * springs[side], cz + SPRING.halfZ]]);
  let top = -Infinity;
  for (const [[x0, , z0], [x1, y1, z1]] of [...layout.solids, ...caps]) {
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && y1 <= y + 0.06 && y1 > top) top = y1;
  }
  return top;
}

const angle = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));

/** One animal through one push: the furthest that a standing foot goes. */
function follow(layout, plan, rest, id, who, worst, where) {
  const made = figure(who);
  // How high each foot is when it stands on a floor: a bat at rest in the hill hangs, so that is asked in the open.
  for (let i = 0; i < 45; i += 1) made.step({ ...rest, low: 0 }, true);
  const soles = made.feet().map((foot) => foot[1] - rest.y);
  for (let i = 0; i < 45; i += 1) made.step(rest);
  const stood = soles.map(() => null);
  let before = rest;
  let changing = 0;
  for (let t = 0; t <= plan.end + 0.7; t += STEP) {
    const sample = plan.sample(Math.min(t, plan.end));
    const pose = sample.poses.get(id);
    made.step(pose);
    changing = pose.how === before.how ? changing - STEP : CHANGING;
    const turning = angle(before.turn, pose.turn) > 0.01;
    const doing = !turning && changing > 0 ? 'changing' : 'walking';
    before = pose;
    for (const [n, [x, y, z]] of made.feet().entries()) {
      const up = y - soles[n] - under(layout, sample.springs, x, y - soles[n] + 0.02, z);
      // On a ladder, rolled up, head over heels or hanging no foot stands on anything, and in a leap the
      // bat's wrists are in its wings.
      const bat = who.animal === 'bat';
      const hung = bat && pose.low > 0.5 && ['stand', 'peek', 'cheer'].includes(pose.how);
      if (['climb', 'ball', 'turn', 'curl'].includes(pose.how) || hung || (bat && pose.how === 'leap' && n < 2) || up > DOWN) {
        stood[n] = null;
        continue;
      }
      if (!stood[n]) {
        stood[n] = { x, z, last: [x, z], most: 0, doing, wait: null };
        continue;
      }
      const foot = stood[n];
      // the picture before this one counts now that the foot is still down: the last one of all lifts off
      if (foot.wait && foot.wait.slid > worst[foot.wait.doing].by) worst[foot.wait.doing] = { by: foot.wait.slid, at: foot.wait.at };
      const step = Math.hypot(x - foot.last[0], z - foot.last[1]);
      foot.last = [x, z];
      if (step > foot.most) [foot.most, foot.doing] = [step, doing];
      foot.wait = { slid: Math.hypot(x - foot.x, z - foot.z), doing: foot.doing, at: `${who.little ? 'little ' : ''}${who.animal}, ${pose.how} at ${t.toFixed(2)} s, ${where}` };
    }
  }
  made.dispose();
}

test('a foot of a bat or a little one that stands does not slide, walking, turning or changing', (t) => {
  const worst = { walking: { by: 0, at: '' }, changing: { by: 0, at: '' } };
  for (const each of HILLS) {
    const hill = readLevel(each);
    const layout = layoutOf(hill);
    const crew = crewOf(each);
    for (const p of pushes(hill, start(hill))) {
      const turn = act(hill, start(hill), p);
      const plan = planPush(layout, turn, { crew });
      for (const [id, rest] of restOf(layout, turn.before, { crew })) {
        if (crew[id].animal === 'bat' || crew[id].little) follow(layout, plan, rest, id, crew[id], worst, `hill ${each.id} way ${p.way} side ${p.side}`);
      }
    }
  }
  for (const [key, { by, at }] of Object.entries(worst)) {
    t.diagnostic(`${key}: ${by.toFixed(3)} (${at})`);
    assert.ok(by <= LIMITS[key], `a standing foot slides ${by.toFixed(3)} while ${key}: ${at}`);
  }
});
