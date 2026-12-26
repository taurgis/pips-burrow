/**
 * @file What a guest of Pip's hill is heard doing (`GuestSound` in the contract). Small sounds: the
 * guest is what there is to see. Twenty species share them, so none is the call of one animal only.
 */
import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { noise, whoosh, tone, glide, bubbles } from 'pips-engine/audio/steps.js';

const hz = midiToFrequency;
const around = (rng, value, spread = 0.1) => value * (1 - spread + rng() * spread * 2);

export const GUEST_SOUNDS = {
  // A small foot on earth and grass.
  'guest-step': {
    trim: 2.65, target: -28, limits: [0.3, 0.02, 0.4],
    plan: (k, rng) => [
      noise(0, 0.06, around(rng, 1100), 0.3),
      noise(0.01, 0.05, around(rng, 2500), 0.16),
      tone(0, 0.08, around(rng, 560), 420, 0.05),
    ],
  },
  // A hop.
  'guest-hop': {
    trim: 1.23, target: -25, limits: [0.4, 0.04, 0.45],
    plan: (k, rng) => [
      tone(0, 0.15, around(rng, 520, 0.06), around(rng, 1040, 0.06), 0.18, 'sine', 0.012),
      noise(0, 0.025, 1500, 0.18),
    ],
  },
  // A call: a whistle up, and a shorter one after it.
  'guest-call': {
    trim: 1.24, target: -22, limits: [0.9, 0.04, 0.5],
    plan: (k, rng) => {
      const pitch = around(rng, 1150, 0.07);
      return [
        glide(0, 0.22, pitch, pitch * 1.55, 0.12, 'sine'),
        glide(0.004, 0.21, pitch * 2, pitch * 3.1, 0.025, 'triangle'),
        glide(0.27, 0.16, pitch * 1.45, pitch * 1.15, 0.1, 'sine'),
      ];
    },
  },
  // Water that is thrown about.
  'guest-splash': {
    trim: 2.04, target: -22, limits: [0.7, 0.05, 0.6],
    plan: (k, rng) => [
      noise(0, 0.1, 1700, 0.3),
      noise(0.05, 0.14, 900, 0.24),
      whoosh(0, 0.4, 2200, 600, 0.22),
      ...bubbles(rng, { at: 0.12, count: 3, gap: 0.08, freq: hz(k(2)), peak: 0.07 }),
    ],
  },
  // A bee that hums close by: low, with enough high in it for a phone.
  'guest-buzz': {
    trim: 1.94, target: -25, limits: [1, 0.03, 0.45],
    plan: (k, rng) => {
      const pitch = around(rng, 190, 0.05);
      return [
        glide(0, 0.34, pitch, pitch * 1.18, 0.07, 'sawtooth'),
        glide(0.33, 0.36, pitch * 1.18, pitch * 0.92, 0.07, 'sawtooth'),
        glide(0.004, 0.68, pitch * 4.06, pitch * 3.9, 0.04, 'sawtooth'),
        whoosh(0.02, 0.66, 1100, 900, 0.1, 4),
      ];
    },
  },
  // Wings: quick soft flaps that move away.
  'guest-flutter': {
    trim: 2.34, target: -27, limits: [0.8, 0.02, 0.35],
    plan: (k, rng) => [
      ...[0, 0.08, 0.16, 0.25, 0.35, 0.46].map((at, i) => (
        whoosh(at, 0.07, around(rng, 1100), 2400, 0.2 - i * 0.02, 1.2))),
    ],
  },
  // Digging: three scrapes and the earth that falls.
  'guest-dig': {
    trim: 3.0, target: -25, limits: [0.8, 0.03, 0.45],
    plan: (k, rng) => [
      ...[0, 0.18, 0.36].flatMap((at) => [
        whoosh(at, 0.12, around(rng, 2000), 700, 0.2, 1.6),
        noise(at + 0.03, 0.05, around(rng, 900), 0.22),
      ]),
      noise(0.52, 0.06, 1500, 0.1),
    ],
  },
  // A cricket, or a small bird: three high pulses.
  'guest-chirp': {
    trim: 1.51, target: -26, limits: [0.6, 0.02, 0.35],
    plan: (k, rng) => {
      const pitch = around(rng, 3100, 0.05);
      return [0, 0.11, 0.22].map((at) => tone(at, 0.07, pitch, pitch * 1.12, 0.1, 'sine', 0.012));
    },
  },
};
