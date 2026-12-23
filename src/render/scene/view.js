/** @file The board's camera (fit.js) under the name that the page and the test of the places use. */

import { createFit } from './fit.js';

/** @param {import('../../contracts.js').Engine} engine */
export function createView(engine) {
  const fit = createFit(engine);
  return { ...fit, check: () => fit.step(0) };
}
