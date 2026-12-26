/**
 * @file Somebody goes round the bend, where nobody can see them: paws scuffle
 * behind the earth, a soft thud a row lower (or higher), and a small muffled
 * word from whoever it is. That is how a child knows they are still there. The
 * form of a sound is in `sounds/board.js`.
 */
import { noise, tone } from 'pips-engine/audio/steps.js';
import { voiceOf, weightOf, WHO } from '../sounds/animals.js';

const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

export default {
  bend: {
    by: 'animal', forms: WHO, trim: 2, target: -27, limits: [1.1, 0.02, 0.5],
    plan: (k, rng, { animal } = {}) => {
      const weight = weightOf(animal);
      return [
        // on the way to the edge: quick paws behind the earth
        ...[0, 0.1, 0.2].map((at, i) => noise(at, 0.05, around(rng, i % 2 ? 900 : 1300), 0.2 - weight * 0.05)),
        // the hop down, or up
        tone(0.5, 0.11, around(rng, 300 - weight * 120, 0.05), 120, 0.07 + weight * 0.02),
        noise(0.5, 0.08, around(rng, 1100 - weight * 300), 0.4),
        noise(0.52, 0.04, around(rng, 2400), 0.14),
        // and on again
        ...[0.66, 0.76].map((at) => noise(at, 0.045, around(rng, 1200), 0.14)),
        ...voiceOf(k, animal, 0.58, 0.45),
      ];
    },
  },
};
