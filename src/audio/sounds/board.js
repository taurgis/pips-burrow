/**
 * @file What the hill does while a push plays. The form of a sound:
 *
 * - `plan(k, rng, detail)`: the steps (`audio/steps.js`); `k(index, octave)` is a note in the key.
 * - `trim`: a factor on the levels of the plan, set so that it lands on `target`.
 * - `target`: how loud its punch is in the mix, in LUFS (`tools/sound-levels.mjs`).
 * - `limits`: longest audible time in seconds, and the range of the dry peak on the effects bus.
 * - `forms`: details that change what it plays; the tests and the meter try each of them.
 * - `by`: the field of the detail that makes it another sound (two of them can play at once).
 * - `dip`: `[depth, seconds]`, how far the music steps back under it, and for how long.
 * - `telling`: it says what happened, so Pip does not talk through it.
 * - `lead`: seconds that it starts after the call.
 * - `gap`: seconds in which a second call is not heard (without it, 0.05).
 */
import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { note, noise, glide, whoosh, tone, bubble } from 'pips-engine/audio/steps.js';
import { voiceOf, weightOf, WHO } from './animals.js';

const hz = midiToFrequency;
const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

/** Every home that is right sounds one step higher, up to the seventh. */
const stepOf = (count = 1) => Math.min(7, Math.max(1, Math.round(count))) - 1;
/** The octave that keeps a chime between bright and shrill in every key. */
const chimeOctave = (k) => (k(0) >= 79 ? -1 : 0);

export const BOARD_SOUNDS = {
  // A finger holds and everybody leans: one soft creak of earth and wood, never again while it stays.
  lean: {
    gap: 0.3, trim: 1.84, target: -29, limits: [0.45, 0.02, 0.35],
    plan: (k, rng) => [
      glide(0, 0.24, around(rng, 210, 0.05), 290, 0.05, 'sawtooth'),
      noise(0.01, 0.02, around(rng, 1100), 0.18),
      noise(0.08, 0.018, around(rng, 1500), 0.13),
      noise(0.16, 0.02, around(rng, 950), 0.14),
      tone(0.02, 0.2, around(rng, 620), 760, 0.025, 'triangle', 0.05),
    ],
  },
  // Somebody goes in: a soft scrape past the earth.
  in: {
    trim: 1.84, target: -26, limits: [0.6, 0.02, 0.4],
    plan: (k, rng) => [
      whoosh(0, 0.34, around(rng, 1300), 700, 0.24, 1.6),
      noise(0.04, 0.05, around(rng, 2100), 0.12),
      noise(0.14, 0.05, around(rng, 1700), 0.1),
      noise(0.25, 0.04, around(rng, 1400), 0.08),
    ],
  },
  // The row moves up one place: small paws shuffle, one after the other.
  shove: {
    trim: 2.16, target: -26, limits: [0.7, 0.02, 0.4],
    plan: (k, rng) => [
      ...[0, 0.11, 0.22, 0.33].flatMap((at, i) => [
        noise(at, 0.09, around(rng, i % 2 ? 1100 : 1600), 0.3),
        whoosh(at, 0.09, around(rng, 900), 1500, 0.2, 1.4),
        tone(at, 0.06, around(rng, 290), 210, 0.04),
      ]),
    ],
  },
  // Out it pops: a cork of a sound that is deeper for a heavy one, then that one says something.
  pop: {
    by: 'animal', forms: WHO, trim: 2.11, target: -22, limits: [0.8, 0.04, 0.75],
    plan: (k, rng, { animal } = {}) => {
      const weight = weightOf(animal);
      const low = around(rng, 560 - weight * 340, 0.05);
      return [
        tone(0, 0.09, low, low * 3.4, 0.17, 'sine', 0.006),
        tone(0.004, 0.06, low * 3, low * 6, 0.035 + weight * 0.02, 'triangle', 0.004),
        noise(0, 0.03, 2600 - weight * 900, 0.3 + weight * 0.3),
        tone(0.01, 0.1 + weight * 0.08, low * 0.62, low * 0.4, 0.02 + weight * 0.05, 'triangle'),
        ...voiceOf(k, animal, 0.1, 1),
      ];
    },
  },
  // The mushroom springs: down a little, and boing.
  bounce: {
    trim: 1.69, target: -24, limits: [0.7, 0.03, 0.45],
    plan: (k, rng) => {
      const base = around(rng, 250, 0.05);
      return [
        noise(0, 0.03, 800, 0.2),
        tone(0.01, 0.09, base * 1.3, base * 0.9, 0.1, 'sine', 0.006),
        glide(0.08, 0.12, base, base * 2.6, 0.11, 'sine'),
        glide(0.2, 0.1, base * 2.6, base * 1.9, 0.08, 'sine'),
        glide(0.3, 0.12, base * 1.9, base * 2.4, 0.05, 'sine'),
        glide(0.09, 0.14, base * 2, base * 5, 0.025, 'triangle'),
      ];
    },
  },
  // Down on the grass: a pat, heavier for a heavy one, and a little breath of its voice.
  land: {
    by: 'animal', forms: WHO, trim: 1.73, target: -25, limits: [0.7, 0.03, 0.65],
    plan: (k, rng, { animal } = {}) => {
      const weight = weightOf(animal);
      return [
        tone(0, 0.09 + weight * 0.04, around(rng, 340 - weight * 160, 0.05), 110, 0.05 + weight * 0.02),
        noise(0, 0.1, around(rng, 1500 - weight * 400), 0.55 + weight * 0.1),
        noise(0.012, 0.06, around(rng, 3200), 0.34),
        noise(0.05, 0.04, around(rng, 2300), 0.16),
        ...voiceOf(k, animal, 0.09, 0.35),
      ];
    },
  },
  // On the grass as a ball: a hedgehog rolls, spines through the grass, faster at
  // first; an otter slides on its belly, one wet smooth glide with a few drops.
  roll: {
    by: 'animal', forms: [{ animal: 'hedgehog' }, { animal: 'otter' }],
    trim: 1.69, target: -27, limits: [1, 0.01, 0.3],
    plan: (k, rng, { animal } = {}) => (animal === 'otter' ? [
      whoosh(0, 0.34, 900, around(rng, 2400), 0.22, 2.2),
      whoosh(0.26, 0.42, around(rng, 2400), 700, 0.195, 2.2),
      ...[0.05, 0.3, 0.52].map((at) => bubble(at + rng() * 0.03, around(rng, 900, 0.15), 0.049)),
    ] : [
      whoosh(0, 0.62, 2600, 1500, 0.09, 0.8),
      ...[0, 0.06, 0.12, 0.19, 0.27, 0.36, 0.46, 0.57].map((at, i) => (
        noise(at, 0.035, around(rng, 2600, 0.25), 0.2 - i * 0.012))),
    ]),
  },
  // Turning round in the tunnel, a mole head over heels: a swish up and over.
  turn: {
    trim: 1.87, target: -27, limits: [0.55, 0.01, 0.35],
    plan: (k, rng) => [
      whoosh(0, 0.18, 700, around(rng, 2200), 0.2, 1.4),
      whoosh(0.17, 0.2, around(rng, 2200), 900, 0.17, 1.4),
      tone(0.06, 0.09, hz(k(0, -1)), hz(k(3, -1)), 0.06, 'sine', 0.02),
      noise(0.36, 0.035, 1000, 0.18),
    ],
  },
  // A home is right: its lamps go on, one chime, a step higher than the home before.
  home: {
    by: 'count', forms: [{ count: 1 }, { count: 2 }, { count: 3 }, { count: 4 }, { count: 5 }], telling: true, dip: [0.55, 0.9],
    trim: 1, target: -20, limits: [1.4, 0.1, 0.6],
    plan: (k, rng, { count = 1 } = {}) => {
      const step = stepOf(count);
      const octave = chimeOctave(k);
      return [
        noise(0, 0.012, 3600, 0.06),
        note('marimba', k(step, octave), 0, 0.14, 0.4, rng),
        note('kalimba', k(step + 2, octave), 0.07, 0.12, 0.3, rng),
        note('bell', k(step + 5, octave), 0.14, 0.35, 0.28, rng),
      ];
    },
  },
  // A home is no longer right: a small neutral breath out, no note that falls.
  open: {
    trim: 1.09, target: -29, limits: [0.6, 0.01, 0.3],
    plan: (k, rng) => [
      whoosh(0, 0.42, around(rng, 1100), 800, 0.18, 0.8),
      whoosh(0.02, 0.3, 2400, 1700, 0.07, 1),
    ],
  },
  // A push that cannot be done: one soft wooden "bom", never a buzzer.
  no: {
    trim: 1.21, target: -24, limits: [0.55, 0.07, 0.45],
    plan: (k, rng) => [
      note('marimba', k(1, -1), 0, 0.16, 0.22, rng),
      tone(0, 0.16, hz(k(1)), hz(k(0)), 0.14, 'triangle', 0.012),
      tone(0.004, 0.12, hz(k(3)), hz(k(2)), 0.05, 'sine', 0.012),
      noise(0.002, 0.04, 1200, 0.08),
    ],
  },
};
