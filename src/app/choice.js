/**
 * @file Who of the two outside goes in next: what a tap on one of them does, and what help that
 * means one of them does (docs/design.md section 4). In a queue only the front one goes in, so
 * there is nothing to choose.
 */

import { guard } from 'pips-engine/app/guard.js';

/** @typedef {import('../contracts.js').Push} Push */

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {() => { session: import('../contracts.js').Session, who: 0|1 }} deps.play the level on the screen
 * @param {(where: Push, why: import('../contracts.js').Why) => void} deps.refuse
 * @param {(name: string) => void} deps.sound
 * @param {(who: 0|1) => void} deps.changed the child chose the other one
 */
export function createChoice({ board, play, refuse, sound, changed }) {
  const two = () => play().session.state.out.length > 1;

  /** @param {0|1} who */
  function pick(who) {
    play().who = who;
    guard(() => board.choose(who));
  }

  return {
    two,
    /** @param {number} way @param {import('../contracts.js').Side} side @returns {Push} */
    pushOf: (way, side) => (two() ? { way, side, who: play().who } : { way, side }),
    /** Somebody on the grass was tapped. @param {0|1} who */
    tapped(who) {
      const { queue } = play().session.level;
      if (queue && who) {
        refuse({ way: 0, side: 0, who }, 'queue');
        return;
      }
      // With one outside, and at the front of a queue, a tap only makes them wave.
      if (queue || !two()) {
        guard(() => board.choose(who));
        return;
      }
      const other = who !== play().who;
      // What help pointed at was meant for the one before.
      if (other) guard(() => board.help(null));
      pick(who);
      sound('choose');
      if (other) changed(who);
    },
    /** Help that means one of the two chooses that one, so that the ring tells the truth.
     * @param {import('../contracts.js').Help} help */
    helped(help) {
      const who = 'push' in help ? help.push.who : 'who' in help ? help.who : undefined;
      if (who !== undefined && who !== play().who) pick(/** @type {0|1} */ (who));
    },
  };
}
