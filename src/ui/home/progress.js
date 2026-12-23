/**
 * @file What the start screen and the map show, worked out from the live levels
 * and the solved level numbers. No DOM.
 */

import { LEVELS_PER_PART, isOpen, nextLevel, partOf } from '../../shared/campaign.js';
import { guestOfPart } from '../../shared/guests.js';

/** @typedef {Pick<import('../../contracts.js').Level, 'id'|'place'|'dots'>} LiveLevel */
/** `open`: not solved and can be played. `ahead`: not yet. */
/** @typedef {{ id: number, state: 'done'|'open'|'ahead' }} Slot */
/**
 * `reached`: something of it can be played. `finished`: all ten are solved.
 * @typedef {{ part: number, place: import('../../contracts.js').PlaceName, slots: Slot[],
 *             reached: boolean, finished: boolean }} Part
 */

/** Where the child is: the first level that waits, or null when every live level is solved.
 *  @param {LiveLevel[]} levels @param {number[]} solved */
export function waitingLevel(levels, solved) {
  return levels.every((level) => solved.includes(level.id)) ? null : nextLevel(solved, levels.length);
}

/**
 * The live parts, in playing order.
 * @param {LiveLevel[]} levels in playing order @param {number[]} solved @returns {Part[]}
 */
export function partsOf(levels, solved) {
  const done = new Set(solved);
  /** @type {Map<number, Part>} */
  const parts = new Map();
  for (const { id, place } of levels) {
    const number = partOf(id);
    if (!parts.has(number)) parts.set(number, { part: number, place, slots: [], reached: false, finished: false });
    let state = /** @type {Slot['state']} */ ('ahead');
    if (done.has(id)) state = 'done';
    else if (isOpen(id, solved)) state = 'open';
    parts.get(number).slots.push({ id, state });
  }
  return [...parts.values()].map((part) => ({
    ...part,
    reached: part.slots.some((slot) => slot.state !== 'ahead'),
    finished: part.slots.length === LEVELS_PER_PART && part.slots.every((slot) => slot.state === 'done'),
  }));
}

/** Parts that follow each other in one place make one stretch of the way.
 *  @param {Part[]} parts */
export function stretches(parts) {
  /** @type {{ place: Part['place'], parts: Part[] }[]} */
  const found = [];
  for (const part of parts) {
    const last = found.at(-1);
    if (last?.place === part.place) last.parts.push(part);
    else found.push({ place: part.place, parts: [part] });
  }
  return found;
}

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
