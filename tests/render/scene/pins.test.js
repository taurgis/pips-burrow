/**
 * The faces at the mouths after a tap, the face under a finger that drags, and
 * Pip's sign on the grass (docs/design.md section 5).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, start } from '../../../src/core/rules.js';
import { LEVELS } from '../../../src/levels/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { run, stage } from './stage.js';

const shown = (scene, name) => scene.getObjectByName(name).visible;
const face = (scene, name) => scene.getObjectByName(`${name} face`).userData.who;
const opened = (level) => {
  const hill = readLevel(level);
  const state = start(hill);
  return { hill, state, ...stage(level, state) };
};

test('after a quick tap both faces stay a moment, while everybody moves', () => {
  const level = LEVELS[1];
  const { hill, state, board, scene, reports } = opened(level);
  const turn = act(hill, state, level.plan[0]);
  const crew = crewOf(level);
  board.play(turn);
  run(board, 0.7);
  assert.equal(face(scene, 'pin in'), crew[turn.came].animal);
  assert.equal(face(scene, 'pin out'), crew[turn.popped].animal);
  assert.ok(shown(scene, 'pin in') && shown(scene, 'pin out'));
  run(board, 0.5);
  assert.ok(!shown(scene, 'pin in') && !shown(scene, 'pin out'));
  // A step back shows none: nothing is chosen there.
  run(board, 5);
  board.back(turn);
  run(board, 0.2);
  assert.ok(!shown(scene, 'pin in') && !shown(scene, 'pin out'));
  assert.deepEqual(reports, []);
  board.dispose();
});

test('the face of the one outside goes along with a finger that drags, and goes when it lets go', () => {
  const { board, scene, reports } = opened(LEVELS[1]);
  board.carry(0, 100, 300);
  assert.ok(shown(scene, 'pin hand'));
  assert.equal(face(scene, 'pin hand'), 'pip');
  assert.ok(!shown(scene, 'pin hand point'), 'it has no point');
  const { x, y } = scene.getObjectByName('pin hand').position;
  board.carry(0, 200, 400);
  const at = scene.getObjectByName('pin hand').position;
  assert.ok(at.x > x && at.y < y, 'it goes where the finger goes');
  board.carry(null);
  run(board, 0.3);
  assert.ok(!shown(scene, 'pin hand'));
  assert.deepEqual(reports, []);
  board.dispose();
});

test('the sign lights up once Pip is outside and goes out as soon as he goes in', () => {
  const level = LEVELS[1];
  const { hill, state, board, scene } = opened(level);
  const lit = () => scene.getObjectByName('pip sign light').visible;
  assert.ok(lit(), 'Pip starts outside');
  let now = state;
  for (const push of level.plan) {
    const turn = act(hill, now, push);
    board.play(turn);
    run(board, 0.4);
    const stays = turn.before.out[0] === turn.state.out[0];
    assert.equal(lit(), stays, 'out as soon as he sets off');
    run(board, 6);
    now = turn.state;
    assert.equal(lit(), crewOf(level)[now.out[0]].animal === 'pip');
  }
  assert.ok(lit(), 'solved: everything is lit');
  board.dispose();
});

test('where the squirrel has to be outside too the sign has both faces, and a bed level has none', () => {
  const two = LEVELS.find((level) => level.out?.length > 1);
  assert.deepEqual(layoutOf(readLevel(two)).spot.friends, ['pip', 'squirrel']);
  const bed = LEVELS.find((level) => level.bed);
  assert.equal(layoutOf(readLevel(bed)).spot, undefined);
  const { board, scene } = opened(bed);
  assert.equal(scene.getObjectByName('pip sign'), undefined);
  board.dispose();
  // Beside those outside, never in front of a gate.
  for (const level of LEVELS) {
    const { spot, outside, shafts = [] } = layoutOf(readLevel(level));
    if (!spot) continue;
    for (const [x] of outside) assert.ok(Math.abs(x - spot.x) > spot.half, `level ${level.id}: clear of who stands there`);
    for (const { gate } of shafts) assert.ok(Math.abs((gate[0][0] + gate[1][0]) / 2 - spot.x) >= 0.9 - 1e-9, `level ${level.id}: clear of a gate`);
  }
});
