/**
 * @file The lids over the holes of a shaft. A lid is shut while anybody stands on
 * it, and slides open just before somebody climbs through (docs/architecture.md,
 * "Nobody passes through anybody"). When it has to be open follows from where the
 * climbers are.
 */

/** @typedef {import('../../contracts.js').Layout} Layout */

/** Seconds a lid takes to slide, and how often the climbers are looked at. */
const SLIDE = 0.15;
const STEP = 0.02;
/** How much of the way up somebody on a ladder takes, ears and all, and how far a paw may reach down. */
const TALL = 1.1;
const REACH = 0.08;

const clamp = (/** @type {number} */ k) => Math.min(1, Math.max(0, k));

/**
 * How far each lid is open at a moment of a push through the shaft at `column`.
 * @param {Layout} layout @param {Map<number, import('./track.js').Track>} tracks
 * @param {number} column x of the shaft @param {number} end when everybody rests
 * @returns {(t: number) => number[]}
 */
export function hatchesOf(layout, tracks, column, end) {
  const lids = (layout.hatches ?? []).map(([low, high]) => ({
    low: low[1], top: high[1], here: column > low[0] - 0.02 && column < high[0] + 0.02,
    /** @type {[number, number][]} */ times: [],
  }));
  for (let t = 0; t <= end; t += STEP) {
    for (const track of tracks.values()) {
      const { x, y, z, how, k } = track.sample(t);
      // only who hangs on the ladder needs a lid open; who stands or leaps is above it
      if (how !== 'climb' || k < 0.5 || Math.abs(x - column) > 0.3 || z > 0.3) continue;
      for (const lid of lids) {
        if (!lid.here || y > lid.top + REACH || y + TALL < lid.low) continue;
        const last = lid.times[lid.times.length - 1];
        if (last && t - last[1] < 2 * SLIDE) last[1] = t;
        else lid.times.push([t, t]);
      }
    }
  }
  return (t) => lids.map((lid) => lid.times.reduce((open, [from, to]) => (
    Math.max(open, Math.min(clamp((t - from + SLIDE) / SLIDE), clamp((to + SLIDE - t) / SLIDE)))), 0));
}
