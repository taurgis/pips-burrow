/**
 * @file Makes the first Play quick. Once the start screen is up, what the first
 * level needs is prepared behind it, one small step at a time. A tap on Play
 * stops it; what is left is then done as the level opens.
 */

/** Time for the page between two steps, after it has had a frame. */
const GAP_MS = 40;

/** @param {() => Iterable<() => unknown>} plan the steps, asked for when it starts */
export function createWarmUp(plan) {
  let stopped = false;

  /** A hidden page gives no frames, so nothing is prepared until it is seen. */
  const breathe = () => new Promise((resolve) => {
    window.requestAnimationFrame(() => window.setTimeout(resolve, GAP_MS));
  });

  async function run() {
    for (const step of plan()) {
      await breathe();
      if (stopped) return;
      await step();
    }
  }

  return {
    start() {
      // Only a head start: whatever fails here is done again, and reported, on Play.
      run().catch((error) => console.warn('The level was not prepared ahead', error));
    },
    stop() {
      stopped = true;
    },
  };
}
