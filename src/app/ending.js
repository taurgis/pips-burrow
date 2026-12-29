/**
 * @file What happens when a level is solved: it is stored, everybody cheers,
 * the card comes, and a finished part ends calmly. The card gives the party a
 * moment first; a tap brings it at once. A tap ends the party.
 */

import { createParty } from 'pips-engine/feel/party.js';
import { otherLevel } from '../shared/campaign.js';
import { guard, waited } from 'pips-engine/app/guard.js';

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
  /** The time between the last push and its card. */
  const party = createParty();
  /** Counts up when the level is left, so that the end of a part is not heard later. */
  let run = 0;

  /** Everybody cheers, and `card` comes a moment later. @param {() => void} card */
  function celebrate(card) {
    partying = true;
    ui().partying(true);
    sound('solved');
    guard(() => board.party());
    party.start(card, { calm: board.calm === true });
  }

  return {
    /** The level is left or another one starts. */
    cancel() {
      run += 1;
      partying = false;
      party.drop();
    },
    /** @returns {boolean} the tap brought the card or ended the party */
    skip() {
      if (!party.skip() && !partying) return false;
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
      celebrate(() => {
        ui().solved({ isNew: false, last: false, earned: null, other: null, rest: tired ? 'limit' : null, own: true });
        shown();
      });
    },
    /**
     * @param {number} levelId
     * @param {string[]} moments what `core/feats.js` saw in this visit
     * @param {() => void} shown the card is up: fit the board round it
     */
    finish(levelId, moments, shown) {
      const count = solved().length;
      const { isNew, earned } = onSolved(levelId, moments);
      const rest = restNow();
      const mine = run;
      const result = { isNew, earned, rest, last: count >= live - 1 && solved().length >= live, other: otherLevel(solved(), live) };
      celebrate(async () => {
        ui().solved(result);
        shown();
        if (!earned) return;
        if ('feat' in earned) {
          sound('treasure');
          return;
        }
        // A finished part ends calmly.
        await waited(() => board.rest());
        if (mine === run) sound('hill');
      });
    },
    /** @param {number} dt */
    update(dt) {
      party.step(dt);
    },
  };
}
