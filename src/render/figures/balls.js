/**
 * @file The balls that measure an animal, from pips-engine (`creatures/balls.js`). Here an
 * animal is named, and its gait is found in this game's list.
 */

import { kept as keep, quadBalls as measured } from 'pips-engine/creatures/balls.js';
import { gaitOf } from '../travel/gaits/index.js';

export * from 'pips-engine/creatures/balls.js';

/** @typedef {import('pips-engine/creatures/balls.js').Balls} Balls */
/** @typedef {import('pips-engine/creatures/balls.js').Spec} Spec */

/** @param {import('../../contracts.js').Animal} animal @param {Parameters<typeof measured>[1]} posed @param {Parameters<typeof measured>[2]} spec */
export const quadBalls = (animal, posed, spec) => measured(gaitOf(animal), posed, spec);

/** @typedef {(how: import('../../contracts.js').How, k: number,
 *             more?: { far?: number, twist?: number, calm?: boolean }) => Balls} BallsOfPose */

/** The engine's `kept`, typed by this game's names for a pose. */
export const kept = /** @type {(make: BallsOfPose) => BallsOfPose} */ (/** @type {unknown} */ (keep));
