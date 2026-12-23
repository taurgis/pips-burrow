/**
 * @file What one animal does in a push, as a row of pieces in time: stand, turn,
 * walk, leap, climb, hold. Each piece takes over where the one before it ended.
 * Between two pieces and after the last, it stands, or stays in bed.
 */

import { ease } from './gaits/ease.js';

/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {import('../../contracts.js').How} How */
/** @typedef {{ from: number, to: number, at: (u: number) => Pose }} Piece */

/** A foot lifts and sets down again when it turns on the spot: this much ground for one radian. */
const ROUND_ON_SPOT = 0.2;
/** A turn is a little hop, and fastest while the paws are up, so that none slides over the floor. */
const TURN_HOP = 0.07;
/** A turn of a quarter takes this long, and no turn is shorter. */
export const TURN = 0.14;

/** Up to full quickly at the start, down quickly at the end. */
const going = (/** @type {number} */ u) => Math.min(1, Math.min(u, 1 - u) * 7);

/** A leap is thrown like a ball, and first out, then down: out to the front, or with `along` 'x' out to
 *  the side. The way up is the same line the other way round, so nobody touches a ledge. `hop`: how far
 *  it rises above the higher end.
 *  @param {Pose} from @param {Point} to @param {number} hop @param {number} u 0 to 1
 *  @param {'x'|'z'} [along] */
function thrown(from, to, hop, u, along = 'z') {
  const up = to[1] > from.y;
  const [ax, ay, az] = up ? to : [from.x, from.y, from.z];
  const [bx, by, bz] = up ? [from.x, from.y, from.z] : to;
  const q = up ? 1 - u : u;
  const top = 1 / (1 + Math.sqrt((ay - by + hop) / hop));
  const out = Math.sin(Math.min(1, q / (top * 1.9)) * Math.PI / 2);
  return {
    x: ax + (bx - ax) * (along === 'x' ? out : q),
    y: ay + hop * (1 - ((q - top) / top) ** 2),
    z: az + (bz - az) * (along === 'x' ? q : out),
  };
}

/** The shorter way round from one heading to another. */
const difference = (/** @type {number} */ a, /** @type {number} */ b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** How long a turn from one heading to another takes. */
export const turnSeconds = (/** @type {number} */ a, /** @type {number} */ b) => (
  TURN * Math.max(1, Math.abs(difference(a, b)) / (Math.PI / 2)));

/** @param {Pose} start */
export function createTrack(start) {
  /** @type {Piece[]} */
  const pieces = [];
  /** @type {Pose} */
  let now = { far: 0, ...start };
  let time = 0;

  /** @param {number} seconds @param {(u: number) => Pose} at */
  function add(seconds, at) {
    pieces.push({ from: time, to: time + seconds, at });
    time += seconds;
    now = at(1);
  }

  const track = {
    get time() { return time; },
    get now() { return now; },
    /** Nothing happens until then. */
    until(/** @type {number} */ t) { time = Math.max(time, t); },
    /** In one pose on one spot. `more` of u is laid over it.
     *  @param {number} seconds @param {How} how @param {(u: number) => number} [k]
     *  @param {(u: number) => Partial<Pose>} [more] */
    hold(seconds, how, k = () => 0, more = () => ({})) {
      const base = now;
      add(seconds, (u) => ({ ...base, how, k: k(u), ...more(u) }));
    },
    /** Turn on the spot to a heading (0 looks at the viewer, a quarter is right). */
    turn(/** @type {number} */ heading, seconds = turnSeconds(now.turn, heading)) {
      const base = now;
      const change = difference(base.turn, heading);
      if (Math.abs(change) < 0.01) return;
      const hop = TURN_HOP * Math.min(1, Math.abs(change) / (Math.PI / 2));
      add(seconds, (u) => ({ ...base, how: 'go', k: going(u), turn: base.turn + change * ease(u), y: base.y + hop * Math.sin(Math.PI * u), far: base.far + Math.abs(change) * ROUND_ON_SPOT * ease(u) }));
    },
    /** On its feet to a point; `how` 'ball' rolls instead. @param {Point} to @param {number} seconds @param {How} [how] */
    walk(to, seconds, how = 'go') {
      const base = now;
      const [dx, dy, dz] = [to[0] - base.x, to[1] - base.y, to[2] - base.z];
      const length = Math.hypot(dx, dy, dz);
      add(seconds, (u) => {
        const e = ease(u);
        return { ...base, how, k: how === 'go' ? going(u) : 1, x: base.x + dx * e, y: base.y + dy * e, z: base.z + dz * e, far: base.far + length * e };
      });
    },
    /** @param {Point} to @param {number} seconds @param {{ hop: number, how?: How, twist?: number, spin?: number,
     *  along?: 'x'|'z' }} options `spin`: ground that a rolling ball would cover meanwhile. */
    leap(to, seconds, { hop, how = 'leap', twist = 0, spin = 0, along = 'z' }) {
      const base = now;
      add(seconds, (u) => ({ ...base, ...thrown(base, to, hop, u, along), how, k: u, twist, far: base.far + spin * u }));
    },
    /** Take hold of a ladder (`to` 1) or let go of it (0), moving to the depth `z` meanwhile. The animal
     *  faces the ladder already. @param {0|1} to @param {number} z @param {number} seconds */
    hang(to, z, seconds) {
      const base = now;
      add(seconds, (u) => ({ ...base, how: 'climb', k: to ? ease(u) : 1 - ease(u), z: base.z + (z - base.z) * ease(u) }));
    },
    /** Up or down the ladder: `far` is the height climbed, down counts backwards. @param {number} y */
    climb(y, /** @type {number} */ seconds) {
      const base = now;
      add(seconds, (u) => ({ ...base, how: 'climb', k: 1, y: base.y + (y - base.y) * ease(u), far: base.far + (y - base.y) * ease(u) }));
    },
    /** @param {number} t @returns {Pose} */
    sample(t) {
      let last = null;
      for (const piece of pieces) {
        if (piece.from > t) break;
        last = piece;
      }
      if (!last) return start;
      if (t < last.to) return last.at((t - last.from) / (last.to - last.from));
      const pose = last.at(1);
      // In bed it stays there, and on a ladder it holds on.
      if (pose.how === 'nest' || (pose.how === 'climb' && pose.k > 0)) return pose;
      return { ...pose, how: 'stand', k: 0, twist: 0 };
    },
  };
  return track;
}

/** @typedef {ReturnType<typeof createTrack>} Track */
