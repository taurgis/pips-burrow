/**
 * @file The shortest way to a solved hill, looked for in small pieces of time so that nothing
 * stutters (docs/architecture.md, "Thinking"). The search walks from the position of the child and
 * from all solved hills at once, and the two meet in the middle. It gives up at a fixed number of
 * positions; then Pip says to take a step back, which is always possible and always right.
 */

import { codeWon } from './homes.js';
import { createGoals } from './goals.js';
import { codeOf, codesAfter, codesBefore, keyOfCode } from './push.js';

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').State} State */
/** @typedef {import('../contracts.js').Push} Push */

/** How many positions one search may keep. */
const CAP = 60000;
/** With more solved hills than this, the search only walks forward. */
const GOAL_CAP = 20000;
/** How often the clock is read. */
const GOAL_STEPS = 200;
const BATCH = 8;

/** The solved hills of a level by their keys: made once, used by every search. */
function createSolved(/** @type {Hill} */ hill, /** @type {number} */ cap) {
  const goals = createGoals(hill);
  /** @type {Map<string, string>} key to code */
  const map = new Map();
  let done = false;
  const add = (/** @type {string} */ code) => map.set(keyOfCode(hill, code), code);
  return {
    map,
    get done() { return done; },
    /** There are too many: none of them are used. */
    get over() { return map.size > cap; },
    run() {
      done = goals.run(GOAL_STEPS, add) || map.size > cap;
      return done;
    },
  };
}

/**
 * One side of the search. `seen`: each position by its key, with the key it was reached from.
 * `codes`: only where the code is not the key, because the two outside stand the other way round.
 * @typedef {{ seen: Map<string, string|null>, edge: string[], codes: Map<string, string> }} Side
 */

/** @returns {Side} */
const side = () => ({ seen: new Map(), edge: [], codes: new Map() });

/**
 * @param {Hill} hill
 * @param {{ cap?: number, goalCap?: number, now?: () => number }} [options]
 */
export function createStudy(hill, options = {}) {
  const { cap = CAP, goalCap = GOAL_CAP, now = () => performance.now() } = options;
  const solved = createSolved(hill, goalCap);
  let code = '';
  let key = '';
  let forward = side();
  let back = side();
  /** The solved hills that the search walks back from; null until it is set up. @type {Map<string, string> | null} */
  let goals = null;
  /** The level of the search that is being walked. */
  let walk = { from: forward, to: back, i: 0, /** @type {string[]} */ next: [] };
  let done = true;
  let far = false;
  /** The keys from here to a solved hill. @type {string[] | null} */
  let way = null;

  const inBack = (/** @type {string} */ k) => back.seen.has(k) || (goals !== null && goals.has(k));

  /** Joins the two halves at the position that both reached. */
  function meet(/** @type {string} */ k) {
    const path = [];
    for (let q = /** @type {string|null} */ (k); q !== null; q = forward.seen.get(q) ?? null) path.unshift(q);
    for (let q = back.seen.get(k) ?? null; q !== null; q = back.seen.get(q) ?? null) path.push(q);
    way = path;
    done = true;
  }

  /** Both sides ready: the start on the one, the solved hills on the other. */
  function open() {
    goals = solved.over ? new Map() : solved.map;
    back.edge = [...goals.keys()];
    walk = { from: forward, to: back, i: 0, next: [] };
    if (inBack(key)) meet(key);
    else choose();
  }

  /** The next level is walked on the side with fewer positions at its edge. */
  function choose() {
    const backward = back.edge.length > 0 && back.edge.length < forward.edge.length;
    walk = backward ? { from: back, to: forward, i: 0, next: [] } : { from: forward, to: back, i: 0, next: [] };
  }

  /** One position of the edge, with everything one push from it. */
  function expand() {
    const { from, to, next } = walk;
    const k = from.edge[walk.i];
    walk.i += 1;
    const isForward = from === forward;
    const here = from.codes.get(k) ?? /** @type {Map<string, string>} */ (goals).get(k) ?? k;
    const list = isForward ? codesAfter(hill, here) : codesBefore(hill, here);
    for (const other of list) {
      const q = keyOfCode(hill, other);
      if (from.seen.has(q) || (!isForward && /** @type {Map<string, string>} */ (goals).has(q))) continue;
      from.seen.set(q, k);
      if (q !== other) from.codes.set(q, other);
      // without solved hills to meet, a forward position is looked at by itself
      if (isForward ? inBack(q) || (solved.over && codeWon(hill, other)) : to.seen.has(q)) {
        meet(q);
        return;
      }
      next.push(q);
    }
  }

  return {
    /** Looks from this position on. The same position as before goes on where it stopped. */
    from(/** @type {State} */ state) {
      const fresh = codeOf(hill, state);
      const freshKey = keyOfCode(hill, fresh);
      code = fresh;
      if (freshKey === key) return;
      key = freshKey;
      forward = side();
      back = side();
      forward.seen.set(key, null);
      forward.codes.set(key, code);
      forward.edge = [key];
      goals = null;
      far = false;
      way = codeWon(hill, code) ? [key] : null;
      done = way !== null;
    },
    /** Works for about `ms`. True when there is nothing left to do: found, none, or too far.
     *  @param {number} ms */
    run(ms) {
      // stop a little early: the last position that is looked at takes its own time
      const end = now() + ms - Math.min(1, ms / 4);
      if (done) return true;
      while (!solved.done) {
        solved.run();
        if (now() >= end) return false;
      }
      if (!goals) open();
      for (let i = 1; !done; i += 1) {
        if (walk.i >= walk.from.edge.length) {
          walk.from.edge = walk.next;
          if (!walk.next.length) done = true;
          else choose();
        } else if (forward.seen.size + back.seen.size + /** @type {Map<string, string>} */ (goals).size > cap) {
          far = true;
          done = true;
        } else expand();
        if (i % BATCH === 0 && now() >= end) return done;
      }
      return true;
    },
    /** A shortest way from the position given last; null while it is not there, or when there is none
     *  to be found. @returns {Push[] | null} */
    plan() {
      if (!way) return null;
      /** @type {Push[]} */
      const pushes = [];
      let here = code;
      for (let i = 1; i < way.length; i += 1) {
        /** @type {Push[]} */
        const taken = [];
        const after = codesAfter(hill, here, taken);
        const n = after.findIndex((other) => keyOfCode(hill, other) === way[i]);
        if (n < 0) throw new Error(`level ${hill.level.id}: the search lost its way`);
        pushes.push(taken[n]);
        here = after[n];
      }
      return pushes;
    },
    /** It gave up: there may be a way, but no short one was found. */
    get far() { return far; },
    /** How many positions the last search kept. */
    get size() { return forward.seen.size + back.seen.size + (goals?.size ?? 0); },
  };
}
