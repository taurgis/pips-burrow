/**
 * @file Where everybody stands on Pip's hill, as plain numbers. No Three.js, so
 * that tests can check every count on every screen.
 *
 * The hill is seen from the front and a little from above, without perspective.
 * Guests and treasures stand in rows, each row a terrace higher than the one in
 * front of it. Everybody takes a box that holds all it ever covers
 * (home-hill-rooms.js), and on the screen no two boxes overlap: so nobody stands
 * in front of anybody and nobody can reach into anybody else. A hill is made for
 * who is there and for nobody else, so a hill with three guests is as finished
 * as a full one.
 */

/** How far the camera looks down, in radians. */
export const LOOK_DOWN = 0.45;
const SIN = Math.sin(LOOK_DOWN);
const COS = Math.cos(LOOK_DOWN);

/** How high up the screen a point of the world shows, in world units. */
export const screenV = (y, z) => y * COS - z * SIN;

/** `u` to the right and `v` up the screen as it stands on the ground, `z` towards the viewer. */
/** @typedef {[u0: number, u1: number, v0: number, v1: number, z0: number, z1: number]} Box */
/** @typedef {{ key: string, box: Box, crown?: boolean }} Item `crown`: it goes on top of the hill */
/** @typedef {{ x: number, y: number, z: number }} Spot */
/** One terrace: its height, from `front` back to `back`, and half its width. */
/** @typedef {{ y: number, front: number, back: number, half: number }} Terrace */

/** Room between two boxes, across and up the screen. */
export const GAP = { u: 0.14, v: 0.1 };
/** Room on a terrace before and behind what stands on it. */
const PAD = 0.08;
/** How far a bank leans back, and how high it is at least. */
export const RUN = 0.3;
const MIN_RISE = 0.4;
/** A terrace reaches this far past what stands on it, and then slopes away. */
const BRIM = 0.2;
export const SHOULDER = 1.5;
/** The crown of the hill: how high over the top terrace, and how far behind it. */
export const CROWN = { high: 0.65, back: 0.8 };
/** The brook at the foot of the hill, and where the picture ends in front of it. */
export const BROOK = { from: 0.28, to: 0.92 };
export const NEAR = 1.35;
/** The least the screen shows, so that a small hill is not a giant. */
const LEAST = { width: 4.4, height: 3.4 };

const widthOf = (box) => box[1] - box[0];

/** Rows of at most `wide`, filled in the given order, the first at the foot. */
function fill(items, wide) {
  const rows = [];
  let row = null;
  for (const item of items) {
    const own = widthOf(item.box);
    if (!row || row.width + GAP.u + own > wide) {
      row = { items: [item], width: own };
      rows.push(row);
    } else {
      row.items.push(item);
      row.width += GAP.u + own;
    }
  }
  return rows;
}

/** Sets each row on its terrace, high enough to be seen over the row in front. */
function stack(rows) {
  let top = 0;
  /** @type {(typeof rows[number] & Terrace)[]} */
  const set = [];
  for (const row of rows) {
    const depth = Math.max(...row.items.map(({ box }) => box[5] - box[4])) + PAD * 2;
    // As if the terrace stood at height 0 with its front at z = 0.
    const lo = Math.min(...row.items.map(({ box }) => box[2] + (PAD + box[5]) * SIN));
    const hi = Math.max(...row.items.map(({ box }) => box[3] + (PAD + box[5]) * SIN));
    const before = set.at(-1);
    const front = before ? before.back - RUN : 0;
    const y = before ? Math.max(before.y + MIN_RISE, (top + GAP.v - lo + front * SIN) / COS) : 0;
    top = hi + screenV(y, front);
    set.push({ ...row, y, front, back: front - depth, half: 0 });
  }
  // A hill is widest at its foot.
  let half = 0;
  for (let k = set.length - 1; k >= 0; k -= 1) {
    half = Math.max(half, set[k].width / 2 + BRIM);
    set[k].half = half;
  }
  return { rows: set, top };
}

/** The picture of a stacked hill at this shape of canvas. */
function frame({ rows, top }, aspect) {
  const last = rows.at(-1);
  const bottom = screenV(0, NEAR);
  const crown = last ? screenV(last.y + CROWN.high, last.back - CROWN.back) : 1;
  const high = Math.max(top, crown) + 0.2;
  let width = Math.max(LEAST.width, ((rows[0]?.half ?? 1) + 0.55) * 2);
  let height = Math.max(LEAST.height, high - bottom);
  if (width / height < aspect) width = height * aspect;
  else height = width / aspect;
  return { view: { width, height }, middle: { u: 0, v: (high + bottom) / 2 }, bottom, high };
}

/**
 * @param {Item[]} items from the foot of the hill up; those with `crown` come on top
 * @param {number} aspect width by height of the canvas
 */
export function hillLayout(items, aspect) {
  const main = items.filter((item) => !item.crown);
  const crown = items.filter((item) => item.crown);
  const summit = crown.length
    ? [{ items: crown, width: crown.reduce((sum, item) => sum + widthOf(item.box) + GAP.u, -GAP.u) }] : [];
  const widest = Math.max(1, ...main.map((item) => widthOf(item.box)));
  const all = main.reduce((sum, item) => sum + widthOf(item.box) + GAP.u, widest);
  const tried = [];
  for (let wide = widest + 0.001; wide <= all + 0.2; wide += 0.12) {
    const hill = stack([...fill(main, wide), ...summit]);
    tried.push({ hill, ...frame(hill, aspect) });
  }
  // Of the hills that let everybody be (nearly) largest, the one shaped most like
  // the screen.
  const least = Math.min(...tried.map((each) => each.view.width));
  const misfit = ({ hill, high, bottom }) => Math.abs(Math.log(((hill.rows[0]?.half ?? 1) * 2) / (high - bottom) / aspect));
  const best = tried.filter((each) => each.view.width <= least * 1.04).sort((a, b) => misfit(a) - misfit(b))[0];

  /** @type {Map<string, Spot>} */
  const spots = new Map();
  for (const row of best.hill.rows) {
    let left = -row.width / 2;
    for (const { key, box } of row.items) {
      spots.set(key, { x: left - box[0], y: row.y, z: row.front - PAD - box[5] });
      left += widthOf(box) + GAP.u;
    }
  }
  const last = best.hill.rows.at(-1);
  // Where the meadow behind the hill meets the sky: a little over half way up.
  const horizon = Math.min((last?.back ?? 0) - 2, -(best.bottom + (best.high - best.bottom) * 0.56) / SIN);
  return {
    spots,
    terraces: best.hill.rows.map(({ y, front, back, half }) => ({ y, front, back, half })),
    view: best.view,
    middle: best.middle,
    horizon,
  };
}

/** Where a box shows when its owner stands at `spot`. @param {Box} box @param {Spot} spot */
export function rectOf([u0, u1, v0, v1], { x, y, z }) {
  const v = screenV(y, z);
  return { u0: x + u0, u1: x + u1, v0: v0 + v, v1: v1 + v };
}

/** Room kept round a guest that moves in, and the least such a picture shows. */
const CLOSE = { u: 0.2, v: 0.18, width: 2.8, height: 1.8 };

/**
 * A close picture that holds all of these boxes.
 * @param {{ box: Box, spot: Spot }[]} boxes @param {number} aspect
 */
export function closeFrame(boxes, aspect) {
  const rects = boxes.map(({ box, spot }) => rectOf(box, spot));
  const u0 = Math.min(...rects.map((r) => r.u0));
  const u1 = Math.max(...rects.map((r) => r.u1));
  const v0 = Math.min(...rects.map((r) => r.v0));
  const v1 = Math.max(...rects.map((r) => r.v1));
  let width = Math.max(CLOSE.width, u1 - u0 + CLOSE.u * 2);
  let height = Math.max(CLOSE.height, v1 - v0 + CLOSE.v * 2);
  if (width / height < aspect) width = height * aspect;
  else height = width / aspect;
  return { view: { width, height }, middle: { u: (u0 + u1) / 2, v: (v0 + v1) / 2 } };
}

/** The frame on the way from one to another, `k` of it, starting and ending gently. */
export function between(from, to, k) {
  const at = k * k * (3 - 2 * k);
  const mix = (a, b) => a + (b - a) * at;
  return {
    view: { width: mix(from.view.width, to.view.width), height: mix(from.view.height, to.view.height) },
    middle: { u: mix(from.middle.u, to.middle.u), v: mix(from.middle.v, to.middle.v) },
  };
}

/**
 * What is under a finger: the box it is in, or else the nearest one within reach,
 * so that the smallest guest is as easy to tap as a finger needs.
 * @param {{ key: string, box: Box, spot: Spot }[]} placed @param {number} u @param {number} v
 * @param {number} reach half the size of a fingertip, in world units
 * @returns {string | null}
 */
export function under(placed, u, v, reach) {
  let found = null;
  let near = Infinity;
  for (const { key, box, spot } of placed) {
    const rect = rectOf(box, spot);
    const away = Math.hypot(Math.max(rect.u0 - u, 0, u - rect.u1), Math.max(rect.v0 - v, 0, v - rect.v1));
    if (away <= reach && away < near) {
      found = key;
      near = away;
    }
  }
  return found;
}
