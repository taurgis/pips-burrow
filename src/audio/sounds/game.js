/** @file The moments around the hill: solved, a guest that moves in, a treasure, the buttons and a touch. */
import { note, noise, whoosh, pop, tone } from 'pips-engine/audio/steps.js';

export const GAME_SOUNDS = {
  // All at home: a run up and a warm chord. It waits for the last landing.
  solved: {
    telling: true, trim: 1.08, target: -18, limits: [2, 0.2, 0.75], dip: [0.4, 1.5], lead: 0.35,
    plan: (k, rng) => [
      ...[0, 1, 2, 3, 4, 5].map((s, n) => note(n % 2 ? 'bell' : 'kalimba', k(s, -1), n * 0.09, 0.2, 0.42, rng)),
      note('bell', k(5, -1), 0.6, 0.8, 0.36, rng),
      note('bell', k(2, -1), 0.6, 0.8, 0.24, rng),
      note('marimba', k(0, -1), 0.6, 0.6, 0.36, rng),
    ],
  },
  // A guest digs its burrow in Pip's hill: three scrapes of earth and a little welcome.
  hill: {
    telling: true, trim: 1, target: -19, limits: [2, 0.15, 0.7], dip: [0.45, 1.6],
    plan: (k, rng) => [
      ...[0, 0.16, 0.32].flatMap((at) => [
        whoosh(at, 0.13, 2100, 800, 0.22, 1.6),
        noise(at + 0.02, 0.06, 1100 + rng() * 300, 0.22),
        tone(at, 0.08, 260, 150, 0.07),
      ]),
      ...[[2, 0.52], [4, 0.67], [3, 0.82], [5, 0.99]].map(([s, at]) => note('marimba', k(s, -1), at, 0.16, 0.42, rng)),
      note('bell', k(5), 1.01, 0.6, 0.26, rng),
      note('kalimba', k(2, -1), 1.02, 0.4, 0.22, rng),
    ],
  },
  // A treasure for a clever moment: glass-bright sparks.
  treasure: {
    telling: true, trim: 1.12, target: -19, limits: [2, 0.15, 0.7], dip: [0.5, 1.3],
    plan: (k, rng) => [
      ...[0, 2, 3, 5, 7].map((s, n) => note('bell', k(s), n * 0.11, 0.3, 0.3, rng)),
      ...[0, 2, 4].map((n) => noise(0.06 + n * 0.11, 0.07, 4800, 0.09)),
      note('marimba', k(0, -1), 0.55, 0.5, 0.36, rng),
      note('kalimba', k(8), 0.62, 0.4, 0.24, rng),
    ],
  },
  // Step back: three quick notes down and a soft sweep.
  undo: {
    trim: 0.58, target: -20, limits: [0.75, 0.15, 0.5],
    plan: (k, rng) => [
      ...[4, 2, 0].map((s, n) => note('kalimba', k(s, -1), n * 0.06, 0.1, 0.45, rng)),
      note('kalimba', k(2), 0.12, 0.08, 0.36, rng),
      whoosh(0, 0.24, 2900, 900, 0.34),
    ],
  },
  // A touch that has no sound of its own: one very quiet wooden tap, never more than ten a second.
  tick: {
    gap: 0.09, trim: 0.78, target: -33, limits: [0.25, 0.01, 0.2],
    plan: (k, rng) => [
      note('marimba', k(5), 0, 0.03, 0.14, rng),
      noise(0, 0.012, 2400, 0.06),
    ],
  },
  // A push, the moment the finger lets go: a soft shove of earth, before anybody is heard moving.
  nudge: {
    trim: 2.5, target: -27, limits: [0.4, 0.02, 0.4],
    plan: (k, rng) => [
      tone(0, 0.09, 300, 190, 0.05),
      noise(0, 0.05, 1200 + rng() * 300, 0.24),
      pop(0.012, 620, 0.05),
    ],
  },
  // Any other button: one soft wooden note, on either of two bars.
  button: {
    trim: 1.07, target: -23, limits: [0.45, 0.07, 0.4],
    plan: (k, rng) => [
      note(rng() < 0.5 ? 'marimba' : 'kalimba', k([0, 1, 2][Math.floor(rng() * 3)]), 0, 0.1, 0.34, rng),
      pop(0, 760, 0.03),
    ],
  },
};
