/**
 * @file All animals of a level in one mesh, as in every Pip game (pips-engine
 * `creatures/animals.js`): one picture, one ink line and one shadow, however many
 * there are. Here is who is drawn by which kind, and how large.
 */

import { animalSteps, createAnimals } from 'pips-engine/creatures/animals.js';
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
export const createDrawing = (crew, { preset = 'balanced' } = {}) => createAnimals(crew.map(entryOf), { preset });
