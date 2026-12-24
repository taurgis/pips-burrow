/**
 * @file Every level of the game, in order and without a gap. A part of ten levels
 * lives in `part-NN.js` once it is made (docs/level-plan.md), and is added here
 * when it goes live.
 */

import { LEVELS as PART_01 } from './part-01.js';
import { LEVELS as PART_02 } from './part-02.js';
import { LEVELS as PART_03 } from './part-03.js';
import { LEVELS as PART_04 } from './part-04.js';
import { LEVELS as PART_05 } from './part-05.js';

/** @type {readonly import('../contracts.js').Level[]} */
export const LEVELS = [...PART_01, ...PART_02, ...PART_03, ...PART_04, ...PART_05];
