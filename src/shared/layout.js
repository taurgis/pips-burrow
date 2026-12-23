/**
 * @file Where everything of a level is, so that the place, the travels, the board
 * and the gap test agree (docs/architecture.md section 2). Pure facts, in world
 * units: x to the right, y up, z towards the viewer. A first version from package
 * A0 for plain tunnels: MV makes it for tunnels of every size and shape.
 */

/** @typedef {import('../contracts.js').Point} Point */
/** @typedef {import('../contracts.js').Block} Block */

/** Columns are this far apart, tunnels this far above each other. */
export const COLUMN = 1.04;
export const TUNNEL = 1.46;
/** The height of the grass, and how far in front of the tunnels everybody on it stands. */
const LAWN = -1.42;
const GRASS_Z = 1.2;
/** The floor of the lowest tunnel. */
const LOWEST = 0.24;
/** A ledge sticks out this far beyond the last place; the mushrooms stand this far outside the widest tunnel. */
const LEDGE = 0.62;
const MUSHROOM = 0.8;

/** @param {import('../contracts.js').Hill} hill @returns {import('../contracts.js').Layout} */
export function layoutOf(hill) {
  const rows = hill.level.rows.length;
  const width = hill.level.rows[0].length;
  const floor = (row) => LOWEST + (rows - 1 - row) * TUNNEL;
  const across = (column) => (column - (width - 1) / 2) * COLUMN;
  const half = (width * COLUMN) / 2;

  const spots = hill.at.map(([row, column]) => /** @type {Point} */ ([across(column), floor(row), 0]));
  /** The mouth of a row on one side: beyond its last place. */
  const ledge = (row, side) => {
    const xs = hill.rows[row].map((spot) => spots[spot][0]);
    const x = side ? Math.max(...xs) + COLUMN / 2 + LEDGE : Math.min(...xs) - COLUMN / 2 - LEDGE;
    return /** @type {Point} */ ([x, floor(row), 0]);
  };
  const mouths = hill.ways.map((way) => {
    if (way.kind === 'shaft') {
      const x = across(way.column);
      return /** @type {[Point, Point]} */ ([[x, floor(0) + TUNNEL - 0.4, 0], [x, LAWN, GRASS_Z * 0.5]]);
    }
    if (way.kind === 'bend') {
      // Both mouths are on the same side, the other one from the first bend.
      const side = hill.level.bends[way.rows[0]] === 'right' ? 0 : 1;
      return /** @type {[Point, Point]} */ ([ledge(way.rows[0], side), ledge(way.rows[1], side)]);
    }
    return /** @type {[Point, Point]} */ ([ledge(way.rows[0], 0), ledge(way.rows[0], 1)]);
  });
  const standing = (hill.level.out ?? 'p').length;
  const outside = Array.from({ length: standing }, (_, i) => /** @type {Point} */ (
    [(i - (standing - 1) / 2) * 1.2, LAWN, GRASS_Z]));
  const solids = hill.rows.map((row, r) => /** @type {Block} */ ([
    [ledge(r, 0)[0] - 0.4, floor(r) - 0.38, -0.55], [ledge(r, 1)[0] + 0.4, floor(r) - 0.03, 0.46]]));
  return {
    hill,
    spots,
    mouths,
    outside,
    springs: [[-half - MUSHROOM, LAWN, GRASS_Z], [half + MUSHROOM, LAWN, GRASS_Z]],
    solids,
    size: [half + LEDGE, rows * TUNNEL + 0.1 - LAWN],
    lawn: LAWN,
  };
}
