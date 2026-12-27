/**
 * @file The three picture qualities and the watch over the frames, from pips-engine,
 * and the one thing this game asks of them.
 */

import { qualityTable } from 'pips-engine/look/quality.js';

export * from 'pips-engine/look/quality.js';

/**
 * Battery saver keeps the ink line around the animals: without it a light animal hardly
 * shows against the back of a tunnel (places/wall.js).
 */
export const QUALITY = qualityTable({ saver: { actorInk: true } });
