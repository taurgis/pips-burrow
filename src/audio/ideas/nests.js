/** @file The sound of the little ones (docs/design.md section 4); the form is in `../sounds/board.js`. */
import { noise, note, whoosh } from 'pips-engine/audio/steps.js';

const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

export default {
  // The little one is in its nest: straw rustles, and two small high notes.
  nest: {
    trim: 0.83, target: -25, limits: [0.8, 0.02, 0.45],
    plan: (k, rng) => [
      ...[0, 0.05, 0.09, 0.15].map((at, i) => noise(at, 0.04, around(rng, i % 2 ? 2600 : 3800), 0.2 - i * 0.02)),
      whoosh(0.01, 0.2, around(rng, 1800), 2900, 0.08, 0.9),
      note('kalimba', k(2), 0.16, 0.1, 0.24, rng),
      note('kalimba', k(4), 0.27, 0.14, 0.26, rng),
    ],
  },
};
