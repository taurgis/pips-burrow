/**
 * @file The squirrel, the otter, the shelduck and the floor: every vertex as it is drawn. The
 * balls of `npm run clip` do not see a tail tip that dips under, so this asks
 * the drawing itself, in every pose and on whole hills.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { act, pushes, start } from '../../../src/core/rules.js';
import { planBack, planPush } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { drafts } from '../../../tools/clip/boards.mjs';
import {
  createReport, measure, reader, said,
} from '../scene/drawn.js';
import { chance, engine, stage } from '../scene/stage.js';
import { alone, HOWS, posesOf } from './measure.js';

const MINE = /** @type {const} */ (['squirrel', 'otter', 'shelduck']);
/** How far under its feet a vertex may be alone, so that there is room left under the gap test's 0.02. */
const UNDER = 0.015;
/** The coarser qualities have other vertices, so all three are asked. */
const PRESETS = /** @type {const} */ (['high', 'balanced', 'saver']);
/** Drafts: with Pip's bed, two with otters on many floors and one with a shelduck and a shaft; and one
 *  with two shafts where an otter dipped while it only stood. */
const HILLS = [1125, 1143, 1148, 1187];

test('no vertex of a squirrel, an otter or a shelduck dips under its feet, in any pose', () => {
  for (const [animal, preset] of MINE.flatMap((one) => PRESETS.map((each) => /** @type {const} */ ([one, each])))) {
    for (const calm of [false, true]) {
      const one = alone(animal, preset);
      for (const how of HOWS) {
        for (const pose of posesOf(animal, how, calm)) {
          for (let i = 0; i < 20; i += 1) {
            one.drawing.set(0, pose);
            one.drawing.update(1 / 30, calm);
          }
          const low = Math.min(...one.read(pose).map(([, y]) => y));
          assert.ok(low >= -UNDER, `${animal}, ${how} at k ${pose.k}: ${low.toFixed(3)} under its feet`);
        }
      }
      one.drawing.dispose();
    }
  }
});

/** One draft as the board plays it: standing, four pushes with a step back, the party; mine only. */
function walked(/** @type {number} */ id, /** @type {typeof PRESETS[number]} */ preset) {
  const level = /** @type {any} */ (drafts().find((each) => each.id === id));
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  let state = start(hill);
  const { board, scene, reports } = stage(level, state, engine(375, 667, preset));
  const read = reader(scene, crew);
  const report = createReport();
  const frame = 1 / 12;

  function watch(/** @type {number} */ seconds, /** @type {string} */ scenario, springs = (/** @type {number} */ _t) => [0, 0]) {
    for (let t = frame; t <= seconds + 1e-9; t += frame) {
      board.update(frame);
      const mine = read().filter((figure) => MINE.some((animal) => figure.name.startsWith(animal)));
      measure(report, mine, layout, springs(t), `${scenario} at ${t.toFixed(2)}`);
    }
  }

  watch(1.5, 'standing');
  const random = chance(id);
  for (let i = 0; i < 4; i += 1) {
    const list = pushes(hill, state);
    const push = list[Math.floor(random() * list.length)];
    const turn = act(hill, state, push);
    const plan = planPush(layout, turn, { crew });
    board.play(turn);
    watch(plan.end + 0.3, `push ${i + 1}`, (t) => plan.sample(t).springs);
    if (i === 0) {
      const back = planBack(layout, turn, { crew });
      board.back(turn);
      watch(back.end + 0.3, 'the step back', (t) => back.sample(t).springs);
      board.play(turn);
      watch(plan.end + 0.3, 'push 1 again', (t) => plan.sample(t).springs);
    }
    state = turn.state;
  }
  board.party();
  watch(6, 'the party');
  board.dispose();
  return { report, reports };
}

test('a squirrel, an otter or a shelduck does not sink into a floor, on hills as the board plays them', () => {
  for (const id of HILLS) {
    for (const preset of PRESETS) {
      const { report, reports } = walked(id, preset);
      assert.deepEqual(reports, [], `draft ${id}, ${preset}`);
      assert.ok(report.depth <= 0.018, `draft ${id}, ${preset}: ${said(report)}`);
    }
  }
});
