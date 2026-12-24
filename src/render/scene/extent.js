/**
 * @file What of one hill the camera has to keep in view beyond what follows from
 * its layout (fit.js): the crest of its mound, and whatever an idea puts in
 * front of those outside.
 */

import { lookOf } from '../places/dress.js';
import { moundOf } from '../places/hill.js';
import { meadow } from '../places/meadow.js';
import { smoothLine } from '../places/shapes.js';
import { BOARD_IDEAS } from './ideas/index.js';

/** @typedef {import('../../contracts.js').Level} Level */
/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('./fit.js').Extent} Extent */

/** @param {Level} level @param {Layout} layout @returns {Extent} */
export function extentOf(level, layout) {
  // The shape of the top follows from the level's number alone: any place gives the same one.
  const { knots } = moundOf(layout, lookOf(level, meadow));
  return {
    crest: Math.max(...smoothLine(knots, 56).map(([, y]) => y)),
    low: BOARD_IDEAS.flatMap((idea) => (idea.uses(level) && idea.keep ? idea.keep(level, layout) : [])),
  };
}
