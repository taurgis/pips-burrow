/**
 * @file Where everybody is while a push plays, as numbers (contracts.js,
 * `TravelPlan`). A stand-in from package A0: straight lines, in one, two and
 * three, through walls and each other. Package MV makes the real ways
 * (docs/plan.md).
 */

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {{ crew?: readonly import('../../contracts.js').Figure[], t0?: number, calm?: boolean,
 *              from?: Map<number, Pose>, brisk?: boolean }} Options */

/** Seconds for going in, moving up and coming out. */
const PARTS_S = [0.5, 0.4, 0.5];
const BRISK = 0.5;

/** @param {Point} at @param {Partial<Pose>} [more] @returns {Pose} */
const stand = (at, more = {}) => ({ x: at[0], y: at[1], z: at[2], turn: 0, how: 'stand', k: 0, ...more });

/** Where everybody stands in a state. @param {Layout} layout @param {State} state @param {Options} [_options] */
export function restOf(layout, state, _options) {
  /** @type {Map<number, Pose>} */
  const poses = new Map();
  state.spots.forEach((id, spot) => poses.set(id, stand(layout.spots[spot])));
  state.out.forEach((id, place) => poses.set(id, stand(layout.outside[place])));
  return poses;
}

/** @param {Pose} from @param {Pose} to @param {number} k */
function between(from, to, k) {
  const at = (a, b) => a + (b - a) * k;
  return { ...to, x: at(from.x, to.x), y: at(from.y, to.y), z: at(from.z, to.z), how: /** @type {const} */ ('go'), k: 1 };
}

/** @param {number} t @param {number} start @param {number} length */
const share = (t, start, length) => Math.min(1, Math.max(0, (t - start) / length));

/**
 * @param {Layout} layout @param {Map<number, Pose>} from where everybody is at the start
 * @param {Turn} turn @param {Options} options
 */
function plan(layout, from, turn, { brisk = false, crew = [] }) {
  const to = restOf(layout, turn.state);
  const [a, b, c] = PARTS_S.map((part) => part * (brisk ? BRISK : 1));
  const mouth = layout.mouths[turn.push.way][turn.push.side];
  const end = a + b + c;
  const animal = (id) => crew[id]?.animal;
  return {
    end,
    cues: [
      { at: 0, cue: /** @type {const} */ ('in'), detail: { animal: animal(turn.came) } },
      { at: a, cue: /** @type {const} */ ('shove') },
      { at: a + b, cue: /** @type {const} */ ('pop'), detail: { animal: animal(turn.popped) } },
      { at: end, cue: /** @type {const} */ ('land'), detail: { animal: animal(turn.popped) } },
    ],
    /** @param {number} t */
    sample(t) {
      /** @type {Map<number, Pose>} */
      const poses = new Map();
      for (const [id, target] of to) {
        const start = from.get(id) ?? target;
        if (id === turn.came) {
          const inside = stand(mouth);
          poses.set(id, t < a ? between(start, inside, share(t, 0, a)) : between(inside, target, share(t, a, b)));
        } else if (id === turn.popped) {
          const out = stand(layout.mouths[turn.push.way][1 - turn.push.side]);
          poses.set(id, t < a + b ? between(start, out, share(t, a, b)) : between(out, target, share(t, a + b, c)));
        } else poses.set(id, between(start, target, share(t, a, b)));
      }
      return { poses, springs: /** @type {[number, number]} */ ([0, 0]) };
    },
  };
}

/** @param {Layout} layout @param {Turn} turn @param {Options} [options] @returns {import('../../contracts.js').TravelPlan} */
export function planPush(layout, turn, options = {}) {
  return plan(layout, options.from ?? restOf(layout, turn.before), turn, options);
}

/**
 * A step back: the same push from the other side, in about half the time. It does
 * not mind a closed end. `turn` is the one that is taken back.
 * @param {Layout} layout @param {Turn} turn
 * @param {Options} [options] @returns {import('../../contracts.js').TravelPlan}
 */
export function planBack(layout, turn, options = {}) {
  const push = { ...turn.push, side: /** @type {0|1} */ (turn.push.side ? 0 : 1) };
  const back = { ...turn, push, before: turn.state, state: turn.before, came: turn.popped, popped: turn.came };
  return plan(layout, options.from ?? restOf(layout, turn.state), back, { ...options, brisk: true });
}

/**
 * The poses under a finger that rests on a way in: everybody leans a little, and
 * the one who would come out looks round the corner.
 * @param {Layout} layout @param {import('../../contracts.js').Push} push @param {number} k 0 to 1
 * @param {{ crew?: readonly import('../../contracts.js').Figure[], state: State }} options
 */
export function leanOf(layout, push, k, { state }) {
  const poses = restOf(layout, state);
  const spots = [...layout.hill.ways[push.way].spots];
  if (push.side) spots.reverse();
  const mouth = layout.mouths[push.way][1 - push.side];
  spots.forEach((spot, i) => {
    const id = state.spots[spot];
    const pose = poses.get(id);
    const last = i === spots.length - 1;
    const toward = Math.sign(mouth[0] - pose.x) || 1;
    poses.set(id, last
      ? { ...pose, x: pose.x + toward * 0.3 * k, z: 0.2 * k, how: 'peek', k }
      : { ...pose, x: pose.x + toward * 0.1 * k });
  });
  return poses;
}
