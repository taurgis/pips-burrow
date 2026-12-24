/**
 * @file Small sums that every animal's poses use: eases, blinking, looking
 * about. All from the time alone, so that a picture can be made of any moment.
 */

/** @typedef {import('./quad-pose.js').Shape} Shape */
/**
 * What a pose is read with. `t`: the time, shifted per animal. `seed`: a number
 * of its own, so that two rabbits do not move together. `calm`: calm motion.
 * `still`: nothing that it does by itself (the balls of the gap test).
 * @typedef {{ t: number, seed: number, calm: boolean, still?: boolean }} Moment
 */

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** 0 before `from`, 1 after `to`, smooth between. */
export const ease = (from, to, x) => {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Up and down again between `from` and `to`. */
export const arch = (from, to, x) => Math.sin(Math.PI * clamp01((x - from) / (to - from)));

/** A number from 0 to 1 that stays the same for the same two. */
export function chance(a, b) {
  const v = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * Every `every` seconds something may happen for `long` of them: how far into it
 * we are (0 to 1), or -1 when nothing is going on.
 */
export function now(t, seed, every, long, often = 0.7) {
  const at = t / every + seed * 0.37;
  const n = Math.floor(at);
  if (chance(seed, n) > often) return -1;
  const start = chance(seed + 3, n) * (1 - long / every);
  const k = (at - n - start) * (every / long);
  return k < 0 || k > 1 ? -1 : k;
}

/** Eyes that shut for a moment every few seconds. */
export function blink(s, { t, seed }) {
  const k = now(t, seed + 11, 3.1, 0.18, 0.85);
  if (k >= 0) s.eyes *= 1 - 0.92 * Math.sin(Math.PI * k);
}

/** What every standing animal does: it breathes. In calm motion that is all. */
export function breathe(s, { t, seed }) {
  const b = Math.sin(t * 2.1 + seed * 1.7);
  s.squash -= b * 0.014;
}

/** The head turns to somewhere, stays a while, and comes back. */
export function lookAbout(s, { t, seed }, every = 4.3, far = 0.5) {
  const k = now(t, seed, every, 1.8);
  if (k < 0) return;
  const side = chance(seed + 7, Math.floor(t / every + seed * 0.37)) < 0.5 ? -1 : 1;
  s.headYaw += side * far * ease(0, 0.25, k) * (1 - ease(0.75, 1, k));
}

/** A wing beat: 1 is up, -1 down, `beats` counted from a start with the wings up. The stroke down is quicker
 *  than the way up again, as in any flying animal. @param {number} beats @returns {number} */
export function wingBeat(beats) {
  const v = beats - Math.floor(beats);
  return v < 0.45 ? Math.cos((Math.PI * v) / 0.45) : -Math.cos((Math.PI * (v - 0.45)) / 0.55);
}
