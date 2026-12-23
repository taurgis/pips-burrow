/**
 * @file What every place with animals and plants of its own shares: one drawing,
 * things that take turns one at a time, rest in calm motion, and a finger that
 * is answered. The garden (`patch-life.js`) and the roots (`roots-life.js`) use
 * it; `living.js` is the meadow's.
 */

import { DoubleSide, Mesh, MeshBasicMaterial } from 'three';
import { between } from './shapes.js';

/**
 * Where two things stand at the foot of the hill, one on each side of the
 * middle, where Pip waits, and short of the mushrooms. The sides change from
 * level to level. Each reaches towards the middle by its room: neither it nor
 * that room is in the way of a shaft's gate.
 * @param {{ layout: import('../../contracts.js').Layout, look: import('./dress.js').Look }} info
 * @returns {{ first: number, second: number, side: 1|-1 }} x of each, and the side of the first
 */
export function footSpots({ layout, look }, firstRoom, secondRoom) {
  const side = /** @type {1|-1} */ (-look.flip);
  const columns = layout.hill.ways.flatMap((way, i) => (way.kind === 'shaft' ? [layout.mouths[i][0][0]] : []));
  // A mushroom stands in front of what is nearer to it than this.
  const out = Math.min(layout.springs[1][0] - 0.72, 1.6);
  const stand = (way, room) => {
    const tries = [out, out - 0.25, out - 0.5, out + 0.3].map((d) => way * d);
    return tries.find((x) => columns.every((c) => c < Math.min(x, x - way * room) - 0.45 || c > Math.max(x, x - way * room) + 0.45))
      ?? tries[0];
  };
  return { first: stand(side, firstRoom), second: stand(-side, secondRoom), side };
}

/**
 * @param {object} of
 * @param {ReturnType<typeof import('./shapes.js').sheet>} of.marks every piece, already added
 * @param {() => number} of.rnd
 * @param {(array: Float32Array) => void} of.paint writes every corner
 * @param {(dt: number) => boolean} of.step moves on, and says whether the picture changed
 * @param {() => boolean} of.rest ends every movement where it was going
 * @param {(() => void)[]} of.turns what happens by itself, one after another
 * @param {() => boolean} of.busy whether something that took a turn still moves
 * @param {(plane: (z: number) => [number, number], calm: boolean) => boolean} of.tap
 */
export function createLife({ marks, rnd, paint, step, rest, turns, busy, tap }) {
  const geometry = marks.build();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'living';
  const array = /** @type {Float32Array} */ (geometry.attributes.position.array);
  let wait = 2;
  let turn = 0;
  let still = false;

  const draw = () => {
    paint(array);
    geometry.attributes.position.needsUpdate = true;
  };
  draw();
  geometry.computeBoundingSphere();
  // What moves goes a little further than where it was first.
  geometry.boundingSphere.radius += 2;

  return {
    mesh,
    /** @param {number} dt seconds @param {boolean} [calm] */
    update(dt, calm = false) {
      still = calm;
      if (calm) {
        if (rest()) draw();
        return;
      }
      let moved = step(dt);
      if (!busy()) {
        wait -= dt;
        if (wait <= 0) {
          wait = between(rnd, 3, 6);
          turns[turn % turns.length]();
          turn += 1;
          moved = true;
        }
      }
      if (moved) draw();
    },
    /** @param {(z: number) => [number, number]} plane */
    tap(plane) {
      const answered = tap(plane, still);
      // In calm motion nothing moves by itself: what a finger did is there at once.
      if (answered && still) draw();
      return answered;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
