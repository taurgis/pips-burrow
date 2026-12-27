/**
 * @file The face of anybody in a level as flat shapes, for the badges at the
 * mouths (pins.js) and Pip's sign (spot.js), and how such shapes are glued into
 * one. The families, the mouse and the badger have their faces from faces.js,
 * Pip and the squirrel theirs from the picture of the queue.
 */

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { faceOf } from './faces.js';
import { pip, squirrel } from './ideas/queue-picture.js';

/** @typedef {import('../../contracts.js').Figure} Figure */

/** A face is about this wide and high, that of a little one smaller. */
const FACE = 0.52;
const LITTLE = 0.36;

/** Positions and colours only, so that flat and round shapes can be glued together. The parts are used up. */
export function glue(/** @type {any[]} */ parts) {
  const plain = parts.map((part) => {
    for (const name of Object.keys(part.attributes)) {
      if (name !== 'position' && name !== 'color') part.deleteAttribute(name);
    }
    if (!part.index) return part;
    const flat = part.toNonIndexed();
    part.dispose();
    return flat;
  });
  const whole = mergeGeometries(plain, false);
  for (const part of plain) part.dispose();
  return whole;
}

/**
 * With its middle at 0.
 * @param {Figure} who @param {(typeof import('../engine/geo.js').DETAIL)['high']} detail @returns {any[]}
 */
export function faceParts(who, detail) {
  if (who.animal !== 'pip' && who.animal !== 'squirrel') {
    return faceOf(who.animal, { detail, size: who.little ? LITTLE : FACE, at: [0, 0, 0] });
  }
  // Drawn for a board, a little smaller than a badge asks for, and the squirrel's tail hangs to one side.
  const parts = (who.animal === 'pip' ? pip : squirrel)(0, 0, detail);
  for (const part of parts) {
    part.scale(1.18, 1.18, 1);
    part.translate(who.animal === 'pip' ? 0 : -0.1, -0.03, 0);
  }
  return parts;
}
