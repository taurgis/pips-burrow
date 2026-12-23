/**
 * @file Every level of the game, in order and without a gap. A part of ten levels
 * lives in `part-NN.js` once it is made (docs/level-plan.md), and is added here
 * when it goes live.
 */

import { LEVELS as PART_01 } from './part-01.js';

/** @type {readonly import('../contracts.js').Level[]} */
export const LEVELS = [...PART_01];
