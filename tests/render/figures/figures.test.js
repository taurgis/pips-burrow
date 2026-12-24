/**
 * @file The drawing of the animals: within its share of the budget, cheap to
 * place, no new geometry while they move, and only a breath in calm motion.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createDrawing } from '../../../src/render/figures/drawing.js';
import { createAnimals } from '../../../src/render/figures/index.js';
import { KINDS } from '../../../src/render/figures/kinds.js';
import { QUALITY } from '../../../src/render/engine/quality.js';
import { alone } from './measure.js';

const PRESETS = /** @type {const} */ (['high', 'balanced', 'saver']);
/** The share of the animals (docs/architecture.md, "Budgets"), and of one of them. */
const SHARE = { high: [12, 75_000, 1300], balanced: [12, 37_500, 700], saver: [12, 15_000, 400] };
const MADE = /** @type {const} */ (['rabbit', 'mole', 'hedgehog', 'squirrel', 'otter', 'shelduck', 'toad', 'mouse', 'badger', 'bat']);
const crewOf = (animals) => Array.from({ length: 18 }, (_, i) => ({ animal: animals[i % animals.length] }));

/** Calls and triangles of one picture, with the shadow and ink passes. */
function cost(object, preset) {
  const { shadows, actorInk } = QUALITY[preset];
  let calls = 0;
  let triangles = 0;
  object.traverse((each) => {
    if (!each.isMesh || (each.userData.ink && !actorInk)) return;
    const passes = 1 + (shadows && each.castShadow ? 1 : 0);
    const { index, attributes } = each.geometry;
    calls += passes;
    triangles += passes * ((index ? index.count : attributes.position.count) / 3);
  });
  return { calls, triangles };
}

test('18 animals stay within their share, mixed or all of one kind, in every quality', () => {
  const crews = [crewOf(MADE), crewOf(Object.keys(KINDS)), ...Object.keys(KINDS).map((animal) => crewOf([animal]))];
  for (const preset of PRESETS) {
    const [calls, triangles] = SHARE[preset];
    for (const crew of crews) {
      const drawing = createDrawing(crew, { preset });
      const made = cost(drawing.object, preset);
      const who = [...new Set(crew.map((figure) => figure.animal))].join(', ');
      assert.ok(made.calls <= calls, `${preset}: ${made.calls} calls for ${who}`);
      assert.ok(made.triangles <= triangles, `${preset}: ${made.triangles} triangles for ${who}`);
      drawing.dispose();
    }
  }
});

test('one animal is at most 1,300 triangles on High, 700 on Balanced and 400 on Battery saver', (t) => {
  for (const preset of PRESETS) {
    for (const animal of MADE) {
      const { meshes, drawing } = alone(animal, preset);
      const triangles = meshes[0].geometry.index.count / 3;
      t.diagnostic(`${animal} ${preset}: ${triangles}`);
      assert.ok(triangles <= SHARE[preset][2], `${animal} has ${triangles} triangles on ${preset}`);
      drawing.dispose();
    }
  }
});

test('placing 18 makes no new geometry and takes under 1 ms', (t) => {
  const drawing = createDrawing(crewOf(MADE), { preset: 'high' });
  const geometries = () => drawing.object.children.filter((c) => c.isMesh)
    .map((mesh) => `${mesh.geometry.id} ${mesh.geometry.attributes.position.version}`);
  const before = geometries();
  const took = [];
  for (let frame = 0; frame < 120; frame += 1) {
    const from = performance.now();
    for (let id = 0; id < 18; id += 1) {
      drawing.set(id, {
        x: id % 6, y: Math.floor(id / 6), z: 0, turn: Math.PI / 2, how: 'go', k: 1, far: frame / 40,
      });
    }
    took.push(performance.now() - from);
    drawing.update(1 / 60, false);
  }
  assert.deepEqual(geometries(), before);
  const median = took.sort((a, b) => a - b)[60];
  t.diagnostic(`placing 18: ${median.toFixed(3)} ms`);
  // A machine of the checks is shared and slow; the time is only held on the machine that builds.
  if (!process.env.CI) assert.ok(median < 1, `${median.toFixed(3)} ms`);
});

test('in calm motion somebody who stands only breathes', () => {
  for (const animal of MADE) {
    const one = alone(animal);
    const pose = /** @type {const} */ ({ x: 0, y: 0, z: 0, turn: 0, how: 'stand', k: 1 });
    one.drawing.set(0, pose);
    one.drawing.update(1, true);
    const first = one.read(pose);
    let most = 0;
    for (let i = 0; i < 100; i += 1) {
      one.drawing.update(0.2, true);
      for (const [v, [x, y, z, joint]] of one.read(pose).entries()) {
        // Its eyes still blink.
        if (joint !== 'eyes') most = Math.max(most, Math.hypot(x - first[v][0], y - first[v][1], z - first[v][2]));
      }
    }
    assert.ok(most > 0.003, `${animal} does not breathe`);
    assert.ok(most < 0.025, `${animal} moves ${most.toFixed(3)} in calm motion`);
  }
});

test('Pip is not drawn here, and nobody is seen before it has a place', () => {
  const animals = createAnimals([{ animal: 'pip' }, { animal: 'rabbit' }, { animal: 'toad', little: true }], { preset: 'balanced' });
  animals.set(0, {
    x: 0, y: 0, z: 0, turn: 0, how: 'stand',
  });
  animals.update(0.1, false);
  const roots = animals.object.children.filter((child) => child.name === 'root');
  assert.equal(roots.length, 2);
  assert.ok(roots.every((root) => root.scale.x === 0));
  animals.set(2, {
    x: 1, y: 0, z: 0, turn: 0, how: 'go', k: 1, far: 1,
  });
  assert.ok(roots[1].scale.x > 0 && roots[1].scale.x < 1);
  animals.dispose();
});
