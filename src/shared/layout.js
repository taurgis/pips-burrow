/**
 * @file Where everything of a level is, so that the place, the travels, the board
 * and the gap test agree (docs/architecture.md section 2). Pure facts, in world
 * units: x to the right, y up, z towards the viewer.
 */

/** @typedef {import('../contracts.js').Point} Point */
/** @typedef {import('../contracts.js').Block} Block */
/** @typedef {import('../contracts.js').Hill} Hill */

/** Columns are this far apart, tunnels this far above each other. */
export const COLUMN = 1.04;
export const TUNNEL = 1.46;
/** The height of the grass, and how far in front of the tunnels everybody on it stands. */
const LAWN = -1.42;
const GRASS_Z = 1.2;
/** The floor of the lowest tunnel. */
const LOWEST = 0.24;
/** A ledge sticks out this far beyond the last place; the mushrooms stand this far outside the widest tunnel. */
const LEDGE = 0.62;
const MUSHROOM = 0.5;
/** With two outside, one of them walks past the other in front of a mushroom: the mushroom stands at
 *  least this far beyond where they stand, so that the way to it goes clear of its cap. */
const PAST_CAP = 0.85;
/** How far a floor runs on beyond the mouth, how thick it is, and from where to where in depth. */
const LIP = 0.3;
export const SLAB = 0.38;
const FRONT_Z = 0.46;
const BACK_Z = -0.55;
/** The back wall of the tunnels, and the underside of the roof above the top one. */
const WALL_Z = -0.62;
const ROOF = 1.1;
const ROOF_THICK = 0.3;
/** Half of the hole of a shaft, and how thick its lid is. */
export const HOLE = 0.48;
const LID = 0.1;
/** Who climbs the ladder of a shaft stands at this depth; the ladder is behind, against the back wall,
 *  and stands out from it far enough to be seen in front of the lamps. */
export const CLIMB_Z = -0.18;
const LADDER_THICK = 0.028;
/** Half of how wide the gate at the foot of a shaft is. */
const GATE_HALF = 0.5;
/** A bend: where somebody drops down beyond the last places, how far its far wall is, and what is solid. */
const DROP = 1.15;
const FAR_WALL = 1.69;
const COVER_Z = 0.6;
const WALL_THICK = 0.15;
/** Two rooms: how far the paint and the post stand out from the back wall, far behind everybody. */
const PAINT = 0.07;
/** Nobody outside stands nearer to the gate of a shaft than this, when there is room. */
const CLEAR_OF_GATE = 1.05;
/** Pip's sign on the grass (render/scene/spot.js): the middle of its board above the lawn, its depth, half
 *  of its width with one face and with two, how far beside those outside it stands, and how far from a gate. */
const SPOT = Object.freeze({ up: 0.72, z: 0.55, half: [0.36, 0.62], beside: [0.98, 1.45], turn: 0.2, gate: 0.9 });

/** The board above the hill that shows a goal (design.md section 4): its size, and how far it hangs above
 *  the roof. With a shaft somebody climbs out on top, so it hangs above their heads. */
export const BOARD = Object.freeze({ width: 2.4, height: 0.8, above: 0.15, aboveShaft: 1.4, post: 0.9 });
/** The board is thin and stands just before the back wall, behind whoever climbs out; its posts are as
 *  thin as a ladder. What grows on top of the hill keeps out from in front of it (places/dress.js). */
const BOARD_FRONT = WALL_Z + 0.065;

/** A name sign hangs on the front of the floor under its tunnel. It is a little higher than that floor is
 *  thick, so that the face reads on a phone: `up` above the floor, where its front edge is seen, and the
 *  rest down, over nothing but the air above the heads in the tunnel below. */
export const SIGN = Object.freeze({ width: 0.68, height: 0.46, up: 0.03, thick: 0.07 });

/** The cap of a mushroom: `top` above the grass, half as wide and as deep; a bounce presses it down by `press`. */
export const SPRING = Object.freeze({ top: 0.42, halfX: 0.4, halfZ: 0.34, press: 0.12 });

/** The sleepover: a pillow against the back wall of every place, this wide and high. */
export const PILLOW = Object.freeze({ half: 0.46, low: 0.03, high: 0.64, deep: 0.06 });
/** The photo: a frame on the front of the floor under a tunnel, this far up and down of the floor, and out. */
export const FRAME = Object.freeze({ half: 0.5, top: 0.01, high: 0.36, deep: 0.1 });

/** One block for each place, in the order of the spots; none where a ladder passes, which has the wall.
 *  @param {Hill} hill @param {readonly Point[]} spots @returns {Block[]} */
export function pillowsOf(hill, spots) {
  if (!hill.level.mixed) return [];
  const { shafts = [] } = hill.level;
  return spots.filter((_, spot) => !shafts.includes(hill.at[spot][1])).map(([x, y]) => /** @type {Block} */ (
    [[x - PILLOW.half, y + PILLOW.low, WALL_Z], [x + PILLOW.half, y + PILLOW.high, WALL_Z + PILLOW.deep]]));
}

/** One block under each tunnel of which there is a photo, over all its places, in the order of the homes.
 *  @param {Hill} hill @param {readonly Point[]} spots @returns {Block[]} */
export function framesOf(hill, spots) {
  return hill.homes.flatMap((home, h) => {
    if (!hill.level.photos?.[h]) return [];
    const xs = home.spots.map((spot) => spots[spot][0]);
    const floor = spots[home.spots[0]][1];
    return [/** @type {Block} */ ([[Math.min(...xs) - FRAME.half, floor - FRAME.top - FRAME.high, FRONT_Z],
      [Math.max(...xs) + FRAME.half, floor - FRAME.top, FRONT_Z + FRAME.deep]])];
  });
}

/** A block with a hole at each shaft column that goes through it.
 *  @param {Block} block @param {number[]} holes x of each @returns {Block[]} */
function holed([from, to], holes) {
  /** @type {Block[]} */
  const parts = [];
  let left = from[0];
  for (const x of [...holes].sort((a, b) => a - b)) {
    if (x - HOLE > left) parts.push([[left, from[1], from[2]], [Math.min(x - HOLE, to[0]), to[1], to[2]]]);
    left = Math.max(left, x + HOLE);
  }
  if (to[0] > left) parts.push([[left, from[1], from[2]], [to[0], to[1], to[2]]]);
  return parts.filter(([low, high]) => high[0] > low[0]);
}

/** The lid over the part of a hole that a block had. @returns {Block|null} */
function lid([from, to], x, top) {
  const x0 = Math.max(from[0], x - HOLE);
  const x1 = Math.min(to[0], x + HOLE);
  return x1 - x0 > 0.01 ? [[x0, top - LID, BACK_Z], [x1, top, FRONT_Z]] : null;
}

/** The turns of the bends: a row and the one below it, joined on one side. */
function turnsOf(/** @type {Hill} */ hill, spots, floor) {
  const list = [];
  for (let r = 0; r + 1 < hill.rows.length; r += 1) {
    const where = hill.level.bends?.[r];
    if (!where) continue;
    const side = where === 'right' ? 1 : -1;
    const ends = [r, r + 1].flatMap((row) => hill.rows[row].map((spot) => side * spots[spot][0]));
    const outer = side * Math.max(...ends);
    list.push({
      rows: /** @type {[number, number]} */ ([r, r + 1]), side: /** @type {1|-1} */ (side),
      x: outer + side * DROP, wall: outer + side * FAR_WALL, outer, floor: floor(r), below: floor(r + 1),
    });
  }
  return list;
}

/** Those outside stay this far inside the edge of the hill: somebody on a mushroom cap needs the room. */
const BY_CAP = 0.16;

/** Where those outside stand: in the middle, or beside the gate of a shaft so that it can be seen and tapped.
 *  @param {number} count @param {number[]} gates x of each @param {number} half of the hill */
function placesOutside(count, gates, half) {
  const spread = (/** @type {number} */ middle) => Array.from({ length: count }, (_, i) => middle + (i - (count - 1) / 2) * 1.2);
  const room = (/** @type {number[]} */ xs) => Math.min(CLEAR_OF_GATE, ...xs.flatMap((x) => gates.map((gate) => Math.abs(x - gate))));
  const inside = (/** @type {number[]} */ xs) => xs.every((x) => Math.abs(x) <= Math.max(half - BY_CAP, 0.6 * (count - 1)));
  const tries = [0, ...gates.flatMap((gate) => [-1, 1].map((way) => gate + way * (CLEAR_OF_GATE + 0.6 * (count - 1)))),
    half - BY_CAP - 0.6 * (count - 1), -(half - BY_CAP - 0.6 * (count - 1))];
  let best = spread(0);
  for (const middle of tries.sort((a, b) => Math.abs(a) - Math.abs(b) || b - a)) {
    const xs = spread(middle);
    if (inside(xs) && room(xs) > room(best) + 0.001) best = xs;
  }
  return best.map((x) => /** @type {Point} */ ([x, LAWN, GRASS_Z]));
}

/** Pip's sign: beside those outside, on the side where no gate is. Where a shaft has its gate on both
 *  sides, it stands beyond one, behind the mushroom. None where Pip has a bed, which shows itself where
 *  he belongs. With two outside, the squirrel belongs there too.
 *  @param {Hill} hill @param {Point[]} outside @param {number[]} gates x of each */
function spotOf(hill, outside, gates) {
  if (hill.bed !== null) return null;
  const two = outside.length > 1 ? 1 : 0;
  const middle = (outside[0][0] + outside[outside.length - 1][0]) / 2;
  const outer = Math.max(0, ...gates.map(Math.abs)) + SPOT.gate;
  /** With two outside and a ladder to climb, Pip turns on his spot and his tail swings out: further off. */
  const beside = SPOT.beside[two] + (two && gates.length ? SPOT.turn : 0);
  const x = [middle - beside, middle + beside, -outer, outer]
    .find((at) => gates.every((gate) => Math.abs(gate - at) >= SPOT.gate - 1e-9)) ?? -outer;
  return {
    x, y: LAWN + SPOT.up, z: SPOT.z, half: SPOT.half[two],
    friends: /** @type {('pip'|'squirrel')[]} */ (two ? ['pip', 'squirrel'] : ['pip']),
  };
}

/** A ladder against the back wall, sticking out above the hill; at its foot the frame of a gate round it,
 *  as flat as the ladder, under the lowest floor; and the cut edges of every floor and roof that the hole
 *  goes through, on their fronts. A short tunnel may not reach the shaft, and then has no edge.
 *  @param {number} x of the column @param {Block[]} slabs the roof and the floors before their holes, the roof first */
function shaftParts(x, slabs) {
  const roofTop = slabs[0][1][1];
  return {
    ladder: /** @type {Block} */ ([[x - 0.3, LAWN, WALL_Z], [x + 0.3, roofTop + 1, WALL_Z + LADDER_THICK]]),
    gate: /** @type {Block} */ ([[x - GATE_HALF, LAWN, WALL_Z], [x + GATE_HALF, LAWN + 1.27, WALL_Z + LADDER_THICK]]),
    edges: /** @type {Block[]} */ (slabs.flatMap(([from, to]) => [x - HOLE, x + HOLE]
      .filter((cut) => cut > from[0] && cut < to[0])
      .map((cut) => [[cut - 0.035, from[1], FRONT_Z], [cut + 0.035, to[1], FRONT_Z + 0.03]]))),
  };
}

/** Where the sign of a tunnel hangs: in the middle, or beside a shaft, whose hole goes through the floor;
 *  between two holes that leave no room, just outside the last place.
 *  @param {number[]} places x of each place @param {number[]} gates x of each */
function signAt(places, gates) {
  const [low, high] = [Math.min(...places), Math.max(...places)];
  const apart = HOLE + SIGN.width / 2 + 0.02;
  const middle = (low + high) / 2;
  const free = [middle, ...gates.flatMap((x) => [x - apart, x + apart])]
    .filter((x) => x >= low - apart && x <= high + apart && gates.every((gate) => Math.abs(x - gate) >= apart - 1e-9));
  return free.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle) || b - a)[0] ?? middle;
}

/** With two rooms each tunnel is painted, and a post stands between the halves (render/scene/ideas/).
 *  Where a ladder passes there is no paint: who climbs it comes close to the back wall.
 *  @param {Hill} hill @param {Point[]} spots @param {number[]} gates x of each @returns {Block[]} */
function paintOf(hill, spots, gates) {
  if (!hill.level.rooms) return [];
  return hill.rows.flatMap((row) => {
    const [from, y] = spots[row[0]];
    return holed([[from - COLUMN / 2, y, WALL_Z], [spots[row[row.length - 1]][0] + COLUMN / 2, y + ROOF, WALL_Z + PAINT]], gates);
  });
}

/** @param {Hill} hill @returns {import('../contracts.js').Layout} */
export function layoutOf(hill) {
  const rows = hill.level.rows.length;
  const width = hill.level.rows[0].length;
  const floor = (row) => LOWEST + (rows - 1 - row) * TUNNEL;
  const across = (column) => (column - (width - 1) / 2) * COLUMN;
  const half = (width * COLUMN) / 2;
  const roofTop = floor(0) + ROOF + ROOF_THICK;

  const spots = hill.at.map(([row, column]) => /** @type {Point} */ ([across(column), floor(row), 0]));
  /** The last place of a row on one side. */
  const end = (row, side) => {
    const xs = hill.rows[row].map((spot) => spots[spot][0]);
    return side ? Math.max(...xs) : Math.min(...xs);
  };
  /** The mouth of a row on one side: beyond its last place. */
  const ledge = (row, side) => /** @type {Point} */ (
    [end(row, side) + (side ? 1 : -1) * (COLUMN / 2 + LEDGE), floor(row), 0]);
  const gates = (hill.level.shafts ?? []).map(across);
  const mouths = hill.ways.map((way) => {
    if (way.kind === 'shaft') {
      const x = across(way.column);
      // the top: on the hill. The foot: a gate to the grass.
      return /** @type {[Point, Point]} */ ([[x, roofTop, 0], [x, LAWN, GRASS_Z * 0.5]]);
    }
    if (way.kind === 'bend') {
      // Both mouths are away from the turns: the first one of its first row, the last one of its last row.
      const first = hill.level.bends[way.rows[0]] === 'right' ? 0 : 1;
      const last = (way.rows[1] - way.rows[0]) % 2 ? first : 1 - first;
      return /** @type {[Point, Point]} */ ([ledge(way.rows[0], first), ledge(way.rows[1], last)]);
    }
    return /** @type {[Point, Point]} */ ([ledge(way.rows[0], 0), ledge(way.rows[0], 1)]);
  });
  const turns = turnsOf(hill, spots, floor);

  /** How far a floor goes on one side: a ledge, or cut off where a bend drops, or to the far wall of it. */
  const edge = (row, side) => {
    const where = side ? 'right' : 'left';
    const way = side ? 1 : -1;
    if (hill.level.bends?.[row] === where) return end(row, side) + way * COLUMN / 2;
    const above = turns.find((turn) => turn.rows[1] === row && turn.side === way);
    return above ? above.wall : ledge(row, side)[0] + way * LIP;
  };
  /** @type {Block[]} */
  const wholeFloors = hill.rows.map((_, r) => [[edge(r, 0), floor(r) - SLAB, BACK_Z], [edge(r, 1), floor(r), FRONT_Z]]);
  // The roof covers the top row, and also wherever a ladder or a bend comes out above it.
  const over = [edge(0, 0), edge(0, 1), ...gates.flatMap((x) => [x - HOLE - 0.4, x + HOLE + 0.4]),
    ...turns.filter((turn) => turn.rows[0] === 0).map((turn) => turn.wall + turn.side * WALL_THICK)];
  /** @type {Block} */
  const wholeRoof = [[Math.min(...over), floor(0) + ROOF, WALL_Z], [Math.max(...over), roofTop, FRONT_Z]];
  // A shaft goes straight down, so its hole is in every floor that is in the way.
  const floors = wholeFloors.flatMap((block) => holed(block, gates));
  const roof = holed(wholeRoof, gates);
  const hatches = [wholeRoof, ...wholeFloors].flatMap((block) => gates.map((x) => lid(block, x, block[1][1]))
    .filter((found) => found !== null));

  /** The front of each bend and its far wall. */
  const bendSolids = turns.flatMap((turn) => {
    const from = turn.outer + turn.side * COLUMN / 2;
    const beyond = turn.wall + turn.side * WALL_THICK;
    const [low, high] = [turn.below - 0.3, turn.floor + ROOF];
    return /** @type {Block[]} */ ([
      [[Math.min(from, beyond), low, FRONT_Z + 0.01], [Math.max(from, beyond), high, COVER_Z]],
      [[Math.min(turn.wall, beyond), low, WALL_Z], [Math.max(turn.wall, beyond), high, FRONT_Z]],
    ]);
  });
  /** What each shaft puts up, from the left (`shaftParts`). */
  const shafts = gates.map((x) => shaftParts(x, [wholeRoof, ...wholeFloors]));
  /** What a bed or a nest puts up on its place: a plate against the back wall. Everything else of it is
   *  flat. Where a ladder passes, the plate is as thin as the ladder. */
  const plate = (/** @type {number} */ spot, /** @type {number} */ height) => {
    const [x, y] = spots[spot];
    const thick = gates.includes(x) ? 0.02 : 0.06;
    return /** @type {Block} */ ([[x - 0.45, y, WALL_Z], [x + 0.45, y + height, WALL_Z + thick]]);
  };
  const beds = hill.bed === null ? [] : [plate(hill.bed, 0.45)];
  const nests = !hill.level.nests ? [] : hill.rows.map((row) => plate(row[row.length >> 1], 0.12));

  // The goals that hang a picture above the hill: sleepover, photo, Pip's bed and the queue.
  const goal = hill.level.mixed || hill.level.photos || hill.level.bed || hill.level.queue;
  const under = roofTop + (gates.length ? BOARD.aboveShaft : BOARD.above);
  /** @type {Block|undefined} */
  const board = goal ? [[-BOARD.width / 2, under, WALL_Z], [BOARD.width / 2, under + BOARD.height, BOARD_FRONT]] : undefined;
  /** The board and its two posts, which stand in the top of the hill. */
  const sign = !board ? [] : [board, ...[-BOARD.post, BOARD.post].map((x) => (
    /** @type {Block} */ ([[x - 0.06, roofTop - 0.1, WALL_Z], [x + 0.06, under, WALL_Z + 0.02]])))];

  /** The name signs, from the top down, of the rows that have one (`level.signs`). */
  const signs = hill.rows.flatMap((row, r) => {
    if ((hill.level.signs?.[r] ?? '.') === '.') return [];
    const x = signAt(row.map((spot) => spots[spot][0]), gates);
    const top = floor(r) + SIGN.up;
    return [/** @type {Block} */ ([[x - SIGN.width / 2, top - SIGN.height, FRONT_Z], [x + SIGN.width / 2, top, FRONT_Z + SIGN.thick]])];
  });

  const standing = (hill.level.out ?? 'p').length;
  const reach = Math.max(half + LEDGE, ...turns.map((turn) => Math.abs(turn.wall) + WALL_THICK));
  const edgeX = Math.max(half + MUSHROOM + 2, reach + 1);
  /** @type {Block} */
  const wall = [[-edgeX, LAWN, WALL_Z - 0.15], [edgeX, floor(0) + ROOF, WALL_Z]];
  /** @type {Block} */
  const grass = [[-edgeX, LAWN - 1, WALL_Z], [edgeX, LAWN, 4]];
  const outside = placesOutside(standing, gates, half);
  const spot = spotOf(hill, outside, gates);
  /** The board of Pip's sign, and its post. */
  const mine = !spot ? [] : [
    /** @type {Block} */ ([[spot.x - spot.half - 0.04, spot.y - 0.33, spot.z], [spot.x + spot.half + 0.04, spot.y + 0.33, spot.z + 0.04]]),
    /** @type {Block} */ ([[spot.x - 0.05, LAWN, spot.z], [spot.x + 0.05, spot.y - 0.2, spot.z + 0.01]]),
  ];
  const ideas = [...pillowsOf(hill, spots), ...framesOf(hill, spots), ...paintOf(hill, spots, gates)];
  const solids = [...floors, ...roof, wall, grass, ...bendSolids,
    ...shafts.flatMap(({ ladder, gate, edges }) => [ladder, gate, ...edges]), ...beds, ...nests, ...sign, ...signs, ...ideas, ...mine];
  // With a shaft somebody climbs out on top, and that has to stay in the picture.
  const height = gates.length ? roofTop + 1 - LAWN : rows * TUNNEL + 0.1 - LAWN;
  const spring = Math.max(half + MUSHROOM, ...(standing > 1 ? outside.map(([x]) => Math.abs(x) + PAST_CAP) : []));
  return {
    hill,
    spots,
    mouths,
    outside,
    springs: [[-spring, LAWN, GRASS_Z], [spring, LAWN, GRASS_Z]],
    floors,
    solids,
    size: [reach, height],
    lawn: LAWN,
    hatches,
    ...(board ? { board } : {}),
    ...(spot ? { spot } : {}),
    ...(signs.length ? { signs } : {}),
    ...(shafts.length ? { shafts } : {}),
    bends: turns.map(({ rows: joined, side, x, wall: far }) => ({ rows: joined, side, x, wall: far })),
  };
}
