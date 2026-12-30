/**
 * Nobody passes through anybody and nobody sinks into a floor: here for part 1,
 * one level of every other part and the reference; `npm run clip` does it for
 * everything. The last tests put a mistake in on purpose, so that the measure is
 * known to find one.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, start } from '../../../src/core/rules.js';
import { LEVELS } from '../../../src/levels/index.js';
import { planPush, restOf } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { partOf } from '../../../src/shared/campaign.js';
import { createReport, good, measure } from '../../../tools/clip/measure.mjs';
import { checkLevel } from '../../../tools/clip/ways.mjs';
import { REFERENCE } from '../../../tools/clip/boards.mjs';
import { casesOf } from 'pips-engine/testing/part.mjs';

const said = (report) => `gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}: ${report.closest.map((c) => `${c.room.toFixed(3)} ${c.scenario} ${c.who}`).join('; ')}`;

/** Part 1, and the first level of every other part that is there. */
const chosen = LEVELS.filter((level, i) => partOf(level.id) === 1 || partOf(LEVELS[i - 1]?.id ?? 0) !== partOf(level.id));

test('nobody touches, in part 1, one level of each part and the reference levels', () => {
  for (const level of casesOf(import.meta.url, [...chosen, ...REFERENCE], 8)) {
    const report = checkLevel(level, { quick: true });
    assert.ok(good(report), `level ${level.id} ${level.rows}: ${said(report)}`);
  }
});

/** A push of a reference level to spoil: the one after `before` pushes of its plan. */
function push(id = 3, before = 0) {
  const level = REFERENCE.find((one) => one.id === id);
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  const state = level.plan.slice(0, before).reduce((at, one) => act(hill, at, one).state, start(hill));
  const turn = act(hill, state, level.plan[before]);
  return { layout, crew, turn, plan: planPush(layout, turn, { crew }) };
}

/** The plan, but `spoil(id, pose, t)` may change anybody in a picture. */
const spoilt = (plan, spoil) => ({
  end: plan.end,
  sample(t) {
    const picture = plan.sample(t);
    for (const [id, pose] of picture.poses) picture.poses.set(id, spoil(id, pose, t) ?? pose);
    return picture;
  },
});

function judge({ layout, crew }, plan) {
  return measure(createReport(), layout, crew, plan, 'spoilt');
}

test('it finds a leap that is 0.1 too short', () => {
  const at = push();
  assert.ok(good(judge(at, at.plan)), 'the plan itself is fine');
  const report = judge(at, spoilt(at.plan, (id, pose) => (id === at.turn.came && pose.how === 'leap' ? { ...pose, y: pose.y - 0.1 * pose.k } : null)));
  assert.ok(!good(report), said(report));
});

test('it finds a neighbour that starts 0.2 s too early', () => {
  // The third in the line of a hedgehog and a mole: close enough behind one another to be caught
  // by a wide margin, so that tighter balls do not lose it.
  const at = push(10, 1);
  assert.ok(good(judge(at, at.plan)), 'the plan itself is fine');
  const early = at.turn.before.spots[at.turn.line[2]];
  const report = judge(at, spoilt(at.plan, (id, _pose, t) => (id === early ? at.plan.sample(t + 0.2).poses.get(id) : null)));
  assert.ok(!good(report), said(report));
});

test('it finds a foot that stands 0.05 in the floor', () => {
  const at = push();
  const state = at.turn.before;
  const poses = restOf(at.layout, state);
  const id = state.spots[0];
  poses.set(id, { ...poses.get(id), y: poses.get(id).y - 0.05 });
  const report = judge(at, { end: 0, sample: () => ({ poses, springs: [0, 0] }) });
  assert.ok(report.depth > 0.02, said(report));
});
