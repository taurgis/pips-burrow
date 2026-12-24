/**
 * @file The little ones: half as big, with a larger head on shorter legs, inside
 * the balls of their grown-up, with planted feet and soft changes of pose.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { PACE } from '../../../src/render/figures/little-pose.js';
import { ballsOf } from '../../../src/render/travel/body.js';
import { gaitOf } from '../../../src/render/travel/gaits/index.js';
import {
  alone, HOWS, outside, posesOf,
} from './measure.js';

const LITTLE = /** @type {const} */ (['rabbit', 'mole', 'hedgehog']);
const FEET = /** @type {const} */ (['fl', 'fr', 'hl', 'hr']);
const at = (how, more) => /** @type {import('../../../src/contracts.js').Pose} */ ({
  x: 0, y: 0, z: 0, turn: 0, how, k: 1, ...more,
});

/** How high it stands, and how much of that is head. */
function sizes(animal, little) {
  const one = alone(animal, 'high', little);
  const pose = at('stand');
  one.drawing.set(0, pose);
  const vertices = one.read(pose);
  const head = vertices.filter((v) => v[3] === 'head');
  const spread = (list, n) => Math.max(...list.map((v) => v[n])) - Math.min(...list.map((v) => v[n]));
  const high = Math.max(...vertices.map((v) => v[1]));
  one.drawing.dispose();
  return { high, head: spread(head, 0) / high };
}

test('a little one is about half as big, with a larger head for its size', (t) => {
  for (const animal of LITTLE) {
    const grown = sizes(animal, false);
    const little = sizes(animal, true);
    t.diagnostic(`${animal}: ${(little.high / grown.high).toFixed(2)} as high`);
    assert.ok(little.high < 0.66 * grown.high, `the little ${animal} is ${(little.high / grown.high).toFixed(2)} as high`);
    assert.ok(little.head > grown.head * 1.1, `the head of the little ${animal} is not larger`);
  }
});

test('one little one stays within the triangles of a grown one', () => {
  const share = { high: 1300, balanced: 700, saver: 400 };
  for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
    for (const animal of LITTLE) {
      const one = alone(animal, preset, true);
      const triangles = one.meshes[0].geometry.index.count / 3;
      assert.ok(triangles <= share[preset], `the little ${animal} has ${triangles} triangles on ${preset}`);
      one.drawing.dispose();
    }
  }
});

test('every vertex of a little one stays within 0.03 of the balls that body.js gives for it', (t) => {
  for (const animal of LITTLE) {
    const one = alone(animal, 'high', true);
    let worst = { far: -1, what: '' };
    let low = 0;
    for (const how of HOWS) {
      for (const calm of [false, true]) {
        if (calm && (how === 'turn' || how === 'ball')) continue;
        // Its legs go more rounds over the same ground than those of a grown one.
        for (const pose of posesOf(animal, how, calm, how === 'go' ? 3 : 1)) {
          for (let i = 0; i < (how === 'stand' ? 60 : 2); i += 1) {
            const far = how === 'go' ? pose.far * 2 : pose.far;
            const posed = { ...pose, far };
            one.drawing.set(0, posed);
            one.drawing.update(0.263, calm);
            const balls = ballsOf(animal, how, pose.k, { far, twist: pose.twist, calm, little: true });
            for (const [x, y, z, joint] of one.read(posed)) {
              const out = outside(balls, x, y, z, worst.far);
              low = Math.min(low, y);
              if (out > worst.far) worst = { far: out, what: `${joint} at ${[x, y, z].map((v) => v.toFixed(2))} in ${how} k ${pose.k?.toFixed(2)}` };
            }
          }
        }
      }
    }
    t.diagnostic(`${animal}: ${worst.far.toFixed(3)} outside at most, ${low.toFixed(3)} under the feet`);
    assert.ok(worst.far <= 0.03, `the little ${animal}'s ${worst.what} is ${worst.far.toFixed(3)} outside`);
    assert.ok(low >= -0.02, `the little ${animal} reaches ${low.toFixed(3)} under its feet`);
    one.drawing.dispose();
  }
});

test('a foot of a little one that stands stays where it is', (t) => {
  for (const animal of LITTLE) {
    const one = alone(animal, 'high', true);
    const gait = gaitOf(animal);
    // Its stride in the world is that of its family, as small as it is, and a bit longer (little-pose.js).
    const stride = gait.stride * 0.62 * PACE;
    const duty = gait.duty / PACE;
    let worst = 0;
    let stands = 0;
    for (const calm of [false, true]) {
      for (const foot of FEET) {
        const phase = gait.phase[foot.toUpperCase()];
        /** @type {number[]|null} */
        let planted = null;
        for (let i = 0; i <= 600; i += 1) {
          const far = (i / 200) * stride;
          const pose = at('go', { z: far, far });
          one.drawing.set(0, pose);
          one.drawing.update(1 / 60, calm);
          const f = (far / stride + phase) % 1;
          if (f >= duty - 1e-6 || f < 1e-6) {
            planted = null;
            continue;
          }
          const own = one.read({ ...pose, z: 0 }).filter((v) => v[3] === `paw_${foot}`);
          const [x, y, z] = [0, 1, 2].map((n) => own.reduce((sum, v) => sum + v[n], 0) / own.length);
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
    assert.ok(worst <= 0.02, `a foot of the little ${animal} slides ${worst.toFixed(3)}`);
    one.drawing.dispose();
  }
});

test('a little one goes from any pose into any other without a jump, and within a pose smoothly', () => {
  const ends = HOWS.map((how) => at(how, { k: ['curl', 'peek', 'nest', 'climb', 'gather'].includes(how) ? 1 : 0 }));
  for (const animal of LITTLE) {
    const run = (poses) => {
      const one = alone(animal, 'balanced', true);
      let last = null;
      let most = 0;
      for (const pose of poses) {
        one.drawing.set(0, pose);
        one.drawing.update(1 / 60, false);
        const now = one.read(pose);
        if (last) for (const [v, [x, y, z]] of now.entries()) most = Math.max(most, Math.hypot(x - last[v][0], y - last[v][1], z - last[v][2]));
        last = now;
      }
      one.drawing.dispose();
      return most;
    };
    for (const from of ends) {
      for (const to of ends) {
        if (from === to) continue;
        const much = run([...Array(20).fill(from), ...Array(30).fill(to)]);
        assert.ok(much < 0.11, `the little ${animal} jumps ${much.toFixed(3)} from ${from.how} to ${to.how}`);
      }
    }
    for (const how of HOWS) {
      const much = run(Array.from({ length: 101 }, (_, i) => at(how, { k: i / 100 })));
      assert.ok(much < 0.09, `the little ${animal} jumps ${much.toFixed(3)} a hundredth in ${how}`);
    }
  }
});
