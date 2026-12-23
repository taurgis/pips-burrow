/**
 * @file Who lives in Pip's hill: one file for each guest, and one line in
 * `KINDS`. How one is made: rig.js; its home: burrow.js; how it walks: gait.js
 * (docs/architecture.md, "A guest"). A guest that is not made yet cannot be seen.
 */

import { Group } from 'three';
import { DETAIL } from '../engine/geo.js';
import { bumblebee } from './bumblebee.js';
import { cricket } from './cricket.js';
import { kingfisher } from './kingfisher.js';
import { sandMartin } from './sandMartin.js';
import { createRigged, shaping } from './rig.js';

/** @typedef {import('../../contracts.js').GuestName} GuestName */
/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */

/** @type {Record<string, import('./rig.js').Kind>} */
export const KINDS = {
  bumblebee,
  kingfisher,
  cricket,
  sandMartin,
};

/** Shapes made ahead and not yet asked for: at most one of each. */
const ahead = new Map();

/** Every step at once, for somebody who was not made ahead. */
function shapeNow(kind, preset) {
  let shape;
  for (const step of shaping(kind, DETAIL[preset], preset, (made) => { shape = made; })) step();
  return shape;
}

/**
 * @param {GuestName} name @param {{ preset?: QualityPreset }} [options]
 * @returns {import('../../contracts.js').Guest}
 */
export function createGuest(name, { preset = 'balanced' } = {}) {
  const kind = KINDS[name];
  if (!kind) return { object: new Group(), long: 1, sounds: [], pose() {}, dispose() {} };
  const key = `${name} ${preset}`;
  const shape = ahead.get(key) ?? shapeNow(kind, preset);
  ahead.delete(key);
  return createRigged(kind, shape);
}

/** What can be made ahead for a guest, in steps of one picture each. Run them in order.
 * @param {GuestName} name @param {QualityPreset} [preset]
 * @returns {(() => void)[]} */
export function guestSteps(name, preset = 'balanced') {
  const kind = KINDS[name];
  const key = `${name} ${preset}`;
  if (!kind || ahead.has(key)) return [];
  return shaping(kind, DETAIL[preset], preset, (shape) => ahead.set(key, shape));
}
