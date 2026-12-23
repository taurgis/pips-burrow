/**
 * @file The rules in one place: the start of a level, what a push would do, and what it does.
 */

import { PIP } from '../shared/hill.js';
import { rightHomes, isRight, isWon } from './homes.js';
import { factsOf, keyOf, pushed, pushes, whyNot } from './push.js';

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').State} State */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').Peek} Peek */
/** @typedef {import('../contracts.js').Turn} Turn */

export { isRight, isWon, keyOf, pushed, pushes, rightHomes, whyNot };

/** Everybody where the level puts them: the figures are numbered in the order of the spots, then who
 *  is outside (`crewOf`). @returns {State} */
export function start(/** @type {Hill} */ hill) {
  const spots = hill.at.map((_, i) => i);
  const out = [...(hill.level.out ?? PIP)].map((_, i) => spots.length + i);
  return { spots, out };
}

/** Which homes are right after and were not before, and the other way round. */
function changed(/** @type {Hill} */ hill, /** @type {State} */ before, /** @type {State} */ after) {
  const was = rightHomes(hill, before);
  const is = rightHomes(hill, after);
  return { closed: is.filter((h) => !was.includes(h)), opened: was.filter((h) => !is.includes(h)) };
}

/** Who comes out of a push that is possible. */
function lastOf(/** @type {Hill} */ hill, /** @type {State} */ state, /** @type {Push} */ push) {
  const line = factsOf(hill).lines[push.way][push.side];
  return state.spots[line[line.length - 1]];
}

/** What a push would do, for the finger that holds. Changes nothing. @returns {Peek} */
export function peek(/** @type {Hill} */ hill, /** @type {State} */ state, /** @type {Push} */ push) {
  const why = whyNot(hill, state, push);
  if (why) return { ok: false, why };
  return { ok: true, popped: lastOf(hill, state, push), ...changed(hill, state, pushed(hill, state, push)) };
}

/** Everything that a push does. The push has to be possible: ask `whyNot` or `peek` first.
 *  @returns {Turn} */
export function act(/** @type {Hill} */ hill, /** @type {State} */ state, /** @type {Push} */ push) {
  const after = pushed(hill, state, push);
  if (!after) throw new Error(`level ${hill.level.id}: the push into way ${push.way} is not possible (${whyNot(hill, state, push)})`);
  return {
    push: { ...push },
    before: state,
    state: after,
    line: factsOf(hill).lines[push.way][push.side].slice(),
    came: state.out[push.who ?? 0],
    popped: lastOf(hill, state, push),
    ...changed(hill, state, after),
    won: isWon(hill, after),
  };
}
