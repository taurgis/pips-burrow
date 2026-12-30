/**
 * @file What the gap test cannot see, followed through the pushes of the game
 * with the figures that are drawn: a foot that stands does not slide, whether
 * its animal walks, turns or changes what it does, and nothing jumps from one
 * picture to the next, on a ladder neither.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { act, start } from '../../../src/core/rules.js';
import { LEVELS } from '../../../src/levels/index.js';
import { createDrawing } from '../../../src/render/figures/drawing.js';
import { planPush, restOf } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf, SPRING } from '../../../src/shared/layout.js';
import { drafts, REFERENCE } from '../../../tools/clip/boards.mjs';
import { posedPip } from '../../helpers/pip-pose.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

/** Sixty pictures a second. */
const STEP = 1 / 60;
/** A foot stands while it is no higher than this above what is under it. */
const DOWN = 0.01;
/** The middle of Pip's paw above the floor while he stands on it (gaits/pip.js). */
const PIP_FOOT = 0.0269;
/** After a new pose the figure goes over into it for this long. */
const CHANGING = 0.35;

/**
 * How far a standing foot may move. 0.02 is what the plan allows. Pip's walk in a
 * push that is played quicker, and going over from one pose into another, which
 * is the figure's own work (render/figures/drawing.js, the engine's fox/travel-moves.js), do
 * not reach it yet: those limits say how far it is today and keep it from
 * getting worse (docs/progress/MW.md).
 */
const LIMITS = {
  animal: { walking: 0.02, changing: 0.055 },
  pip: { walking: 0.03, changing: 0.04 },
};
/** The furthest a joint may go in one picture beyond its animal, on to a ladder or off it, or into bed:
 *  a quarter turn of the whole body in the sixth of a second that a quickened push leaves for it. */
const JUMP = 0.14;

/** Every animal, every kind of way and every goal that moves somebody. */
const HILLS = [
  ...LEVELS.slice(0, 3),
  ...REFERENCE.filter((level) => [31, 101, 111, 131, 141, 161].includes(level.id)),
  ...drafts().filter((level) => [1046, 1083, 1087, 1108, 1156].includes(level.id)),
];

/** One animal as the board draws it: where its feet and its joints are. */
function figure(/** @type {import('../../../src/contracts.js').Animal} */ animal) {
  const at = new Vector3();
  if (animal === 'pip') {
    const made = posedPip();
    const feet = () => made.paws().map((paw) => paw.toArray());
    return {
      step: (/** @type {object} */ pose) => made.step(pose, STEP),
      feet,
      joints: () => [...feet(), made.bone('head').toArray(), made.bone('chest').toArray()],
      dispose: made.dispose,
    };
  }
  const drawing = createDrawing([{ animal }], { preset: 'balanced' });
  const mesh = /** @type {import('three').SkinnedMesh} */ (drawing.object.children.find((child) => 'isSkinnedMesh' in child));
  const { bones } = mesh.skeleton;
  const paws = bones.filter((bone) => /^(paw|foot)/.test(bone.name));
  assert.ok(paws.length >= 2, `the ${animal} has no feet to follow`);
  const places = (/** @type {import('three').Bone[]} */ list) => {
    drawing.object.updateMatrixWorld(true);
    return list.map((bone) => bone.getWorldPosition(at).toArray());
  };
  return {
    step(/** @type {import('../../../src/contracts.js').Pose} */ pose, calm = false) {
      drawing.set(0, pose);
      drawing.update(STEP, calm);
    },
    feet: () => places(paws),
    joints: () => places(bones.filter((bone) => /^(paw|foot|head|body)/.test(bone.name))),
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

/** One animal through one push: the furthest that a standing foot goes, and the biggest jump. */
function follow(layout, plan, rest, id, animal, found) {
  const made = figure(animal);
  // Calm, so that nothing is done by itself meanwhile: a paw that is lifted would give a sole that is too high.
  for (let i = 0; i < 30; i += 1) made.step(rest, true);
  const soles = made.feet().map((foot) => (animal === 'pip' ? PIP_FOOT : foot[1] - rest.y));
  /** Where each foot came down, and what it has gone meanwhile. */
  const stood = soles.map(() => null);
  let before = rest;
  let joints = made.joints();
  let changing = 0;
  for (let t = 0; t <= plan.end + 0.5; t += STEP) {
    const sample = plan.sample(Math.min(t, plan.end));
    const pose = sample.poses.get(id);
    made.step(pose);
    changing = pose.how === before.how ? changing - STEP : CHANGING;
    const turning = angle(before.turn, pose.turn) > 0.01;
    const doing = !turning && changing > 0 ? 'changing' : 'walking';

    // a jump on the way onto a ladder or off it, or into bed and out: a joint that moves much further in
    // one picture than its animal does. Legs that walk, climb or leap may be faster than this.
    const now = made.joints();
    const still = Math.abs((pose.far ?? 0) - (before.far ?? 0)) < 0.005;
    if ([before.how, pose.how].some((how) => how === 'climb' || how === 'nest') && still && !turning) {
      for (const [n, [x, y, z]] of now.entries()) {
        const jump = Math.hypot(x - joints[n][0] - (pose.x - before.x), y - joints[n][1] - (pose.y - before.y), z - joints[n][2] - (pose.z - before.z));
        if (jump > found.jump.by) found.jump = { by: jump, at: `the ${animal}, ${before.how} to ${pose.how}` };
      }
    }
    joints = now;
    before = pose;

    for (const [n, [x, y, z]] of made.feet().entries()) {
      const up = y - soles[n] - under(layout, sample.springs, x, y - soles[n] + 0.02, z);
      // on a ladder, rolled up or head over heels no foot stands on anything
      if (['climb', 'ball', 'turn', 'curl'].includes(pose.how) || up > DOWN) {
        stood[n] = null;
        continue;
      }
      if (!stood[n]) {
        stood[n] = { x, z, last: [x, z], most: 0, doing, wait: null };
        continue;
      }
      const foot = stood[n];
      // the picture before this one counts now that the foot is still down: the last one of all lifts off
      if (foot.wait && foot.wait.slid > found[foot.wait.doing].by) found[foot.wait.doing] = { by: foot.wait.slid, at: foot.wait.at };
      const step = Math.hypot(x - foot.last[0], z - foot.last[1]);
      foot.last = [x, z];
      // it counts for what moved it the most
      if (step > foot.most) [foot.most, foot.doing] = [step, doing];
      foot.wait = { slid: Math.hypot(x - foot.x, z - foot.z), doing: foot.doing, at: `the ${animal}, ${pose.how} at ${t.toFixed(2)} s` };
    }
  }
  made.dispose();
}

test('a foot that stands does not slide, walking, turning or changing, and nothing jumps', (t) => {
  const none = () => ({ by: 0, at: '' });
  const worst = { animal: { walking: none(), changing: none(), jump: none() }, pip: { walking: none(), changing: none(), jump: none() } };
  for (const level of casesOf(import.meta.url, HILLS, 4)) {
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const crew = crewOf(level);
    hill.ways.forEach((way, w) => {
      for (const side of /** @type {const} */ ([0, 1])) {
        if (!way.open[side]) continue;
        const turn = act(hill, start(hill), { way: w, side, who: 0 });
        const rest = restOf(layout, turn.before, { crew });
        for (const calm of [false, true]) {
          const plan = planPush(layout, turn, { crew, calm });
          for (const [id, pose] of rest) {
            const { animal } = crew[id];
            const found = worst[animal === 'pip' ? 'pip' : 'animal'];
            const was = { ...found };
            follow(layout, plan, pose, id, animal, found);
            for (const key of ['walking', 'changing', 'jump']) {
              if (found[key] !== was[key]) found[key].at += `, level ${level.id}, way ${w} from ${side ? 'right' : 'left'}${calm ? ', calm' : ''}`;
            }
          }
        }
      }
    });
  }
  for (const [who, found] of Object.entries(worst)) {
    for (const [key, { by, at }] of Object.entries(found)) t.diagnostic(`${who}, ${key}: ${by.toFixed(3)} (${at})`);
    for (const key of /** @type {const} */ (['walking', 'changing'])) {
      assert.ok(found[key].by <= LIMITS[who][key], `a standing foot slides ${found[key].by.toFixed(3)} while ${key}: ${found[key].at}`);
    }
    assert.ok(found.jump.by <= JUMP, `a jump of ${found.jump.by.toFixed(3)}: ${found.jump.at}`);
  }
});
