/**
 * @file The measures that every place keeps to, in the world units of
 * contracts.js: the room that nothing of a place may stand in front of, and the
 * room in which nothing of a place may stand at all, since somebody comes there.
 * The animals stand in a tunnel at z = 0 and on the grass at z = 1.2, and stay
 * within 0.46 of their middle (docs/design.md section 7). A push takes them
 * further: they leap into a tunnel from anywhere in front of the hill, and walk
 * round somebody on the grass up to z = 2.2 (render/travel/). A test walks every
 * push and holds these rooms to it.
 */

/** The front face of the back wall of a tunnel. Nothing behind it is ever in the way. */
export const WALL_Z = -0.62;
/** The floors reach this far to the front, and so does nothing else of a hill. */
const FRONT_Z = 0.46;
/** Above its floor, a tunnel is free up to here. */
export const HEADROOM = 1.08;
/** The underside of the roof of the top tunnel, above its floor, as in shared/layout.js. */
export const ROOF = 1.1;
/**
 * The grass on which everybody walks: from just before the floors and the tufts on them, past the
 * usual lane (`middle`), to where the way round somebody reaches (`front`), and
 * `beside` beyond a mushroom. `tall` is what one who stands there needs, `high`
 * what a leap on the way round needs.
 */
const WALK = Object.freeze({ back: FRONT_Z + 0.04, middle: 1.72, front: 2.7, beside: 0.56, tall: 1.1, high: 1.65 });
/** A leap into the top tunnel arcs this far above its headroom. */
const ARC = 1.4;

/** @typedef {{ x: [number, number], y: [number, number], z: [number, number] }} Room */

/**
 * The rooms that stay in view: every tunnel with its ledges, and last the grass
 * with the two mushrooms. A test holds every place to them.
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

/**
 * The rooms that stay empty, apart from the hill behind them and what lies flat
 * on the ground: somebody comes through them. No water lies under them either.
 * @param {import('../../contracts.js').Layout} layout @returns {Room[]}
 */
export function walkways(layout) {
  const { hill, spots, springs, lawn } = layout;
  const beside = springs[1][0] + WALK.beside;
  const top = Math.max(...hill.rows.map((row) => spots[row[0]][1])) + HEADROOM + ARC;
  /** @type {[number, number]} */
  const x = [-beside, beside];
  return [
    { x, y: [lawn + 0.04, top], z: [WALK.back, WALK.middle] },
    { x, y: [lawn + 0.04, lawn + WALK.high], z: [WALK.middle, WALK.front] },
  ];
}
