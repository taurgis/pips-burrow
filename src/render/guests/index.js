/**
 * @file Who lives in Pip's hill: one file for each guest, and one line in
 * `KINDS`. How one is made: rig.js; its home: burrow.js; how it walks: gait.js
 * (docs/architecture.md, "A guest"). A guest that is not made yet cannot be seen.
 */

import { Group } from 'three';
import { DETAIL } from '../engine/geo.js';
import { aardvark } from './aardvark.js';
import { armadillo } from './armadillo.js';
import { beeEater } from './beeEater.js';
import { bumblebee } from './bumblebee.js';
import { burrowingOwl } from './burrowingOwl.js';
import { cricket } from './cricket.js';
import { fennec } from './fennec.js';
import { gopherTortoise } from './gopherTortoise.js';
import { hamster } from './hamster.js';
import { kingfisher } from './kingfisher.js';
import { kiwi } from './kiwi.js';
import { marmot } from './marmot.js';
import { meerkats } from './meerkats.js';
import { platypus } from './platypus.js';
import { prairieDog } from './prairieDog.js';
import { puffin } from './puffin.js';
import { createRigged, shaping } from './rig.js';
import { sandMartin } from './sandMartin.js';
import { vixen } from './vixen.js';
import { waterVole } from './waterVole.js';
import { wombat } from './wombat.js';

/** @typedef {import('../../contracts.js').GuestName} GuestName */
/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */

/** @type {Record<string, import('./rig.js').Kind>} */
export const KINDS = {
  bumblebee,
  kingfisher,
  cricket,
  waterVole,
  sandMartin,
  hamster,
  marmot,
  puffin,
  platypus,
  burrowingOwl,
  prairieDog,
  gopherTortoise,
  armadillo,
  wombat,
  fennec,
  kiwi,
  aardvark,
  beeEater,
  meerkats,
  vixen,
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
