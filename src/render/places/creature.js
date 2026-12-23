/**
 * @file Small drawn animals and plants that move: flat pieces of one sheet
 * (`shapes.js`) whose corners are written anew each picture. A piece is a
 * polygon that stays convex, or a line of segments with a width of its own at
 * every point. The snail, the woodlouse and the fern are made of these.
 */

import { rim } from './butterfly.js';
import { write } from './shapes.js';

export const INK = '#3b2a2f';

/** @typedef {[number, number]} Point */

const round = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)]);

/** The corners of an ellipse, `turn` radians from upright. @returns {Point[]} */
export function oval(cx, cy, rx, ry, n, turn = 0) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return round(n).map(([x, y]) => [cx + x * rx * c - y * ry * s, cy + x * rx * s + y * ry * c]);
}

/** A polygon of `n` corners with a dark line round it. */
export function outlined(marks, n, colour, edge = INK) {
  return { edge: marks.add(round(n), edge), fill: marks.add(round(n), colour) };
}

/** A polygon of `n` corners without a line. */
export const flat = (marks, n, colour) => marks.add(round(n), colour);

/** Writes the corners of a piece, at depth z. @param {Point[]} points */
export function put(array, piece, points, z) {
  piece.local.forEach((_, i) => array.set([points[i][0], points[i][1], z], (piece.start + i) * 3));
}

/** Writes a polygon with its line just behind it. */
export function putOutlined(array, shape, points, z) {
  put(array, shape.edge, rim(points), z - 0.0006);
  put(array, shape.fill, points, z);
}

/** A line of `segments` pieces. */
export function line(marks, segments, colour) {
  return Array.from({ length: segments }, () => marks.add([[0, 0], [1, 0], [1, 1], [0, 1]], colour));
}

/**
 * Writes a line through `points` (one more than it has segments), `widths` wide
 * at each of them.
 * @param {Point[]} points @param {number[]} widths
 */
export function putLine(array, pieces, points, widths, z) {
  pieces.forEach((piece, i) => {
    const [a, b] = [points[i], points[i + 1]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    // A little longer than the segment, so that no gap shows at a bend.
    const [dx, dy] = [((b[0] - a[0]) / length) * widths[i] * 0.3, ((b[1] - a[1]) / length) * widths[i] * 0.3];
    put(array, piece, [
      [a[0] - dx + (nx * widths[i]) / 2, a[1] - dy + (ny * widths[i]) / 2],
      [b[0] + dx + (nx * widths[i + 1]) / 2, b[1] + dy + (ny * widths[i + 1]) / 2],
      [b[0] + dx - (nx * widths[i + 1]) / 2, b[1] + dy - (ny * widths[i + 1]) / 2],
      [a[0] - dx - (nx * widths[i]) / 2, a[1] - dy - (ny * widths[i]) / 2],
    ], z);
  });
}

export { write };

/** Smooth from 0 to 1. */
export const ease = (k) => {
  const t = Math.max(0, Math.min(1, k));
  return t * t * (3 - 2 * t);
};

/** Moves a value towards a goal by at most `step`. */
export const toward = (value, goal, step) => (goal > value ? Math.min(goal, value + step) : Math.max(goal, value - step));
