/**
 * @file A part of the board that throws is left out for the rest of the level and
 * reported. Everybody still ends where the state says.
 */

/** Throws it again outside the frame, so that crash reports see it. */
function later(error) {
  globalThis.setTimeout(() => {
    throw error;
  });
}

/** @param {(error: unknown) => void} [report] */
export function createGuard(report = later) {
  const broken = new Set();
  return {
    /** A new level: every part may try again. */
    reset() {
      broken.clear();
    },
    /**
     * @template T
     * @param {string} part
     * @param {() => T} run
     * @returns {T|undefined}
     */
    safely(part, run) {
      if (broken.has(part)) return undefined;
      try {
        return run();
      } catch (error) {
        broken.add(part);
        report(error);
        return undefined;
      }
    },
  };
}
