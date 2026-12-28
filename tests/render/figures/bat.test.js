/**
 * @file The bat: it walks on its wrists and hind feet with its wings folded,
 * flaps while it is in the air, hangs head down in its place in the hill, and
 * stays inside its balls, under the roof and in its column the whole time.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { ballsOf } from '../../../src/render/travel/body.js';
import { gaitOf } from '../../../src/render/travel/gaits/index.js';
import {
  alone, HOWS, outside, posesOf,
} from './measure.js';

const FEET = /** @type {const} */ (['fl', 'fr', 'hl', 'hr']);
/** From the floor of a tunnel to its roof. */
const ROOF = 1.08;
/** Half a column, so that two neighbours cannot meet. */
const WIDE = 0.46;
const at = (how, more) => /** @type {import('../../../src/contracts.js').Pose} */ ({
  x: 0, y: 0, z: 0, turn: 0, how, k: 1, ...more,
});
const spread = (vertices, n) => Math.max(...vertices.map((v) => v[n])) - Math.min(...vertices.map((v) => v[n]));
const middle = (vertices, joint) => {
  const own = vertices.filter((v) => v[3] === joint);
  return [0, 1, 2].map((i) => own.reduce((sum, v) => sum + v[i], 0) / own.length);
};

/** One update after another; `seen` gets every frame. @param {import('../../../src/contracts.js').Pose[]} poses */
function run(poses, seen, calm = false, preset = /** @type {const} */ ('balanced')) {
  const one = alone('bat', preset);
  for (const pose of poses) {
    one.drawing.set(0, pose);
    one.drawing.update(1 / 60, calm);
    seen(one.read(pose), pose);
  }
  one.drawing.dispose();
}

/** The furthest that any vertex goes from one frame to the next. */
function jump(poses) {
  let last = null;
  let most = 0;
  run(poses, (now) => {
    if (last) for (const [v, [x, y, z]] of now.entries()) most = Math.max(most, Math.hypot(x - last[v][0], y - last[v][1], z - last[v][2]));
    last = now;
  });
  return most;
}

test('one bat stays within the triangles of one animal', () => {
  const share = { high: 1300, balanced: 700, saver: 400 };
  for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
    const one = alone('bat', preset);
    const triangles = one.meshes[0].geometry.index.count / 3;
    assert.ok(triangles <= share[preset], `the bat has ${triangles} triangles on ${preset}`);
    one.drawing.dispose();
  }
});

test('every vertex stays within 0.03 of its balls, on the grass and hung up in the hill', (t) => {
  const one = alone('bat');
  let worst = { far: -1, what: '' };
  let top = 0;
  let wide = 0;
  let low = 0;
  for (const hill of [0, 1]) {
    for (const how of HOWS) {
      for (const calm of [false, true]) {
        if (calm && (how === 'turn' || how === 'ball')) continue;
        for (const posed of posesOf('bat', how, calm)) {
          const pose = { ...posed, low: hill };
          const balls = ballsOf('bat', how, pose.k, { far: pose.far, twist: pose.twist, calm, low: hill });
          // Over into this pose first: the way there has a test of its own, below.
          one.drawing.set(0, pose);
          one.drawing.update(1, calm);
          // Standing, it does things by itself, the longest of them every few seconds.
          for (let i = 0; i < (how === 'stand' || how === 'cheer' ? 60 : 2); i += 1) {
            one.drawing.set(0, pose);
            one.drawing.update(0.263, calm);
            for (const [x, y, z, joint] of one.read(pose)) {
              const out = outside(balls, x, y, z, worst.far);
              top = Math.max(top, y);
              low = Math.min(low, y);
              wide = Math.max(wide, Math.hypot(x, z));
              if (out > worst.far) worst = { far: out, what: `${joint} at ${[x, y, z].map((v) => v.toFixed(2))} in ${how} k ${pose.k?.toFixed(2)} low ${hill}` };
            }
          }
        }
      }
    }
  }
  t.diagnostic(`${worst.far.toFixed(3)} outside at most; from ${low.toFixed(3)} to ${top.toFixed(3)} high, ${wide.toFixed(3)} from its middle`);
  assert.ok(worst.far <= 0.03, `the bat's ${worst.what} is ${worst.far.toFixed(3)} outside`);
  assert.ok(low >= -0.02, `it reaches ${low.toFixed(3)} under its feet`);
  assert.ok(top <= ROOF, `it reaches ${top.toFixed(3)}, into the roof`);
  assert.ok(wide <= WIDE, `it reaches ${wide.toFixed(3)} from its middle`);
  one.drawing.dispose();
});

test('in the hill it hangs by its hind feet from the roof, head down; on the grass it stands', () => {
  const places = (hill) => {
    let found = null;
    run([at('stand', { low: hill })], (vertices) => {
      found = {
        head: middle(vertices, 'head')[1], hind: middle(vertices, 'paw_hl')[1], front: middle(vertices, 'paw_fl')[1],
      };
    });
    return found;
  };
  const hung = places(1);
  assert.ok(hung.hind > 0.9, `its hind feet are at ${hung.hind.toFixed(2)}, not at the roof`);
  assert.ok(hung.head < hung.hind - 0.3, 'its head does not hang down');
  const up = places(0);
  assert.ok(up.hind < 0.1 && up.front < 0.1, 'on the grass it does not stand on wrists and hind feet');
  assert.ok(up.head > up.hind + 0.2);
});

test('a wrist or hind foot that stands stays where it is, within 0.02', (t) => {
  const gait = gaitOf('bat');
  let worst = 0;
  let stands = 0;
  for (const calm of [false, true]) {
    for (const foot of FEET) {
      const one = alone('bat');
      /** @type {number[]|null} */
      let planted = null;
      for (let i = 0; i <= 600; i += 1) {
        const far = (i / 200) * gait.stride;
        const pose = at('go', { z: far, far });
        one.drawing.set(0, pose);
        one.drawing.update(1 / 60, calm);
        const f = (far / gait.stride + gait.phase[foot.toUpperCase()]) % 1;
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
      one.drawing.dispose();
    }
  }
  t.diagnostic(`${worst.toFixed(4)}`);
  assert.ok(stands > 300);
  assert.ok(worst <= 0.02, `a foot of the bat slides ${worst.toFixed(3)}`);
});

test('it walks one foot after the other, with legs and head moving', () => {
  const { stride, phase } = gaitOf('bat');
  // Hind left, front left, hind right, front right: never two feet lifted together by the gait.
  assert.deepEqual([phase.HL, phase.FL, phase.HR, phase.FR].map((p) => Math.round(p * 4)), [0, 1, 2, 3]);
  const seen = new Map();
  run(Array.from({ length: 24 }, (_, i) => at('go', { far: (i / 24) * stride })), (vertices) => {
    for (const joint of ['leg_fl', 'leg_fr', 'leg_hl', 'leg_hr', 'head']) {
      const place = middle(vertices, joint);
      const box = seen.get(joint) ?? [place, place];
      seen.set(joint, [box[0].map((v, n) => Math.min(v, place[n])), box[1].map((v, n) => Math.max(v, place[n]))]);
    }
  });
  for (const [joint, [from, to]] of seen) {
    const much = Math.hypot(...to.map((v, n) => v - from[n]));
    assert.ok(much > 0.008, `its ${joint} moves only ${much.toFixed(3)}`);
  }
});

test('in the air it opens its wings and beats them up and down; in calm motion it does not beat them', () => {
  const beats = (calm) => {
    const tips = [];
    let widest = 0;
    run(Array.from({ length: 61 }, (_, i) => at('leap', { k: i / 60 })), (vertices) => {
      const wing = vertices.filter((v) => v[3] === 'wingL');
      tips.push(middle(vertices, 'wingL')[1] - middle(vertices, 'body')[1]);
      widest = Math.max(widest, spread(wing, 0) + spread(wing, 2));
    }, calm, 'high');
    // How often the wing changes from rising to falling.
    let turns = 0;
    let last = 0;
    for (let i = 1; i < tips.length; i += 1) {
      const by = tips[i] - tips[i - 1];
      if (Math.abs(by) < 0.004) continue;
      if (by * last < 0) turns += 1;
      last = by;
    }
    return { turns, widest, much: Math.max(...tips) - Math.min(...tips) };
  };
  const lively = beats(false);
  assert.ok(lively.widest > 0.2, `its wing opens only ${lively.widest.toFixed(2)} wide`);
  assert.ok(lively.much > 0.15 && lively.turns >= 3, `it hardly beats: ${lively.much.toFixed(2)} with ${lively.turns} turns`);
  assert.ok(beats(true).turns <= 1, 'it flaps in calm motion');
});

test('it goes from any pose into any other without a jump, hung up or not', () => {
  const ends = HOWS.map((how) => at(how, { k: ['curl', 'peek', 'nest', 'climb', 'gather'].includes(how) ? 1 : 0 }));
  for (const hill of [0, 1]) {
    let most = 0;
    let which = '';
    for (const from of ends) {
      for (const to of ends) {
        if (from === to) continue;
        const much = jump([...Array(20).fill({ ...from, low: hill }), ...Array(45).fill({ ...to, low: hill })]);
        if (much > most) [most, which] = [much, `${from.how} to ${to.how}`];
      }
    }
    assert.ok(most < 0.14, `it jumps ${most.toFixed(3)} from ${which}, low ${hill}`);
    for (const how of HOWS) {
      const much = jump(Array.from({ length: 101 }, (_, i) => at(how, { k: i / 100, low: hill })));
      assert.ok(much < 0.09, `it jumps ${much.toFixed(3)} a hundredth in ${how}, low ${hill}`);
    }
  }
});

test('turning over to hang, and back, it stays under the roof, above the floor and in its column', (t) => {
  for (const calm of [false, true]) {
    for (const [from, to] of [['go', 'stand'], ['stand', 'go']]) {
      let top = 0;
      let low = 0;
      let wide = 0;
      run([...Array(20).fill(at(from, { low: 1 })), ...Array(45).fill(at(to, { low: 1 }))], (vertices) => {
        for (const [x, y, z] of vertices) {
          top = Math.max(top, y);
          low = Math.min(low, y);
          wide = Math.max(wide, Math.hypot(x, z));
        }
      }, calm, 'high');
      t.diagnostic(`${from} to ${to}${calm ? ', calm' : ''}: ${low.toFixed(3)} to ${top.toFixed(3)} high, ${wide.toFixed(3)} wide`);
      assert.ok(top <= ROOF, `${from} to ${to} reaches ${top.toFixed(3)}, into the roof`);
      assert.ok(low >= -0.02, `${from} to ${to} reaches ${low.toFixed(3)} under the floor`);
      assert.ok(wide <= WIDE, `${from} to ${to} reaches ${wide.toFixed(3)} from its middle`);
    }
  }
});

test('in calm motion, hanging, only its breath moves, and its eyes blink', () => {
  let first = null;
  let most = 0;
  run(Array(600).fill(at('stand', { low: 1 })), (vertices) => {
    if (!first) first = vertices;
    for (const [v, [x, y, z, joint]] of vertices.entries()) {
      if (joint !== 'eyes' && joint !== 'shut') most = Math.max(most, Math.hypot(x - first[v][0], y - first[v][1], z - first[v][2]));
    }
  }, true);
  assert.ok(most < 0.02, `it moves ${most.toFixed(3)}`);
});
