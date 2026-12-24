/**
 * @file The shelduck's numbers: it waddles on two legs, one after the other,
 * each foot on the ground for more than half of the stride, and it never runs
 * in the hill (docs/research/animals.md). All of its movement is in its figure:
 * the whole of it is not moved, so that a foot that stands stays where it is.
 */

/** @type {import('./index.js').Gait} */
export default {
  stride: 0.42,
  duty: 0.62,
  phase: { L: 0, R: 0.5 },
  speed: 1.5,
  hop: 0.12,
  pivot: 0.3,
  crouch: 0.2,
  land: 0.22,
};
