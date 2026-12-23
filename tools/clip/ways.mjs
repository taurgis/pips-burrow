/**
 * Every way of playing one level that the gap test walks: the plan, every push
 * from the start, random ways off the plan, a finger that leans, and every push
 * taken back.
 */

import { act, pushes, start } from '../../src/core/rules.js';
import { leanOf, planBack, planPush, restOf } from '../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../src/shared/hill.js';
import { layoutOf } from '../../src/shared/layout.js';
import { createReport, measure } from './measure.mjs';

/** Random ways off the plan, and how many pushes each. */
const WAYS = 10;
const LENGTH = 8;

/** A small seeded chance, so that a failure can be played again. */
function chance(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Who goes through a shaft or a bend, or past a second one outside, is measured by package MW. */
export function plain(level) {
  return !level.shafts?.length && !level.bends?.some(Boolean) && (level.out ?? 'p').length === 1;
}

/**
 * @param {import('../../src/contracts.js').Level} level
 * @param {{ quick?: boolean }} [options] `quick`: fewer ways, for the tests of the game.
 */
export function checkLevel(level, { quick = false } = {}) {
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  const report = createReport();
  const push = (turn, scenario, options = {}) => measure(report, layout, crew, planPush(layout, turn, { crew, ...options }), scenario);
  const back = (turn, scenario, options = {}) => measure(report, layout, crew, planBack(layout, turn, { crew, ...options }), `${scenario}, back`);
  const still = (poses, scenario) => measure(report, layout, crew, { end: 0, sample: () => ({ poses, springs: [0, 0] }) }, scenario);
  const name = (p) => `way ${p.way} from ${p.side ? 'right' : 'left'}`;
  const first = start(hill);

  still(restOf(layout, first), 'standing at the start');
  let state = first;
  (level.plan ?? []).forEach((p, i) => {
    const turn = act(hill, state, p);
    push(turn, `plan ${i + 1}, ${name(p)}`);
    back(turn, `plan ${i + 1}`);
    push(turn, `calm plan ${i + 1}`, { calm: true });
    state = turn.state;
  });

  for (const p of pushes(hill, first)) {
    const turn = act(hill, first, p);
    push(turn, `from the start, ${name(p)}`);
    back(turn, `from the start, ${name(p)}`, {});
    push(turn, `calm, ${name(p)}`, { calm: true });
    back(turn, `calm, ${name(p)}`, { calm: true });
    for (const k of [0.25, 0.5, 0.75, 1]) still(leanOf(layout, p, k, { crew, state: first }), `lean ${k}, ${name(p)}`);
    // the finger lets go: the push starts from where they leaned
    push(turn, `from the lean, ${name(p)}`, { from: leanOf(layout, p, 1, { crew, state: first }) });
  }

  const random = chance(level.id * 7919 + level.rows.join('').length);
  for (let way = 0; way < (quick ? 2 : WAYS); way += 1) {
    state = first;
    for (let i = 0; i < LENGTH; i += 1) {
      const list = pushes(hill, state);
      const p = list[Math.floor(random() * list.length)];
      const turn = act(hill, state, p);
      push(turn, `way ${way + 1}, push ${i + 1}, ${name(p)}`);
      if (i === LENGTH - 1 || i === 3) back(turn, `way ${way + 1}, push ${i + 1}`);
      state = turn.state;
    }
  }
  return report;
}
