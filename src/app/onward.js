/** @file Where a child can go from the level on the screen. */

import { isOpen, levelAt, nextLevel, PARTS } from '../shared/campaign.js';

/**
 * @param {Object} deps
 * @param {readonly import('../contracts.js').Level[]} deps.levels
 * @param {() => number[]} deps.solved
 * @param {() => number} deps.level the number of the level on the screen
 */
export function createOnward({ levels, solved, level }) {
  return {
    /** What Next will open once this level is solved. */
    comingUp: () => nextLevel([...solved(), level()], levels.length),
    /** Another unsolved level that is open, never the one on the screen: the next one up first. */
    elsewhere() {
      const open = levels.map(({ id }) => id)
        .filter((id) => id !== level() && !solved().includes(id) && isOpen(id, solved()));
      return open.find((id) => id > level()) ?? open[0] ?? null;
    },
    /** What the map can open: the first level of every part that is open. */
    onTheMap: () => PARTS.map((_, part) => levelAt(part + 1, 1)).filter((id) => isOpen(id, solved())),
  };
}
