/**
 * @file Work in small steps, so that no one step holds up the page. Once the
 * start screen is up, what the first level needs is prepared behind it. A tap
 * that opens a level stops that and makes what is left ready, step by step, with
 * the screen still in front (`level-stage.js`).
 */

/** Time for the page between two steps, after it has had a frame. */
const GAP_MS = 40;

/**
 * @param {() => Iterable<() => unknown>} plan the steps, asked for when it starts
 * @param {{ gap?: number, budget?: number }} [pace] `gap`: milliseconds after a
 *   frame before the next step. `budget`: short steps share a frame until they
 *   have taken this many milliseconds together; 0 gives every step its own.
 */
export function createWarmUp(plan, { gap = GAP_MS, budget = 0 } = {}) {
  let stopped = false;

  /** A hidden page gives no frames, so nothing is prepared until it is seen. */
  const breathe = () => new Promise((resolve) => {
    window.requestAnimationFrame(() => window.setTimeout(resolve, gap));
  });

  async function run() {
    let spent = Infinity;
    for (const step of plan()) {
      if (spent >= budget) {
        await breathe();
        spent = 0;
      }
      if (stopped) return;
      const from = window.performance?.now() ?? 0;
      await step();
      spent += (window.performance?.now() ?? 0) - from;
    }
  }

  return {
    /** @returns {Promise<void>} when the last step is done, or at the step after `stop` */
    start() {
      // Only a head start: whatever fails here is done again, and reported, as the level opens.
      return run().catch((error) => console.warn('The level was not prepared ahead', error));
    },
    stop() {
      stopped = true;
    },
  };
}
