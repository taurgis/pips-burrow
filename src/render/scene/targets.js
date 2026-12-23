/**
 * @file What is under a finger: a half of a tunnel, an end of a shaft, or somebody
 * outside, and where each of them is (contracts.js, `Target`). The stand-in of
 * package A0; B1 takes it over (docs/plan.md).
 */

import { TUNNEL } from '../../shared/layout.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Target} Target */
/** @typedef {import('../../contracts.js').Point} Point */

/** A finger aims at the middle of a figure, not at its feet. */
const AIM = 0.4;

/** The half of the way a finger means; a closed end counts for the other one. */
function open(layout, way, side) {
  const ok = layout.hill.ways[way].open[side];
  return { way, side: /** @type {0|1} */ (ok ? side : 1 - side) };
}

/** @param {Layout} layout @param {number} row the rows of a way share the height of its mouths */
function wayOfRow(layout, row) {
  return layout.hill.ways.findIndex((way) => way.kind !== 'shaft' && row >= way.rows[0] && row <= way.rows[1]);
}

/**
 * @param {Layout} layout
 * @param {(z: number) => [number, number]} plane where the finger is, in the plane at depth z
 * @param {{ outside: number, pip: number|null }} who how many stand outside, and Pip's place among them
 * @returns {Target|null}
 */
export function targetAt(layout, plane, { outside, pip }) {
  const [fx, fy] = plane(layout.outside[0][2]);
  for (let place = 0; place < outside; place += 1) {
    const [x, y] = layout.outside[place];
    if (Math.abs(fx - x) < 0.55 && fy > y - 0.3 && fy < y + 1.15) {
      return outside === 1 && pip === place ? { pip: true } : { who: /** @type {0|1} */ (place) };
    }
  }
  const [x, y] = plane(0);
  for (let way = 0; way < layout.hill.ways.length; way += 1) {
    if (layout.hill.ways[way].kind !== 'shaft') continue;
    for (const side of /** @type {const} */ ([0, 1])) {
      const [mx, my] = layout.mouths[way][side];
      if (Math.hypot(x - mx, y - my - AIM) < 0.5) return open(layout, way, side);
    }
  }
  const rows = layout.hill.rows.length;
  for (let row = 0; row < rows; row += 1) {
    const floor = layout.spots[layout.hill.rows[row][0]][1];
    if (y < floor - 0.2 || y >= floor - 0.2 + TUNNEL) continue;
    const way = wayOfRow(layout, row);
    const { kind, rows: [first] } = layout.hill.ways[way];
    const ends = layout.hill.rows[row].map((spot) => layout.spots[spot][0]);
    const middle = (Math.min(...ends) + Math.max(...ends)) / 2;
    if (Math.abs(x - middle) > (Math.max(...ends) - Math.min(...ends)) / 2 + 1.7) return null;
    // A bend has its two mouths one above the other.
    if (kind === 'bend') return open(layout, way, row === first ? 0 : 1);
    return open(layout, way, x < middle ? 0 : 1);
  }
  return null;
}

/** The point of the world a finger would tap for a way in. @param {Layout} layout
 *  @param {{ way: number, side: 0|1 }} at @returns {Point} */
export function wayPoint(layout, { way, side }) {
  const mouth = layout.mouths[way][side];
  const { kind, rows } = layout.hill.ways[way];
  if (kind === 'shaft') return [mouth[0], mouth[1] + AIM, mouth[2]];
  const row = kind === 'bend' && side ? rows[1] : rows[0];
  const xs = layout.hill.rows[row].map((spot) => layout.spots[spot][0]);
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
  return [(mouth[0] + middle) / 2, mouth[1] + AIM, 0];
}

/** Where the arrow of a way in stands, and which way it points. @param {Layout} layout */
export function arrowsOf(layout) {
  return layout.hill.ways.flatMap((way, index) => /** @type {const} */ ([0, 1])
    .filter((side) => way.open[side])
    .map((side) => {
      const [x, y, z] = layout.mouths[index][side];
      const inward = x < 0 ? /** @type {const} */ ('right') : /** @type {const} */ ('left');
      const down = side ? /** @type {const} */ ('up') : /** @type {const} */ ('down');
      return {
        way: index,
        side,
        at: /** @type {Point} */ ([x, y + AIM, z + 0.3]),
        points: way.kind === 'shaft' ? down : inward,
      };
    }));
}

export { AIM };
