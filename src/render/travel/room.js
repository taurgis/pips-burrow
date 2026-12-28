/**
 * @file How much room somebody's ears and tail have to swing on (pips-engine
 * `creatures/loose.js`): all of it in the open, little under the roof of a
 * tunnel. The drawing and the balls of the gap test both ask here, so that they
 * never disagree.
 */

/** Under a roof a part swings this share of its most. */
const UNDER_ROOF = 0.3;

/** @param {{ low?: number, loose?: number }} pose `low`: 1 in the hill, 0 in the open */
export const roomOf = ({ low = 0, loose }) => loose ?? 1 - (1 - UNDER_ROOF) * low;
