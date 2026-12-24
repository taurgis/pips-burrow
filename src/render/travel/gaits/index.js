/**
 * @file How each animal gets about, as numbers. The travels read them, the figures
 * draw with them (render/figures/), and the balls of body.js follow them, so
 * that the three never disagree. One file for each animal, one line here.
 *
 * **Feet.** In the pose 'go', `far` is the ground covered. With
 * `f = (far / stride + phase[foot]) mod 1`, a foot stands while `f < duty`, and
 * is then at `z = reach - (f / duty) * 2 * reach` from its place in the figure,
 * where `reach = stride * duty / 2`. So it stays where it is in the world. From
 * `duty` to 1 it swings forward again. `k` 0 to 1 is how much the animal is
 * going; it is below 1 only where it starts and stops.
 *
 * **On a ladder** ('climb') the animal faces it and tips nose up (ladder.js), and
 * `far` is the height climbed, counting backwards on the way down, so the same
 * formula along the length of the body keeps a paw on its rung. `k` is how far
 * it is onto the ladder.
 *
 * **A turn on the spot** is 'go' with the same place and another `turn`; `far`
 * goes on a little, so that the feet step round.
 */

import badger from './badger.js';
import bat from './bat.js';
import hedgehog from './hedgehog.js';
import mole from './mole.js';
import mouse from './mouse.js';
import otter from './otter.js';
import pip from './pip.js';
import rabbit from './rabbit.js';
import shelduck from './shelduck.js';
import squirrel from './squirrel.js';
import toad from './toad.js';

/** @typedef {import('../../../contracts.js').How} How */
/** @typedef {import('../../../contracts.js').Animal} Animal */

/** How the whole body moves within one pose, about `pivot` above the feet. What is left out is 0, or 1 for
 *  the two scales: `y` up, `z` forward, `pitch` (positive: head forward), `roll`, `sx` wider, `sy` higher.
 *  The figure moves its root like this, and body.js moves the balls like this. */
/** @typedef {{ y?: number, z?: number, pitch?: number, roll?: number, sx?: number, sy?: number }} Root */
/** @typedef {{ far?: number, twist?: number, calm?: boolean }} More */

/**
 * `stride`: ground covered in one round of the legs. `duty`: the share of the round that a foot stands.
 * `phase`: when in the round each foot comes down (HL HR FL FR; on two legs L R). `speed`: units a second.
 * `hop`: how far a leap rises above the higher of its two ends. `pivot`: height of the middle that the body
 * turns about. `crouch` and `land`: seconds it bends its legs before a jump and as it lands, where that is
 * longer than the usual short bend (grass.js). `root`: how the body moves as a whole. `rolls`: comes down from the hill as a ball.
 * `tumbles`: turns round with a somersault (the pose 'turn').
 */
/** @typedef {{ stride: number, duty: number, phase: Readonly<Record<string, number>>, speed: number, hop: number,
 *              pivot: number, crouch?: number, land?: number, root?: (how: How, k: number, more?: More) => Root | null, rolls?: true,
 *              tumbles?: true }} Gait */

/** For an animal whose package has not made its own yet. @type {Gait} */
const OTHER = Object.freeze({
  stride: 0.4, duty: 0.55, phase: Object.freeze({ HL: 0, FR: 0, HR: 0.5, FL: 0.5 }), speed: 1.9, hop: 0.12, pivot: 0.36,
});

/** @type {Partial<Record<Animal, Gait>>} */
const GAITS = {
  badger, bat, hedgehog, mole, mouse, otter, pip, rabbit, shelduck, squirrel, toad,
};

/** @param {Animal} animal @returns {Gait} */
export const gaitOf = (animal) => GAITS[animal] ?? OTHER;
