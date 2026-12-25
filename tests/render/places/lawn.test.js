/**
 * The grass reaches the bottom of the screen. The camera looks a little from above, and on a tall
 * screen, or with the maker's buttons under the hill, the lowest thing it sees lies far in front of
 * the hill. Past the end of the lawn the sky showed through.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { freeScenery, placeFor } from '../../../src/render/places/index.js';
import { extentOf } from '../../../src/render/scene/extent.js';
import { createFit } from '../../../src/render/scene/fit.js';
import { PARTS } from '../../../src/shared/campaign.js';
import { engine } from '../scene/stage.js';
import { SHAPES, layoutFor, meshes } from './sample.js';

/** Where the lawn lies (places/kit.js). */
const GROUND = -1.42;

/** Width, height and the room the buttons take at the top and the bottom: the level, and the maker
 *  with its two rows of animals, on tall and on small phones and on a tablet upright. */
const SCREENS = [
  [430, 932, 96, 96], [430, 932, 64, 240], [320, 454, 96, 96], [320, 454, 66, 204],
  [360, 800, 64, 240], [834, 1140, 92, 112],
];

/** How far forward the camera sees the ground, through the bottom of the picture. */
function seen(camera) {
  camera.updateMatrixWorld(true);
  const through = new Vector3(0, -1, 0.5).unproject(camera).sub(camera.position);
  return camera.position.z + through.z * ((GROUND - camera.position.y) / through.y);
}

test('the lawn of every place reaches the bottom of the screen', () => {
  for (const name of new Set(PARTS)) {
    const scenery = placeFor(name).build('balanced');
    const lawn = meshes(scenery).find((mesh) => mesh.name === 'lawn');
    const end = new Box3().setFromObject(lawn).max.z;
    for (const [width, height, top, bottom] of SCREENS) {
      const stage = engine(width, height);
      const fit = createFit(/** @type {any} */ (stage));
      fit.setInsets({ top, bottom, left: 0, right: 0 });
      for (const level of SHAPES) {
        const layout = layoutFor(level);
        fit.frame(layout, extentOf(level, layout));
        const needed = seen(stage.camera);
        assert.ok(needed <= end, `${name}, level ${level.id} on ${width}x${height}: the lawn ends at ${end}, ${needed.toFixed(1)} is in view`);
      }
    }
    freeScenery(scenery);
  }
});
