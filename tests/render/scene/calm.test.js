/**
 * In calm motion nothing on the board sways, and at the end the families take
 * turns: never two in one beat. Animals that stand still go on breathing
 * (render/figures/motion.js), which is under 2% of their size.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, start } from '../../../src/core/rules.js';
import { createCheer } from '../../../src/render/scene/cheer.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { run, stage } from './stage.js';

/** A breath, in the numbers of a world matrix. */
const BREATH = 0.02;

/** Everything on the scene that could move: where each thing and each instance is. */
function picture(scene) {
  scene.updateMatrixWorld(true);
  const all = [];
  scene.traverse((node) => {
    all.push({ name: node.name, numbers: [node.visible ? 1 : 0, ...node.matrixWorld.elements] });
    if (node.isInstancedMesh) all.push({ name: `${node.name} instances`, numbers: Array.from(node.instanceMatrix.array) });
  });
  return all;
}

/** The things that are not as they were. */
const moved = (was, is) => is.filter((one, i) => one.numbers.some((v, k) => Math.abs(v - was[i].numbers[k]) > BREATH))
  .map((one) => one.name);

test('in calm motion nothing sways: at rest, and under a finger that holds', () => {
  for (const level of LEVELS.slice(0, 5)) {
    const hill = readLevel(level);
    const { board, scene } = stage(level, start(hill));
    board.setCalm(true);
    board.hand(null);
    run(board, 2);
    const was = picture(scene);
    run(board, 3);
    assert.deepEqual(moved(was, picture(scene)), [], `level ${level.id} at rest`);
    board.lean(level.plan[0]);
    run(board, 0.5);
    const held = picture(scene);
    run(board, 3);
    assert.deepEqual(moved(held, picture(scene)), [], `level ${level.id} held`);
    board.dispose();
  }
});

test('in calm motion a push still ends where it should, without dust or confetti', () => {
  const level = LEVELS[0];
  const hill = readLevel(level);
  const state = start(hill);
  const { board, scene } = stage(level, state);
  board.setCalm(true);
  board.play(act(hill, state, level.plan[0]));
  run(board, 5.2);
  board.party();
  run(board, 0.1);
  assert.equal(scene.getObjectByName('effects').visible, false);
  assert.equal(scene.getObjectByName('burst').visible, false);
  board.dispose();
});

test('at the end the families take turns, never two in one beat', () => {
  for (const level of LEVELS) {
    const crew = crewOf(level);
    const cheer = createCheer();
    const state = start(readLevel(level));
    cheer.party(crew, state);
    const cheering = new Set();
    for (let t = 0; t < 20; t += 0.05) {
      const poses = new Map([...state.spots, ...state.out].map((id) => [id, { how: 'stand' }]));
      cheer.apply(/** @type {any} */ (poses));
      const now = [...poses].filter(([, pose]) => pose.how === 'cheer').map(([id]) => id);
      const kinds = new Set(now.map((id) => (crew[id].animal === 'pip' ? 'friends' : crew[id].animal)));
      assert.ok(kinds.size <= 1, `level ${level.id} at ${t.toFixed(2)}: ${[...kinds]}`);
      for (const id of now) cheering.add(id);
      cheer.step(0.05);
    }
    assert.equal(cheering.size, state.spots.length + state.out.length, `level ${level.id}: everybody had a turn`);
    assert.equal(cheer.active, false);
  }
});
