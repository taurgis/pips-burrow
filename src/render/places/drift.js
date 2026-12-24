/**
 * @file What moves far off in a place with `relief`, slowly enough that no eye
 * is drawn away from the hill: clouds that sail by. The sails of a windmill
 * turn too (`kit.js`). In calm motion everything rests.
 */

import { InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { between, glue } from './shapes.js';

/** World units a second, of each cloud: a minute and more to cross a screen. */
const SPEEDS = [0.13, 0.18, 0.1];
/** Beyond this to the right a cloud comes back from the left, out of every picture. */
const EDGE = 18;
const FAR = -13;

/**
 * Where the clouds of a level are, as x, y and size. What a recipe draws above
 * `sunFrom` is its sun, which stands still.
 */
export function cloudSpots(recipe, look) {
  const rnd = look.random(19);
  const all = [[-look.flip * 3.4, 7.2, 0.85], [look.flip * 2.4, 9.6, 1.1], [look.flip * 6.5, 5, 0.7]]
    .map(([x, y, size]) => [x + between(rnd, -1, 1), y + between(rnd, -0.7, 0.7), size * between(rnd, 0.75, 1.15)]);
  const stands = ([, y]) => y > (recipe.sunFrom ?? Infinity);
  return { still: all.filter(stands), sailing: all.filter((spot) => !stands(spot)) };
}

/**
 * The clouds of one level as one drawing: the same cloud a few times.
 * @param {any} recipe @param {import('./dress.js').Look} look
 */
export function driftingClouds(recipe, look, detail) {
  const clouds = cloudSpots(recipe, look).sailing;
  const geometry = glue(recipe.cloud([0.001, 0, 0], 1, detail));
  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), clouds.length);
  // It belongs to the sky.
  mesh.name = 'sky';
  // They move about after it is measured.
  mesh.frustumCulled = false;
  const matrix = new Matrix4();
  const place = () => {
    clouds.forEach(([x, y, size], i) => mesh.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, y, FAR)));
    mesh.instanceMatrix.needsUpdate = true;
  };
  place();
  return {
    mesh,
    /** @param {number} dt seconds */
    update(dt) {
      clouds.forEach((cloud, i) => {
        cloud[0] += SPEEDS[i] * dt;
        if (cloud[0] > EDGE) cloud[0] -= 2 * EDGE;
      });
      place();
    },
  };
}
