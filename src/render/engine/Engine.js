/**
 * @file Renderer, scene, camera and lights at one of three qualities, from pips-engine
 * (`pips-engine/look/Engine.js`). Here is what is this game's: its colours, where its
 * sun stands, its ink lines and its qualities. With `fresh` the colours stay their own colour in the shade
 * and every line takes the hue of its figure.
 */

import { createEngine as engine } from 'pips-engine/look/Engine.js';
import { BOARD } from './lights.js';
import { actorInk, sceneInk } from './materials.js';
import { QUALITY } from './quality.js';
import { GRADE } from './tone.js';

export { describeDevice, rest } from 'pips-engine/look/Engine.js';

/**
 * With `pace` a device that cannot keep the pace of its screen draws a steady 30
 * at full sharpness, and only then gets softer (pips-engine `look/steady.js`).
 *
 * @param {HTMLCanvasElement} canvas
 * @param {{ quality?: import('../../contracts.js').QualityPreset }} [options]
 * @returns {import('../../contracts.js').Engine & { nextLevel(): void }}
 */
export function createEngine(canvas, { quality } = {}) {
  return engine(canvas, { quality, fresh: true, pace: 'auto', table: QUALITY, tone: GRADE, board: BOARD, ink: { actor: actorInk, scene: sceneInk } });
}
