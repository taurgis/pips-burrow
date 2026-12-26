/** @file The badger grumbles when the row takes him along (the form is that of `sounds/board.js`). */
import { noise, tone, whoosh } from 'pips-engine/audio/steps.js';
import { voiceOf } from '../sounds/animals.js';

const around = (rng, value, spread = 0.08) => value * (1 - spread + rng() * spread * 2);

export default {
  // A heavy shuffle, two thuds of broad feet, and a low grumble.
  badger: {
    trim: 1.5, target: -26, limits: [0.8, 0.02, 0.45],
    plan: (k, rng) => [
      whoosh(0, 0.3, around(rng, 900), 600, 0.16, 1.2),
      ...[0.02, 0.2].flatMap((at) => [
        tone(at, 0.09, around(rng, 190), 100, 0.07),
        noise(at, 0.06, around(rng, 1100), 0.24),
      ]),
      ...voiceOf(k, 'badger', 0.12, 0.9),
    ],
  },
};
