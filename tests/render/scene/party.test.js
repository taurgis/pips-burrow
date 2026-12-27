/** What a win looks like on the board (party.js), and a push that is hurried. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, start } from '../../../src/core/rules.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { engine, resolved, run, stage, standing } from './stage.js';

/** A level with its plan played to the end but for the last push. */
function nearly(level) {
  let state = start(readLevel(level));
  for (const push of level.plan.slice(0, -1)) state = act(readLevel(level), state, push).state;
  return { state, last: act(readLevel(level), state, level.plan.at(-1)) };
}

test('at the end leaves burst from the homes and the camera leans in', () => {
  const level = LEVELS[0];
  const { state, last } = nearly(level);
  const where = engine();
  const { board, reports, scene } = stage(level, state, where);
  board.play(last);
  run(board, 5);
  board.party();
  run(board, 0.3);
  assert.equal(scene.getObjectByName('burst').visible, true);
  assert.ok(where.camera.zoom > 1.02, `zoom ${where.camera.zoom}`);
  assert.equal(board.lively, true);
  board.show(last.state);
  run(board, 0.1);
  assert.equal(scene.getObjectByName('burst').visible, false);
  assert.equal(where.camera.zoom, 1);
  assert.deepEqual(reports, []);
  board.dispose();
});

test('in calm motion no leaves fly and the camera stays', () => {
  const level = LEVELS[0];
  const { state, last } = nearly(level);
  const where = engine();
  const { board, scene } = stage(level, state, where);
  board.setCalm(true);
  board.play(last);
  run(board, 5);
  board.party();
  run(board, 0.3);
  assert.equal(scene.getObjectByName('burst').visible, false);
  assert.equal(where.camera.zoom, 1);
  board.dispose();
});

test('a push that is hurried ends within half a second, with everybody where the state says', async () => {
  const level = LEVELS[0];
  const hill = readLevel(level);
  const crew = crewOf(level);
  const state = start(hill);
  const turn = act(hill, state, level.plan[0]);
  const slow = stage(level, state);
  const atOwnPace = slow.board.play(turn);
  run(slow.board, 0.6);
  assert.equal(await resolved(atOwnPace), false, 'a push takes longer than that');
  const { board, scene } = stage(level, state);
  const done = board.play(turn);
  run(board, 0.1);
  board.hurry();
  assert.equal(board.hurrying, true);
  run(board, 0.5);
  assert.equal(await resolved(done), true);
  assert.equal(board.hurrying, false);
  run(slow.board, 5);
  const [fast, own] = [standing(scene, crew), standing(slow.scene, crew)];
  for (const [id, at] of fast) assert.ok(Math.hypot(at[0] - own.get(id)[0], at[1] - own.get(id)[1]) < 0.05, `figure ${id}`);
  board.dispose();
  slow.board.dispose();
});
