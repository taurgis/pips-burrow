/**
 * @file All animals of a level in one mesh, as in every Pip game (pips-engine
 * `creatures/animals.js`): one picture, one ink line and one shadow, however many
 * there are. Here is who is drawn by which kind, how large, and how much room its
 * ears and tail have to swing on.
 */

import { animalSteps, createAnimals } from 'pips-engine/creatures/animals.js';
import { roomOf } from '../travel/room.js';
import { KINDS, LITTLE, LITTLE_KINDS } from './kinds.js';

/** @typedef {import('../../contracts.js').Figure} Figure */
/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */

/** A figure's animal, or the little one of it, at its size; nothing for Pip, who is drawn by himself.
 * @param {Figure} figure */
function entryOf({ animal, little }) {
  const kind = (little && LITTLE_KINDS[animal]) || KINDS[animal];
  return kind ? { kind, size: kind.size ?? (little ? LITTLE : 1) } : null;
}

/** The shapes of the level's families, made ahead. An entry may be a `Figure`, so that a little one is
 *  made ahead too.
 *  @param {QualityPreset} preset @param {readonly (import('../../contracts.js').Animal | Figure)[]} [animals] */
export const figureSteps = (preset, animals = ['rabbit', 'mole', 'hedgehog']) => animalSteps(preset,
  animals.map((each) => entryOf(typeof each === 'string' ? { animal: each } : each)));

/**
 * @param {readonly Figure[]} crew everybody of the level, each at the number `set` names
 * @param {{ preset?: QualityPreset }} [options]
 */
export function createDrawing(crew, { preset = 'balanced' } = {}) {
  const animals = createAnimals(crew.map(entryOf), { preset });
  return {
    ...animals,
    /** @param {number} id @param {import('../../contracts.js').Pose|null} pose */
    set: (id, pose) => animals.set(id, pose && { ...pose, loose: roomOf(pose) }),
  };
}
