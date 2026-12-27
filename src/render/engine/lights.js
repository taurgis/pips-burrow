/**
 * @file The light of every picture the game draws (`pips-engine/look/lights.js`), and
 * where the sun of the board stands.
 */

import { addLights as lights } from 'pips-engine/look/lights.js';

/** The board stands upright (contracts.js): the sun comes from the front and above. */
export const BOARD = { at: [-5, 8, 12], to: [0, 0, 0], left: -7, right: 7, top: 7, bottom: -7 };

/**
 * With `shadows`, as on the board, the sun can cast one and a cool fill comes from behind.
 *
 * @param {import('three').Scene} scene
 * @param {{ shadows?: boolean }} [options]
 */
export const addLights = (scene, { shadows = false } = {}) => lights(scene, { board: shadows ? BOARD : undefined });
