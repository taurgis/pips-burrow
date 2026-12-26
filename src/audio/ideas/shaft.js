/** @file The shaft: a wooden lid slides aside, and small feet go up the rungs. In the form of `../sounds/board.js`. */

import { glide, noise, tone, whoosh } from 'pips-engine/audio/steps.js';

const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

export default {
  shaft: {
    trim: 3.34, target: -26, limits: [1.0, 0.02, 0.45],
    plan: (k, rng) => [
      // the lid: wood over wood, with a knock as it stops
      whoosh(0, 0.2, around(rng, 620), 980, 0.2, 2.2),
      glide(0, 0.16, around(rng, 170, 0.05), 140, 0.035, 'sawtooth'),
      noise(0.19, 0.025, around(rng, 800), 0.3),
      // four rungs, one after the other, each a little higher
      ...[0, 1, 2, 3].flatMap((i) => [
        tone(0.28 + i * 0.13, 0.07, around(rng, 430 + i * 55, 0.03), 330 + i * 45, 0.09, 'triangle', 0.004),
        noise(0.28 + i * 0.13, 0.015, around(rng, 1800), 0.16),
      ]),
    ],
  },
};
