/**
 * @file The shapes of the guests that `engine/geo.js` has none of, and what
 * most of them are made with: banded bodies, eyes and limbs.
 */

import { BufferAttribute, BufferGeometry, Quaternion, Vector3 } from 'three';
import { blob, paint, soft, tube } from '../engine/geo.js';

/**
 * An ellipsoid from front (+z) to back with crisp bands across it.
 * `bands` are `[upto, colour]`, `upto` the share of the way from the front.
 * @param {{ c: number[], r: number[], sides: number, rows: number, bands: [number, string][] }} spec
 */
export function banded({ c, r, sides, rows, bands }) {
  const geometries = [];
  let from = 0;
  for (const [upto, colour] of bands) {
    const steps = Math.max(1, Math.round((upto - from) * rows));
    const positions = [];
    const normals = [];
    const index = [];
    for (let j = 0; j <= steps; j += 1) {
      const z = 1 - 2 * (from + ((upto - from) * j) / steps);
      const round = Math.sqrt(Math.max(0, 1 - z * z));
      for (let i = 0; i <= sides; i += 1) {
        const a = (i / sides) * Math.PI * 2;
        const [x, y] = [Math.cos(a) * round, Math.sin(a) * round];
        positions.push(c[0] + x * r[0], c[1] + y * r[1], c[2] + z * r[2]);
        const n = new Vector3(x / r[0], y / r[1], z / r[2]).normalize();
        normals.push(n.x, n.y, n.z);
      }
    }
    for (let j = 0; j < steps; j += 1) {
      for (let i = 0; i < sides; i += 1) {
        const a = j * (sides + 1) + i;
        const b = a + sides + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
    geometry.setIndex(index);
    geometries.push(paint(geometry, soft(colour)));
    from = upto;
  }
  return geometries;
}

const FORWARD = new Vector3(0, 0, 1);

/**
 * A friendly eye that looks along `look`: white with a dark middle, or all dark,
 * with a spot of light. Goes into `details`.
 * @param {{ at: number[], r: number, look?: number[], white?: string | null, dark?: string }} eye
 */
export function eye({ at, r, look = [0, 0, 1], white = '#fdfdf7', dark = '#1d2226' }, detail) {
  const dir = new Vector3(...look).normalize();
  const turn = new Quaternion().setFromUnitVectors(FORWARD, dir);
  const side = new Vector3(-0.35, 0.42, 0).applyQuaternion(turn);
  const put = (forward, aside = 0) => at.map((v, i) => v + dir.getComponent(i) * forward * r + side.getComponent(i) * aside * r);
  const flat = (c, size, colour) => {
    const geometry = blob({ c: [0, 0, 0], r: [size, size, size * 0.55], seg: detail.small }, colour);
    geometry.applyQuaternion(turn);
    return geometry.translate(...c);
  };
  return [
    ...(white ? [flat(at, r, white), flat(put(0.42), r * 0.66, dark)] : [flat(at, r, dark)]),
    flat(put(white ? 0.75 : 0.5, 0.75), r * 0.24, '#ffffff'),
  ];
}

/**
 * A thin limb through points, thick at its start and thinner at its end.
 * @param {number[][]} path @param {number} thick @param {string} colour
 */
export function limb(path, thick, colour, detail, end = 0.6) {
  return tube({
    path, steps: Math.max(2, path.length * (detail.level > 1 ? 2 : 1) - 1), sides: detail.level ? 5 : 3,
    radius: (t) => thick * (1 - (1 - end) * t), color: (t, theta, out) => out.set(colour),
  });
}
