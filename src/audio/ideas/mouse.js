/** @file The mouse says hello when it has new neighbours (the form is that of `sounds/board.js`). */
import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { noise, tone } from 'pips-engine/audio/steps.js';
import { voiceOf } from '../sounds/animals.js';

const hz = midiToFrequency;

export default {
  // Two tiny steps and its squeak, high and soft.
  mouse: {
    trim: 2.41, target: -27, limits: [0.6, 0.01, 0.35],
    plan: (k, rng) => [
      noise(0, 0.02, 3200, 0.1),
      noise(0.05, 0.02, 2900, 0.08),
      tone(0.08, 0.05, hz(k(2)), hz(k(4)), 0.035, 'triangle', 0.008),
      ...voiceOf(k, 'mouse', 0.12 + rng() * 0.02, 1.2),
    ],
  },
};
