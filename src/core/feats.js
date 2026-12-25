/**
 * @file The clever moments of docs/design.md section 8: what a child really did in one visit to a
 * level. A visit lasts from opening a level until it is solved or another one is opened.
 */

import { crewOf, readLevel } from '../shared/hill.js';
import { keyOf } from './push.js';
import { act, start } from './rules.js';

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Turn} Turn */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').Earned} Earned */

/**
 * Every clever moment, the rarest first: of the moments of one visit, the first that is new to the
 * child is the one that counts. Only these names are saved. A thinking level has 2 or 3 dots.
 *
 * - `shortest`: a level with 3 dots in the fewest pushes there are, without help
 * - `own`: a thinking level solved without help, with another first push than in Pip's plan
 * - `reopen`: a thinking level without help in which a home that was right was opened by a push, and
 *   all was well in the end
 * - `double`: one push that made two homes right at once, in a thinking level, without help
 * - `look`: a thinking level in which a finger looked at two ways in or more before the first push,
 *   solved without help
 * - `crowd`: a thinking level with 14 animals or more, without Pip making a push
 * - `straight`: a thinking level without a step back and without help
 * - `onward`: a thinking level solved after at least three times the fewest pushes, without Pip
 *   making one
 */
export const FEATS = Object.freeze(['shortest', 'own', 'reopen', 'double', 'look', 'crowd', 'straight', 'onward']);

/** How many animals make a crowd, Pip too. */
const CROWD = 14;

/**
 * The game tells a visit what happens: `turned` for every push that was played, Pip's too, `looked`
 * when a finger rests on a way in, `back` and `again` when the session took them, `helped` with the
 * step of each help.
 * @param {Level} level @param {{ replay?: boolean }} [options] `replay`: it was solved before this
 *   visit, so nothing in it counts
 */
export function createVisit(level, options = {}) {
  /** The turns that led to the position as it is. @type {Turn[]} */
  let line = [];
  /** @type {Turn[][]} */
  const history = [];
  /** The ways in that were looked at before the first push. */
  const looks = new Set();
  let turns = 0;
  let returned = false;
  let step = 0;

  const change = (/** @type {Turn[]} */ next) => {
    history.push(line);
    line = next;
  };

  /** Another first push than Pip's, by what it leads to. */
  function ownWay() {
    const hill = readLevel(level);
    return keyOf(hill, line[0].state) !== keyOf(hill, act(hill, start(hill), level.plan[0]).state);
  }

  return {
    /** @param {Turn} turn */
    turned(turn) {
      change([...line, turn]);
      turns += 1;
    },
    /** @param {Push} push */
    looked(push) {
      if (!turns) looks.add(`${push.way}:${push.side}`);
    },
    back() {
      line = history.pop() ?? [];
      returned = true;
    },
    again() {
      change([]);
      returned = true;
    },
    /** @param {number} given */
    helped(given) {
      step = Math.max(step, given);
    },
    /** What the moves cannot tell, for a level that is kept. @returns {import('../contracts.js').Seen} */
    seen: () => ({ turns, returned, step, looks: [...looks] }),
    /** After the kept moves were told again. @param {import('../contracts.js').Seen} kept */
    restore(kept) {
      turns = kept.turns;
      returned = kept.returned;
      step = kept.step;
      for (const look of kept.looks) looks.add(look);
    },
    /** @returns {string[]} the moments of this visit, in the order of `FEATS`; none before it is solved */
    moments() {
      if (options.replay || !line[line.length - 1]?.won) return [];
      const thinking = level.dots >= 2;
      const alone = thinking && step === 0;
      /** Pip made no push for the child. */
      const unpushed = thinking && step < 3;
      const fewest = level.plan.length;
      /** @type {Record<string, boolean>} */
      const met = {
        shortest: alone && level.dots === 3 && turns === fewest,
        own: alone && ownWay(),
        reopen: alone && line.some((turn) => turn.opened.length > 0),
        double: alone && line.some((turn) => turn.closed.length >= 2),
        look: alone && looks.size >= 2,
        crowd: unpushed && crewOf(level).length >= CROWD,
        straight: alone && !returned,
        onward: unpushed && turns >= 3 * fewest,
      };
      return FEATS.filter((name) => met[name]);
    },
  };
}

/**
 * The one thing a solved level brings. A finished part goes first, and the moments of that visit wait
 * for their next chance; a moment counts the first time only.
 * @param {{ part: number|null, moments: string[], feats: string[] }} visit `part`: the part that this
 *   level completed; `feats`: what the save holds already
 * @returns {Earned | null}
 */
export function earn({ part, moments, feats }) {
  if (part != null) return { part };
  const feat = moments.find((name) => !feats.includes(name));
  return feat ? { feat } : null;
}
