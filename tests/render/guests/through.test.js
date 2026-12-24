/**
 * Nothing of a guest goes through anything else of it: every closed lump of
 * every part against every other that is not joined to it (through.js), over
 * its day, its tap and its arrival. A pair may brush by `BRUSH`, or be as deep
 * as it was built. What is meant to go deeper stands in `MEANT`, each no deeper
 * than it did when it was looked at.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { MADE } from './drawn.js';
import { meetings } from './through.js';

const BRUSH = 0.03;
/** How much deeper than as built a pair that was put together so may get. */
const GIVE = 0.015;
/** Seconds between two pictures of its day, and of its tap and arrival. */
const EVERY = { day: 0.1, run: 0.05 };

/** @type {Record<string, Record<string, number>>} */
const MEANT = {
  // The legs under the belly, as a bird that bobs or an animal that walks has them.
  kingfisher: { 'footL in body': 0.055, 'footR in body': 0.055 },
  waterVole: {
    'footL in body': 0.065, 'footR in body': 0.07, 'body in footL': 0.035, 'body in footR': 0.04,
    // The root of the tail, and the paws that wash its face.
    'tail in body': 0.05, 'armL in head': 0.045, 'armR in head': 0.048,
  },
  hamster: {
    'footL in body': 0.065, 'footR in body': 0.072,
    // Full pouches reach back to its shoulders, and its paws are at them and its face.
    'cheekL in body': 0.057, 'cheekR in body': 0.057, 'body in cheekL': 0.033,
    'armL in head': 0.045, 'armR in head': 0.045, 'armL in cheekL': 0.035, 'armR in cheekR': 0.035,
  },
  marmot: {
    'legFL in body': 0.093, 'legFR in body': 0.098, 'legHL in body': 0.104, 'legHR in body': 0.105, 'body in legFR': 0.047,
    // Its chin on its breast.
    'jaw in body': 0.08,
  },
  puffin: { 'legL in body': 0.087, 'legR in body': 0.083 },
  platypus: { 'legHL in body': 0.045, 'legHR in body': 0.05 },
  // The chin on the chest as it sits up.
  prairieDog: { 'legHL in body': 0.071, 'legHR in body': 0.07, 'jaw in body': 0.05 },
  // The head drawn in under the shell.
  gopherTortoise: { 'head in body': 0.054, 'legHL in body': 0.04, 'body in legHL': 0.043 },
  armadillo: { 'legHL in body': 0.091, 'legHR in body': 0.091 },
  // The legs into the body, and the paws at the ankles.
  wombat: {
    'frontR in body': 0.058, 'backLPaw in backL': 0.038, 'backRPaw in backR': 0.038,
    'frontLPaw in frontL': 0.035, 'frontRPaw in frontR': 0.035,
  },
  aardvark: { 'body in backL': 0.04 },
};

for (const name of MADE) {
  test(`${name}: nothing of it goes through anything else of it`, (t) => {
    const meant = MEANT[name] ?? {};
    const wrong = [];
    for (const [pair, { deep, built, what, at }] of meetings(name, EVERY)) {
      const most = Math.max(BRUSH, built + GIVE, meant[pair] ?? 0);
      if (deep > most) wrong.push(`${pair}: ${deep.toFixed(3)}, may be ${most.toFixed(3)} (${what} at ${at.toFixed(2)} s)`);
    }
    t.diagnostic(`${name}: ${wrong.length} too deep`);
    assert.deepEqual(wrong, []);
  });
}
