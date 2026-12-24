/**
 * @file What happens when a level is solved: it is stored, everybody cheers,
 * the card comes, and a finished part ends calmly. A tap ends the party.
 */

import { LEVELS_PER_PART, otherLevel, PARTS } from '../shared/campaign.js';
import { guard, waited } from './guard.js';

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {() => import('../contracts.js').PlayUi} deps.ui
 * @param {(name: import('../contracts.js').SoundName) => void} deps.sound
 * @param {number} deps.live how many levels there are
 * @param {(levelId: number, moments: string[]) => { isNew: boolean, earned: import('../contracts.js').Earned|null }} deps.onSolved
 * @param {() => number[]} deps.solved
 * @param {() => import('../contracts.js').Rest} deps.restNow counts a solved level
 */
export function createEnding({ board, ui, sound, live, onSolved, solved, restNow }) {
  let partying = false;
  /** Counts up when the level is left, so that the end of a part is not heard later. */
  let run = 0;

  return {
    /** The level is left or another one starts. */
    cancel() {
      run += 1;
      partying = false;
    },
    /** @returns {boolean} the tap ended the party */
    skip() {
      if (!partying) return false;
      partying = false;
      guard(() => board.finish());
      ui().partying(false);
      return true;
    },
    /**
     * A hill of one's own is solved: everybody cheers, and nothing is stored or counted.
     * @param {boolean} tired today's time is used up
     * @param {() => void} shown
     */
    own(tired, shown) {
      partying = true;
      ui().partying(true);
      sound('solved');
      guard(() => board.party());
      ui().solved({ isNew: false, last: false, earned: null, other: null, rest: tired ? 'limit' : null, own: true });
      shown();
    },
    /**
     * @param {number} levelId
     * @param {string[]} moments what `core/feats.js` saw in this visit
     * @param {() => void} shown the card is up: fit the board round it
     */
    async finish(levelId, moments, shown) {
      const count = solved().length;
      const { isNew, earned } = onSolved(levelId, moments);
      const rest = restNow();
      const mine = run;
      partying = true;
      ui().partying(true);
      sound('solved');
      guard(() => board.party());
      ui().solved({
        isNew,
        earned,
        rest,
        last: count >= live - 1 && solved().length >= live,
        other: otherLevel(solved(), live),
        more: live < LEVELS_PER_PART * PARTS.length,
      });
      shown();
      if (!earned) return;
      if ('feat' in earned) {
        sound('treasure');
        return;
      }
      // A finished part ends calmly.
      await waited(() => board.rest());
      if (mine === run) sound('hill');
    },
  };
}
