/**
 * @file What a level needs, made ahead in small steps: the shapes of its animals,
 * Pip, the scenery of its place and its hill. Nothing of it is shown.
 */

import { crewOf, readLevel } from '../../shared/hill.js';
import { layoutOf } from '../../shared/layout.js';
import { figureSteps } from '../figures/index.js';
import { pipSteps } from '../pip/Pip.js';
import { BOARD_IDEAS } from './ideas/index.js';

/** @typedef {import('../../contracts.js').Level} Level */
/** @typedef {import('../../contracts.js').Place} Place */

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').Engine} deps.engine
 * @param {ReturnType<typeof import('./scenery.js').createScenery>} deps.scenery
 * @param {ReturnType<typeof import('./cast.js').createCast>} deps.cast
 * @param {ReturnType<typeof import('./things.js').createThings>} deps.things
 * @param {Place} place
 * @param {Level} [level] without one: only the place
 * @yields {() => unknown}
 */
export function* prepareSteps({ engine, scenery, cast, things }, place, level) {
  const { preset } = engine;
  yield* place.steps?.(preset) ?? [];
  yield () => scenery.make(place);
  if (!level) return;
  const crew = crewOf(level);
  // one of each figure there is: a little one has shapes of its own
  yield* figureSteps(preset, [...new Map(crew.map((figure) => [`${figure.animal} ${figure.little}`, figure])).values()]);
  if (!cast.pip) yield* pipSteps(preset);
  for (const idea of BOARD_IDEAS) {
    if (idea.uses(level)) yield* idea.steps?.(preset, (object) => () => engine.warm?.(object)) ?? [];
  }
  const layout = layoutOf(readLevel(level));
  yield* things.steps(level, layout);
  yield* place.frontSteps?.(layout, preset) ?? [];
}

/**
 * Each kind of drawing of a level once, seen by nobody (engine/warm.js). Only
 * under a cover: the level is loaded for it, its larger parts one a step.
 * @param {import('../../contracts.js').Engine} engine
 * @param {readonly (() => void)[]} load
 * @yields {() => unknown}
 */
export function* rehearseSteps(engine, load) {
  yield* load;
  const meshes = [];
  engine.scene.traverseVisible((node) => {
    if (/** @type {any} */ (node).isMesh) meshes.push(node);
  });
  // The puffs of earth and the leaves of a win are not on the screen yet and have materials of their own.
  for (const name of ['effects', 'burst']) {
    const hidden = engine.scene.getObjectByName(name);
    if (hidden) meshes.push(hidden);
  }
  for (const mesh of meshes) yield () => engine.warm?.(mesh);
}
