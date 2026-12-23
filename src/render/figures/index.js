/**
 * @file Everybody in the hill, and the signs on it (docs/architecture.md section 2).
 * No rules here: the board says who is where, and how, in world units.
 *
 * ```
 * const animals = createAnimals(crew, { preset });   // figureSteps(preset) makes ahead
 *   // set(id, pose)  update(dt, calm)  dispose()      (contracts.js, `Animals` and `Pose`)
 * const marks = createMarks({ preset });              // set({ arrows, ring, hand })  update(dt)
 * ```
 * Pip is not one of them: he is his own figure. How an animal is added: kinds.js.
 */

import { createDrawing } from './drawing.js';

export { figureSteps } from './drawing.js';
export { createMarks } from './marks.js';

/**
 * @param {readonly import('../../contracts.js').Figure[]} crew
 * @param {{ preset?: import('../../contracts.js').QualityPreset }} [options]
 * @returns {import('../../contracts.js').Animals}
 */
export function createAnimals(crew, options) {
  return createDrawing(crew, options);
}
