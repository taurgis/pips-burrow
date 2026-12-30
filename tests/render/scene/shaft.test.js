/** The shaft on the board: ladder, gate, cut edges and lids. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, Vector3 } from 'three';
import { EXAMPLES, LEVELS } from '../../../docs/reference/rules/levels.mjs';
import { shaft } from '../../../src/render/scene/ideas/shaft.js';
import { AIM, arrowAt, targetAt } from '../../../src/render/scene/targets.js';
import { readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { drafts } from '../../../tools/clip/boards.mjs';
import { cost } from './budget.js';
import { boardPlays, draftsWith } from './drafts.js';
import { outside } from './inside.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const examples = [31, 101].map((id) => EXAMPLES.find((level) => level.id === id));
const withShafts = drafts().filter(shaft.uses);
const still = (hatches) => ({ poses: new Map(), springs: /** @type {[number, number]} */ ([0, 0]), hatches });

/** The shaft of a level as the board draws it, its lids open so far. */
function drawn(level, open, preset = 'balanced') {
  const layout = layoutOf(readLevel(level));
  const props = /** @type {NonNullable<typeof shaft.props>} */ (shaft.props)(level, layout, preset, /** @type {any} */ ({}));
  props.update?.(still((layout.hatches ?? []).map(() => open)), /** @type {any} */ ({}), 0, false);
  return { layout, props, lids: props.object.getObjectByName('shaft lids') };
}

test('a level with a shaft has a ladder and a gate for each, and a lid for every hole', () => {
  for (const level of [...examples, ...withShafts.slice(0, 20)]) {
    const { layout, lids, props } = drawn(level, 0);
    assert.equal(layout.shafts?.length, level.shafts.length, `level ${level.id}`);
    assert.equal(lids.count, 2 * (layout.hatches?.length ?? 0), `level ${level.id}`);
    for (const { ladder, gate } of layout.shafts ?? []) {
      assert.ok(layout.solids.includes(ladder) && layout.solids.includes(gate), 'the gap test knows it');
      assert.ok(gate[1][1] < Math.min(...layout.floors.map(([[, low]]) => low)) + 0.01, 'under the lowest floor');
    }
    props.dispose();
  }
  for (const level of LEVELS) assert.equal(layoutOf(readLevel(level)).shafts, undefined, `level ${level.id}`);
});

test('no cut edge hangs in the air where a short tunnel does not reach the shaft', () => {
  const short = { ...examples[0], rows: ['mm..', '..hh', '..rr'], shafts: [3] };
  for (const level of [short, ...withShafts]) {
    const layout = layoutOf(readLevel(level));
    // the floors and the roof, in the pieces that the holes leave of them
    const pieces = layout.solids.filter(([low, high]) => low[2] < 0 && high[2] > 0.4);
    for (const { edges } of layout.shafts ?? []) {
      for (const [[x0, y0], [x1, y1]] of edges) {
        const cut = (x0 + x1) / 2;
        assert.ok(pieces.some(([low, high]) => Math.abs(low[1] - y0) < 0.02 && Math.abs(high[1] - y1) < 0.02
          && cut >= low[0] - 1e-6 && cut <= high[0] + 1e-6), `level ${level.id}: an edge at ${cut.toFixed(2)} ${y1.toFixed(2)}`);
      }
    }
  }
});

test('what stands still is inside its blocks', () => {
  for (const level of [...examples, ...withShafts.slice(0, 10)]) {
    for (const preset of /** @type {const} */ (['high', 'saver'])) {
      const { layout, props } = drawn(level, 0, preset);
      const root = new Group();
      root.add(props.object.getObjectByName('shaft wood'));
      assert.deepEqual(outside(root, layout.solids), [], `level ${level.id}`);
      props.dispose();
    }
  }
});

test('a shut lid fills its hole, an open one leaves it free', () => {
  const matrix = new Matrix4();
  const point = new Vector3();
  const level = examples[0];
  for (const open of [0, 0.5, 1]) {
    const { layout, lids, props } = drawn(level, open);
    (layout.hatches ?? []).forEach(([[x0], [x1, top]], i) => {
      let covered = 0;
      for (const half of [0, 1]) {
        lids.getMatrixAt(i * 2 + half, matrix);
        covered += matrix.elements[0];
        point.set(0, 0, 0).applyMatrix4(matrix);
        assert.ok(point.x >= x0 - 1e-6 && point.x <= x1 + 1e-6 && Math.abs(point.y - top) < 1e-6 || matrix.elements[0] === 0);
      }
      assert.ok(Math.abs(covered - (x1 - x0) * (1 - open)) < 1e-6, `open ${open}: ${covered}`);
    });
    props.dispose();
  }
});

test('a finger above the hill or at the gate finds the shaft', () => {
  for (const level of examples) {
    const layout = layoutOf(readLevel(level));
    layout.hill.ways.forEach((way, index) => {
      if (way.kind !== 'shaft') return;
      for (const side of /** @type {const} */ ([0, 1])) {
        const [x, y] = layout.mouths[index][side];
        for (const [dx, dy] of [[0, AIM], [0.3, AIM], [-0.3, AIM]]) {
          assert.deepEqual(targetAt(layout, () => [x + dx, y + dy], { outside: 1, pip: 0 }), { way: index, side }, `level ${level.id}`);
        }
      }
    });
  }
});

test('between two shafts, where somebody has to stand before them, the arrows still work', () => {
  const level = { ...examples[0], rows: ['mr', 'hr', 'mh'], shafts: [0, 1] };
  const layout = layoutOf(readLevel(level));
  const who = { outside: 1, pip: 0 };
  layout.hill.ways.forEach((way, index) => {
    if (way.kind !== 'shaft') return;
    const [x, y] = arrowAt(layout, { way: index, side: 1 });
    assert.deepEqual(targetAt(layout, () => [x, y], who), { way: index, side: 1 });
  });
  const [x, y] = layout.outside[0];
  assert.deepEqual(targetAt(layout, () => [x, y + AIM], who), { pip: true }, 'and Pip is still there to tap');
});

test('the fullest draft with a shaft stays far within the budget for ideas', () => {
  for (const [preset, most] of /** @type {const} */ ([['high', 2000], ['balanced', 1600], ['saver', 1100]])) {
    for (const level of withShafts) {
      const { props } = drawn(level, 0, preset);
      const { calls, triangles } = cost(props.object);
      assert.ok(calls <= 2 && triangles <= most, `level ${level.id} ${preset}: ${calls} calls, ${triangles} triangles`);
      props.dispose();
    }
  }
});

test('the board plays the examples and ten drafts with a shaft', () => {
  // and with the ideas that go with it: name signs, and tunnels of different lengths
  // and with the ideas that go with it: name signs, and tunnels of different lengths
  const mixed = withShafts.filter((level) => level.signs).slice(0, 3);
  assert.ok(mixed.length);
  for (const level of casesOf(import.meta.url, [...examples, ...draftsWith(shaft.uses), ...mixed], 6)) boardPlays(level);
});
