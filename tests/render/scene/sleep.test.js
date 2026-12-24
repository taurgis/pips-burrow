/** While Pip sleeps (`src/render/scene/sleep.js`): no mood and no wave moves it, and whoever is
 *  outside keeps watch without a cheer, touching nothing, and keeps still in calm motion. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, start } from '../../../src/core/rules.js';
import { createSleep } from '../../../src/render/scene/sleep.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { createReport, good, measure, reader, said } from './drawn.js';
import { FRAME, run, stage } from './stage.js';

const level = /** @type {any} */ (EXAMPLES.find((one) => one.id === 141));
const hill = readLevel(level);

/** A board after so many pushes of the plan, and everybody's vertices for a while after `poke`. */
function filmed(pushes, poke = (/** @type {any} */ _board) => {}, seconds = 3, calm = false) {
  let state = start(hill);
  const { board, scene, reports } = stage(level, state);
  board.setCalm(calm);
  for (const push of level.plan.slice(0, pushes)) {
    const turn = act(hill, state, push);
    state = turn.state;
    board.play(turn);
    run(board, 6);
  }
  const read = reader(scene, crewOf(level));
  poke(board);
  const frames = [];
  for (let t = 0; t < seconds; t += FRAME) {
    board.update(FRAME);
    frames.push(read().map((figure) => ({ ...figure, at: Float64Array.from(figure.at) })));
  }
  assert.deepEqual(reports, []);
  board.dispose();
  return { frames, state };
}

/** The furthest any vertex of a figure is in one film from where it is in another. */
function apart(one, other, name) {
  let most = 0;
  one.forEach((frame, i) => {
    const { at, vertices } = frame.find((figure) => figure.name === name);
    const then = other[i].find((figure) => figure.name === name).at;
    // All animals share one buffer: only this one's vertices.
    for (const v of vertices) for (let k = v * 3; k < v * 3 + 3; k += 1) most = Math.max(most, Math.abs(at[k] - then[k]));
  });
  return most;
}

const asked = [
  (board) => board.rest(), (board) => board.party(),
  ...['talk', 'cheer', 'point', 'oops', 'tired', 'wave', 'shake'].map((mood) => (board) => board.pipMood(mood)),
];

test('a sleeping Pip does not wave at the end of a part, and no mood moves it', () => {
  const still = filmed(level.plan.length).frames;
  for (const poke of asked) assert.ok(apart(filmed(level.plan.length, poke).frames, still, 'pip') < 1e-9);
  // Before Pip is in bed, the wave is there.
  assert.ok(apart(filmed(0, (board) => board.rest()).frames, filmed(0).frames, 'pip') > 0.05);
});

test('whoever is outside keeps watch: it looks to both sides, touches nothing and does not cheer', () => {
  const { frames, state } = filmed(level.plan.length, () => {}, 8);
  const name = frames[0].find((figure) => figure.name.endsWith(` ${state.out[0]}`)).name;
  const xs = frames.map((frame) => {
    const { at, vertices } = frame.find((figure) => figure.name === name);
    return vertices.reduce((sum, i) => sum + at[i * 3], 0) / vertices.length;
  });
  assert.ok(Math.max(...xs) - Math.min(...xs) > 0.02, 'the head goes from side to side');
  const report = createReport();
  const layout = layoutOf(hill);
  frames.forEach((frame, i) => measure(report, frame, layout, [0, 0], `watching ${i}`));
  assert.ok(good(report), said(report));
  const party = filmed(level.plan.length, (board) => board.party(), 8).frames;
  assert.ok(apart(party, frames, name) < 1e-9, 'the party changes nothing for who watches');
});

test('the watch: now and then, never a cheer, still in calm motion', () => {
  const look = (calm, how = 'cheer') => {
    const sleep = createSleep();
    const at = [];
    for (let t = 0; t < 7; t += 0.1) {
      const poses = new Map([[0, { x: 0, y: 0, z: 0, turn: 0, how: 'nest', k: 1 }],
        [1, { x: 1, y: 0, z: 1, turn: 0, how, k: 0.5 }]]);
      sleep.step(0.1);
      sleep.apply(/** @type {any} */ (poses), { pipId: 0, outside: [1], calm });
      const pose = /** @type {any} */ (poses.get(1));
      assert.equal(pose.how, 'stand');
      at.push(pose.look[0] - 1);
    }
    return at;
  };
  const seen = look(false);
  assert.ok(Math.min(...seen) < -1 && Math.max(...seen) > 1, 'to both sides');
  assert.ok(seen.filter((x) => x === 0).length > seen.length / 4, 'and rests in between');
  assert.ok(seen.every((x, i) => !i || Math.abs(x - seen[i - 1]) < 0.5), 'without a jerk');
  assert.ok(look(true).every((x) => x === 0));
});

test('nobody watches while Pip is up, and a walker is left to walk', () => {
  const sleep = createSleep();
  const walker = { x: 0, y: 0, z: 0, turn: 0, how: 'go', k: 0.5 };
  const poses = new Map([[0, { ...walker, how: 'nest' }], [1, walker]]);
  assert.equal(sleep.apply(/** @type {any} */ (poses), { pipId: 0, outside: [1], calm: false }), true);
  assert.equal(poses.get(1), walker);
  poses.set(0, { ...walker, how: 'stand' });
  poses.set(1, { ...walker, how: 'cheer' });
  assert.equal(sleep.apply(/** @type {any} */ (poses), { pipId: 0, outside: [1], calm: false }), false);
  assert.equal(poses.get(1)?.how, 'cheer');
  assert.equal(sleep.asleep, false);
});
