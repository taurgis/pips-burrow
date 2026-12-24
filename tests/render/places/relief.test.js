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
import { patch } from '../../../src/render/places/patch.js';
import { frontYard } from '../../../src/render/places/yard.js';
import { ALL, PRESETS, layoutFor, meshes } from './sample.js';

const LAWN = -1.42;
/** The places with depth painted in. */
const DEEP = [meadow, patch];

test('what grows near the camera is low, and in front of or behind where anybody walks', () => {
  for (const preset of PRESETS) {
    for (const geometry of DEEP.flatMap((recipe) => frontYard({ floor: LAWN, ...recipe.yard }, DETAIL[preset]))) {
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
  for (const { name } of DEEP) {
    const place = placeFor(name);
    for (const preset of PRESETS) {
      const scenery = place.build(preset);
      const far = meshes(scenery).find((mesh) => mesh.name === 'far' && /** @type {any} */ (mesh).material.isMeshBasicMaterial);
      far.geometry.computeBoundingBox();
      assert.ok(far.geometry.boundingBox.max.z < -5, `${name} ${preset}: ${far.geometry.boundingBox.max.z}`);
      freeScenery(scenery);
    }
  }
});

test('clouds and windmill sails move gently, and rest in calm motion', () => {
  const place = placeFor('meadow');
  let turned = false;
  for (const level of ALL.slice(0, 10)) {
    const front = place.front(layoutFor(level), 'balanced');
    const list = meshes(front.object);
    const clouds = /** @type {any} */ (list.find((mesh) => mesh.name === 'sky' && /** @type {any} */ (mesh).isInstancedMesh));
    const wheel = list.find((mesh) => mesh.name === 'far mark' && mesh.parent?.name === 'far mark');
    const now = () => `${clouds.instanceMatrix.array.join()} ${wheel?.rotation.z ?? ''}`;
    const before = now();
    front.update(1, true);
    assert.equal(now(), before, 'nothing moves in calm motion');
    front.update(1, false);
    assert.notEqual(now(), before);
    if (wheel) turned = wheel.rotation.z > 0;
    front.dispose();
  }
  assert.ok(turned, 'one of the first levels has a windmill, and it turns');
});
