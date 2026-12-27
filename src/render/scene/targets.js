/**
 * @file What is under a finger: a half of a tunnel, an end of a shaft, or somebody
 * outside, and where each of them is (contracts.js, `Target`). A finger never has
 * to aim: a half is the whole height of its tunnel, and of the floor under it.
 */

import { SLAB, TUNNEL } from '../../shared/layout.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Target} Target */
/** @typedef {import('../../contracts.js').Point} Point */

/** A finger aims at the middle of a figure, not at its feet. */
export const AIM = 0.4;
/** The arrows stand this far in front of their mouths. */
const FORWARD = 0.3;

/** The half of the way a finger means; a closed end counts for the other one. */
function open(layout, way, side) {
  const ok = layout.hill.ways[way].open[side];
  return { way, side: /** @type {0|1} */ (ok ? side : 1 - side) };
}

/** @param {Layout} layout @param {number} row the rows of a way share the height of its mouths */
function wayOfRow(layout, row) {
  return layout.hill.ways.findIndex((way) => way.kind !== 'shaft' && row >= way.rows[0] && row <= way.rows[1]);
}

/** The arrow of a shaft nearest to the finger. The one on top of the hill reaches twice as far up:
 *  under it the top tunnel begins, and above it is only sky.
 *  @param {Layout} layout @param {(z: number) => [number, number]} plane @param {number} reach */
function shaftNear(layout, plane, reach) {
  let found = null;
  layout.hill.ways.forEach(({ kind }, way) => {
    if (kind !== 'shaft') return;
    for (const side of /** @type {const} */ ([0, 1])) {
      const [ax, ay, az] = arrowAt(layout, { way, side });
      const [x, y] = plane(az);
      // Side 0 is the top one.
      const off = !side && y > ay ? Math.max(0, y - ay - reach) : y - ay;
      const far = Math.hypot(x - ax, off);
      if (far < reach && (!found || far < found.far)) found = { way, side, far };
    }
  });
  return /** @type {{ way: number, side: 0|1, far: number }|null} */ (found);
}

/**
 * @param {Layout} layout
 * @param {(z: number) => [number, number]} plane where the finger is, in the plane at depth z
 * @param {{ outside: number, pip: number|null, reach?: number }} who how many stand outside, Pip's place
 *   among them, and half of the smallest thing a finger is asked to hit, in units of the hill
 * @returns {Target|null}
 */
export function targetAt(layout, plane, { outside, pip, reach = 0 }) {
  // A finger on the arrow at the foot of a shaft means the shaft, also when somebody stands right before it:
  // between two shafts in a narrow hill there is no other place to stand.
  const near = shaftNear(layout, plane, reach);
  const onArrow = shaftNear(layout, plane, 0.3);
  if (onArrow?.side === 1) return open(layout, onArrow.way, 1);
  const [fx, fy] = plane(layout.outside[0][2]);
  for (let place = 0; place < outside; place += 1) {
    const [x, y] = layout.outside[place];
    if (Math.abs(fx - x) < 0.55 && fy > y - 0.3 && fy < y + 1.15) {
      // The side of a figure that is nearer to the arrow is the shaft's, on a small screen.
      if (near?.side === 1 && near.far < Math.hypot(fx - x, fy - y - AIM)) return open(layout, near.way, 1);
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
  // Where the arrows are, so that an arrow and the row it stands for agree from every angle.
  const [ax, ay] = plane(FORWARD);
  const rows = layout.hill.rows.length;
  for (let row = 0; row < rows; row += 1) {
    const floor = layout.spots[layout.hill.rows[row][0]][1];
    // The floor that a row stands on is its own: a finger often comes down low, and on a lower
    // edge halfway through that floor it pushed the row below. The top row has the roof too.
    const top = row ? TUNNEL - SLAB : TUNNEL - 0.2;
    if (ay < floor - SLAB || ay >= floor + top) continue;
    const way = wayOfRow(layout, row);
    const { kind, rows: [first] } = layout.hill.ways[way];
    const ends = layout.hill.rows[row].map((spot) => layout.spots[spot][0]);
    const middle = (Math.min(...ends) + Math.max(...ends)) / 2;
    if (Math.abs(ax - middle) > (Math.max(...ends) - Math.min(...ends)) / 2 + 1.7) break;
    // A bend has its two mouths one above the other.
    if (kind === 'bend') return open(layout, way, row === first ? 0 : 1);
    return open(layout, way, ax < middle ? 0 : 1);
  }
  // Nothing else is here: the sky or the grass, a little beside a shaft's small arrow.
  return near ? open(layout, near.way, near.side) : null;
}

/**
 * The point of the world of a way in: where its arrow stands, at its mouth, so
 * that a marker or a hand there covers nobody's face.
 * @param {Layout} layout @param {{ way: number, side: 0|1 }} at @returns {Point}
 */
export function arrowAt(layout, { way, side }) {
  const [x, y, z] = layout.mouths[way][side];
  return [x, y + AIM, z + FORWARD];
}

/**
 * The point of the world of a way in, or of somebody on the grass, or of Pip. Somebody is where they
 * are now.
 * @param {{ layout: Layout, out: readonly number[], pipId: number,
 *           poses: Map<number, import('../../contracts.js').Pose> }} now
 * @param {Target} what
 * @returns {Point}
 */
export function pointOf({ layout, out, poses, pipId }, what) {
  if ('way' in what) return arrowAt(layout, what);
  const pose = poses.get('who' in what ? out[what.who] : pipId);
  const [x, y, z] = pose ? [pose.x, pose.y, pose.z] : layout.outside[0];
  return [x, y + AIM, z];
}

/** The arrows of the ways in that are open, and which way each points. @param {Layout} layout */
export function arrowsOf(layout) {
  return layout.hill.ways.flatMap((way, index) => /** @type {const} */ ([0, 1])
    .filter((side) => way.open[side])
    .map((side) => {
      const at = arrowAt(layout, { way: index, side });
      const inward = at[0] < 0 ? /** @type {const} */ ('right') : /** @type {const} */ ('left');
      const down = side ? /** @type {const} */ ('up') : /** @type {const} */ ('down');
      return { way: index, side, at, points: way.kind === 'shaft' ? down : inward };
    }));
}

/**
 * Where somebody will come out of a way that a finger holds: the other mouth,
 * with an arrow that points out of it. Also a mouth where nobody may go in.
 * @param {Layout} layout @param {{ way: number, side: 0|1 }} held
 */
export function exitOf(layout, { way, side }) {
  const other = /** @type {0|1} */ (1 - side);
  const at = arrowAt(layout, { way, side: other });
  const along = at[0] < 0 ? /** @type {const} */ ('left') : /** @type {const} */ ('right');
  const up = other ? /** @type {const} */ ('down') : /** @type {const} */ ('up');
  return { way, side: other, at, points: layout.hill.ways[way].kind === 'shaft' ? up : along };
}
