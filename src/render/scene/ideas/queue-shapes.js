/**
 * @file The flat shapes of the queue's rope and of its picture: ovals and paw prints.
 */

import { plate } from '../../places/shapes.js';

/** @typedef {typeof import('../../engine/geo.js').DETAIL.high} Detail */

/**
 * The outline of an oval, anticlockwise.
 * @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {Detail} detail
 */
export function oval(cx, cy, rx, ry, detail) {
  const count = 6 + detail.level * 4;
  return Array.from({ length: count }, (_, i) => {
    const at = (i / count) * Math.PI * 2;
    return /** @type {[number, number]} */ ([cx + Math.cos(at) * rx, cy + Math.sin(at) * ry]);
  });
}

/**
 * A paw print that walks to the left: a pad and three toes before it.
 * @param {number} x its middle @param {number} y @param {number} size from toes to heel
 * @param {string} colour @param {number} z its front @param {Detail} detail
 */
export function paw(x, y, size, colour, z, detail) {
  const flat = (/** @type {[number, number][]} */ points) => plate(points, { z0: z - 0.006, z1: z, detail }, colour);
  return [
    flat(oval(x + size * 0.45, y, size * 0.42, size * 0.55, detail)),
    ...[[-0.3, 0.6], [-0.55, 0], [-0.3, -0.6]].map(([dx, dy]) => flat(oval(x + size * dx, y + size * dy, size * 0.25, size * 0.23, detail))),
  ];
}
