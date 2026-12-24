/**
 * @file The pieces that the animals are built from, on top of `engine/geo.js`:
 * eyes, a spine, a leg. Every piece names the joint it moves with.
 */

import {
  BufferAttribute, ConeGeometry, Quaternion, Vector3,
} from 'three';
import { blob, paint, soft } from '../engine/geo.js';

/** @typedef {[number, number, number]} Triple */
/** A piece of an animal: a shape, the joint it moves with, and whether it gets an ink line.
 *  @typedef {{ joint: string, shape: any, line: boolean }} Part */

export const INK = '#26353f';

/** @returns {Part} */
export const part = (joint, shape, line = true) => ({ joint, shape, line });

/**
 * A blob painted softly, darker below. `masks` paint patches on it, such as a
 * pale belly: `{ color, w(x, y, z) }` blends where `w` says so.
 */
export function soft3(c, r, seg, colour, masks, rot = null) {
  return blob({ c, r, seg, rot }, masks ? { ...soft(colour), masks } : soft(colour));
}

/** A flat colour that the light still shapes. */
export const flat = (c, r, seg, colour, rot = null) => blob({ c, r, seg, rot }, colour);

/**
 * Two dark eyes with a glint. `at` is the right one, mirrored for the left. They
 * blink together, on the joint `eyes`.
 * @param {Triple} at @param {Triple} r @param {number[]} seg @param {number[]|null} glint
 * @returns {Part[]}
 */
export function eyes([x, y, z], r, seg, glint) {
  return [-1, 1].flatMap((side) => {
    const list = [part('eyes', flat([x * side, y, z], r, seg, INK), false)];
    if (glint) {
      list.push(part('eyes', flat([x * side - r[0] * 0.3, y + r[1] * 0.38, z + r[2] * 0.85], [r[0] * 0.34, r[1] * 0.28, r[2] * 0.4], glint, '#ffffff'), false));
    }
    return list;
  });
}

const up = new Vector3(0, 1, 0);
const way = new Vector3();
const turned = new Quaternion();

/**
 * One spine: an open cone that starts inside the body at `at` and points along `dir`.
 * @param {Triple} at @param {Triple} dir unit length @param {number} long @param {number} wide
 */
export function spine(at, dir, long, wide, sides, colour) {
  const cone = new ConeGeometry(wide, long, sides, 1, true);
  cone.deleteAttribute('uv');
  cone.translate(0, long * 0.3, 0);
  cone.applyQuaternion(turned.setFromUnitVectors(up, way.set(...dir)));
  cone.translate(...at);
  return paint(cone, colour);
}

/** Points spread evenly over a ball, each as a unit vector: where spines grow. */
export function around(count, from = 1, to = -1) {
  /** @type {Triple[]} */
  const list = [];
  for (let i = 0; i < count; i += 1) {
    const y = from + ((to - from) * (i + 0.5)) / count;
    const a = i * 2.39996;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    list.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  return list;
}

/**
 * A leg, a soft blob from the hip down to the ankle, built straight down so that
 * the joint can turn and stretch it (quad.js). `taper`: that much thicker at the
 * hip and thinner at the ankle, so that a leg that is swung out reads as a leg.
 * @param {string} joint @param {Triple} hip @param {number} long @param {number} wide
 */
export function limb(joint, hip, long, wide, seg, colour, taper = 0) {
  const shape = soft3([hip[0], hip[1] - long * 0.5, hip[2]], [wide, long * 0.62, wide * 1.08], seg, colour);
  const at = shape.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const much = 1 + taper * Math.max(-1, Math.min(1, ((at.getY(i) - hip[1]) / long) * 2 + 1));
    at.setXYZ(i, hip[0] + (at.getX(i) - hip[0]) * much, at.getY(i), hip[2] + (at.getZ(i) - hip[2]) * much);
  }
  return part(joint, shape);
}

/** A copy of a shape whose vertices follow one joint. */
export function toJoint(shape, joint) {
  const count = shape.attributes.position.count;
  const index = new Uint16Array(count * 4);
  const weight = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    index[i * 4] = joint;
    weight[i * 4] = 1;
  }
  shape.setAttribute('skinIndex', new BufferAttribute(index, 4));
  shape.setAttribute('skinWeight', new BufferAttribute(weight, 4));
  return shape;
}
