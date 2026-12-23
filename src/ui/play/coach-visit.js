/**
 * @file What the coach remembers of one visit to a level, and when a child is wandering or forgets
 * to look (docs/onboarding.md section 4).
 */

/** From so many unaided successes an idea is known. */
export const KNOWN = 2;
/** Seconds without a touch before step 1 and step 2 of help come by themselves. */
export const QUIET = Object.freeze({ fresh: Object.freeze([8, 24]), known: Object.freeze([30]) });
/** The limits of the table: the third time in one position, four times the fewest pushes, six pushes
 *  after the first step, ten pushes of play after twice to and fro, three pushes without a look, twice. */
export const WANDER = Object.freeze({ again: 3, times: 4, more: 6, play: 10, unseen: 3, twice: 2 });
/** A level counts for its idea when it was solved in at most this many times the fewest pushes. */
export const WELL = 3;

/** @typedef {import('../../contracts.js').Push} Push */
/** @typedef {import('../../contracts.js').Turn} Turn */

/** Who is where, by the kind of animal: two of one family are the same.
 * @param {string} letters who figure `i` is (`lettersOf`) @param {{ spots: number[], out: number[] }} state */
export const positionOf = (letters, { spots, out }) => (
  `${spots.map((id) => letters[id]).join('')}|${out.map((id) => letters[id]).join('')}`);

/** What is remembered of one visit, also when the level is left half way.
 * @param {string} start the position at the start */
export function newVisit(start) {
  return {
    /** Every push, and those of the child. */
    pushes: 0, moved: false,
    /** How far the child has gone along the plan, or -1 once off it. */
    along: 0,
    helped: false,
    /** The step of help given in this position. */
    step: 0,
    /** Wandering: it began, pushes since, the steps that came by themselves. */
    wandering: false, since: 0, given: 0,
    /** Pip makes a push himself, whose picture is still to come. */
    pips: false,
    /** A finger has rested, and since the last push. */
    looked: false, lookedNow: false,
    unseen: 0, spells: 0, remind: false, reminded: false,
    /** Pushes that are play, not wandering. */
    play: 0,
    /** The last four pushes. @type {Push[]} */ recent: [],
    /** How often each position has been. */ positions: new Map([[start, 1]]),
  };
}

/** The same two pushes to and fro, twice: one side of a tunnel and the other, and again. */
function toAndFro(/** @type {Push[]} */ recent) {
  if (recent.length < 4) return false;
  const [a, b, c, d] = recent;
  const same = (x, y) => x.way === y.way && x.side === y.side && x.who === y.who;
  return same(a, c) && same(b, d) && a.way === b.way && a.side !== b.side;
}

/**
 * Counts a push of the child and says what wandering asks for now: the step of help that comes by
 * itself (1 or 2), `pulse` for the help button, or nothing.
 * @param {ReturnType<typeof newVisit>} visit @param {Push} push @param {string} position
 * @param {number} fewest pushes of the plan @returns {1|2|'pulse'|null}
 */
export function wander(visit, push, position, fewest) {
  visit.recent = [...visit.recent, push].slice(-4);
  if (visit.play > 0) {
    visit.play -= 1;
    return null;
  }
  if (toAndFro(visit.recent)) {
    visit.play = WANDER.play;
    visit.recent = [];
    return null;
  }
  const times = (visit.positions.get(position) ?? 0) + 1;
  visit.positions.set(position, times);
  if (!visit.wandering) {
    if (times < WANDER.again && visit.pushes < WANDER.times * fewest) return null;
    visit.wandering = true;
    visit.since = 0;
    visit.given = 1;
    return 1;
  }
  visit.since += 1;
  if (visit.given === 1 && visit.since >= WANDER.more) {
    visit.given = 2;
    return 2;
  }
  return visit.given === 2 ? 'pulse' : null;
}

/** Counts a push for looking: after three without a look, twice, the finger that rests is shown once,
 * after the next push. @param {ReturnType<typeof newVisit>} visit @returns {boolean} show it now */
export function forgotToLook(visit) {
  if (visit.remind) {
    visit.remind = false;
    visit.reminded = true;
    return true;
  }
  visit.unseen = visit.lookedNow ? 0 : visit.unseen + 1;
  visit.lookedNow = false;
  if (visit.unseen >= WANDER.unseen) {
    visit.unseen = 0;
    visit.spells += 1;
    visit.remind = visit.spells >= WANDER.twice && !visit.reminded;
  }
  return false;
}
