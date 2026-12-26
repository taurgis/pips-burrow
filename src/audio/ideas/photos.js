/** @file The sound of the photo (design.md section 4): a camera that clicks when a tunnel looks like it. */

import { noise, tone } from 'pips-engine/audio/steps.js';

const around = (rng, value, spread = 0.06) => value * (1 - spread + rng() * spread * 2);

export default {
  // The shutter: two dry clicks and a short wind-on. It comes just after the chime of the home.
  photo: {
    lead: 0.3, trim: 2.29, target: -23, limits: [0.5, 0.03, 0.55],
    plan: (k, rng) => [
      noise(0, 0.018, around(rng, 3400), 0.5),
      tone(0, 0.03, around(rng, 1900), 900, 0.12, 'triangle', 0.002),
      noise(0.075, 0.03, around(rng, 2200), 0.42),
      tone(0.077, 0.045, around(rng, 1300), 620, 0.1, 'triangle', 0.002),
      ...[0.15, 0.185, 0.22, 0.255].map((at, i) => noise(at, 0.022, around(rng, 1600 + i * 140), 0.14)),
    ],
  },
};
