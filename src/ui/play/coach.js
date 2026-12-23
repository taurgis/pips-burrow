/**
 * @file What Pip says. A stand-in from package A0: he speaks when something
 * cannot be done and when somebody else wants him to. Package ON makes the coach
 * (docs/onboarding.md, docs/plan.md).
 */

/** @param {import('../../contracts.js').PlayCallbacks} callbacks */
export function createCoach(callbacks) {
  /** @type {string|null} */
  let line = null;
  return {
    /** The key of what stands in his bubble, or null. */
    get line() { return line; },
    /** @param {string|null} key @param {import('../../contracts.js').PipMood} [mood] */
    say(key, mood = 'talk') {
      if (key === line) return;
      line = key;
      if (key) callbacks.onPipSay(key, mood);
    },
  };
}
