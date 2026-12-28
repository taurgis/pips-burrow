/**
 * @file Where everything stands on the start screen, as plain numbers, in the
 * world of the hill (shared/layout.js): x to the right, y up, z towards the
 * viewer. The tunnels stand at z = 0 and the animals on the grass walk at
 * z = 1.2, so whoever only watches stands further to the front than that.
 * No Three.js, so that the numbers can be checked by themselves.
 */

/**
 * The small hill of the start screen: a level of its own with one short tunnel,
 * a mole and a hedgehog in it and a rabbit on the grass. What passes is a push
 * of the game, played by the rules and the travels of the game.
 * @type {import('../../contracts.js').Level}
 */
export const LEVEL = Object.freeze({
  id: 0, place: 'meadow', rows: ['mh'], out: 'r', plan: [], role: 'show', dots: 1,
});

/** How far the camera looks down on the start screen, in radians. */
export const TILT = (9 * Math.PI) / 180;

/** Pip in front of his hill: where, how large, and how far he turns towards it. */
export const WATCHER = Object.freeze({ x: -1.05, z: 2.45, size: 0.94, turn: 0.25 });
/** How far his drawing reaches round his middle, and how high, at size 1. */
export const WATCHER_REACH = Object.freeze({ side: 0.78, high: 1.75 });

/**
 * Where up to three guests stand, in the order they are given: the middle of
 * their feet, and the box each one is made to fit in. In front of the way of the
 * animals, and beside Pip.
 */
export const SLOTS = Object.freeze([
  Object.freeze({ x: 1.05, z: 2.4, wide: 0.78, tall: 0.85 }),
  Object.freeze({ x: -2.02, z: 2.3, wide: 0.66, tall: 0.75 }),
  Object.freeze({ x: 1.9, z: 2.25, wide: 0.66, tall: 0.7 }),
]);

/** Room kept beside what stands furthest out. */
const MARGIN = 0.22;
/** A mushroom reaches this far from its foot. */
const CAP = 0.36;
/** What grows on top of a hill, such as a flower or a butterfly, reaches this far above it. */
const CROWN = 0.8;

/**
 * What has to be seen in Pip's part of the screen: the hill with its mushrooms
 * and what grows on it, Pip and whoever sits beside him.
 * @param {import('../../contracts.js').Layout} layout of `LEVEL`
 * @param {number} [guests] how many sit beside him
 * @returns {{ x: number, low: number, high: number, front: number }} from -x to x, from
 *   `low` up to `high`, and from the tunnels at z = 0 to `front`
 */
export function sceneBox(layout, guests = 0) {
  const beside = SLOTS.slice(0, guests).map((slot) => Math.abs(slot.x) + slot.wide / 2);
  const x = Math.max(
    layout.size[0], Math.abs(layout.springs[0][0]) + CAP, layout.springs[1][0] + CAP,
    Math.abs(WATCHER.x) + WATCHER_REACH.side * WATCHER.size, ...beside,
  ) + MARGIN;
  return { x, low: layout.lawn - 0.15, high: layout.lawn + layout.size[1] + CROWN, front: WATCHER.z + 0.3 };
}
