// Sound effects as *pure plans*: (name, theme, rng, detail) -> list of steps (pips-engine/audio/steps.js).
// Every note comes from the pentatonic scale of the theme that is playing, so effects are always in
// key with the music. Levels are low on purpose: nothing here may startle a child, and nothing
// sounds like a punishment. What each sound is, how loud it has to be and how it takes turns is in
// `sounds/` and, for an idea, in `ideas/`.

import { createEffects } from 'pips-engine/audio/effects.js';
import { BOARD_SOUNDS } from './sounds/board.js';
import { GAME_SOUNDS } from './sounds/game.js';
import { GUEST_SOUNDS } from './sounds/guests.js';
import { IDEA_SOUNDS } from './ideas/index.js';

/** Every sound there is, by name. */
export const SOUNDS = Object.freeze(Object.assign({}, BOARD_SOUNDS, ...IDEA_SOUNDS, GAME_SOUNDS, GUEST_SOUNDS));

/** @type {ReadonlyArray<import('../contracts.js').SoundName>} */
export const SOUND_NAMES = Object.freeze(/** @type {import('../contracts.js').SoundName[]} */ (Object.keys(SOUNDS)));

export const { soundOf, effectPlan } = createEffects(SOUNDS);
