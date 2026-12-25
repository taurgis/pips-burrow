import assert from 'node:assert/strict';
import test from 'node:test';
import { ballsOf } from '../../../src/render/travel/body.js';
import gait, { PIP_SIZE } from '../../../src/render/travel/gaits/pip.js';
import { everyPose, posedPip } from '../../helpers/pip-pose.js';

/** Where he has no roof and only sits (also at the start of a peek), a mood waves his paws further out than his balls. */
const sits = (how, pose, label) => !pose.low
  && (how === 'stand' || how === 'cheer' || (how === 'peek' && pose.k < 0.9) || /cheer|oops|shake|point|wave|talk|tired/.test(label));

test('in every pose and mood he stays inside his balls, under the roof and above the floor', () => {
  let out = [0.03, ''];
  let low = [-0.02, ''];
  let high = ['', 0];
  everyPose((vertices, label, how, pose) => {
    if (sits(how, pose, label)) return;
    const balls = ballsOf('pip', how, pose.k, pose);
    const roof = how === 'leap' ? 0.92 : pose.low ? 1 : Infinity;
    for (const v of vertices) {
      let gap = Infinity;
      for (const [x, y, z, r] of balls) gap = Math.min(gap, Math.hypot(v.x - x, v.y - y, v.z - z) - r);
      if (gap > out[0]) out = [gap, label];
      if (v.y < low[0]) low = [v.y, label];
      if (v.y > roof && v.y - roof > high[1]) high = [label, v.y - roof];
    }
  });
  assert.equal(out[1], '', `${out[0].toFixed(3)} outside his balls`);
  assert.equal(low[1], '', `${low[0].toFixed(3)} below the floor`);
  assert.equal(high[0], '', `${high[1].toFixed(3)} through the roof`);
});

test('his balls stay within his room', () => {
  for (const low of [0, 1]) {
    for (const how of /** @type {const} */ (['stand', 'go', 'leap'])) {
      for (const [x, y, z, r] of ballsOf('pip', how, 0, { low })) {
        assert.ok(Math.hypot(x, z) + r <= 0.431, `${how}: ball ${x} ${y} ${z} ${r} reaches out`);
        assert.ok(y - r >= -0.021, `${how}: ball ${x} ${y} ${z} ${r} in the floor`);
        if (low) assert.ok(y + r <= 1.006, `${how}: ball ${x} ${y} ${z} ${r} in the roof`);
      }
    }
  }
});

test('cheering under a roof he stays within his room too', () => {
  for (let i = 0; i <= 40; i++) {
    for (const [x, y, z, r] of ballsOf('pip', 'cheer', i / 40, { low: 1 })) {
      assert.ok(Math.hypot(x, z) + r <= 0.431, `at ${i / 40}: ball ${x} ${y} ${z} ${r} reaches out`);
      assert.ok(y - r >= -0.021, `at ${i / 40}: ball ${x} ${y} ${z} ${r} in the floor`);
      assert.ok(y + r <= 1.006, `at ${i / 40}: ball ${x} ${y} ${z} ${r} in the roof`);
    }
  }
});

/** His paws in the order of `paws()`, and the part of a round at which each comes down: a diagonal pair together. */
const PAWS = [gait.phase.L, gait.phase.R, gait.phase.R, gait.phase.L];
/** A paw's middle above the floor when he stands on it, and a little. */
const UP = 0.037;

test('walking, a paw he stands on does not slide, also when a board draws him larger', () => {
  for (const [size, low, calm] of [[PIP_SIZE, 1, false], [PIP_SIZE, 0, false], [PIP_SIZE, 1, true], [0.72, 1, false]]) {
    const made = posedPip({ size, calm });
    const stride = gait.stride;
    const step = (far) => made.step({ how: 'go', k: 1, low, far, z: far });
    let far = 0;
    for (let i = 0; i < 60; i++) step(far += 0.02);
    let worst = 0;
    const stood = PAWS.map(() => null);
    for (let i = 0; i < 200; i++) {
      step(far += 0.014);
      made.paws().forEach(({ z }, n) => {
        const round = ((far * PIP_SIZE) / size / stride + PAWS[n]) % 1;
        const down = round > 0.02 && round < gait.duty - 0.02;
        if (!down) stood[n] = null;
        else {
          stood[n] ??= z;
          worst = Math.max(worst, Math.abs(z - stood[n]));
        }
      });
    }
    assert.ok(worst <= 0.02, `size ${size}, low ${low}, calm ${calm}: a paw slides ${worst.toFixed(3)}`);
    made.dispose();
  }
});

test('setting off, turning on the spot and hurrying, no standing paw drags or twists', () => {
  // A push as the travels play it: round in a tenth of a second while he steps, then a place on at
  // twice his own pace.
  for (const [low, calm] of [[1, false], [1, true], [0, false]]) {
    const made = posedPip({ calm });
    made.step({ how: 'stand', low }, 1);
    let far = 0;
    let x = 0;
    let worst = 0;
    let inBalls = 0;
    const stood = PAWS.map(() => null);
    for (let i = 0; i < 70; i++) {
      const how = i < 40 ? 'go' : 'stand';
      const turn = (Math.PI / 2) * (i < 40 ? Math.min(1, (i + 1) / 6) : Math.max(0, 1 - (i - 39) / 6));
      if (i < 40) far += 0.055;
      if (i >= 6 && i < 40) x += 0.055;
      made.step({ how, k: 1, low, far, x, turn });
      made.paws().forEach((at, n) => {
        if (at.y > UP) stood[n] = null;
        else {
          stood[n] ??= { x: at.x, z: at.z };
          worst = Math.max(worst, Math.hypot(at.x - stood[n].x, at.z - stood[n].z));
        }
      });
      // Turning, his feet are a little off the floor: still inside his balls.
      if (i < 6) {
        // As the gap test asks for them: they follow his paws round.
        const balls = ballsOf('pip', how, 1, { low, far });
        for (const v of made.vertices()) {
          const ahead = [Math.cos(turn) * (v.x - x) - Math.sin(turn) * v.z, Math.sin(turn) * (v.x - x) + Math.cos(turn) * v.z];
          if (low) inBalls = Math.max(inBalls, Math.min(...balls.map(([a, b, c, r]) => Math.hypot(ahead[0] - a, v.y - b, ahead[1] - c) - r)));
        }
      }
    }
    assert.ok(worst <= 0.04, `low ${low}, calm ${calm}: a paw travels ${worst.toFixed(3)} over the floor`);
    assert.ok(inBalls <= 0.04, `low ${low}, calm ${calm}: ${inBalls.toFixed(3)} outside his balls while turning`);
    made.dispose();
  }
});

/** A walk through the hill and to bed, with a mood now and then: [seconds, pose, mood]. */
const JOURNEY = [
  [0.6, { how: 'stand', low: 0 }], [1.2, { how: 'go', k: 1, low: 0 }], [0.6, { how: 'go', k: 1, low: 1 }],
  [0.5, { how: 'stand', low: 1 }], [0.6, { how: 'stand', low: 1 }, 'wave'], [0.6, { how: 'go', k: 0.6, low: 1 }, 'talk'],
  [0.5, { how: 'peek', k: 1, low: 1 }], [0.5, { how: 'peek', k: 1, low: 1 }, 'point'], [0.4, { how: 'gather', k: 1, low: 1 }],
  [0.5, { how: 'leap', k: 0, low: 1, sweep: true }], [0.4, { how: 'gather', k: 0.8, low: 0 }], [0.5, { how: 'stand', low: 0 }, 'tired'],
  [0.8, { how: 'climb', k: 1, low: 0, rise: 0.5 }], [1.6, { how: 'nest', k: 0, low: 0, sweep: true }],
  [0.6, { how: 'cheer', k: 1, low: 1 }, 'cheer'], [0.6, { how: 'stand', low: 0 }],
];

function journey(calm, moods, see) {
  const made = posedPip({ calm });
  let far = 0;
  let low = 0;
  for (const [seconds, { sweep, rise, ...pose }, mood = null] of /** @type {any[]} */ (JOURNEY)) {
    made.pip.setPose(moods ? mood : null);
    const frames = Math.round(seconds * 60);
    for (let i = 0; i < frames; i++) {
      if (pose.how === 'go') far += gait.speed / 60;
      // The roof comes over him as he walks in, not all at once.
      low += Math.sign(pose.low - low) * Math.min(Math.abs(pose.low - low), 3 / 60);
      made.step({ ...pose, low, far, k: sweep ? (i + 1) / frames : pose.k, y: rise ? (rise * (i + 1)) / frames : 0 });
      see(made, pose);
    }
  }
  made.dispose();
}

test('from pose to pose and from pose to mood he never jumps', () => {
  // A picture apart, at 60 a second. Without a mood a paw moves 0.16 at most (also when one of his own
  // little habits lifts it just as he takes hold of a ladder). A mood throws a paw further: the
  // figure of all Pip games does that by 0.34 at its quickest, so a mood may not add to it.
  for (const [calm, moods, most] of [[false, false, 0.17], [true, false, 0.17], [false, true, 0.3], [true, true, 0.3]]) {
    let was = null;
    let worst = [0, ''];
    let frame = 0;
    journey(calm, moods, (made, pose) => {
      const up = made.pip.group.position.y * PIP_SIZE;
      // His lids and mouth open and shut at once, as they always do.
      const now = made.vertices().filter((_, i) => i % 3 === 0 && !/lids|mouth/.test(made.boneOf(i)));
      for (const v of now) v.y -= up;
      now.forEach((v, i) => {
        const moved = was ? v.distanceTo(was[i]) : 0;
        if (moved > worst[0]) worst = [moved, `${pose.how} low ${pose.low} at frame ${frame}`];
      });
      was = now;
      frame++;
    });
    assert.ok(worst[0] <= most, `calm ${calm}, moods ${moods}: ${worst[0].toFixed(3)} in one frame at ${worst[1]}`);
  }
});

test('in calm motion a still pose is left with no more than a breath', () => {
  for (const how of /** @type {const} */ (['stand', 'gather', 'peek', 'nest', 'climb'])) {
    const made = posedPip({ calm: true });
    const pose = { how, k: 1, low: 1 };
    made.step(pose, 2);
    const first = made.vertices();
    let worst = 0;
    for (let i = 0; i < 20; i++) {
      made.step(pose, 0.5);
      made.vertices().forEach((v, j) => { worst = Math.max(worst, v.distanceTo(first[j])); });
    }
    assert.ok(worst <= 0.03, `${how}: moves ${worst.toFixed(3)}`);
    made.dispose();
  }
});
