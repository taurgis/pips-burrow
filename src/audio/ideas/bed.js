/** @file The sound of Pip's bed (docs/design.md section 4); the form is in `../sounds/board.js`. */
import { glide, noise, note, whoosh } from 'pips-engine/audio/steps.js';

const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

export default {
  // Pip lies down: the blanket slides up, a small yawn, and one note to sleep on.
  bed: {
    trim: 1, target: -25, limits: [1.4, 0.02, 0.45],
    plan: (k, rng) => [
      whoosh(0, 0.4, around(rng, 900), 1900, 0.14, 0.8),
      noise(0.06, 0.05, around(rng, 2400), 0.08),
      glide(0.3, 0.24, around(rng, 430, 0.04), 640, 0.07, 'triangle'),
      glide(0.52, 0.36, around(rng, 640, 0.04), 350, 0.06, 'triangle'),
      note('kalimba', k(0), 0.8, 0.3, 0.22, rng),
    ],
  },
};
