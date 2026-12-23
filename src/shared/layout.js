/**
 * @file Where everything of a level is, so that the place, the travels, the board
 * and the gap test agree (docs/architecture.md section 2). Pure facts, in world
 * units: x to the right, y up, z towards the viewer. Ways other than
 * plain tunnels are still rough: the shaft and the bend come with package MW.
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
/** How far a floor runs on beyond the mouth, how thick it is, and from where to where in depth. */
const LIP = 0.4;
const SLAB = 0.38;
const FRONT_Z = 0.46;
const BACK_Z = -0.55;
/** The back wall of the tunnels, and the underside of the roof above the top one. */
const WALL_Z = -0.62;
const ROOF = 1.1;
/** A shaft needs this much of a floor: half of the hole. */
const HOLE = 0.48;

/** The cap of a mushroom: `top` above the grass, half as wide and as deep; a bounce presses it down by `press`. */
export const SPRING = Object.freeze({ top: 0.42, halfX: 0.4, halfZ: 0.34, press: 0.12 });

/** A block with a hole at each shaft column that goes through it.
 *  @param {Block} block @param {number[]} holes x of each @returns {Block[]} */
function holed([from, to], holes) {
  /** @type {Block[]} */
  const parts = [];
  let left = from[0];
  for (const x of [...holes].sort((a, b) => a - b)) {
    if (x - HOLE > left) parts.push([[left, from[1], from[2]], [x - HOLE, to[1], to[2]]]);
    left = Math.max(left, x + HOLE);
  }
  if (to[0] > left) parts.push([[left, from[1], from[2]], [to[0], to[1], to[2]]]);
  return parts;
}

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
  /** The shaft columns that go through a tunnel, as x. */
  const holes = (row) => (hill.level.shafts ?? []).filter((column) => hill.at.some(([r, c]) => r === row && c === column))
    .map(across);
  const floors = hill.rows.flatMap((_, r) => holed(
    [[ledge(r, 0)[0] - LIP, floor(r) - SLAB, BACK_Z], [ledge(r, 1)[0] + LIP, floor(r), FRONT_Z]], holes(r)));
  const roof = holed([[ledge(0, 0)[0] - LIP, floor(0) + ROOF, WALL_Z],
    [ledge(0, 1)[0] + LIP, floor(0) + ROOF + 0.3, FRONT_Z]], holes(0));
  const edge = half + MUSHROOM + 2;
  /** @type {Block} */
  const wall = [[-edge, LAWN, WALL_Z - 0.15], [edge, floor(0) + ROOF, WALL_Z]];
  /** @type {Block} */
  const grass = [[-edge, LAWN - 1, WALL_Z], [edge, LAWN, 4]];
  const solids = [...floors, ...roof, wall, grass];
  return {
    hill,
    spots,
    mouths,
    outside,
    springs: [[-half - MUSHROOM, LAWN, GRASS_Z], [half + MUSHROOM, LAWN, GRASS_Z]],
    floors,
    solids,
    size: [half + LEDGE, rows * TUNNEL + 0.1 - LAWN],
    lawn: LAWN,
  };
}
