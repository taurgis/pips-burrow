/**
 * @file What the tests of the figures share: draw one animal in a pose, and
 * read back where every vertex is, in the animal's own frame.
 */

import { Vector3 } from 'three';
import { createDrawing } from '../../../src/render/figures/drawing.js';
import { gaitOf } from '../../../src/render/travel/gaits/index.js';

/** @typedef {import('../../../src/contracts.js').Animal} Animal */
/** @typedef {import('../../../src/contracts.js').How} How */
/** @typedef {import('../../../src/contracts.js').Pose} Pose */

export const HOWS = /** @type {const} */ (['stand', 'go', 'gather', 'leap', 'peek', 'curl', 'ball', 'turn', 'climb', 'nest', 'cheer']);

/** One animal on its own, `little` for the little one of its family. `read` gives its vertices:
 *  `[x, y, z, joint]`, with the feet of its pose at 0. */
export function alone(/** @type {Animal} */ animal, preset = /** @type {const} */ ('high'), little = false) {
  const drawing = createDrawing([{ animal, little }], { preset });
  const meshes = /** @type {import('three').SkinnedMesh[]} */ (drawing.object.children.filter((child) => 'isSkinnedMesh' in child));
  const at = new Vector3();
  return {
    drawing,
    meshes,
    /** @param {Pose} pose */
    read(pose) {
      drawing.object.updateMatrixWorld(true);
      /** @type {[number, number, number, string][]} */
      const all = [];
      const mesh = meshes[0];
      const joints = mesh.geometry.getAttribute('skinIndex');
      const cos = Math.cos(pose.turn);
      const sin = Math.sin(pose.turn);
      for (let i = 0; i < joints.count; i += 1) {
        mesh.getVertexPosition(i, at);
        const x = at.x - pose.x;
        const z = at.z - pose.z;
        all.push([x * cos - z * sin, at.y - pose.y, x * sin + z * cos, mesh.skeleton.bones[joints.getX(i)].name]);
      }
      return all;
    },
  };
}

/**
 * Many moments of one way of holding itself, `calm` or not.
 * @param {Animal} animal @param {How} how
 * @yields {Pose}
 */
export function* posesOf(animal, how, calm = false, fine = 1) {
  const { stride } = gaitOf(animal);
  const ks = how === 'stand' || how === 'ball' ? [1] : Array.from({ length: 10 * fine + 1 }, (_, i) => i / (10 * fine));
  const fars = how === 'go' || how === 'ball' || how === 'climb' || how === 'turn'
    ? Array.from({ length: 8 * fine }, (_, i) => (i / (8 * fine)) * stride * (how === 'ball' ? 6 : 1))
    : [0];
  const twists = how === 'leap' && !calm ? [-1, 0, 1] : [0];
  // Standing and peeking, the head also turns to whoever it looks at.
  const looks = how === 'stand' || how === 'peek' ? [null, -1.1, -0.55, 0.55, 1.1] : [null];
  for (const k of ks) {
    for (const far of fars) {
      for (const twist of twists) {
        for (const yaw of looks) {
          const look = yaw === null ? undefined : /** @type {[number, number, number]} */ ([Math.sin(yaw), 0, Math.cos(yaw)]);
          yield /** @type {Pose} */ ({ x: 0, y: 0, z: 0, turn: 0, how, k, far, twist, look });
        }
      }
    }
  }
}

/** How far outside every ball a place is; under 0 inside one. Who looks for the furthest of many says with
 *  `enough` how far that is so far: a place found no further out than that cannot be it, and the rest of the
 *  balls are not asked. */
export function outside(/** @type {import('../../../src/contracts.js').Balls} */ balls, x, y, z, enough = -Infinity) {
  let least = Infinity;
  for (let i = 0; i < balls.length && least > enough; i += 1) {
    const ball = balls[i];
    const dx = x - ball[0];
    const dy = y - ball[1];
    const dz = z - ball[2];
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz) - ball[3];
    if (far < least) least = far;
  }
  return least;
}
