/**
 * @file What the start screen adds to a place: tufts of grass on the lawn round the hill, in the colour of
 * the very ground they stand on, and a few specks of dust in the light. Nothing grows on the worn path or
 * in the water. An old tablet and Battery saver have none; in calm motion the dust hangs still.
 */

import { BufferAttribute, BufferGeometry, Color, Group, Mesh } from 'three';
import { createMotes } from 'pips-engine/look/motes.js';
import { plainMaterial } from '../engine/materials.js';
import { between, random } from '../places/shapes.js';
import { lawnColour } from '../places/yard.js';

/** How many spots are tried for a tuft; where it may not grow, or the lawn is bare, none stands. */
const SPOTS = Object.freeze({ high: 5600, balanced: 3700, saver: 0 });
/** Where tufts may stand: [left, right] and [back, front]. */
const FIELD = Object.freeze({ x: [-7, 11], z: [1.05, 7] });
/** Half the width of a blade as a part of its height. */
const WIDE = 0.11;

/** Grass grows in clumps. */
const bare = (x, z) => Math.sin(x * 1.9 + z * 0.7) + Math.sin(x * 0.8 - z * 1.7 + 2) + 0.5 * Math.sin(x * 4.1 + z * 3.3) < 0.1;
/** The strip where everybody walks (yard.js) is earth. */
const path = (x, z) => Math.abs(z - 1.25) < 0.55 && Math.abs(x) < 5.5;
const wet = (water, x, z) => Boolean(water?.(x).some((band) => z > Math.min(...band) - 0.3 && z < Math.max(...band) + 0.3));

/**
 * @param {import('../../contracts.js').Place} place
 * @param {number} lawn the height of the grass
 * @param {number} spots
 */
export function grassGeometry(place, lawn, spots) {
  const next = random(3);
  const position = [];
  const colour = [];
  const light = new Color(place.yard.blade.light);
  const root = new Color();
  const tip = new Color();
  for (let i = 0; i < spots; i++) {
    const x = between(next, ...FIELD.x);
    const z = between(next, ...FIELD.z);
    const warm = next();
    if (bare(x, z) || path(x, z) || wet(place.yard.water, x, z)) continue;
    lawnColour(place.lawn, x, z, root);
    tip.copy(root).lerp(light, 0.55 + warm * 0.45);
    // A little shade at the foot, so that a tuft stands out from the ground it grows on.
    root.multiplyScalar(0.84);
    for (let k = -1; k <= 1; k++) {
      const high = between(next, 0.05, 0.13) * (k ? 0.75 : 1);
      const wide = high * WIDE;
      const lean = k * high * 0.45 + (next() - 0.5) * high * 0.4;
      const at = x + k * wide * 1.3;
      position.push(at - wide, lawn, z, at + wide, lawn, z, at + lean, lawn + high, z);
      colour.push(root.r, root.g, root.b, root.r, root.g, root.b, tip.r, tip.g, tip.b);
    }
  }
  const count = position.length / 3;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  // Lit as the lawn is, so that a blade's foot has the colour of the ground.
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(Array.from({ length: count }, () => [0, 1, 0]).flat()), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(count), 1));
  return geometry;
}

/**
 * @param {import('../../contracts.js').Place} place
 * @param {number} lawn
 * @param {import('../../contracts.js').QualityPreset} preset how much grass grows
 */
export function createDressing(place, lawn, preset) {
  const object = new Group();
  object.name = 'dressing';
  const grass = new Mesh(grassGeometry(place, lawn, SPOTS[preset]), plainMaterial);
  grass.name = 'grass';
  const motes = createMotes({
    count: 46, size: 0.03, colour: `#${new Color(place.light.sun).getHexString()}`, alpha: 0.85, add: true,
    box: [[-4, 9], [lawn + 0.25, lawn + 3.6], [0.4, 3.2]], drift: 0.8, order: 20,
  });
  object.add(grass, motes.mesh);
  return {
    object,
    /** @param {number} time seconds @param {boolean} calm */
    update: (time, calm) => motes.update(time, { calm }),
    dispose() {
      object.removeFromParent();
      grass.geometry.dispose();
      motes.dispose();
    },
  };
}
