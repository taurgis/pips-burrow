/** Who celebrates, and who sleeps through it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCheer } from '../../../src/render/scene/cheer.js';
import { restOf } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';

/** Solved as it stands: Pip in bed beside two rabbits, a mole outside. */
const level = /** @type {any} */ ({
  id: 141, place: 'evening', rows: ['rrr', 'mpm'], out: 'm', bed: [1, 1], plan: [], role: 'show', dots: 1,
});

test('who lies in a bed stays asleep, at the party and when its home closes', () => {
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  const state = { spots: [0, 1, 2, 3, 4, 5], out: [6] };
  const pip = crew.findIndex((figure) => figure.animal === 'pip');
  for (const start of [(/** @type {any} */ cheer) => cheer.party(crew, state), (/** @type {any} */ cheer) => cheer.closed(hill, state, [1])]) {
    const cheer = createCheer();
    start(cheer);
    const cheered = new Set();
    for (let t = 0; t < 8; t += 0.05) {
      cheer.step(0.05);
      const poses = restOf(layout, state, { crew });
      cheer.apply(poses);
      assert.equal(poses.get(pip)?.how, 'nest', `at ${t.toFixed(2)} s`);
      for (const [id, pose] of poses) if (pose.how === 'cheer') cheered.add(id);
    }
    assert.ok(cheered.has(3) && cheered.has(5), 'the others of its home cheer');
  }
});
