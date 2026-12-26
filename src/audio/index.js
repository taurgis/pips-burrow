/**
 * @file Everything you hear: music, effects and Pip's voice, all made by code. The engine's
 * `createSound` plays it, and takes care of sleeping, waking and taking turns; here are this game's
 * music, effects and volumes.
 */

import { createSound } from 'pips-engine/audio/sound.js';
import { THEMES, themeForScene } from './music/themes.js';
import { SOUNDS } from './effects.js';
import { DEFAULT_VOLUMES } from '../shared/settings.js';

/** How much of the effects goes into the room: a hill is a little hollow. */
export const SFX_ROOM = 0.125;

/**
 * @param {{ window?: any, document?: any, seed?: number, now?: () => number }} [env] injectable for
 *   tests; `now` is a clock in milliseconds that runs while the audio clock does not
 * @returns {import('../contracts.js').Audio}
 */
export function createAudio(env = {}) {
  return createSound({
    themes: THEMES, themeForScene, sounds: SOUNDS, volumes: DEFAULT_VOLUMES, sfxRoom: SFX_ROOM, env,
  });
}
