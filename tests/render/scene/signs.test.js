/** Name signs on the board. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { EXAMPLES, LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { FACE_DEEP, faceOf } from '../../../src/render/scene/faces.js';
import { signs } from '../../../src/render/scene/ideas/signs.js';
import { DETAIL } from '../../../src/render/engine/geo.js';
import { FAMILIES, readLevel } from '../../../src/shared/hill.js';
import { HOLE, layoutOf } from '../../../src/shared/layout.js';
import { drafts } from '../../../tools/clip/boards.mjs';
import { cost } from './budget.js';
import { boardPlays, draftsWith } from './drafts.js';
import { outside } from './inside.js';

const signed = drafts().filter(signs.uses);

test('a sign hangs under each tunnel that has one, on its floor and barely past it', () => {
  for (const level of [...EXAMPLES, ...signed]) {
    const layout = layoutOf(readLevel(level));
    const rows = [...(level.signs ?? '')].flatMap((letter, r) => (letter === '.' ? [] : [r]));
    assert.equal(layout.signs?.length ?? 0, rows.length, `level ${level.id}`);
    for (const [i, [low, high]] of (layout.signs ?? []).entries()) {
      const floor = Math.max(...layout.hill.rows[rows[i]].map((spot) => layout.spots[spot][1]));
      assert.ok(high[1] <= floor + 0.04 && low[1] >= floor - 0.44, `level ${level.id}: on the floor`);
      assert.ok(high[0] - low[0] >= 0.66 && high[1] - low[1] >= 0.45, `level ${level.id}: large enough to read on a phone`);
      assert.ok(layout.solids.some((block) => block[0] === low && block[1] === high), 'the gap test knows it');
    }
  }
  assert.ok(signed.length >= 10);
  for (const level of LEVELS) assert.equal(layoutOf(readLevel(level)).signs, undefined, `level ${level.id}`);
});

test('a sign never hangs over the hole of a shaft', () => {
  // a short tunnel with a shaft in both its places: the sign hangs outside them
  const tight = { ...EXAMPLES.find((one) => one.id === 101), rows: ['mh', 'hm', 'mh'], shafts: [0, 1], signs: 'm..' };
  for (const level of [tight, ...signed.filter((one) => one.shafts?.length)]) {
    const layout = layoutOf(readLevel(level));
    const gates = layout.hill.ways.filter((way) => way.kind === 'shaft').map((way) => layout.mouths[layout.hill.ways.indexOf(way)][0][0]);
    for (const [[x0], [x1]] of layout.signs ?? []) {
      for (const gate of gates) assert.ok(x1 <= gate - HOLE || x0 >= gate + HOLE, `level ${level.id}`);
    }
  }
});

test('every face fits a square and is flat', () => {
  for (const animal of [...FAMILIES, /** @type {const} */ ('mouse'), /** @type {const} */ ('badger')]) {
    for (const part of faceOf(animal, { detail: DETAIL.high, size: 1, at: [0, 0, 0] })) {
      part.computeBoundingBox();
      const { min, max } = part.boundingBox;
      assert.ok(min.x >= -0.55 && max.x <= 0.55 && min.y >= -0.55 && max.y <= 0.55, animal);
      assert.ok(min.z >= -1e-6 && max.z <= FACE_DEEP + 1e-6, `${animal}: ${max.z}`);
    }
  }
});

test('the signs are drawn inside their blocks', () => {
  for (const level of signed.slice(0, 20)) {
    for (const preset of /** @type {const} */ (['high', 'saver'])) {
      const layout = layoutOf(readLevel(level));
      const props = /** @type {NonNullable<typeof signs.props>} */ (signs.props)(level, layout, preset, /** @type {any} */ ({}));
      const root = new Group();
      root.add(props.object);
      assert.deepEqual(outside(root, layout.solids), [], `level ${level.id}`);
    }
  }
});

test('the fullest draft with signs stays far within the budget for ideas', () => {
  for (const [preset, most] of /** @type {const} */ ([['high', 1500], ['balanced', 1200], ['saver', 800]])) {
    for (const level of signed) {
      const layout = layoutOf(readLevel(level));
      const props = /** @type {NonNullable<typeof signs.props>} */ (signs.props)(level, layout, preset, /** @type {any} */ ({}));
      const { calls, triangles } = cost(props.object);
      assert.ok(calls === 1 && triangles <= most, `level ${level.id} ${preset}: ${calls} calls, ${triangles} triangles`);
    }
  }
});

test('the board plays the example and ten drafts with signs', () => {
  for (const level of [EXAMPLES.find((one) => one.id === 11), ...draftsWith(signs.uses)]) boardPlays(level);
});
