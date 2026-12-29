/**
 * @file The shape of the game: two hundred levels in twenty parts of ten, each
 * part in one place of the journey (docs/level-plan.md section 2), and which
 * levels are open (docs/design.md section 9). Pure facts.
 */

import { createJourney, partByPart } from 'pips-engine/shared/journey.js';

/** @typedef {import('../contracts.js').PlaceName} PlaceName */

export const LEVELS_PER_PART = 10;

/** The place of each part, in playing order. */
export const PARTS = Object.freeze(/** @type {PlaceName[]} */ ([
  'meadow', 'meadow', 'patch', 'patch', 'patch', 'roots', 'roots', 'roots', 'stream', 'stream',
  'stream', 'autumn', 'autumn', 'autumn', 'evening', 'evening', 'evening', 'feast', 'feast', 'feast',
]));
/**
 * Levels 1 to 4 teach pushing, homes, looking first and the third tunnel, and open one at a time. A part
 * opens when eight of the ten levels of the part before it are solved. Within a part the first level comes
 * first; after it a level is open when at most two before it in that part are unsolved. A solved level
 * stays open. Next is the first open unsolved level after the highest one that was solved, else the first
 * open unsolved one.
 */
export const { partOf, levelAt, isOpen, nextLevel, otherLevel, completedPart, finishedParts } = createJourney({
  size: LEVELS_PER_PART, firstLessons: 4, rule: partByPart({ opensNext: 8, mayMiss: 2 }),
});
/** @returns {PlaceName|undefined} nothing for a level past the journey */
export const placeOf = (levelId) => PARTS[partOf(levelId) - 1];
