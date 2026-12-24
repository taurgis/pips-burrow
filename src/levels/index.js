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
import { LEVELS as PART_06 } from './part-06.js';
import { LEVELS as PART_07 } from './part-07.js';
import { LEVELS as PART_08 } from './part-08.js';
import { LEVELS as PART_09 } from './part-09.js';
import { LEVELS as PART_10 } from './part-10.js';
import { LEVELS as PART_11 } from './part-11.js';
import { LEVELS as PART_12 } from './part-12.js';
import { LEVELS as PART_13 } from './part-13.js';
import { LEVELS as PART_14 } from './part-14.js';
import { LEVELS as PART_15 } from './part-15.js';
import { LEVELS as PART_16 } from './part-16.js';
import { LEVELS as PART_17 } from './part-17.js';
import { LEVELS as PART_18 } from './part-18.js';
import { LEVELS as PART_19 } from './part-19.js';
import { LEVELS as PART_20 } from './part-20.js';

/** @type {readonly import('../contracts.js').Level[]} */
export const LEVELS = [
  ...PART_01, ...PART_02, ...PART_03, ...PART_04, ...PART_05, ...PART_06, ...PART_07, ...PART_08, ...PART_09, ...PART_10,
  ...PART_11, ...PART_12, ...PART_13, ...PART_14, ...PART_15, ...PART_16, ...PART_17, ...PART_18, ...PART_19, ...PART_20,
];
