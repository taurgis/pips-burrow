/**
 * @file Who lives in Pip's hill. A stand-in from package A0: nobody can be seen
 * yet. Package K1 makes the form and its first guests, K2 and K3 the others
 * (docs/plan.md).
 */

import { Group } from 'three';

/**
 * @param {import('../../contracts.js').GuestName} _name
 * @param {{ preset?: import('../../contracts.js').QualityPreset }} [_options]
 * @returns {import('../../contracts.js').Guest}
 */
export function createGuest(_name, _options) {
  return { object: new Group(), long: 1, sounds: [], pose() {}, dispose() {} };
}

/** What can be made ahead for a guest, in steps of one picture each.
 * @param {import('../../contracts.js').GuestName} _name
 * @param {import('../../contracts.js').QualityPreset} [_preset]
 * @returns {(() => void)[]} */
export function guestSteps(_name, _preset) {
  return [];
}
