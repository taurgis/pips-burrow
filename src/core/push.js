/**
 * @file One push (docs/design.md section 3): somebody goes in, everybody moves up one place, and at
 * the other end one comes out. Also the short text of a position, which the search works on.
 *
 * A *code* is one letter for each spot and then who stands outside, as `lettersOf` in shared/hill.js
 * writes the start. The rule is written once, here, over anything with an index, so that states of
 * numbers and codes of letters can never disagree.
 */

import { BADGER, lettersOf } from '../shared/hill.js';

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').State} State */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').Why} Why */
/** @typedef {import('../contracts.js').Spot} Spot */
/** @typedef {{ letters: string, lines: Spot[][][] }} Facts */

/** @type {WeakMap<Hill, Facts>} */
const known = new WeakMap();

/** What is looked up often: the letters, and for each way and side its spots, the mouth first. */
export function factsOf(/** @type {Hill} */ hill) {
  let facts = known.get(hill);
  if (!facts) {
    facts = { letters: lettersOf(hill.level), lines: hill.ways.map((way) => [way.spots, [...way.spots].reverse()]) };
    known.set(hill, facts);
  }
  return facts;
}

/**
 * Everybody on `line` moves up one place and `came` takes the first; answers who was on the last.
 * @template T @param {T[]} cells by spot, changed in place @param {Spot[]} line @param {T} came @returns {T}
 */
export function moveUp(cells, line, came) {
  const popped = cells[line[line.length - 1]];
  for (let i = line.length - 1; i > 0; i -= 1) cells[line[i]] = cells[line[i - 1]];
  cells[line[0]] = came;
  return popped;
}

/**
 * Who stands outside after `who` of them went in and `popped` came out: in their place, or in a queue
 * at the end of the line.
 * @template T @param {boolean} queue @param {T[]} out @param {number} who @param {T} popped @returns {T[]}
 */
export function outsideAfter(queue, out, who, popped) {
  if (queue) return [...out.slice(1), popped];
  const next = out.slice();
  next[who] = popped;
  return next;
}

/** Why a push is not possible, or null when it is. @returns {Why | null} */
export function whyNot(/** @type {Hill} */ hill, /** @type {State} */ state, /** @type {Push} */ push) {
  const who = push.who ?? 0;
  if (who && hill.level.queue) return 'queue';
  // a way or somebody that is not there: nobody can go in
  if (who >= state.out.length || !hill.ways[push.way]?.open[push.side]) return 'closed';
  const { letters, lines } = factsOf(hill);
  const line = lines[push.way][push.side];
  return letters[state.spots[line[line.length - 1]]] === BADGER ? 'badger' : null;
}

/** The position after a push, or null when it is not possible. @returns {State | null} */
export function pushed(/** @type {Hill} */ hill, /** @type {State} */ state, /** @type {Push} */ push) {
  if (whyNot(hill, state, push)) return null;
  const who = push.who ?? 0;
  const spots = state.spots.slice();
  const popped = moveUp(spots, factsOf(hill).lines[push.way][push.side], state.out[who]);
  return { spots, out: outsideAfter(!!hill.level.queue, state.out, who, popped) };
}

/** Every push that is possible here. With two outside it says who goes in. @returns {Push[]} */
export function pushes(/** @type {Hill} */ hill, /** @type {State} */ state) {
  /** @type {Push[]} */
  const list = [];
  const goers = hill.level.queue ? 1 : state.out.length;
  for (let who = 0; who < goers; who += 1) {
    for (let way = 0; way < hill.ways.length; way += 1) {
      for (const side of /** @type {(0|1)[]} */ ([0, 1])) {
        const push = state.out.length > 1 ? { way, side, who: /** @type {0|1} */ (who) } : { way, side };
        if (!whyNot(hill, state, push)) list.push(push);
      }
    }
  }
  return list;
}

/** The code of a position: who is on every spot and outside, as letters. */
export function codeOf(/** @type {Hill} */ hill, /** @type {State} */ state) {
  const { letters } = factsOf(hill);
  let code = '';
  for (const id of state.spots) code += letters[id];
  for (const id of state.out) code += letters[id];
  return code;
}

/** The key of a code: of two outside the order only counts in a queue. */
export function keyOfCode(/** @type {Hill} */ hill, /** @type {string} */ code) {
  const spots = hill.at.length;
  if (hill.level.queue || code.length - spots < 2 || code[spots] <= code[spots + 1]) return code;
  return code.slice(0, spots) + code[spots + 1] + code[spots];
}

/** Two positions with the same key are the same to the rules: the same kinds in the same places. */
export const keyOf = (/** @type {Hill} */ hill, /** @type {State} */ state) => keyOfCode(hill, codeOf(hill, state));

/** One row of letters to move about, used again and again: the search makes many positions, and
 *  what is thrown away has to be swept up in some picture. @type {string[]} */
const cells = [];

function lay(/** @type {string} */ code) {
  cells.length = code.length;
  for (let i = 0; i < code.length; i += 1) cells[i] = code[i];
}

/**
 * The codes that one push leads to from a code, in the order of `pushes`.
 * @param {Hill} hill @param {string} code @param {Push[]} [taken] filled with the push of each
 * @returns {string[]}
 */
export function codesAfter(hill, code, taken) {
  const { lines } = factsOf(hill);
  const spots = hill.at.length;
  const queue = !!hill.level.queue;
  const count = code.length - spots;
  const goers = queue ? 1 : count;
  /** @type {string[]} */
  const list = [];
  for (let who = 0; who < goers; who += 1) {
    for (let way = 0; way < lines.length; way += 1) {
      for (let side = 0; side < 2; side += 1) {
        const line = lines[way][side];
        if (!hill.ways[way].open[side] || code[line[line.length - 1]] === BADGER) continue;
        lay(code);
        const popped = moveUp(cells, line, code[spots + who]);
        if (queue) {
          for (let i = spots; i < code.length - 1; i += 1) cells[i] = code[i + 1];
          cells[code.length - 1] = popped;
        } else cells[spots + who] = popped;
        list.push(cells.join(''));
        const at = /** @type {0|1} */ (side);
        taken?.push(count > 1 ? { way, side: at, who: /** @type {0|1} */ (who) } : { way, side: at });
      }
    }
  }
  return list;
}

/** The codes from which one push leads to this code: the search also walks back from the solved hills. */
export function codesBefore(/** @type {Hill} */ hill, /** @type {string} */ code) {
  const { lines } = factsOf(hill);
  const spots = hill.at.length;
  const queue = !!hill.level.queue;
  const count = code.length - spots;
  const goers = queue ? 1 : count;
  /** @type {string[]} */
  const list = [];
  for (let who = 0; who < goers; who += 1) {
    for (let way = 0; way < lines.length; way += 1) {
      for (let side = 0; side < 2; side += 1) {
        const line = lines[way][side];
        // who popped out last: at the end of the queue, or in the place of who went in
        const popped = code[spots + (queue ? count - 1 : who)];
        const went = code[line[0]];
        // the badger is never outside, so he neither came out nor went in
        if (!hill.ways[way].open[side] || popped === BADGER || went === BADGER) continue;
        lay(code);
        for (let i = 0; i < line.length - 1; i += 1) cells[line[i]] = code[line[i + 1]];
        cells[line[line.length - 1]] = popped;
        if (queue) {
          cells[spots] = went;
          for (let i = 1; i < count; i += 1) cells[spots + i] = code[spots + i - 1];
        } else cells[spots + who] = went;
        list.push(cells.join(''));
      }
    }
  }
  return list;
}
