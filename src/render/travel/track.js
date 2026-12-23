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

/** Seconds to get going, and to stop again. */
const RAMP = 0.22;

/**
 * How much of its way somebody has gone, walking or climbing: quickly up to one
 * pace, and at that pace until it slows down. So whoever has far to go sets off
 * as briskly as whoever has one place to go, and the next in the row never walks
 * into it.
 * @param {number} u 0 to 1 @param {number} seconds how long the whole way takes
 */
function paced(u, seconds) {
  const ramp = Math.min(0.5, RAMP / seconds);
  const pace = 1 / (1 - ramp);
  if (u < ramp) return (pace * u * u) / (2 * ramp);
  if (u > 1 - ramp) return 1 - (pace * (1 - u) * (1 - u)) / (2 * ramp);
  return pace * (u - ramp / 2);
}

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
      add(seconds, (u) => ({ ...base, how: 'go', k: 1, turn: base.turn + change * ease(u), y: base.y + hop * Math.sin(Math.PI * u), far: base.far + Math.abs(change) * ROUND_ON_SPOT * ease(u) }));
    },
    /** On its feet to a point; `how` 'ball' rolls instead. It goes all out from the first step to the
     *  last: the figure lifts its paws into the walk and out of it, where a smaller `k` would drag them.
     *  @param {Point} to @param {number} seconds @param {How} [how] */
    walk(to, seconds, how = 'go') {
      const base = now;
      const [dx, dy, dz] = [to[0] - base.x, to[1] - base.y, to[2] - base.z];
      const length = Math.hypot(dx, dy, dz);
      add(seconds, (u) => {
        const e = paced(u, seconds);
        return { ...base, how, k: 1, x: base.x + dx * e, y: base.y + dy * e, z: base.z + dz * e, far: base.far + length * e };
      });
    },
    /** @param {Point} to @param {number} seconds @param {{ hop: number, how?: How, twist?: number, spin?: number,
     *  along?: 'x'|'z', face?: number }} options `spin`: ground that a rolling ball would cover meanwhile.
     *  `face`: the heading that it turns to in the air. */
    leap(to, seconds, { hop, how = 'leap', twist = 0, spin = 0, along = 'z', face }) {
      const base = now;
      const change = face === undefined ? 0 : difference(base.turn, face);
      add(seconds, (u) => ({ ...base, ...thrown(base, to, hop, u, along), how, k: u, twist, turn: base.turn + change * ease(u), far: base.far + spin * u }));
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
      add(seconds, (u) => {
        const e = paced(u, seconds);
        return { ...base, how: 'climb', k: 1, y: base.y + (y - base.y) * e, far: base.far + (y - base.y) * e };
      });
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
