/**
 * @file A flat polygon that faces the viewer, for what the ideas draw against a
 * wall or on a board: seen from the front, so its sides would cost triangles
 * that nobody sees.
 */

import { Shape, ShapeGeometry, Vector2 } from 'three';
import { paint } from '../engine/geo.js';

/**
 * @param {[number, number][]} points the outline, in x and y
 * @param {number} z the plane it lies in @param {string} colour
 */
export function flatShape(points, z, colour) {
  const geometry = new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))), 1);
  geometry.deleteAttribute('uv');
  geometry.translate(0, 0, z);
  return paint(geometry, colour);
}

/** A flat rectangle from one corner to the other. */
export const flatRect = (x0, y0, x1, y1, z, colour) => flatShape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, colour);
