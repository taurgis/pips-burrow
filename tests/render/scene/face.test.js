/**
 * Two who look at each other and shrug (`Acts.face`): their heads turn, their
 * bodies stay where they are, and nothing drawn touches anything.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReactions, FACE_S } from '../../../src/render/scene/react.js';

/** @param {number} x */
const sitting = (x) => ({ x, y: 1, z: 0, turn: 0, how: 'sit', k: 1 });

function at(reactions, seconds, calm = false) {
  reactions.step(seconds);
  const poses = new Map([[3, sitting(-0.52)], [4, sitting(0.52)]]);
  reactions.apply(/** @type {any} */ (poses), calm);
  return poses;
}

test('two look at each other and back, without moving from their places', () => {
  const reactions = createReactions();
  reactions.face(3, 4);
  let towards = at(reactions, FACE_S * 0.3);
  for (const [id, pose] of towards) {
    assert.equal(pose.x, id === 3 ? -0.52 : 0.52, 'the body stays');
    assert.equal(pose.how, 'sit');
  }
  assert.ok(towards.get(3)?.look?.[0] > 0 && towards.get(4)?.look?.[0] < 0, 'each at the other');
  towards = at(reactions, FACE_S * 0.8);
  assert.equal(towards.get(3)?.look, undefined, 'and then it is over');
  assert.equal(reactions.active, false);
});

test('in calm motion they look, and nobody shakes', () => {
  const reactions = createReactions();
  reactions.face(3, 4);
  const first = at(reactions, FACE_S * 0.5, true).get(3)?.look;
  const later = at(reactions, FACE_S * 0.12, true).get(3)?.look;
  assert.deepEqual(first, later);
});
