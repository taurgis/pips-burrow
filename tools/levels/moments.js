/**
 * @file The kind of moment of a level (docs/level-plan.md section 4): what a child has to see. Five
 * kinds are read from **all** shortest ways, so that a kind is what a child cannot get round and not
 * what one chosen plan happens to show. Two more are for the maker to name, and are held to a test.
 */
import { BADGER, MOUSE, PIP, familyOfLetter, lettersOf } from '../../src/shared/hill.js';
import { codeOf, keyOf, pushed } from '../../src/core/push.js';
import { act, start } from '../../src/core/rules.js';
import { rightness } from './score.js';

/** @typedef {import('../../src/contracts.js').Hill} Hill */
/** @typedef {import('../../src/contracts.js').Push} Push */
/** @typedef {import('../../src/contracts.js').Turn} Turn */
/** @typedef {'reopen'|'through'|'side'|'park'|'chain'|'fits'|'carrier'} Moment */

/** Read from the ways, the most telling first: of two that a level has, the first is its kind. */
export const READ = Object.freeze(/** @type {Moment[]} */ (['reopen', 'through', 'side', 'park']));
export const MOMENTS = Object.freeze(/** @type {Moment[]} */ ([...READ, 'chain', 'fits', 'carrier']));
/** How each is called in the level plan. */
export const NAMES = Object.freeze({
  reopen: 'reopen', through: 'through', side: 'side', park: 'park', chain: 'chain', fits: 'who fits', carrier: 'carrier',
});
/** So many pushes in a row into the same end are pushing on until the right one comes. */
const RUN = 3;

/** The turns of a way that is possible. @returns {Turn[]} */
export function turnsOf(/** @type {Hill} */ hill, /** @type {Push[]} */ way) {
  let state = start(hill);
  return way.map((push) => {
    const turn = act(hill, state, push);
    state = turn.state;
    return turn;
  });
}

const step = (/** @type {Hill} */ hill, /** @type {Turn} */ turn) => `${keyOf(hill, turn.before)}>${keyOf(hill, turn.state)}`;

/** A home that was right is opened. */
const reopens = (/** @type {Turn[]} */ turns) => turns.some((turn) => turn.opened.length > 0);

function pushesOn(/** @type {Turn[]} */ turns) {
  let run = 1;
  return turns.some((turn, i) => {
    const last = turns[i - 1]?.push;
    const same = last && last.way === turn.push.way && last.side === turn.push.side && (last.who ?? 0) === (turn.push.who ?? 0);
    run = same ? run + 1 : 1;
    return run >= RUN;
  });
}

/**
 * Somewhere the two ends of a way would give out the same kind of animal, and only one of them leads
 * there: looking at who comes out does not say which end to take.
 */
function takesSides(/** @type {Hill} */ hill, /** @type {Turn[]} */ turns, /** @type {Set<string>} */ onAWay) {
  const letters = lettersOf(hill.level);
  const outside = turns[0]?.before.out ?? [];
  return turns.some((turn) => {
    if (outside.includes(turn.popped)) return false;
    const there = turn.before.spots[turn.line[0]];
    if (there === turn.popped || letters[there] !== letters[turn.popped]) return false;
    const other = { ...turn.push, side: /** @type {0|1} */ (1 - turn.push.side) };
    const after = pushed(hill, turn.before, other);
    return !!after && !onAWay.has(`${keyOf(hill, turn.before)}>${keyOf(hill, after)}`);
  });
}

/**
 * Somebody is put in and that push brings nobody home: the homes are no better than before. Whoever
 * starts outside does not count, because Pip goes in first and comes out last in nearly every level.
 */
function parks(/** @type {Hill} */ hill, /** @type {Turn[]} */ turns) {
  const outside = turns[0]?.before.out ?? [];
  return turns.some((turn) => !outside.includes(turn.came)
    && rightness(hill, codeOf(hill, turn.state)) <= rightness(hill, codeOf(hill, turn.before)) + 1e-9);
}

/** What one way shows. @param {Set<string>} onAWay every step of every shortest way @returns {Moment[]} */
function shownBy(/** @type {Hill} */ hill, /** @type {Turn[]} */ turns, onAWay) {
  const has = {
    reopen: () => reopens(turns),
    through: () => pushesOn(turns),
    side: () => takesSides(hill, turns, onAWay),
    park: () => parks(hill, turns),
  };
  return READ.filter((name) => has[/** @type {keyof typeof has} */ (name)]());
}

/**
 * @param {Hill} hill @param {Turn[][]} ways the turns of every shortest way @param {Turn[]} plan
 * @returns {Moment} what every way has, else `chain` when some way shows none, else what the plan shows
 */
export function momentOf(hill, ways, plan) {
  const onAWay = new Set(ways.flatMap((turns) => turns.map((turn) => step(hill, turn))));
  const shown = ways.map((turns) => shownBy(hill, turns, onAWay));
  const all = READ.find((name) => shown.every((list) => list.includes(name)));
  if (all) return all;
  if (shown.some((list) => !list.length)) return 'chain';
  return shownBy(hill, plan, onAWay)[0] ?? 'chain';
}

/** Which families live where in a solved position, as a text. */
function assignment(/** @type {Hill} */ hill, /** @type {string} */ code) {
  return hill.homes.map((home) => [...new Set(home.spots.map((spot) => code[spot])
    .filter((letter) => letter !== MOUSE && letter !== BADGER && letter !== PIP)
    .map((letter) => familyOfLetter(letter) ?? ''))].sort().join('+')).join(',');
}

/**
 * Whether the kind that a level names for itself is really in it.
 * - `fits` (who fits): every shortest way gives the homes the same families, and that is not what
 *   the hill suggests: the solved hill that is nearest to the start has them elsewhere.
 * - `carrier`: every shortest way needs both of the two outside to go in, or a shaft. Which of the two
 *   goes first says nothing where both are Pip and the squirrel: they are the same to the rules.
 * @param {Hill} hill @param {Turn[][]} ways @param {Map<string, string>} solved
 * @returns {string | null} why not
 */
export function declaredFault(hill, ways, solved) {
  const kind = hill.level.moment;
  if (!kind || !ways.length) return null;
  if (kind === 'carrier') {
    const shaft = ways.every((turns) => turns.some((turn) => hill.ways[turn.push.way].kind === 'shaft'));
    const both = !hill.level.queue && ways.every((turns) => new Set(turns.map((turn) => turn.push.who ?? 0)).size > 1);
    return shaft || both ? null : 'it says `carrier`, but it can be won with one of the two doing all the work, and without a shaft';
  }
  const ends = new Set(ways.map((turns) => assignment(hill, codeOf(hill, turns.at(-1).state))));
  if (ends.size !== 1) return 'it says `fits`, but the shortest ways put the families in different homes';
  const first = codeOf(hill, start(hill));
  const near = (/** @type {string} */ code) => hill.at.reduce((n, _, i) => n + (code[i] === first[i] ? 1 : 0), 0);
  const best = Math.max(...[...solved.values()].map(near));
  const obvious = [...solved.values()].filter((code) => near(code) === best).map((code) => assignment(hill, code));
  return obvious.includes([...ends][0]) ? 'it says `fits`, but the families go where the hill already suggests' : null;
}
