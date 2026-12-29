/** @file Apply the saved choices to the page, the sound and the board (pips-engine). */

import { applyPreferences as apply } from 'pips-engine/app/preferences.js';

export { applyToBoard } from 'pips-engine/app/preferences.js';

/**
 * As the engine's, and the page says in the language on screen what the game is.
 *
 * @param {Object} save
 * @param {Object|null} previous the save these parts got last, null at the start
 * @param {Parameters<typeof apply>[2]} parts
 */
export const applyPreferences = (save, previous, parts) => apply(save, previous, parts, { about: 'home.pageAbout' });
