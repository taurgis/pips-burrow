/** Among the roots: a woodlouse that walks and rolls up, a fern that unrolls, and what every place does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { frondLine } from '../../../src/render/places/fern.js';
import { roots } from '../../../src/render/places/roots.js';
import { BUG_Z, rootsSpots } from '../../../src/render/places/roots-life.js';
import { createWoodlouse, footAt, LEGS, makeWoodlouse, paintWoodlouse, STANCE, STEP } from '../../../src/render/places/woodlouse.js';
import { lookOf } from '../../../src/render/places/dress.js';
import { FRAME, drawn, sharedTests } from './own.js';

/** The ink line round a piece reaches this far beyond it. */
const INK_LINE = 0.016;

sharedTests(roots, (_front, layout) => {
  const spots = rootsSpots({ layout, look: lookOf(layout.hill.level, roots) });
  return [[spots.bug, layout.lawn + 0.1], [spots.fern, layout.lawn + 0.3]];
});

const state = (bug) => ({
  start: bug.start, ground: 0, z: BUG_Z, facing: bug.facing, curl: bug.curl, u: bug.u, feel: bug.feel, lean: bug.lean, lift: bug.lift,
});

test('a foot of the woodlouse that stands stays where it stands', () => {
  for (let i = 0; i < LEGS; i += 1) {
    for (const side of [0, 1]) {
      let before = footAt(0, i, side);
      for (let u = 0.01; u < 6; u += 0.01) {
        const now = footAt(u, i, side);
        if (before.down && now.down) assert.ok(Math.abs(now.x - before.x) < 1e-9, `leg ${i} side ${side} slides at ${u.toFixed(2)}`);
        assert.ok(now.lift >= 0, 'never below the ground');
        assert.ok(Math.abs(now.x - before.x) < STEP * 0.2, 'a swing is no jump');
        before = now;
      }
    }
  }
  assert.ok(STANCE > 0.5, 'most of the legs stand');
});

test('the legs of one side lift from the back to the front, the other side half a step later', () => {
  const lifts = (i, side) => {
    for (let u = 1; u < 3; u += 0.001) {
      if (footAt(u - 0.001, i, side).down && !footAt(u, i, side).down) return u;
    }
    return Number.NaN;
  };
  const back = lifts(0, 0);
  const next = lifts(1, 0);
  assert.ok((next - back + 1) % 1 < 0.3, 'the one before it lifts soon after');
  assert.ok(Math.abs(((lifts(0, 1) - back + 1) % 1) - 0.5) < 0.01, 'left and right take turns');
});

test('a woodlouse walks the way it looks, turns round where it stands, and stays on the ground', () => {
  const bug = createWoodlouse(0, 1, 6);
  let last = bug.where();
  let turns = 0;
  for (let i = 0; i < 60 / FRAME; i += 1) {
    const mode = bug.mode;
    if (bug.mode === 'still' && i % 60 === 0) bug.stroll();
    bug.step(FRAME);
    if (mode !== 'turning' && bug.mode === 'turning') turns += 1;
    const moved = bug.where() - last;
    last = bug.where();
    if (bug.mode === 'turning' && mode === 'turning') assert.ok(Math.abs(moved) < STEP, 'it stays');
    else if (Math.abs(moved) > 1e-9 && mode === 'walking') assert.equal(Math.sign(moved), Math.sign(bug.facing));
    assert.ok(bug.where() > -0.01 && bug.where() < 6 * STEP + 0.01, `on its stretch: ${bug.where()}`);
    if (i % 4 === 0) {
      for (const [, y] of drawn(makeWoodlouse, paintWoodlouse, state(bug))) assert.ok(y >= -INK_LINE, `into the ground by ${-y}`);
    }
  }
  assert.ok(turns >= 2, 'it came and went');
});

test('a touched woodlouse rolls into a ball, lies still and opens again', () => {
  const bug = createWoodlouse(0, 1, 6);
  bug.stroll();
  for (let i = 0; i < 30; i += 1) bug.step(FRAME);
  const at = bug.where();
  bug.touch(false);
  const size = () => {
    const xs = drawn(makeWoodlouse, paintWoodlouse, state(bug)).filter(([, y]) => y > 0).map(([x]) => x);
    return Math.max(...xs) - Math.min(...xs);
  };
  const long = size();
  let ball = 0;
  for (let i = 0; i < 9 / FRAME; i += 1) {
    bug.step(FRAME);
    assert.equal(bug.where(), at, 'a ball does not walk');
    if (bug.mode === 'ball') {
      ball += 1;
      if (ball === 60) assert.ok(size() < long * 0.75, `round: ${size().toFixed(2)} against ${long.toFixed(2)}`);
    }
    for (const [, y] of i % 3 ? [] : drawn(makeWoodlouse, paintWoodlouse, state(bug))) assert.ok(y >= -INK_LINE, `into the ground by ${-y}`);
  }
  assert.ok(ball > 60);
  assert.equal(bug.mode, 'still');
  assert.equal(bug.curl, 0);
});

test('a frond unrolls from its foot to its tip', () => {
  for (let k = 0; k <= 1.001; k += 0.05) {
    const line = frondLine(Math.min(1, k), 1, 1);
    line.slice(1).forEach((point, i) => assert.ok(point.open <= line[i].open + 1e-9, `at ${k.toFixed(2)}, part ${i + 1}`));
  }
  const rolled = frondLine(0, 1, 1);
  const open = frondLine(1, 1, 1);
  assert.ok(open.every((point) => point.open === 1));
  assert.ok(open.at(-1).at[1] > rolled.at(-1).at[1] * 1.3, 'open, it stands much taller than its scroll');
});
