/**
 * @file The gap test with the bat and the little ones in every place among all
 * the others: rabbits, moles, hedgehogs, bats and their little ones, with toads,
 * otters, shelducks, the mouse and the badger, mixed in hills of every size and with every way (shaft, bend, two outside, bed),
 * walked by every push from the start and a few ways on. The measure is that of
 * `npm run clip`; a little one is measured by its own balls, which are smaller
 * than those of its grown-up and not the same.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { act, pushes, start } from '../../../src/core/rules.js';
import { leanOf, planBack, planPush, restOf } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { createReport, good, measure } from '../../../tools/clip/measure.mjs';
import { shaped, sized } from '../../../tools/clip/boards.mjs';

const WHO = 'rbRtbMobHdbm*h#';
/** Pushes on from the start of every hill, after those from the start themselves. */
const ON = 6;

/** Hills of every size, filled from `WHO` in turn and shuffled by a small fixed chance. */
function hills(each) {
  let seed = 7;
  const next = () => {
    seed = (seed * 48271) % 2147483647;
    return seed;
  };
  // Of the hills with other ways every third in a short run, all of them in a long one.
  return [...sized(each), ...shaped(1).filter((_, i) => each > 1 || i % 3 === 0)]
    .map((level) => ({ ...level, rows: level.rows.map((row) => row.replace(/[rmh]/gi, () => WHO[next() % WHO.length])) }));
}

function walk(level) {
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  // The plan moves who is there; the measure asks body.js by name, and a little one has a name of its own.
  const named = crew.map((figure) => (figure.little ? { ...figure, animal: `little ${figure.animal}` } : figure));
  const report = createReport();
  const go = (plan, scenario) => measure(report, layout, /** @type {any} */ (named), plan, `${level.rows.join('/')} ${scenario}`);
  const still = (poses, scenario) => go({ end: 0, sample: () => ({ poses, springs: [0, 0] }) }, scenario);
  let state = start(hill);
  still(restOf(layout, state), 'at the start');
  for (const p of pushes(hill, state)) {
    const turn = act(hill, state, p);
    const name = `way ${p.way} side ${p.side}`;
    go(planPush(layout, turn, { crew }), name);
    go(planBack(layout, turn, { crew }), `${name}, back`);
    go(planPush(layout, turn, { crew, calm: true }), `${name}, calm`);
    still(leanOf(layout, p, 1, { crew, state }), `${name}, leaning`);
  }
  let seed = level.id;
  for (let i = 0; i < ON; i += 1) {
    const list = pushes(hill, state);
    seed = (seed * 48271) % 2147483647;
    const turn = act(hill, state, list[seed % list.length]);
    go(planPush(layout, turn, { crew }), `push ${i + 1}`);
    state = turn.state;
  }
  return report;
}

test('the bat and the little ones touch nobody and sink into nothing, in every place among the others', (t) => {
  let gap = Infinity;
  let depth = 0;
  const seen = new Set();
  // `CLIP_EACH=20 node --test` walks over three hundred hills.
  for (const level of hills(Number(process.env.CLIP_EACH ?? 1))) {
    for (const letter of level.rows.join('')) seen.add(letter);
    const report = walk(level);
    gap = Math.min(gap, report.gap);
    depth = Math.max(depth, report.depth);
    assert.ok(good(report), `${level.rows.join('/')}: gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}: ${report.closest.map((c) => `${c.room.toFixed(3)} ${c.scenario} ${c.who}`).join('; ')}`);
  }
  for (const letter of 'rmhbRMHtod*#') assert.ok(seen.has(letter), `no hill had ${letter}`);
  t.diagnostic(`gap ${gap.toFixed(3)} at least, depth ${depth.toFixed(3)} at most`);
});
