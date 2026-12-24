/** What grows on the floors stays on the floors, also where a shaft leaves a sliver of one. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { lookOf } from '../../../src/render/places/dress.js';
import { hillParts } from '../../../src/render/places/hill.js';
import { meadow } from '../../../src/render/places/meadow.js';
import { shaped } from '../../../tools/clip/boards.mjs';
import { layoutFor } from './sample.js';

test('no moss on a floor hangs over the hole of a shaft', () => {
  let slivers = 0;
  for (const level of shaped(3)) {
    const layout = layoutFor(level);
    slivers += layout.floors.filter(([low, high]) => high[0] - low[0] < 0.45).length;
    const making = hillParts(layout, lookOf(layout.hill.level, meadow), 'high');
    let made = making.next();
    while (!made.done) made = making.next();
    for (const shape of /** @type {any} */ (made.value).small) {
      shape.computeBoundingBox();
      const { min, max } = shape.boundingBox;
      // Only what sits at the front of the floors; stones lie flat on the wall far behind.
      if (max.z < 0.4) continue;
      const on = layout.floors.some(([low, high]) => min.x >= low[0] - 1e-4 && max.x <= high[0] + 1e-4
        && max.y > low[1] && min.y < high[1]);
      assert.ok(on, `level ${level.id} (${level.rows.join(' ')}): moss from x ${min.x.toFixed(2)} to ${max.x.toFixed(2)} at height ${min.y.toFixed(2)}`);
    }
  }
  assert.ok(slivers > 0, 'some floors are slivers');
});
