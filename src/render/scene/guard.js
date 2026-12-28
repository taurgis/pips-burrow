/**
 * @file A part of the board that throws is left out for the rest of the level and
 * reported. Everybody still ends where the state says.
 */

import { createGuard as guardOf } from 'pips-engine/world/guard.js';

/** Throws it again outside the frame, so that crash reports see it. */
function later(error) {
  globalThis.setTimeout(() => {
    throw error;
  });
}

/** The guard of the engine, which here throws again by default. @param {(error: unknown) => void} [report] */
export const createGuard = (report = later) => guardOf(report);
