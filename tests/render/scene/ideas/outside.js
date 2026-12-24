/** What the tests of two outside and of the queue share: their levels, played through the board. */
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../../docs/reference/rules/levels.mjs';
import drafts from '../../../../docs/reference/level-variety/data/levels200.json' with { type: 'json' };
import { act, start } from '../../../../src/core/rules.js';
import { createStudy } from '../../../../src/core/solver.js';
import { crewOf, readLevel } from '../../../../src/shared/hill.js';
import { layoutOf } from '../../../../src/shared/layout.js';
import { engine, meant, resolved, run, stage, standing } from '../stage.js';

/** The example of the idea, the first ten drafts with it, and one of every other mix of ideas that it
 *  goes with. */
export function levelsOf(/** @type {(level: any) => boolean} */ uses) {
  const all = /** @type {any[]} */ (drafts).filter(uses);
  const mixes = new Map(all.map((level) => [level.ideas.join('+'), level]));
  const found = [...EXAMPLES.filter(uses), ...new Set([...all.slice(0, 10), ...mixes.values()])];
  assert.ok(found.length > 10, 'the example and ten drafts');
  return found;
}

/** The plan of a level, or for a draft, which has none, a shortest one. */
export function planOf(level) {
  if (level.plan) return level.plan;
  const hill = readLevel(level);
  const study = createStudy(hill);
  study.from(start(hill));
  while (!study.run(100));
  const plan = study.plan();
  assert.equal(plan?.length, level.pushes, `level ${level.id}`);
  return plan;
}

/** The plan of a level through the board on a screen of this size: after every push everybody stands
 *  where the state says. */
export async function playThrough(level, width, height) {
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  let state = start(hill);
  const { board, scene, reports } = stage(level, state, engine(width, height));
  for (const [i, push] of planOf(level).entries()) {
    const turn = act(hill, state, push);
    board.choose(push.who ?? 0);
    const playing = board.play(turn);
    run(board, 5.2);
    assert.equal(await resolved(playing), true, `level ${level.id} push ${i + 1} ends`);
    state = turn.state;
    const places = standing(scene, crew);
    for (const [id, want] of meant(layout, state, crew)) {
      places.get(id).forEach((v, k) => assert.ok(Math.abs(v - want[k]) < 1e-6,
        `level ${level.id} push ${i + 1}: ${crew[id].animal} ${id} is not where the state says`));
    }
  }
  assert.deepEqual(reports, [], `level ${level.id}`);
  board.dispose();
}

/** The triangles of what an idea draws. */
export function trianglesOf(object) {
  let count = 0;
  object.traverse((mesh) => {
    if (mesh.isMesh && !mesh.userData.ink) count += (mesh.geometry.index ?? mesh.geometry.attributes.position).count / 3;
  });
  return count;
}
