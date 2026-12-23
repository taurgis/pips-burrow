/**
 * @file What a finger that holds shows: everybody in the tunnel leans, and who
 * would come out looks round the corner. It starts in the frame the finger
 * lands. When the finger slides to another half, the one lean goes while the
 * other comes, and together they never go further than one full lean, so that
 * nobody gets nearer to anybody than a full lean brings them.
 */

import { leanOf, restOf } from '../travel/index.js';

/** @typedef {import('../../contracts.js').Push} Push */
/** @typedef {import('../../contracts.js').Peek} Peek */
/** @typedef {import('../../contracts.js').Pose} Pose */

/** Seconds until a lean is all the way there. */
const LEAN_S = 0.15;
/** The share of a lean that is there in the very frame the finger lands. */
const AT_ONCE = 0.2;

const same = (/** @type {Push} */ a, /** @type {Push} */ b) => a.way === b.way && a.side === b.side && a.who === b.who;

export function createLean() {
  /** @type {{ push: Push, k: number, wanted: boolean }[]} */
  let list = [];
  /** @type {Peek|null} */
  let peek = null;

  /** Those on their way out make room for the one that is wanted. */
  function share() {
    const wanted = list.find((one) => one.wanted)?.k ?? 0;
    const others = list.reduce((sum, one) => sum + (one.wanted ? 0 : one.k), 0);
    const most = 1 - wanted;
    if (others > most) for (const one of list) if (!one.wanted) one.k *= most / others;
    list = list.filter((one) => one.wanted || one.k > 0.001);
  }

  return {
    /**
     * @param {Push|null} push
     * @param {Peek} [next]
     * @param {boolean} [calm] all the way at once
     */
    set(push, next, calm) {
      for (const one of list) one.wanted = false;
      peek = push ? next ?? null : null;
      if (!push) {
        if (calm) list = [];
        return;
      }
      let one = list.find((each) => same(each.push, push));
      if (!one) {
        one = { push, k: 0, wanted: true };
        list.push(one);
      }
      one.wanted = true;
      one.k = calm ? 1 : Math.max(one.k, AT_ONCE);
      share();
    },
    /** @param {number} dt @param {boolean} calm */
    step(dt, calm) {
      for (const one of list) {
        const by = calm ? 1 : dt / LEAN_S;
        one.k = one.wanted ? Math.min(1, one.k + by) : Math.max(0, one.k - by);
      }
      share();
    },
    clear() {
      list = [];
      peek = null;
    },
    /** The way in that is held, or null. */
    get push() { return list.find((one) => one.wanted)?.push ?? null; },
    get peek() { return peek; },
    get active() { return list.length > 0; },
    /**
     * Where everybody stands, leaned as far as the finger has got.
     * @param {import('../../contracts.js').Layout} layout
     * @param {import('../../contracts.js').State} state
     * @param {readonly import('../../contracts.js').Figure[]} crew
     * @returns {Map<number, Pose>}
     */
    poses(layout, state, crew) {
      const poses = restOf(layout, state, { crew });
      const rest = restOf(layout, state, { crew });
      /** How far the lean is that says how somebody holds itself. */
      const most = new Map();
      for (const { push, k } of list) {
        for (const [id, leant] of leanOf(layout, push, k, { crew, state })) {
          const still = /** @type {Pose} */ (rest.get(id));
          // Who is not in this way stands as before. On a shaft the others move their legs and heads only.
          if (leant.x === still.x && leant.turn === still.turn && leant.how === still.how && leant.k === still.k) continue;
          const pose = /** @type {Pose} */ (poses.get(id));
          const mine = k > (most.get(id) ?? 0);
          if (mine) most.set(id, k);
          poses.set(id, {
            ...(mine ? leant : pose),
            x: pose.x + leant.x - still.x,
            turn: pose.turn + leant.turn - still.turn,
          });
        }
      }
      return poses;
    },
  };
}
