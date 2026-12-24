/**
 * @file Thin layers seen from the front only, for what an idea paints on a card
 * or a board: the back and the sides of a plate are never seen there, and they
 * are three quarters of its triangles.
 */

import { BufferAttribute, BufferGeometry } from 'three';

/** @param {any} geometry with `position`, `normal` and `color` @returns {any} what of it faces +z */
export function flat(geometry) {
  const source = geometry.index ? geometry.toNonIndexed() : geometry;
  const { normal } = source.attributes;
  const keep = [];
  for (let i = 0; i < normal.count; i += 3) if (normal.getZ(i) > 0.9) keep.push(i, i + 1, i + 2);
  const out = new BufferGeometry();
  for (const [name, { array, itemSize }] of Object.entries(source.attributes)) {
    const values = new /** @type {Float32ArrayConstructor} */ (array.constructor)(keep.length * itemSize);
    keep.forEach((from, to) => values.set(array.subarray(from * itemSize, (from + 1) * itemSize), to * itemSize));
    out.setAttribute(name, new BufferAttribute(values, itemSize));
  }
  geometry.dispose();
  return out;
}
