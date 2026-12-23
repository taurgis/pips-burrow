/**
 * @file A clump of young fern fronds among the roots. A young frond is rolled up
 * like a fiddle's scroll, and opens from the foot towards the tip: what is
 * furthest out stays rolled the longest (circinate vernation, source in
 * docs/progress/G2.md). A finger unrolls the next one, and it stays open.
 */

import { ease, line, oval, put, putLine, toward } from './creature.js';

const SEGMENTS = 12;
/** The part of the stalk that is straight while the rest is rolled. */
const STALK = 4;
/** Seconds a frond takes to open. */
export const UNROLL_S = 2.8;

const RIB = '#4f8c2f';
const LEAF = '#8fcd48';
const LEAF_DARK = '#6fae38';

/** The three of a clump: where beside the middle, how tall, to which side they lean. */
const CLUMP = [
  { x: -0.17, size: 1.15, way: -1, z: -0.006 },
  { x: 0.02, size: 1.48, way: 1, z: 0 },
  { x: 0.22, size: 1, way: 1, z: 0.006 },
];

/**
 * The line of one frond from its foot, `k` 0 rolled and 1 open. Each entry is a
 * point and how far the frond is open there.
 * @returns {{ at: [number, number], open: number }[]}
 */
export function frondLine(k, size, way) {
  const boundary = STALK + ease(k) * (SEGMENTS - STALK + 1);
  const list = [{ at: /** @type {[number, number]} */ ([0, 0]), open: 1 }];
  let angle = 0.02 * way;
  let [x, y] = [0, 0];
  for (let i = 0; i < SEGMENTS; i += 1) {
    const open = Math.max(0, Math.min(1, boundary - i));
    const rolled = i < STALK ? 0.04 : 0.5 + (i - STALK) * 0.11;
    const arched = 0.025 + (i / SEGMENTS) * 0.15;
    angle += (rolled + (arched - rolled) * open) * way;
    const tight = i < STALK ? 0 : (i - STALK) / (SEGMENTS - STALK);
    const long = size * 0.062 * (1 - (1 - open) * tight * 0.7);
    [x, y] = [x + Math.sin(angle) * long, y + Math.cos(angle) * long];
    list.push({ at: [x, y], open });
  }
  return list;
}

/** @param {{ add(outline: number[][], colour: string): any }} marks */
export function makeFern(marks) {
  return CLUMP.map(() => ({
    rib: line(marks, SEGMENTS, RIB),
    leaves: Array.from({ length: (SEGMENTS - 2) * 2 }, (_, i) => marks.add(oval(0, 0, 1, 1, 8), i % 2 ? LEAF_DARK : LEAF)),
  }));
}

/** Writes the clump at `[x, ground, z]`; `open` says how far each frond is, `sway` bends them. */
export function paintFern(array, parts, [x, ground, z], open, sway) {
  CLUMP.forEach((one, f) => {
    const frond = parts[f];
    const points = frondLine(open[f], one.size, one.way);
    const map = ([px, py]) => {
      const bend = sway * py * py * one.way;
      return /** @type {[number, number]} */ ([x + one.x + px + bend, ground + py]);
    };
    const at = points.map((point) => map(point.at));
    putLine(array, frond.rib, at, at.map((_, i) => 0.026 - 0.018 * (i / SEGMENTS)), z + one.z);
    frond.leaves.forEach((leaf, n) => {
      const i = 2 + Math.floor(n / 2);
      const side = n % 2 ? 1 : -1;
      const [ax, ay] = at[i];
      const [bx, by] = at[i + 1] ?? at[i];
      const along = Math.atan2(by - ay, bx - ax);
      const grown = 0.16 + 0.84 * points[i].open;
      const long = one.size * 0.085 * (1 - (i / (SEGMENTS + 1)) ** 2) * grown;
      // A leaflet stands out from the rib and points towards the tip.
      const angle = along + side * (1.25 - 0.2 * (i / SEGMENTS));
      const [cx, cy] = [ax + Math.cos(angle) * long * 0.9, ay + Math.sin(angle) * long * 0.9];
      put(array, leaf, oval(cx, cy, long, long * 0.34, 8, angle), z + one.z + side * 0.001 - 0.002);
    });
  });
}

/** The life of one clump: which fronds are open. */
export function createFern() {
  const fern = { open: [0, 0, 0], want: [0, 0, 0], sway: 0, gust: 0, t: 0 };
  return Object.assign(fern, {
    /** A short nod of all three. */
    stir() {
      fern.gust = 1.6;
    },
    /** A finger on it: the next frond unrolls; when all are open they nod. */
    touch(calm) {
      const next = [1, 0, 2].find((i) => !fern.want[i]);
      if (next === undefined) {
        if (!calm) fern.gust = 1.6;
        return !calm;
      }
      fern.want[next] = 1;
      if (calm) fern.open[next] = 1;
      return true;
    },
    /** @returns {boolean} whether the picture changed */
    step(dt) {
      let moved = false;
      fern.open = fern.open.map((k, i) => {
        const now = toward(k, fern.want[i], dt / UNROLL_S);
        moved ||= now !== k;
        return now;
      });
      if (fern.gust > 0) {
        fern.gust = Math.max(0, fern.gust - dt);
        fern.sway = Math.sin((1.6 - fern.gust) * 7) * Math.sin((fern.gust / 1.6) * Math.PI) * 0.09;
        moved = true;
      }
      return moved;
    },
    rest() {
      const moved = fern.gust > 0 || fern.open.some((k, i) => k !== fern.want[i]);
      Object.assign(fern, { gust: 0, sway: 0, open: [...fern.want] });
      return moved;
    },
  });
}
