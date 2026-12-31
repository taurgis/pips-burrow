/**
 * @file One level being played: the pushes, taking them back, and help. No position is ever lost,
 * so nothing here warns or gives up on the child.
 */

import { crewOf, readLevel } from '../shared/hill.js';
import { nextHelp } from './help.js';
import { lampChanges, litHomes, peekLamps } from './lamps.js';
import { codeOf, codesAfter, keyOfCode } from './push.js';
import { act, isWon, pushed, start, whyNot } from './rules.js';
import { createStudy } from './solver.js';

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').State} State */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').Turn} Turn */
/** @typedef {import('../contracts.js').Session} Session */

/** The keys along the plan of the level, so that no search is needed at the start; null when the
 *  level has no plan that wins. */
function planned(/** @type {Hill} */ hill, /** @type {State} */ first) {
  if (!hill.level.plan?.length) return null;
  const keys = [keyOfCode(hill, codeOf(hill, first))];
  let state = first;
  for (const push of hill.level.plan) {
    const next = pushed(hill, state, push);
    if (!next) return null;
    state = next;
    keys.push(keyOfCode(hill, codeOf(hill, state)));
  }
  return isWon(hill, state) ? keys : null;
}

/** @param {Level} level @returns {Session} */
export function createSession(level) {
  const hill = readLevel(level);
  const study = createStudy(hill);
  const first = start(hill);
  const way = planned(hill, first);
  let state = first;
  /** The keys of a shortest way from here to solved, this position first; null while it is not known. */
  let known = way;
  /** The search has given up, or there is no way: Pip says to take a step back. */
  let beyond = false;
  /** @type {{ state: State, known: string[] | null, turn: Turn | null }[]} */
  const history = [];
  /** The step of help given last in this position. */
  let step = 0;
  let helped = 0;
  let turns = 0;
  let backs = 0;

  /** Another position: help starts over. */
  function go(/** @type {State} */ next, /** @type {string[] | null} */ route) {
    state = next;
    known = route;
    beyond = false;
    step = 0;
  }

  /** The push that takes the next step of the known way. */
  function nextPush() {
    /** @type {Push[]} */
    const taken = [];
    const n = codesAfter(hill, codeOf(hill, state), taken).findIndex((code) => keyOfCode(hill, code) === known?.[1]);
    return taken[n] ?? null;
  }

  return {
    level,
    hill,
    crew: crewOf(level),
    get state() { return state; },
    get solved() { return isWon(hill, state); },
    get right() { return litHomes(hill, state); },
    peek: (push) => peekLamps(hill, state, push),
    play(push) {
      if (isWon(hill, state) || whyNot(hill, state, push)) return null;
      const done = act(hill, state, push);
      // to the child a home is right when its lamps are on
      const turn = { ...done, ...lampChanges(hill, done.before, done.state) };
      history.push({ state, known, turn });
      turns += 1;
      // a child that goes along the way keeps it; off it, the way has to be looked for again
      const along = known && known[1] === keyOfCode(hill, codeOf(hill, turn.state));
      go(turn.state, along ? known.slice(1) : null);
      return turn;
    },
    undo() {
      const before = history.pop();
      if (!before) return null;
      backs += 1;
      go(before.state, before.known);
      return before.turn;
    },
    again() {
      if (codeOf(hill, state) === codeOf(hill, first)) return false;
      history.push({ state, known, turn: null });
      go(first, way);
      return true;
    },
    look(ms) {
      if (known || beyond) return true;
      study.from(state);
      if (!study.run(ms)) return false;
      const plan = study.plan();
      if (!plan) {
        beyond = true;
        return true;
      }
      let here = state;
      known = [keyOfCode(hill, codeOf(hill, here))];
      for (const push of plan) {
        here = /** @type {State} */ (pushed(hill, here, push));
        known.push(keyOfCode(hill, codeOf(hill, here)));
      }
      return true;
    },
    best: () => (isWon(hill, state) || !known ? null : nextPush()),
    help() {
      if (isWon(hill, state) || (!known && !beyond)) return null;
      const push = known ? nextPush() : null;
      if (!push) return { back: true };
      step = Math.min(3, step + 1);
      helped = Math.max(helped, step);
      return nextHelp(hill, state, [push], /** @type {1|2|3} */ (step));
    },
    get helped() { return helped; },
    get turns() { return turns; },
    get backs() { return backs; },
    get canUndo() { return history.length > 0; },
    get moves() { return history.map((past) => past.turn?.push ?? null); },
  };
}
