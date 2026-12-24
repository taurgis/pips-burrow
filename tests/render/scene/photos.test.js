/** The photo on the board. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Group, Matrix4 } from 'three';
import { EXAMPLES, LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { act, start } from '../../../src/core/rules.js';
import { PICTURE } from '../../../src/render/scene/goal-board.js';
import { photos } from '../../../src/render/scene/ideas/photos.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { drafts } from '../../../tools/clip/boards.mjs';
import { boardPlays, draftsWith } from './drafts.js';
import { drawnBy } from './idea-budget.js';
import { outside } from './inside.js';

const example = EXAMPLES.find((one) => one.id === 71);
const shot = drafts().filter(photos.uses);

// Drafts without an otter for the drawn gap test: a drawn otter reaches up to 0.03 into a floor in
// some of them, with or without this idea (docs/progress/I2.md).
const noOtter = (level) => photos.uses(level) && !crewOf(level).some(({ animal }) => animal === 'otter');

const propsOf = (level, preset) => (
  /** @type {NonNullable<typeof photos.props>} */ (photos.props)(level, layoutOf(readLevel(level)), preset, /** @type {any} */ ({})));
const goalOf = (level, preset) => /** @type {NonNullable<typeof photos.goal>} */ (photos.goal)(level, preset);

test('a frame hangs under each tunnel that has a photo, inside its block', () => {
  assert.ok(shot.length >= 10);
  for (const level of [example, ...shot]) {
    const layout = layoutOf(readLevel(level));
    for (const preset of /** @type {const} */ (['high', 'saver'])) {
      const { object } = propsOf(level, preset);
      // The stars have no size until somebody sits right; they are measured below.
      object.getObjectByName('photo stars').removeFromParent();
      const root = new Group();
      root.add(object);
      assert.deepEqual(outside(root, layout.solids), [], `level ${level.id}`);
    }
  }
  for (const level of LEVELS) assert.ok(!photos.uses(level));
});

/** How far each star is out in this state, when everybody sits still. */
function stars(level, state) {
  const layout = layoutOf(readLevel(level));
  const props = propsOf(level, 'balanced');
  const poses = new Map(state.spots.map((id, spot) => [id, { x: layout.spots[spot][0], y: layout.spots[spot][1], z: 0 }]));
  props.update?.(/** @type {any} */ ({ poses }), state, 1 / 30, false);
  const mesh = props.object.getObjectByName('photo stars');
  const matrix = new Matrix4();
  return Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix);
    return matrix.elements[0];
  });
}

test('a star comes out at every place where the one of the photo sits', () => {
  const hill = readLevel(example);
  let state = start(hill);
  assert.deepEqual(stars(example, state), [0, 0, 0]);
  for (const push of example.plan) state = act(hill, state, push).state;
  assert.deepEqual(stars(example, state), [1, 1, 1]);
});

test('the camera clicks when a tunnel comes to look like its photo, and not on a step back', () => {
  const hill = readLevel(example);
  const props = propsOf(example, 'balanced');
  let state = start(hill);
  const heard = (turn, backwards) => {
    /** @type {string[]} */
    const cues = [];
    props.turn?.(turn, /** @type {any} */ ({ backwards, end: 2, at() {}, cue: (_at, cue) => cues.push(cue) }));
    return cues;
  };
  const turns = example.plan.map((push) => {
    const turn = act(hill, state, push);
    state = turn.state;
    return turn;
  });
  assert.deepEqual(turns.map((turn) => heard(turn, false).length), turns.map((turn) => (turn.closed.length ? 1 : 0)));
  assert.ok(turns.some((turn) => turn.closed.length));
  assert.ok(turns.every((turn) => heard(turn, true).length === 0));
});

test('the picture above the hill fits on its board, and the whole idea keeps to its budget', () => {
  for (const level of [example, ...shot]) {
    const goal = goalOf(level, 'high').object;
    const { min, max } = new Box3().setFromObject(goal);
    assert.ok(min.x >= -PICTURE.width / 2 - 1e-6 && max.x <= PICTURE.width / 2 + 1e-6, `level ${level.id}: ${min.x} ${max.x}`);
    assert.ok(min.y >= -PICTURE.height / 2 && max.y <= PICTURE.height / 2, `level ${level.id}: ${min.y} ${max.y}`);
    assert.ok(min.z >= -1e-6 && max.z <= PICTURE.depth + 1e-6, `level ${level.id}: ${min.z} ${max.z}`);
    const [a, b] = [drawnBy(goal), drawnBy(propsOf(level, 'high').object)];
    assert.ok(a.calls + b.calls <= 8, `level ${level.id}: ${a.calls + b.calls} calls`);
    assert.ok(a.triangles + b.triangles <= 12_000, `level ${level.id}: ${a.triangles + b.triangles} triangles`);
  }
});

test('the board plays the example and ten drafts with a photo', () => {
  for (const level of [example, ...draftsWith(noOtter)]) boardPlays(level);
});

test('the board plays a photo together with every idea that the drafts put beside it', () => {
  const beside = /** @type {const} */ (['ends', 'shafts', 'bends', 'queue', 'mouse or badger']);
  const found = beside.flatMap((other) => {
    const level = drafts().find((one) => noOtter(one) && (other === 'mouse or badger'
      ? /[*#]/.test(one.rows.join('') + (one.out ?? '')) : other in one));
    return level ? [level] : [];
  });
  assert.ok(found.length >= 3, String(found.length));
  for (const level of found) boardPlays(level);
});
