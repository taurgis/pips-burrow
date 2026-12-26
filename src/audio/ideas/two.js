/**
 * @file The sound of two outside: somebody on the grass is chosen.
 */
import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { noise, tone } from 'pips-engine/audio/steps.js';

const hz = midiToFrequency;

export default {
  // "Me!": a little skip and two bright taps, the second one higher.
  choose: {
    trim: 1.5, target: -27, limits: [0.45, 0.02, 0.4],
    plan: (k, rng) => [
      noise(0, 0.025, 1500 * (0.9 + rng() * 0.2), 0.22),
      tone(0, 0.08, hz(k(1)), hz(k(2)), 0.09, 'sine', 0.006),
      tone(0.1, 0.13, hz(k(3)), hz(k(4)), 0.11, 'sine', 0.008),
      tone(0.104, 0.09, hz(k(3, 1)), hz(k(4, 1)), 0.025, 'triangle', 0.006),
    ],
  },
};
