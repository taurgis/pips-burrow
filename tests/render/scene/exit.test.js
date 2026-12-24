/** Under a finger that holds, the far mouth shows the way out (docs/design.md section 5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, peek, pushes, start } from '../../../src/core/rules.js';
import { readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { closedMouths } from '../../../src/render/scene/ideas/ends.js';
import { arrowsOf, exitOf } from '../../../src/render/scene/targets.js';
import { chance, run, stage } from './stage.js';

const example = (id) => EXAMPLES.find((level) => level.id === id);

/** Every arrow on the scene: where it stands, and which way its point goes. */
function drawn(scene) {
  const mesh = scene.getObjectByName('mark arrows');
  const matrix = new Matrix4();
  return Array.from({ length: mesh.visible ? mesh.count : 0 }, (_, i) => {
    mesh.getMatrixAt(i, matrix);
    const at = new Vector3().setFromMatrixPosition(matrix);
    const [x, y] = new Vector3(1, 0, 0).transformDirection(matrix).toArray().map(Math.round);
    return { at, points: x ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'up' : 'down') };
  });
}

/** The arrow that stands at a point, if one does. */
const arrowOn = (scene, [x, y, z]) => drawn(scene).find((arrow) => arrow.at.distanceTo(new Vector3(x, y, z)) < 0.01);

/** Out of a mouth is the way the arrow of that mouth does not point. */
const AWAY = { right: 'left', left: 'right', up: 'down', down: 'up' };

test('held, the arrow at the other mouth turns round; let go, it is as before', () => {
  // Levels with rows, a shaft, a bend and two rooms.
  for (const level of [example(11), example(31), example(131), example(151)]) {
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const state = start(hill);
    const { board, scene, reports } = stage(level, state);
    for (const push of pushes(hill, state)) {
      const next = peek(hill, state, push);
      if (!next.ok) continue;
      board.lean(push, next);
      const exit = exitOf(layout, push);
      const inward = arrowsOf(layout).find((arrow) => arrow.way === exit.way && arrow.side === exit.side);
      const said = `level ${level.id}, way ${push.way} side ${push.side}`;
      assert.equal(arrowOn(scene, exit.at)?.points, exit.points, said);
      if (inward) assert.equal(exit.points, AWAY[inward.points], `${said}: it points out`);
      assert.equal(drawn(scene).length, arrowsOf(layout).length, `${said}: one arrow a mouth`);
      board.lean(null);
      assert.equal(arrowOn(scene, exit.at)?.points, inward?.points, `${said}: let go`);
    }
    assert.deepEqual(reports, []);
    board.dispose();
  }
});

test('the hand that rests shows it too', () => {
  const level = example(11);
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const { board, scene } = stage(level, start(hill));
  const [push] = level.plan;
  board.hand({ push, rest: true });
  assert.equal(arrowOn(scene, exitOf(layout, push).at)?.points, exitOf(layout, push).points);
  board.hand(null);
  board.dispose();
});

test('at a closed mouth the sign makes way for the arrow out, and comes back', () => {
  const level = example(51);
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const state = start(hill);
  const { board, scene } = stage(level, state);
  const signs = scene.getObjectByName('one way signs');
  const matrix = new Matrix4();
  const sizes = () => Array.from({ length: signs.count }, (_, i) => {
    signs.getMatrixAt(i, matrix);
    return Math.round(new Vector3().setFromMatrixScale(matrix).x);
  });
  for (const [index, { way, side }] of closedMouths(layout).entries()) {
    const push = { way, side: /** @type {0|1} */ (1 - side) };
    board.lean(push, peek(hill, state, push));
    assert.deepEqual(sizes(), sizes().map((_, i) => (i === index ? 0 : 1)));
    assert.equal(arrowOn(scene, exitOf(layout, push).at)?.points, exitOf(layout, push).points);
    board.lean(null);
    run(board, 0.3);
    assert.deepEqual(sizes(), [1, 1]);
    assert.equal(arrowOn(scene, exitOf(layout, push).at), undefined);
  }
  board.dispose();
});

test('a push that cannot be done shows no way out', () => {
  const level = example(81);
  const hill = readLevel(level);
  // Every way in, also those that the rules refuse.
  const every = hill.ways.flatMap((_, way) => /** @type {const} */ ([0, 1]).map((side) => ({ way, side })));
  const stuckIn = (/** @type {any} */ from) => every.find((push) => {
    const next = peek(hill, from, push);
    return !next.ok && next.why === 'badger';
  });
  let state = start(hill);
  // Push on until the badger stands at a mouth.
  const random = chance(1);
  for (let step = 0; step < 200 && !stuckIn(state); step += 1) {
    const list = pushes(hill, state).filter((push) => peek(hill, state, push).ok);
    state = act(hill, state, list[Math.floor(random() * list.length)]).state;
  }
  const stuck = stuckIn(state);
  assert.ok(stuck, 'the badger stands at a mouth');
  const { board, scene } = stage(level, state);
  const before = drawn(scene).map((arrow) => arrow.points);
  board.lean(stuck, peek(hill, state, stuck));
  assert.deepEqual(drawn(scene).map((arrow) => arrow.points).sort(), before.sort());
  board.dispose();
});
