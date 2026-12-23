/**
 * @file The shape of the game: two hundred levels in twenty parts of ten, each
 * part in one place of the journey (docs/level-plan.md section 2), and which
 * levels are open (docs/design.md section 9). Pure facts.
 */

/** @typedef {import('../contracts.js').PlaceName} PlaceName */

export const LEVELS_PER_PART = 10;

/** The place of each part, in playing order. */
export const PARTS = Object.freeze(/** @type {PlaceName[]} */ ([
  'meadow', 'meadow', 'patch', 'patch', 'patch', 'roots', 'roots', 'roots', 'stream', 'stream',
  'stream', 'autumn', 'autumn', 'autumn', 'evening', 'evening', 'evening', 'feast', 'feast', 'feast',
]));

/** @returns {number} the part of a level, from 1 */
export const partOf = (levelId) => Math.ceil(levelId / LEVELS_PER_PART);
/** @returns {PlaceName|undefined} nothing for a level past the journey */
export const placeOf = (levelId) => PARTS[partOf(levelId) - 1];
/** @returns {number} the level at place `n` of a part, both from 1 */
export const levelAt = (part, n) => (part - 1) * LEVELS_PER_PART + n;

/** Levels 1 to 4 teach pushing, homes, looking first and the third tunnel. */
const FIRST_LESSONS = 4;
/** So many levels of a part open the next one. */
const OPENS_THE_NEXT = 8;
/** A level is open with at most this many unsolved ones before it in its part. */
const MAY_BE_UNSOLVED = 2;

/** How many levels of a part are solved. */
function solvedIn(part, solved) {
  let count = 0;
  for (let n = 1; n <= LEVELS_PER_PART; n++) if (solved.includes(levelAt(part, n))) count += 1;
  return count;
}

/**
 * A part opens when eight of the ten levels of the part before it are solved.
 * Within a part the first level comes first; after it a level is open when at
 * most two before it in that part are unsolved. Levels 1 to 4 open one at a
 * time. A solved level stays open.
 *
 * @param {number} id @param {readonly number[]} solved
 */
export function isOpen(id, solved) {
  if (solved.includes(id)) return true;
  for (let lesson = 1; lesson < id && lesson <= FIRST_LESSONS; lesson++) if (!solved.includes(lesson)) return false;
  const part = partOf(id);
  if (part > 1 && solvedIn(part - 1, solved) < OPENS_THE_NEXT) return false;
  const first = levelAt(part, 1);
  if (id === first) return true;
  if (!solved.includes(first)) return false;
  let missing = 0;
  for (let before = first; before < id; before++) if (!solved.includes(before)) missing += 1;
  return missing <= MAY_BE_UNSOLVED;
}

/** The open levels that are not solved, in order. */
function waiting(solved, count) {
  const found = [];
  for (let id = 1; id <= count; id++) if (!solved.includes(id) && isOpen(id, solved)) found.push(id);
  return found;
}

/**
 * What Play and Next open: the first open unsolved level after the highest one
 * that was solved, else the first open unsolved one, else level 1.
 * @param {readonly number[]} solved @param {number} count how many levels are live
 */
export function nextLevel(solved, count) {
  const highest = solved.reduce((most, id) => (id <= count ? Math.max(most, id) : most), 0);
  const open = waiting(solved, count);
  return open.find((id) => id > highest) ?? open[0] ?? 1;
}

/** Another open unsolved level than the next one, for the small button on the
 *  solved card: the one after it, else the first. Null when there is none.
 *  @param {readonly number[]} solved @param {number} count */
export function otherLevel(solved, count) {
  const next = nextLevel(solved, count);
  const open = waiting(solved, count).filter((id) => id !== next);
  return open.find((id) => id > next) ?? open[0] ?? null;
}
