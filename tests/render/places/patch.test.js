/** The vegetable garden: a snail that creeps as one does, a can that drips, and what every place does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { patch } from '../../../src/render/places/patch.js';
import { CABBAGE, CABBAGE_Z, patchSpots, SNAIL_Z } from '../../../src/render/places/patch-life.js';
import { createSnail, makeSnail, paintSnail, SNAIL_REACH, SNAIL_SPEED } from '../../../src/render/places/snail.js';
import { lookOf } from '../../../src/render/places/dress.js';
import { FRAME, drawn, sharedTests } from './own.js';
import { SHAPES, layoutFor } from './sample.js';

const spotsOf = (layout) => patchSpots({ layout, look: lookOf(layout.hill.level, patch) });

/** The ink line round a piece reaches this far beyond it. */
const INK_LINE = 0.016;

sharedTests(patch, (_front, layout) => {
  const spots = spotsOf(layout);
  return [[spots.can, layout.lawn + 0.2], [spots.cabbage, layout.lawn + 0.2]];
});

const state = (snail) => ({
  x: snail.x, ground: 0, z: SNAIL_Z, facing: snail.facing, out: snail.out, stalks: snail.stalks, lift: snail.lift, wave: snail.wave,
});

/** Lets a snail live for a while, and hands on every picture of it. */
function creeping(snail, seconds, each) {
  for (let i = 0; i < seconds / FRAME; i += 1) {
    snail.step(FRAME);
    each(drawn(makeSnail, paintSnail, state(snail)), i);
  }
}

test('a snail only creeps forward: to go back it turns round', () => {
  const snail = createSnail(0, 1);
  snail.peek();
  let last = 0;
  let went = 0;
  let came = 0;
  creeping(snail, 6, () => {});
  snail.touch(false);
  creeping(snail, 40, () => {
    const moved = snail.x - last;
    last = snail.x;
    if (Math.abs(moved) < 1e-9) return;
    assert.ok(Math.abs(moved) <= SNAIL_SPEED * FRAME + 1e-9, 'no faster than it creeps');
    assert.equal(Math.sign(moved), Math.sign(snail.facing), 'the way it looks');
    assert.ok(Math.abs(snail.facing) === 1, 'it does not slide while it turns');
    if (moved > 0) went += moved;
    else came -= moved;
  });
  assert.ok(Math.abs(went - SNAIL_REACH) < 0.01 && Math.abs(came - SNAIL_REACH) < 0.01, `there ${went}, back ${came}`);
  assert.equal(snail.mode, 'hid');
});

test('a snail stays on the ground and behind its cabbage', () => {
  const snail = createSnail(0, -1);
  snail.touch(false);
  creeping(snail, 30, (corners, i) => {
    if (i === 90) snail.touch(false);
    for (const [, y, z] of corners) {
      assert.ok(y >= -INK_LINE, `into the ground by ${-y}`);
      assert.ok(z < CABBAGE_Z - CABBAGE.deep, 'behind the cabbage');
    }
  });
});

test('a snail that is touched draws its feelers in first, then itself, and comes out again', () => {
  const snail = createSnail(0, 1);
  snail.touch(false);
  creeping(snail, 3, () => {});
  snail.touch(false);
  const at = snail.x;
  let fed = false;
  let inside = false;
  creeping(snail, 8, () => {
    if (snail.stalks < 0.3 && snail.out > 0.8) fed = true;
    if (snail.stalks === 0 && snail.out === 0) inside = true;
    if (snail.mode === 'shy') assert.equal(snail.x, at, 'it does not creep in its shell');
  });
  assert.ok(fed, 'the feelers go first');
  assert.ok(inside, 'and then all of it is in');
  assert.equal(snail.out, 1);
});

test('the can stands on the other side of the middle from the cabbage, on every shape of hill', () => {
  for (const level of SHAPES) {
    const layout = layoutFor(level);
    const spots = spotsOf(layout);
    assert.ok(spots.cabbage * spots.can < 0, `level ${level.id}`);
    for (const x of [spots.cabbage, spots.can]) assert.ok(Math.abs(x) <= layout.springs[1][0] - 0.7, `level ${level.id}: short of the mushroom`);
  }
});
