/**
 * @file The sound of the queue: who waits behind moves up to the front.
 */
import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { noise, tone, whoosh } from 'pips-engine/audio/steps.js';

const hz = midiToFrequency;
const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

export default {
  // Three small steps through the grass and a soft "your turn".
  queue: {
    trim: 2.04, target: -28, limits: [0.6, 0.02, 0.4],
    plan: (k, rng) => [
      ...[0, 0.12, 0.24].flatMap((at) => [
        noise(at, 0.06, around(rng, 1500), 0.24),
        whoosh(at, 0.07, around(rng, 900), 1400, 0.14, 1.4),
      ]),
      tone(0.34, 0.14, hz(k(2)), hz(k(3)), 0.07, 'sine', 0.012),
    ],
  },
};
