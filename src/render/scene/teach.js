/**
 * @file The hand that shows a tap, or a finger that rests (contracts.js,
 * `Board.hand`). Package ON takes this file over: what the board asks of it is
 * `show`, `what` and `sign`.
 */

import { arrowAt } from './targets.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {Parameters<import('../../contracts.js').Board['hand']>[0]} Shown */

/** The chest of somebody on the grass is about here, under the face. */
const CHEST = 0.15;
/** The hand stands a little in front of what it shows. */
const BEFORE = 0.3;

export function createTeach() {
  /** @type {Shown} */
  let shown = null;

  return {
    /** @param {Shown} what */
    show(what) {
      shown = what;
    },
    /**
     * Where the hand goes, in the shape of `Marks.hand`.
     * @param {Layout} layout
     * @returns {{ at: Point, rest?: boolean }|null}
     */
    sign(layout) {
      if (!shown) return null;
      if ('who' in shown) {
        const [x, y, z] = layout.outside[shown.who];
        return { at: [x, y + CHEST, z + BEFORE] };
      }
      const [x, y, z] = arrowAt(layout, shown.push);
      return { at: [x, y - 0.12, z + 0.2], rest: shown.rest };
    },
  };
}
