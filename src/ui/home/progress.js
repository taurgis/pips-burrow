/**
 * @file What the start screen and the map show, worked out from the live levels
 * and the solved level numbers. No DOM.
 */

import { progressOf } from 'pips-engine/ui/walk/progress.js';
import { LEVELS_PER_PART, isOpen, nextLevel, partOf } from '../../shared/campaign.js';
import { guestOfPart } from '../../shared/guests.js';

/** @typedef {import('pips-engine/ui/walk/progress.js').Part} Part */

/** Where the child is, and the parts of ten with what is solved in them: the engine's. */
export const { partsOf, waitingLevel } = progressOf({ size: LEVELS_PER_PART, partOf, isOpen, nextLevel });

/** How many guests can sit beside Pip on the start screen. */
const BESIDE_PIP = 3;

/**
 * The guests of Pip's hill that sit beside Pip: the newest first, then those of
 * the parts furthest along.
 * @param {Part[]} parts
 * @param {import('../../contracts.js').Earned|null} newest
 */
export function guestsBeside(parts, newest) {
  const finished = parts.filter((part) => part.finished).map((part) => part.part).reverse();
  const last = newest && 'part' in newest && finished.includes(newest.part) ? newest.part : null;
  const order = last === null ? finished : [last, ...finished.filter((part) => part !== last)];
  return order.map((part) => guestOfPart(part)?.name).filter(Boolean).slice(0, BESIDE_PIP);
}
