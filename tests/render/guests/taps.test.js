/**
 * The guests of parts 14 to 20, tapped at every moment (docs/plan.md, K3):
 * guests.test.js taps at five moments of the day, and a hurry or a turn that
 * flips shows only at others. Here a tap comes every 0.2 seconds of what they
 * do at a tap and of their arrival.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { depthIn } from '../../../src/render/guests/burrow.js';
import { KINDS } from '../../../src/render/guests/index.js';
import { FRAME, furthest, one } from './drawn.js';

const NAMES = ['wombat', 'fennec', 'kiwi', 'aardvark', 'beeEater', 'meerkats', 'vixen'];

/** The limits of guests.test.js for a tap, and for brushing the earth. */
const STEP = 0.128;
const BRUSH = 0.03;
/** Long enough for any going over, and for the first turn after it. */
const WATCH = 2;

for (const name of NAMES) {
  test(`${name}: a tap at any moment neither hurries it nor puts it into its home`, (t) => {
    const { guest, vertices, own, part } = one(name);
    const { earth = [] } = KINDS[name];
    let most = 0;
    for (const what of /** @type {const} */ (['act', 'arrive'])) {
      const long = what === 'act' ? guest.long : guest.arrive.long;
      for (let at = 0; at < long; at += 0.2) {
        guest.pose('live', 3);
        guest.pose(what, 0);
        guest.pose(what, at);
        let before = vertices();
        for (let after = 0; after <= WATCH; after += FRAME) {
          guest.pose('act', after);
          const now = vertices();
          const where = `${name}: ${after.toFixed(2)} s after a tap at ${at.toFixed(1)} s of ${what}`;
          const step = furthest(before, now);
          most = Math.max(most, step);
          assert.ok(step < STEP, `${where}, ${step.toFixed(3)}`);
          now.forEach((v, i) => {
            if (!v || !own[i]) return;
            for (const home of earth) {
              const depth = depthIn(home, [v.x, v.y, v.z]);
              assert.ok(depth <= BRUSH, `${where}: ${part[i]} ${depth.toFixed(3)} into the earth`);
            }
          });
          before = now;
        }
      }
    }
    t.diagnostic(`${name}: ${most.toFixed(3)}`);
  });
}
