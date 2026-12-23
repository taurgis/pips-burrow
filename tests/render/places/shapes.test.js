/** The shared shapes of the places. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { stick } from '../../../src/render/places/shapes.js';

const DETAIL = /** @type {any} */ ({ sides: 8, level: 1 });

test('a stick runs from the one point to the other, whichever way that is', () => {
  const ways = [-1, 0, 0.3, 2];
  for (const dx of ways) for (const dy of ways) for (const dz of ways) {
    if (!dx && !dy && !dz) continue;
    const from = /** @type {[number, number, number]} */ ([0.5, -1, 0.25]);
    const to = /** @type {[number, number, number]} */ ([from[0] + dx, from[1] + dy, from[2] + dz]);
    const radius = 0.01;
    const at = stick(from, to, radius, '#804020', DETAIL).attributes.position.array;
    // Every corner lies on the ring round one of the two ends, and both ends have corners.
    const found = [0, 0];
    for (let i = 0; i < at.length; i += 3) {
      const gaps = [from, to].map((end) => Math.hypot(at[i] - end[0], at[i + 1] - end[1], at[i + 2] - end[2]));
      const near = gaps[0] < gaps[1] ? 0 : 1;
      assert.ok(gaps[near] <= radius + 1e-6, `towards ${dx}, ${dy}, ${dz}: a corner ${gaps[near].toFixed(3)} from its end`);
      found[near] += 1;
    }
    assert.ok(found[0] && found[1], `towards ${dx}, ${dy}, ${dz}`);
  }
});
