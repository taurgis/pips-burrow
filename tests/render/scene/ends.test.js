/** One way on the board: the red sign where an arrow would be, which nobody ever touches. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Matrix4, Vector3 } from 'three';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, peek, pushes, start } from '../../../src/core/rules.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { closedMouths, ends, SIGN } from '../../../src/render/scene/ideas/ends.js';
import { arrowsOf } from '../../../src/render/scene/targets.js';
import { reader } from './drawn.js';
import { boardPlays } from './drafts.js';
import { ten } from './i3-drafts.js';
import { chance, run, stage } from './stage.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const EXAMPLE = EXAMPLES.find((level) => level.id === 51);

const signsOf = (scene) => scene.getObjectByName('one way signs');

/** The blocks that the signs fill. */
function boxes(layout) {
  return closedMouths(layout).map(({ at: [x, y, z] }) => new Box3(
    new Vector3(x - SIGN, y - SIGN, z - 0.05), new Vector3(x + SIGN, y + SIGN, z + 0.07)));
}

test('a sign stands where the arrow of each closed mouth would be, and no arrow there', () => {
  assert.ok(ends.uses(EXAMPLE));
  assert.ok(!ends.uses({ ...EXAMPLE, ends: ['', ''] }));
  const layout = layoutOf(readLevel(EXAMPLE));
  const signs = closedMouths(layout);
  assert.equal(signs.length, 2);
  for (const { way, side } of signs) assert.ok(!arrowsOf(layout).some((arrow) => arrow.way === way && arrow.side === side));
  const { object } = ends.props(EXAMPLE, layout, 'balanced', /** @type {any} */ ({}));
  assert.equal(object.count, 2);
  const matrix = new Matrix4();
  object.getMatrixAt(0, matrix);
  assert.deepEqual(new Vector3().setFromMatrixPosition(matrix).toArray().map((v) => v.toFixed(3)), signs[0].at.map((v) => v.toFixed(3)));
});

test('away while a push or a step back plays, and back when it has come to rest, however soon', () => {
  const hill = readLevel(EXAMPLE);
  const first = start(hill);
  const { board, scene } = stage(EXAMPLE, first);
  const turn = act(hill, first, EXAMPLE.plan[0]);
  assert.ok(signsOf(scene).visible);
  board.play(turn);
  assert.ok(!signsOf(scene).visible, 'gone as the push starts');
  run(board, 3);
  assert.ok(!signsOf(scene).visible);
  run(board, 2.2);
  assert.ok(signsOf(scene).visible, 'back at its end');
  board.back(turn);
  assert.ok(!signsOf(scene).visible, 'also for a step back');
  board.finish();
  run(board, 0.05);
  assert.ok(signsOf(scene).visible, 'at once when a finger ends it');
  board.play(turn);
  board.show(first);
  run(board, 5.2);
  assert.ok(signsOf(scene).visible, 'also when another state is shown in the middle');
  board.dispose();
});

test('a sign that is asked anyway wobbles for a moment, and swells in calm motion', () => {
  const layout = layoutOf(readLevel(EXAMPLE));
  const [{ way, side }] = closedMouths(layout);
  const matrix = new Matrix4();
  for (const calm of [false, true]) {
    const props = ends.props(EXAMPLE, layout, 'balanced', /** @type {any} */ ({}));
    const at = () => (props.object.getMatrixAt(0, matrix), matrix.clone());
    const still = at();
    props.refuse({ way, side });
    let turned = 0;
    let grown = 0;
    for (let t = 0; t < 0.9; t += 1 / 30) {
      props.update(/** @type {any} */ ({}), /** @type {any} */ ({}), 1 / 30, calm);
      turned = Math.max(turned, Math.abs(at().elements[1]));
      grown = Math.max(grown, at().elements[0] - 1);
    }
    assert.equal(turned > 0.05, !calm, 'it swings, unless motion is calm');
    assert.equal(grown > 0.05, calm, 'calm: it swells once');
    assert.deepEqual(at().elements, still.elements, 'and is as it was');
  }
});

test('nobody drawn comes near a sign: at rest, under every finger, on random ways', () => {
  const random = chance(5);
  for (const level of casesOf(import.meta.url, [EXAMPLE, ...ten(ends.uses)], 4)) {
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const crew = crewOf(level);
    let state = start(hill);
    const { board, scene, reports } = stage(level, state);
    const read = reader(scene, crew);
    const signs = boxes(layout);
    const point = new Vector3();
    const clear = (said) => {
      for (const figure of read()) {
        for (const i of figure.vertices) {
          point.fromArray(figure.at, i * 3);
          assert.ok(!signs.some((box) => box.containsPoint(point)), `level ${level.id} ${said}: ${figure.name} in a sign`);
        }
      }
    };
    for (let step = 0; step < 6; step += 1) {
      board.update(1 / 30);
      clear(`position ${step}`);
      for (const push of pushes(hill, state)) {
        board.lean(push, peek(hill, state, push));
        run(board, 0.3);
        clear(`holding way ${push.way} side ${push.side}`);
      }
      board.lean(null);
      const list = pushes(hill, state);
      state = act(hill, state, list[Math.floor(random() * list.length)]).state;
      board.show(state);
    }
    assert.deepEqual(reports, []);
    board.dispose();
  }
});

test('the board plays the example and ten drafts, upright and on its side', () => {
  for (const level of casesOf(import.meta.url, [EXAMPLE, ...ten(ends.uses)], 4)) boardPlays(level);
});
