/**
 * @file The scenery of what comes next, made while the child is still busy with
 * something else: the next place, and what stands in the next levels.
 * Built all at once at the tap it holds up the picture for longer than a step
 * may (docs/architecture.md, "No step blocks"); made ahead in small steps, the
 * tap only hangs it in.
 */

import { createWarmUp } from './warm-up.js';

/** Runs a plan in small steps and drops the one before: what it was for has passed. */
function latestOnly() {
  /** @type {ReturnType<typeof createWarmUp>|null} */
  let going = null;
  return (/** @type {() => Iterable<() => unknown>} */ plan) => {
    going?.stop();
    going = createWarmUp(plan);
    going.start();
  };
}

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {readonly import('../contracts.js').Level[]} deps.levels
 * @param {(name: import('../contracts.js').PlaceName) => import('../contracts.js').Place} deps.placeFor
 * @param {(plan: () => Iterable<() => unknown>) => void} [deps.run] a test passes its own, so that it needs no page
 */
export function createPlaceAhead({ board, levels, placeFor, run = latestOnly() }) {
  const found = (ids) => [...new Set(ids)].flatMap((id) => levels.find((level) => level.id === id) ?? []);

  /**
   * The places of these levels, but for the one on the screen.
   * @yields {() => unknown}
   * @param {import('../contracts.js').PlaceName} here @param {readonly (number|null)[]} ids
   */
  function* places(here, ids) {
    const names = new Set(found(ids).map((level) => level.place));
    names.delete(here);
    for (const name of names) yield* board.ahead?.(placeFor(name)) ?? [];
  }

  return {
    places,
    /**
     * Make ready now, one small step at a time, what the next level needs: its
     * place and what stands on its hill. One level only: the
     * board holds one level ahead, and a second would push it out.
     * @param {import('../contracts.js').Level} now @param {number} next
     */
    ready(now, next) {
      run(function* steps() {
        for (const level of found([next])) {
          if (level.id !== now.id) yield* board.ahead?.(placeFor(level.place), level) ?? [];
        }
      });
    },
    /** For the map: only the places. A child picks any level there.
     * @param {import('../contracts.js').PlaceName} here @param {readonly (number|null)[]} ids */
    map(here, ids) {
      run(() => places(here, ids));
    },
  };
}
