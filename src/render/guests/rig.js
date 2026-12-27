/**
 * @file How a guest of Pip's hill is made: one creature of the engine
 * (`pips-engine/creatures/rig.js`), whose mesh is named `guest`, with a way of
 * its own of going over, for animals that live in the ground.
 *
 * A guest stands with the ground at y = 0 and faces +z, with its home beside it
 * or behind it. A tap that finds it elsewhere goes over from how it stood:
 * straight out of its hole first, then round (the way it began, so that it never
 * flips) and over to where the tap wants it.
 *
 * A kind of guest is:
 * - `long`, `sounds`: what it does at a tap.
 * - `arrive`: `{ long, from, sounds }`, how it comes and takes its home. `from`
 *   is where it is at first, away from where it lives.
 * - `build(detail, preset)`: a few functions that each make some of the parts,
 *   so that no picture has to make them all. A part is
 *   `{ name, in?, pivot, shapes?, details?, blend? }`. Shapes and pivots are in
 *   the guest's own coordinates. `in` is the part it sits on, listed before it.
 *   `shapes` get the ink line, `details` do not. `blend: [other, from, to]`:
 *   between these heights the vertices go over to the bone `other`, so that a
 *   neck bends. The animal hangs from a part named `root`; its home does not.
 * - `moves(rig)`: gives `(bone, moment)`, which places the bones, at rest each
 *   time, from the moment alone. `moment.what` is 'live', 'act' or 'arrive'.
 * What the tests hold it to: `earth` (its home, see burrow.js), `water` (where
 * it may be under the ground), `clear` (what of it stays out of what), `feet`
 * (the bones that may not slide) and `living` (who else is alive there, not
 * under `root`: young ones in a hole).
 */

import { Quaternion, Vector3 } from 'three';
import { ease } from 'pips-engine/creatures/motion.js';
import { BLEND_S, createRigged as create, shaping } from 'pips-engine/creatures/rig.js';

/** @typedef {import('../../contracts.js').Guest} Guest */
/** @typedef {import('pips-engine/creatures/rig.js').Part} Part */
/** @typedef {import('pips-engine/creatures/rig.js').Moment} Moment */
/** @typedef {import('pips-engine/creatures/rig.js').Move} Move */
/** @typedef {import('pips-engine/creatures/rig.js').Shape} Shape */
/** @typedef {import('pips-engine/creatures/rig.js').Kind & {
 *   earth?: import('./burrow.js').Earth[],
 *   water?: { x: number, z: number, rx: number, rz: number }[],
 *   clear?: { parts: string[], of: string, c: number[], r: number[], slack?: number }[],
 *   feet?: string[], living?: string[] }} Kind */

export { BLEND_S, shaping };

/** Ground a second at which it hops back, when a tap finds it somewhere else. */
const HOP_SPEED = 2.2;
/** How far before the face of its home somebody can turn and go where it likes. */
const CLEAR = 0.5;

/**
 * How far out somebody has to back, as a z, who is in or right before the hole
 * of a home; null when there is no hole about. Going straight to its place from
 * there, it would cut through the earth beside the door.
 * @param {Kind} kind @param {Vector3} at
 */
function doorway(kind, at) {
  for (const { hole, front, at: home = { x: 0, z: 0 } } of kind.earth ?? []) {
    if (Math.abs(at.x - home.x - hole.x) < hole.wide && at.z - home.z < front + CLEAR) return home.z + front + CLEAR;
  }
  return null;
}

/**
 * Its going over: back to its place from wherever a tap or its day left it.
 * @type {import('pips-engine/creatures/rig.js').GoOver}
 */
function homeward({ kind, bones, from }) {
  const root = bones.findIndex((b) => b.name === 'root');
  let over = BLEND_S;
  /** Seconds of backing out of its hole before that, and where that ends. */
  let out = 0;
  let outTo = 0;
  /** For each bone, the turn from what it does now back to how it stood, and which way round. */
  const round = bones.map(() => new Vector3());
  const back = new Quaternion();
  const axis = new Vector3();

  /**
   * That turn, as an axis times an angle. It is the shorter way when the going
   * over begins, and stays the same way round while the new pose moves on:
   * chosen afresh each picture, a guest would flip when the two pass opposite.
   */
  function wayBack(i, to, begins) {
    back.copy(to).invert().premultiply(from[i].turn);
    const sin = Math.hypot(back.x, back.y, back.z);
    if (sin < 1e-9) return round[i].set(0, 0, 0);
    const side = back.w < 0 ? -1 : 1;
    const angle = 2 * Math.atan2(sin, side * back.w);
    axis.set(back.x, back.y, back.z).multiplyScalar(side / sin);
    // The same turn the other way round is the angle less a whole circle.
    const other = angle - Math.PI * 2;
    const before = round[i];
    const nearer = !begins && Math.abs(before.dot(axis) - other) < Math.abs(before.dot(axis) - angle);
    return round[i].copy(axis).multiplyScalar(nearer ? other : angle);
  }

  return (t, since, first) => {
    const home = bones[root];
    if (first) {
      const door = doorway(kind, from[root].at);
      outTo = door === null ? from[root].at.z : Math.max(door, home.position.z, from[root].at.z);
      out = outTo > from[root].at.z + 0.01 ? Math.max(BLEND_S, (outTo - from[root].at.z) / HOP_SPEED * 1.5) : 0;
      const start = axis.copy(from[root].at).setZ(outTo);
      // Somebody who is far off, or faces another way, takes longer.
      over = Math.max(BLEND_S, start.distanceTo(home.position) / HOP_SPEED * 1.5, from[root].turn.angleTo(home.quaternion) * 0.3);
    }
    const k = ease(0, 1, (t - since - out) / over);
    if (t < since || k >= 1) return false;
    // First straight back out, as it stands, and only then round and over there.
    const backed = out ? ease(0, 1, (t - since) / out) : 0;
    const goes = from[root].at.z + (outTo - from[root].at.z) * backed;
    const far = Math.hypot(home.position.x - from[root].at.x, home.position.y - from[root].at.y, home.position.z - outTo);
    bones.forEach((b, i) => {
      b.position.lerpVectors(from[i].at, b.position, k);
      if (i === root) b.position.z += (goes - from[i].at.z) * (1 - k);
      const turn = wayBack(i, b.quaternion, first);
      const angle = turn.length();
      if (angle > 1e-9) b.quaternion.premultiply(back.setFromAxisAngle(axis.copy(turn).divideScalar(angle), angle * (1 - k)));
      b.scale.lerpVectors(from[i].size, b.scale, k);
    });
    // It hops over there; it does not slide.
    home.position.y += Math.min(0.14, far * 0.4) * Math.sin(Math.PI * k);
    return true;
  };
}

/**
 * @param {Kind} kind @param {Shape} shape
 * @returns {Guest}
 */
export const createRigged = (kind, shape) => /** @type {any} */ (create(kind, shape, { name: 'guest', goOver: homeward }));
