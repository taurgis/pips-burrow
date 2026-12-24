/**
 * @file How the animals move: a foot that stands does not slide, legs, head and
 * tail go along, nothing leaves the balls of the gap test, and no pose jumps
 * into another.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { ballsOf } from '../../../src/render/travel/body.js';
import { gaitOf } from '../../../src/render/travel/gaits/index.js';
import {
  alone, HOWS, outside, posesOf,
} from './measure.js';

const MADE = /** @type {const} */ (['rabbit', 'mole', 'hedgehog', 'squirrel', 'otter', 'shelduck', 'toad', 'mouse', 'badger', 'bat']);
const FEET = /** @type {const} */ (['fl', 'fr', 'hl', 'hr']);
/** The shelduck goes on two legs. */
const feetOf = (animal) => (animal === 'shelduck' ? ['l', 'r'] : FEET);
const at = (how, more) => /** @type {import('../../../src/contracts.js').Pose} */ ({
  x: 0, y: 0, z: 0, turn: 0, how, k: 1, ...more,
});
const middle = (vertices, joint) => {
  const own = vertices.filter((v) => v[3] === joint);
  return [0, 1, 2].map((i) => own.reduce((sum, v) => sum + v[i], 0) / own.length);
};

test('a foot that stands stays where it is, within 0.02', (t) => {
  for (const animal of MADE) {
    const one = alone(animal);
    const gait = gaitOf(animal);
    let worst = 0;
    let stands = 0;
    for (const calm of [false, true]) {
      for (const foot of feetOf(animal)) {
        const phase = gait.phase[foot.toUpperCase()];
        /** @type {number[]|null} */
        let planted = null;
        // It walks off along +z; three rounds of its legs, in small steps.
        for (let i = 0; i <= 600; i += 1) {
          const far = (i / 200) * gait.stride;
          const pose = at('go', { z: far, far });
          one.drawing.set(0, pose);
          one.drawing.update(1 / 60, calm);
          const f = (far / gait.stride + phase) % 1;
          if (f >= gait.duty) {
            planted = null;
            continue;
          }
          const [x, y, z] = middle(one.read({ ...pose, z: 0 }), `paw_${foot}`);
          if (!planted) planted = [x, y, z];
          else {
            stands += 1;
            worst = Math.max(worst, Math.hypot(x - planted[0], y - planted[1], z - planted[2]));
          }
        }
      }
    }
    t.diagnostic(`${animal}: ${worst.toFixed(4)}`);
    assert.ok(stands > 300);
    assert.ok(worst <= 0.02, `a foot of the ${animal} slides ${worst.toFixed(3)}`);
  }
});

test('while somebody goes, its legs, head and tail all move', () => {
  for (const animal of MADE) {
    const one = alone(animal);
    const { stride } = gaitOf(animal);
    const seen = new Map();
    for (let i = 0; i < 24; i += 1) {
      const pose = at('go', { far: (i / 24) * stride });
      one.drawing.set(0, pose);
      const vertices = one.read(pose);
      for (const joint of [...feetOf(animal).map((foot) => `leg_${foot}`), 'head', animal === 'hedgehog' || animal === 'toad' ? 'body' : 'tail']) {
        const place = middle(vertices, joint);
        const box = seen.get(joint) ?? [place, place];
        seen.set(joint, [box[0].map((v, n) => Math.min(v, place[n])), box[1].map((v, n) => Math.max(v, place[n]))]);
      }
    }
    for (const [joint, [low, high]] of seen) {
      const much = Math.hypot(...high.map((v, n) => v - low[n]));
      assert.ok(much > 0.008, `the ${joint} of the ${animal} moves only ${much.toFixed(3)}`);
    }
  }
});

test('every drawn vertex stays within 0.03 of the balls, in every how and at every k', () => {
  for (const animal of MADE) {
    const one = alone(animal);
    let worst = { far: 0.03, what: '' };
    for (const how of HOWS) {
      for (const calm of [false, true]) {
        // In calm motion nobody tumbles or rolls.
        if (calm && (how === 'turn' || how === 'ball')) continue;
        for (const pose of posesOf(animal, how, calm)) {
          // Standing and waiting it does things by itself: many moments of those.
          for (let i = 0; i < (how === 'stand' ? 60 : 2); i += 1) {
            one.drawing.set(0, pose);
            one.drawing.update(0.263, calm);
            const balls = ballsOf(animal, how, pose.k, { far: pose.far, twist: pose.twist, calm });
            for (const [x, y, z, joint] of one.read(pose)) {
              const far = outside(balls, x, y, z, worst.far);
              if (far > worst.far) worst = { far, what: `${joint} at ${[x, y, z].map((v) => v.toFixed(2))} in ${how} k ${pose.k?.toFixed(2)}` };
            }
          }
        }
      }
    }
    assert.equal(worst.what, '', `the ${animal}'s ${worst.what} is ${worst.far.toFixed(3)} outside`);
  }
});

test('the balls stay within 0.46 of the middle, under 1.0 high (0.92 leaping) and on the floor', () => {
  for (const animal of MADE) {
    for (const how of HOWS) {
      // On a ladder somebody stands upright in a shaft, not in a tunnel: render/travel/ holds it to the shaft.
      if (how === 'climb') continue;
      for (const calm of [false, true]) {
        if (calm && (how === 'turn' || how === 'ball')) continue;
        for (const pose of posesOf(animal, how, calm)) {
          for (const [x, y, z, r] of ballsOf(animal, how, pose.k, { far: pose.far, twist: pose.twist, calm })) {
            const where = `${animal} ${how} k ${pose.k?.toFixed(2)}`;
            assert.ok(Math.hypot(x, z) + r <= 0.46, `${where}: ${(Math.hypot(x, z) + r).toFixed(3)} from the middle`);
            assert.ok(y + r <= (how === 'leap' ? 0.92 : 1), `${where}: ${(y + r).toFixed(3)} high`);
            assert.ok(y - r >= -0.021, `${where}: ${(y - r).toFixed(3)} under the feet`);
          }
        }
      }
    }
  }
});

/** The most that any vertex moves from one picture to the next, sixty a second. */
function steps(one, poses, calm) {
  let last = null;
  let most = 0;
  for (const pose of poses) {
    one.drawing.set(0, pose);
    one.drawing.update(1 / 60, calm);
    const now = one.read(pose);
    if (last) {
      for (const [v, [x, y, z]] of now.entries()) most = Math.max(most, Math.hypot(x - last[v][0], y - last[v][1], z - last[v][2]));
    }
    last = now;
  }
  return most;
}

test('a pose goes into any other without a jump', (t) => {
  // Each pose as it begins and ends: k 0 where the movement starts from rest, k 1 where it is held.
  // A ladder is taken and left at k 0 (tests/render/travel/paws.test.js follows the game through it).
  const ends = HOWS.map((how) => at(how, { k: ['curl', 'peek', 'nest', 'gather'].includes(how) ? 1 : 0 }));
  for (const animal of MADE) {
    let worst = { much: 0, what: '' };
    for (const from of ends) {
      for (const to of ends) {
        if (from === to) continue;
        const one = alone(animal, 'balanced');
        const much = steps(one, [...Array(20).fill(from), ...Array(30).fill(to)], false);
        if (much > worst.much) worst = { much, what: `${from.how} to ${to.how}` };
        one.drawing.dispose();
      }
    }
    t.diagnostic(`${animal}: ${worst.much.toFixed(3)} a picture, ${worst.what}`);
    assert.ok(worst.much < 0.11, `the ${animal} jumps ${worst.much.toFixed(3)} from ${worst.what}`);
  }
});

test('within one pose a little more k is a little more movement', (t) => {
  for (const animal of MADE) {
    let worst = { much: 0, what: '' };
    for (const how of HOWS) {
      const one = alone(animal, 'balanced');
      const much = steps(one, Array.from({ length: 101 }, (_, i) => at(how, { k: i / 100 })), false);
      if (much > worst.much) worst = { much, what: how };
      one.drawing.dispose();
    }
    t.diagnostic(`${animal}: ${worst.much.toFixed(3)} a hundredth, ${worst.what}`);
    assert.ok(worst.much < 0.09, `the ${animal} jumps ${worst.much.toFixed(3)} in ${worst.what}`);
  }
});
