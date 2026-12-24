/**
 * What the board has to do with a hill of an idea, for its tests: play it
 * without a screen, keep what the idea draws within its blocks, and within its
 * share of the budget.
 */
import assert from 'node:assert/strict';
import { start } from '../../../src/core/rules.js';
import { crewOf, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { outside } from './inside.js';
import { turnsOf } from './idea-hills.js';
import { engine, FRAME, meant, resolved, run, stage, standing } from './stage.js';

/** Upright and on its side. */
export const SCREENS = /** @type {const} */ ([[375, 667], [667, 375]]);

/** Plays the plan and holds everybody to where the state says, after every push. */
export async function plays(level, width, height) {
  const hill = readLevel(level);
  const layout = layoutOf(hill);
  const crew = crewOf(level);
  const { board, scene, reports } = stage(level, start(hill), engine(width, height));
  for (const [i, turn] of turnsOf(level).entries()) {
    const playing = board.play(turn);
    run(board, 5.2);
    assert.equal(await resolved(playing), true, `level ${level.id} push ${i + 1} ends`);
    const places = standing(scene, crew);
    for (const [id, want] of meant(layout, turn.state, crew)) {
      places.get(id).forEach((v, k) => assert.ok(Math.abs(v - want[k]) < 1e-6, `level ${level.id} push ${i + 1}: ${id}`));
    }
  }
  assert.deepEqual(reports, [], `level ${level.id}`);
  board.dispose();
}

/** The vertices drawn under `object`, seen meshes only, that are in no block of the layout. */
export function stray(object, layout) {
  /** @type {any[]} */
  const hidden = [];
  object.traverse((node) => { if (!node.visible) hidden.push([node, node.parent]); });
  for (const [node] of hidden) node.removeFromParent();
  const found = outside(object, layout.solids);
  for (const [node, parent] of hidden) parent.add(node);
  return found;
}

/** Meshes and triangles under `object`, ink lines counted. */
export function cost(object) {
  let calls = 0;
  let triangles = 0;
  object.traverse((node) => {
    if (!node.isMesh) return;
    calls += 1;
    triangles += (node.geometry.index ? node.geometry.index.count : node.geometry.attributes.position.count) / 3;
  });
  return { calls, triangles };
}

/** Half of the share of both ideas together (docs/architecture.md section 5). */
export const SHARE = { high: 6000, balanced: 3000, saver: 1200 };

/** Props of an idea on one hill, without a screen. @param {import('../../../src/render/scene/ideas/index.js').BoardIdea} idea */
export function propsOf(idea, level, preset = 'balanced') {
  const layout = layoutOf(readLevel(level));
  return { layout, props: idea.props(level, layout, /** @type {any} */ (preset), /** @type {any} */ ({})) };
}

export { FRAME };
