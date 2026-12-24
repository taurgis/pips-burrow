/**
 * A place with depth painted in: the flowers near the camera stay clear of where
 * anybody walks (the lawn itself is left out of `clear.test.js`), the land far
 * off stays behind the hill, and it is made ridge by ridge.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DETAIL } from '../../../src/render/engine/geo.js';
import { freeScenery, placeFor } from '../../../src/render/places/index.js';
import { meadow } from '../../../src/render/places/meadow.js';
import { frontYard } from '../../../src/render/places/relief.js';
import { PRESETS, meshes } from './sample.js';

const LAWN = -1.42;

test('what grows near the camera is low, and in front of or behind where anybody walks', () => {
  for (const preset of PRESETS) {
    for (const geometry of frontYard({ floor: LAWN, ...meadow.yard }, DETAIL[preset])) {
      const at = geometry.attributes.position;
      for (let i = 0; i < at.count; i += 1) {
        // Walkers come to z 2.7 (anchors.js), and a mound reaches back to z -1.35.
        assert.ok(at.getZ(i) > 4.6 || at.getZ(i) < -1.6, `${preset}: z ${at.getZ(i)}`);
        assert.ok(at.getY(i) - LAWN < 0.5, `${preset}: y ${at.getY(i)}`);
      }
      geometry.dispose();
    }
  }
});

test('the painted land lies far behind every hill', () => {
  const place = placeFor('meadow');
  for (const preset of PRESETS) {
    const scenery = place.build(preset);
    const far = meshes(scenery).find((mesh) => mesh.name === 'far');
    far.geometry.computeBoundingBox();
    assert.ok(far.geometry.boundingBox.max.z < -5, `${preset}: ${far.geometry.boundingBox.max.z}`);
    freeScenery(scenery);
  }
});
