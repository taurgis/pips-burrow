/**
 * @file Where everybody is while a push plays, as numbers (contracts.js,
 * `TravelPlan`), so that the test that nobody passes through anybody runs
 * without a screen. A push takes about four seconds, of which the way to the hill
 * and back over the grass is walked quicker than what happens in the hill; a step
 * back is the same push from the other side in about half the time.
 */

import { hatchesOf } from './hatches.js';
import { moveInStory } from './move-in.js';
import { moveOutStory } from './move-out.js';
import { pushStory } from './push.js';
import { leanOf, low, restOf } from './rest.js';
import { crewOf } from '../../shared/hill.js';

export { leanOf, restOf };

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').TravelPlan} TravelPlan */
/** @typedef {import('../../contracts.js').Cue} Cue */
/** @typedef {{ crew?: readonly import('../../contracts.js').Figure[], t0?: number, calm?: boolean,
 *              from?: Map<number, Pose>, brisk?: boolean }} Options */

/** A push that would take longer than this is played a little quicker. */
const LONGEST_S = 5;
/** A step back is played at this share of the time. */
const BRISK = 0.5;
/** The way to the hill and back over the grass is played this much quicker than the rest of a push. */
const WAY_PACE = 1.4;
/** Who leaned under a finger takes this long to set off from where they are. */
const SETTLE_S = 0.15;

/** The pieces of a push as pictures in raw time. */
function raw(/** @type {Layout} */ layout, /** @type {Turn} */ turn,
  /** @type {Options} */ { crew = crewOf(layout.hill.level), calm = false }) {
  const story = (turn.moveIn && moveInStory) || (turn.moveOut && moveOutStory) || pushStory;
  const { tracks, cues, bounces, column } = story(layout, turn, { crew, calm });
  const end = Math.max(...[...tracks.values()].map((track) => track.time));
  const open = column === null ? null : hatchesOf(layout, tracks, column, end);
  return {
    end,
    cues,
    isPush: story === pushStory,
    /** @param {number} t */
    sample(t) {
      const poses = new Map();
      for (const [id, track] of tracks) {
        const pose = track.sample(t);
        poses.set(id, { ...pose, low: low(layout, pose.y, pose.z) });
      }
      const springs = /** @type {[number, number]} */ ([0, 0]);
      for (const { side, from, to } of bounces) {
        if (t > from && t < to) springs[side] = Math.sin(Math.PI * (t - from) / (to - from));
      }
      return open ? { poses, springs, hatches: open(t) } : { poses, springs };
    },
  };
}

/**
 * The clock of a push: quicker until the goer is at its way in, and again once the one who came out
 * has landed on the grass. In between, the time is that of the plan. Only the clock changes, no
 * position, so nobody comes nearer to anybody. `toPlayed` says when a moment of the plan is shown,
 * `toPlan` the other way round.
 */
function wayClock(/** @type {{ at: number, cue: Cue }[]} */ cues) {
  const times = (/** @type {Cue} */ name) => cues.filter((one) => one.cue === name).map((one) => one.at);
  const [first] = times('in');
  const last = Math.max(...times('land'));
  const start = first / WAY_PACE;
  const stop = start + last - first;
  return {
    toPlayed: (/** @type {number} */ t) => {
      if (t < first) return t / WAY_PACE;
      return t < last ? start + t - first : stop + (t - last) / WAY_PACE;
    },
    toPlan: (/** @type {number} */ t) => {
      if (t < start) return t * WAY_PACE;
      return t < stop ? first + t - start : last + (t - stop) * WAY_PACE;
    },
  };
}

/** A push that moves in or out, and a step back, keep the clock of their plan. */
const PLAIN = { toPlayed: (/** @type {number} */ t) => t, toPlan: (/** @type {number} */ t) => t };

/** A way from where somebody stands to where the plan has them, over `SETTLE_S`. */
function settle(/** @type {Pose} */ from, /** @type {Pose} */ pose, /** @type {number} */ k) {
  const at = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * k;
  return { ...pose, x: at(from.x, pose.x), y: at(from.y, pose.y), z: at(from.z, pose.z), turn: at(from.turn, pose.turn) };
}

/** Plan, set to its speed, and started from `from` when somebody has leaned. `from` is for poses that are
 *  near to where they stand; a push that moves is brought to rest first (`Board.finish`).
 *  @returns {TravelPlan} */
function timed(/** @type {Layout} */ layout, /** @type {Turn} */ turn, /** @type {Options} */ options) {
  const plan = raw(layout, turn, options);
  const scale = Math.min(1, LONGEST_S / plan.end) * (options.brisk ? BRISK : 1);
  const t0 = options.t0 ?? 0;
  const { from } = options;
  // `scale` comes from the plan as it is told, so that what happens in the hill keeps its pace.
  const clock = plan.isPush && !options.brisk ? wayClock(plan.cues) : PLAIN;
  return {
    end: t0 + clock.toPlayed(plan.end) * scale,
    cues: plan.cues.map((cue) => ({ ...cue, at: t0 + clock.toPlayed(cue.at) * scale })),
    sample(t) {
      const local = Math.max(0, t - t0);
      const picture = plan.sample(clock.toPlan(local / scale));
      if (from && local < SETTLE_S) {
        for (const [id, pose] of picture.poses) {
          const was = from.get(id);
          if (was) picture.poses.set(id, settle(was, pose, local / SETTLE_S));
        }
      }
      return picture;
    },
  };
}

/** @param {Layout} layout @param {Turn} turn @param {Options} [options] @returns {TravelPlan} */
export function planPush(layout, turn, options = {}) {
  return timed(layout, turn, options);
}

/**
 * A step back: the same push from the other side, in about half the time. It does
 * not mind a closed end. `turn` is the one that is taken back.
 * @param {Layout} layout @param {Turn} turn
 * @param {Options} [options] @returns {TravelPlan}
 */
export function planBack(layout, turn, options = {}) {
  const push = { ...turn.push, side: /** @type {0|1} */ (turn.push.side ? 0 : 1) };
  const back = {
    ...turn, push, before: turn.state, state: turn.before, came: turn.popped, popped: turn.came,
    line: [...turn.line].reverse(),
  };
  return timed(layout, back, { ...options, brisk: true });
}

/** `planPush` in small steps, for a board that keeps to 50 ms. */
export function* pushSteps(/** @type {Layout} */ layout, /** @type {Turn} */ turn, /** @type {Options} */ options = {}) {
  yield;
  return planPush(layout, turn, options);
}

/** `planBack` in small steps. */
export function* backSteps(/** @type {Layout} */ layout, /** @type {Turn} */ turn, /** @type {Options} */ options = {}) {
  yield;
  return planBack(layout, turn, options);
}
