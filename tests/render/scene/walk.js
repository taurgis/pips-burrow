/**
 * Every way the board shows one level, walked picture by picture for the gap test
 * on what is drawn: standing, every finger that holds and slides to another half,
 * the plan with a step back, a head that shakes, and the party.
 */
import { act, peek, pushes, start } from '../../../src/core/rules.js';
import { planBack, planPush } from '../../../src/render/travel/index.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { createReport, measure, reader } from './drawn.js';
import { engine, stage } from './stage.js';

/**
 * @param {import('../../../src/contracts.js').Level} level
 * @param {{ preset?: 'high'|'balanced'|'saver', rate?: number }} [options]
 */
export function walk(level, { preset = 'balanced', rate = 12 } = {}) {
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  let state = start(hill);
  const { board, scene, reports } = stage(level, state, engine(375, 667, preset));
  const read = reader(scene, crew);
  const report = createReport();
  const frame = 1 / rate;

  /** Pictures for so long, each measured; `springs` says how far the mushrooms are down then. */
  function watch(seconds, scenario, springs = (/** @type {number} */ _t) => [0, 0]) {
    for (let t = frame; t <= seconds + 1e-9; t += frame) {
      board.update(frame);
      measure(report, read(), layout, springs(t), `${scenario} at ${t.toFixed(2)}`);
    }
  }

  /** A push or a step back, with the mushrooms of its own plan. */
  function move(turn, scenario, backwards = false) {
    const plan = (backwards ? planBack : planPush)(layout, turn, { crew });
    if (backwards) board.back(turn);
    else board.play(turn);
    watch(plan.end + 0.3, scenario, (t) => plan.sample(t).springs);
  }

  const name = (push) => `way ${push.way} from ${push.side ? 'right' : 'left'}`;
  watch(1.5, 'standing');
  // A finger lands, and slides to every other half and off again.
  for (const push of pushes(hill, state)) {
    board.lean(push, peek(hill, state, push));
    watch(0.5, `holding ${name(push)}`);
  }
  board.lean(null);
  watch(0.3, 'letting go');

  for (const [i, push] of level.plan.entries()) {
    const turn = act(hill, state, push);
    board.lean(push, peek(hill, state, push));
    watch(0.3, `holding before push ${i + 1}`);
    move(turn, `push ${i + 1}`);
    if (i === 0) {
      move(turn, 'the step back', true);
      move(turn, 'push 1 again');
    }
    state = turn.state;
  }
  board.party();
  watch(6, 'the party');

  // What cannot be: a head that shakes, somebody outside and somebody at a mouth.
  const [first] = pushes(hill, state);
  for (const why of /** @type {const} */ (['closed', 'badger'])) {
    board.refuse(first, why);
    watch(1, `no, ${why}`);
  }
  board.choose(0);
  watch(1, 'a tap on who is outside');
  board.dispose();
  return { report, reports };
}
