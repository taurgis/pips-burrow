/**
 * @file Small sums that every animal's poses use, from pips-engine (`creatures/`): eases, blinking,
 * looking about. All from the time alone, so that a picture can be made of any moment. The wing beat
 * of the bat and the shelduck is this game's own.
 */

export { arch, chance, clamp as clamp01, ease, now } from 'pips-engine/creatures/motion.js';
export { blinkNow as blink, breathe, lookAbout } from 'pips-engine/creatures/habits.js';

/** @typedef {import('pips-engine/creatures/habits.js').Moment} Moment */

/** A wing beat: 1 is up, -1 down, `beats` counted from a start with the wings up. The stroke down is quicker
 *  than the way up again, as in any flying animal. @param {number} beats @returns {number} */
export function wingBeat(beats) {
  const v = beats - Math.floor(beats);
  return v < 0.45 ? Math.cos((Math.PI * v) / 0.45) : -Math.cos((Math.PI * (v - 0.45)) / 0.55);
}
