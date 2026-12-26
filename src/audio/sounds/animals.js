/**
 * @file Who somebody is, for the ear: how heavy, and a small voice. Both are loosely after the real
 * animal (a rabbit's soft grunt, a mole's twitter, a hedgehog's snuffle, a toad's squeaky croak, an
 * otter's chirp, a shelduck's double quack, a bat's high ticks, a squirrel's chatter, a mouse's
 * squeak, a badger's rumble, a fox's yip), made small and friendly. Pitched sounds take their notes
 * from the key, so that a voice never sounds wrong over the tune.
 */
import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { noise, tone, glide } from 'pips-engine/audio/steps.js';

const hz = midiToFrequency;

/** 0 is as light as a mouse, 1 as heavy as a badger. A little one counts as its family. */
export const WEIGHT = Object.freeze({
  mouse: 0.1, bat: 0.2, squirrel: 0.35, mole: 0.4, toad: 0.5, rabbit: 0.55, pip: 0.6, shelduck: 0.65,
  hedgehog: 0.7, otter: 0.8, badger: 1,
});

/** Somebody whose name is not known weighs as much as a rabbit and says nothing. */
export const weightOf = (animal) => (Object.prototype.hasOwnProperty.call(WEIGHT, animal) ? WEIGHT[animal] : WEIGHT.rabbit);

/** Every form of a sound that depends on who it is. */
export const WHO = Object.freeze(Object.keys(WEIGHT).map((animal) => ({ animal })));

/** `f(k, i, octave)` is note `i` of the key in Hz. Each voice starts at 0 and takes under 0.3 s. */
const VOICES = {
  rabbit: (f) => [
    tone(0, 0.07, f(0, 0), f(1, 0), 0.09, 'triangle', 0.012),
    tone(0.09, 0.09, f(2, 0), f(1, 0), 0.08, 'triangle', 0.012),
  ],
  mole: (f) => [
    tone(0, 0.05, f(2, 1), f(4, 1), 0.06, 'sine', 0.008),
    tone(0.07, 0.05, f(3, 1), f(5, 1), 0.06, 'sine', 0.008),
    tone(0.14, 0.05, f(2, 1), f(3, 1), 0.05, 'sine', 0.008),
  ],
  hedgehog: () => [
    noise(0, 0.05, 1300, 0.2),
    noise(0.08, 0.05, 1100, 0.18),
    noise(0.19, 0.08, 1700, 0.24),
  ],
  toad: (f) => [
    glide(0, 0.09, f(0, 0), f(1, 0), 0.07, 'sawtooth'),
    glide(0.11, 0.13, f(1, 0), f(0, 0), 0.07, 'sawtooth'),
  ],
  otter: (f) => [
    tone(0, 0.11, f(1, 1), f(4, 1), 0.07, 'sine', 0.02),
    tone(0.14, 0.09, f(3, 1), f(2, 1), 0.06, 'sine', 0.012),
  ],
  shelduck: (f) => [
    glide(0, 0.1, f(2, 0), f(1, 0), 0.06, 'sawtooth'),
    glide(0.13, 0.12, f(2, 0), f(0, 0), 0.06, 'sawtooth'),
  ],
  bat: (f) => [
    tone(0, 0.035, f(7, 1), f(8, 1), 0.05, 'sine', 0.006),
    tone(0.06, 0.035, f(8, 1), f(9, 1), 0.05, 'sine', 0.006),
    noise(0.12, 0.02, 5200, 0.06),
  ],
  squirrel: (f) => [
    ...[0, 0.075, 0.15].map((at, i) => tone(at, 0.045, f(5 - i, 0), f(3 - i, 0), 0.07, 'triangle', 0.004)),
    noise(0, 0.02, 3000, 0.1),
  ],
  mouse: (f) => [
    tone(0, 0.08, f(5, 1), f(7, 1), 0.06, 'sine', 0.012),
    tone(0.1, 0.06, f(6, 1), f(7, 1), 0.05, 'sine', 0.012),
  ],
  badger: (f) => [
    glide(0, 0.28, f(0, -1), f(0, -1) * 0.9, 0.1, 'sawtooth'),
    noise(0.04, 0.05, 700, 0.16),
    noise(0.13, 0.05, 620, 0.14),
  ],
  pip: (f) => [
    tone(0, 0.08, f(0, 0), f(4, 0), 0.1, 'triangle', 0.012),
    tone(0.1, 0.1, f(3, 0), f(2, 0), 0.07, 'sine', 0.012),
  ],
};

/**
 * The steps of the voice of `animal`, `at` seconds on and `level` times as loud; nothing for a name
 * that has no voice. `k(index, octave)` is a note of the key.
 */
export function voiceOf(k, animal, at = 0, level = 1) {
  if (!Object.prototype.hasOwnProperty.call(VOICES, animal)) return [];
  const f = (index, octave) => hz(k(index, octave - 1));
  return VOICES[animal](f).map((step) => ({ ...step, at: step.at + at, peak: step.peak * level }));
}
