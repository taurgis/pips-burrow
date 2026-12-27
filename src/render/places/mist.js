/**
 * @file What the surroundings of a level go towards, so that the hill stands out: the sky at the
 * horizon of this hour, lighter by day (`lift` above 0) and deeper as the sun goes down (below 0),
 * with the numbers of `recipe.mist`. The corners keep the hill and those outside clear of it
 * (pips-engine `look/place.js`).
 */

import { Color } from 'three';

const WHITE = new Color(1, 1, 1);

/** @param {any} recipe @param {any} hour @param {import('../../contracts.js').Layout} layout
 *  @param {{ middle: number, half: number }} shape the mound @param {number[][]} line its top */
export function mistOf(recipe, hour, layout, shape, line) {
  const { lift, strength, grey } = recipe.mist;
  const color = hour.low.clone().lerp(lift > 0 ? WHITE : hour.top, Math.abs(lift));
  const xs = [shape.middle - shape.half, shape.middle + shape.half, ...layout.outside.map(([x]) => x)];
  const [left, right] = [Math.min(...xs) - 0.4, Math.max(...xs) + 0.4];
  const top = Math.max(...line.map(([, y]) => y));
  return { color: `#${color.getHexString()}`, strength, grey, around: [[left, layout.lawn, 0], [right, top, 0]] };
}
