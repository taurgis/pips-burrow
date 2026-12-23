/**
 * @file The measures that every place keeps to, in the world units of
 * contracts.js, and the room that nothing of a place may stand in front of. The
 * animals stand in a tunnel at z = 0 and on the grass at z = 1.2, and stay
 * within 0.46 of their middle (docs/design.md section 7).
 */

/** The front face of the back wall of a tunnel. Nothing behind it is ever in the way. */
export const WALL_Z = -0.62;
/** The floors reach this far to the front, and so does nothing else of a hill. */
const FRONT_Z = 0.46;
/** Above its floor, a tunnel is free up to here. */
export const HEADROOM = 1.08;
/** The underside of the roof of the top tunnel, above its floor, as in shared/layout.js. */
export const ROOF = 1.1;
/** The strip of grass on which everybody walks: its depth, and how far it goes beyond a mushroom. */
const WALK = Object.freeze({ back: 0.7, front: 1.72, beside: 0.5, tall: 1.1 });

/** @typedef {{ x: [number, number], y: [number, number], z: [number, number] }} Room */

/**
 * The rooms that stay free: every tunnel with its ledges, the two mushrooms and
 * the grass between them. A test holds every place to them.
 * @param {import('../../contracts.js').Layout} layout @returns {Room[]}
 */
export function clearings(layout) {
  const { hill, spots, mouths, springs, lawn } = layout;
  const tunnels = hill.rows.map((row) => {
    const xs = row.map((spot) => spots[spot][0]);
    const floor = spots[row[0]][1];
    const way = hill.ways.findIndex((one) => one.kind !== 'shaft' && one.spots.includes(row[0]));
    const ends = mouths[way].map((mouth) => mouth[0]);
    return /** @type {Room} */ ({
      x: [Math.min(...xs, ...ends) - 0.4, Math.max(...xs, ...ends) + 0.4],
      y: [floor, floor + HEADROOM],
      z: [-0.5, FRONT_Z],
    });
  });
  const beside = springs[1][0] + WALK.beside;
  return [...tunnels, { x: [-beside, beside], y: [lawn + 0.04, lawn + WALK.tall], z: [WALK.back, WALK.front] }];
}
