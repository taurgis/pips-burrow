/**
 * The gap test over hills of one's own, shaken and played, with every family and every extra. The
 * tests of the game take a few; `OWN_HILLS=200 node --import ./tests/helpers/register.mjs --test
 * tests/render/travel/own-clip.test.js` takes them all. Those who walk in while building are in
 * `move-in.test.js`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extraOf, familiesIn, levelOf } from '../../../src/core/own-hill.js';
import { createShake } from '../../../src/core/own-shake.js';
import { FAMILIES } from '../../../src/shared/hill.js';
import { good } from '../../../tools/clip/measure.mjs';
import { checkLevel } from '../../../tools/clip/ways.mjs';
import { madeUp, seeded, shaken } from '../../core/own-hills.mjs';
import { partOnly } from 'pips-engine/testing/part.mjs';

const HILLS = Number(process.env.OWN_HILLS) || 24;

const said = (report) => `gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}: ${report.closest.map((c) => `${c.room.toFixed(3)} ${c.scenario} ${c.who}`).join('; ')}`;

test(`nobody touches on ${HILLS} hills of one's own`, () => {
  const random = seeded(3);
  const seen = new Set();
  const bad = [];
  for (let n = 0; n < HILLS; n += 1) {
    const hill = madeUp(random);
    familiesIn(hill).forEach((family) => seen.add(family));
    seen.add(extraOf(hill));
    // A part: every hill is made, so that all of them are still seen to be there, and every sixth is walked.
    if (partOnly(import.meta.url) && n % 6) continue;
    const mix = shaken(createShake, hill, 1 + (n % 3), n + 1);
    const level = levelOf(hill, n + 1, mix);
    const report = checkLevel(level, { quick: true });
    if (!good(report)) bad.push(`${level.rows.join('/')} ${level.out ?? ''} ${level.shafts ?? ''}: ${said(report)}`);
  }
  assert.deepEqual(bad.slice(0, 5), [], `${bad.length} hills`);
  for (const part of [...FAMILIES, 'shaft', 'mouse', 'badger']) assert.ok(seen.has(part), part);
});
