/**
 * @file What the tree roots have that no other place has: young ferns that
 * unroll and a pill woodlouse that walks to and fro and rolls into a ball. Both
 * are at the foot of the hill, behind the grass on which everybody walks and in
 * front of the foot's small growth, so that they go through nothing.
 */

import { createFern, makeFern, paintFern } from './fern.js';
import { createLife, footSpots } from './life.js';
import { sheet } from './shapes.js';
import { createWoodlouse, makeWoodlouse, paintWoodlouse, STEP } from './woodlouse.js';

/** The planes of the two. The walk starts at z 0.7. */
export const BUG_Z = 0.4;
export const FERN_Z = 0.45;
/** Steps of one stroll of the woodlouse, from one end to the other. */
export const BUG_STEPS = 6;

/** @returns {{ bug: number, fern: number, side: 1|-1 }} where each stands, and the side of the woodlouse */
export function rootsSpots(info) {
  const { first, second, side } = footSpots(info, BUG_STEPS * STEP, 0.3);
  return { bug: first, fern: second, side };
}

/** @returns the living part of one level among the roots */
export function rootsLife(info) {
  const { lawn, rnd } = info;
  const spots = rootsSpots(info);
  const inward = /** @type {1|-1} */ (-spots.side);
  const marks = sheet();
  const bugParts = makeWoodlouse(marks);
  const fernParts = makeFern(marks);
  const bug = createWoodlouse(spots.bug, inward, BUG_STEPS);
  const fern = createFern();

  function paint(array) {
    paintWoodlouse(array, bugParts, { start: bug.start, ground: lawn, z: BUG_Z, facing: bug.facing, curl: bug.curl, u: bug.u, feel: bug.feel, lean: bug.lean, lift: bug.lift });
    paintFern(array, fernParts, [spots.fern, lawn, FERN_Z], fern.open, fern.sway);
  }

  const life = createLife({
    marks,
    rnd,
    paint,
    step(dt) {
      const walked = bug.step(dt);
      return fern.step(dt) || walked;
    },
    rest() {
      const walked = bug.rest();
      return fern.rest() || walked;
    },
    turns: [
      () => bug.stroll(),
      () => fern.stir(),
      () => bug.stroll(),
    ],
    busy: () => bug.mode !== 'still' || fern.gust > 0,
    tap(plane, calm) {
      const [x, y] = plane(BUG_Z);
      if (y < lawn - 0.1 || y > lawn + 1) return false;
      if (Math.abs(x - bug.where()) < 0.34 && y < lawn + 0.45) return bug.touch(calm);
      if (Math.abs(x - spots.fern) < 0.45) return fern.touch(calm);
      return false;
    },
  });

  return Object.assign(life, {
    /** For a test. */
    bug,
    fern,
    spots,
  });
}
