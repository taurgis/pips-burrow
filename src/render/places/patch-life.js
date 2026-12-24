/**
 * @file What the vegetable garden has that no other place has: a watering can
 * that drips, a cabbage with a snail behind it, and tufts of chives on top that
 * sway. The can and the cabbage stand at the foot of the hill, behind the grass
 * on which everybody walks; the snail creeps in front of the foot's flowers and
 * behind the cabbage, so that it goes through nothing.
 */

import { ring } from '../engine/geo.js';
import { ease, flat, oval, put } from './creature.js';
import { createLife, footSpots } from './life.js';
import { ball, between, sheet, stick, write } from './shapes.js';
import { createSnail, makeSnail, paintSnail, SNAIL_REACH } from './snail.js';

/** @typedef {[number, number, number]} At */

/**
 * The planes of what stands and creeps here. Animals that go round each other
 * come as near to the hill as z 0.47, so nothing here reaches further out.
 */
export const SNAIL_Z = 0.33;
export const CABBAGE_Z = 0.4;
export const CAN_Z = 0.31;
/** Half the depth of the cabbage, and its half width and height. */
export const CABBAGE = Object.freeze({ deep: 0.05, wide: 0.27, high: 0.38 });
/** Where water leaves the can, from its foot, towards where it pours. */
const ROSE = [0.42, 0.29];
const FALL = 2.6;

const TIN = { dark: '#2f6f8f', light: '#63b4d1' };
const TIN_DARK = { dark: '#245671', light: '#3d8aa8' };
const HEAD = { dark: '#7aa443', light: '#d5e884' };
const OUTER = { dark: '#3f7f5c', light: '#86c08e' };
const WATER = '#9fdcff';
const WET = '#5c4326';
const CHIVE = '#5d9a2c';

/**
 * Where the can and the cabbage stand on this level.
 * @returns {{ cabbage: number, can: number, side: 1|-1 }} x of each, and the side of the cabbage
 */
export function patchSpots(info) {
  const { first, second, side } = footSpots(info, SNAIL_REACH, ROSE[0]);
  return { cabbage: first, can: second, side };
}

/** The can and the cabbage, for the drawing of the hill. */
export function patchGrows(info) {
  const { lawn } = info;
  const detail = info.detail;
  const spots = patchSpots(info);
  const way = spots.side;
  const can = spots.can;
  const c = spots.cabbage;
  const at = (dx, dy, dz = 0) => /** @type {At} */ ([can + dx * way, lawn + dy, CAN_Z + dz]);
  const handle = (dx, dy, radius, rot) => ring({
    c: at(dx, dy), radius, tube: 0.022, seg: detail.ring, arc: Math.PI, rot,
  }, TIN_DARK);
  const solid = [
    stick(at(0, 0.005), at(0, 0.27), 0.13, TIN, detail),
    stick(at(0, 0.255), at(0, 0.295), 0.14, TIN_DARK, detail),
    handle(0, 0.29, 0.095, null),
    handle(-0.12, 0.16, 0.085, [0, 0, way * Math.PI / 2]),
    // The spout points to where the cabbage is, and its rose a little down.
    stick(at(0.11, 0.08), at(0.36, 0.3), 0.034, TIN, detail, 0.024),
    stick(at(0.35, 0.295), at(0.42, 0.335), 0.028, TIN_DARK, detail, 0.066),
    ball([c, lawn + 0.19, CABBAGE_Z], [0.16, 0.175, CABBAGE.deep], HEAD, detail, 'mid'),
    ...[[-0.15, 0.11, 0.55], [0.15, 0.11, -0.55], [-0.11, 0.25, 0.3], [0.11, 0.25, -0.3]].map(([dx, dy, turn]) => ball(
      [c + dx, lawn + dy, CABBAGE_Z - 0.015], [0.13, 0.12, 0.03], OUTER, detail, 'mid', [0, 0, turn])),
    ...[[-0.09, 0.055, 0.3], [0.09, 0.055, -0.3]].map(([dx, dy, turn]) => ball(
      [c + dx, lawn + dy, CABBAGE_Z + 0.022], [0.14, 0.055, 0.025], OUTER, detail, 'mid', [0, 0, turn])),
  ];
  return { parts: [], solid };
}

/** A drop of water, and what it does where it lands. */
function makeDrip(marks) {
  return {
    wet: flat(marks, 14, WET),
    drop: flat(marks, 10, WATER),
    ring: Array.from({ length: 10 }, () => flat(marks, 4, WATER)),
    sparks: [0, 1, 2].map(() => flat(marks, 6, WATER)),
  };
}

/**
 * @param {ReturnType<typeof makeDrip>} parts
 * @param {{ mode: string, t: number }} drip
 * @param {[number, number]} from where the drop hangs @param {number} ground
 */
function paintDrip(array, parts, drip, [x, y], ground) {
  const z = CAN_Z;
  put(array, parts.wet, oval(x, ground + 0.006, 0.14, 0.03, 14), z - 0.004);
  let drop = [x, y, 0, 0];
  if (drip.mode === 'forming') {
    const size = 0.012 + 0.018 * ease(drip.t / 0.9);
    drop = [x, y - size, size, size * 1.3];
  } else if (drip.mode === 'hanging') {
    drop = [x, y - 0.03, 0.03, 0.039];
  } else if (drip.mode === 'falling') {
    drop = [x, Math.max(ground + 0.03, y - 0.04 - FALL * drip.t * drip.t / 2), 0.024, 0.042];
  }
  put(array, parts.drop, oval(drop[0], drop[1], drop[2], drop[3], 10), z + 0.01);
  const k = drip.mode === 'splash' ? drip.t / 0.55 : 0;
  const wide = drip.mode === 'splash' ? 0.04 + 0.15 * ease(k) : 0;
  const thick = drip.mode === 'splash' ? 0.012 * (1 - k) : 0;
  parts.ring.forEach((dot, i) => {
    const a = (i / parts.ring.length) * Math.PI * 2;
    put(array, dot, oval(x + Math.cos(a) * wide, ground + 0.012 + Math.sin(a) * wide * 0.2, thick * 2, thick, 4), z + 0.012);
  });
  parts.sparks.forEach((spark, i) => {
    const dx = (i - 1) * 0.12 * k;
    const size = drip.mode === 'splash' ? 0.015 * (1 - k) : 0;
    put(array, spark, oval(x + dx, ground + 0.03 + Math.sin(Math.min(1, k) * Math.PI) * (0.07 - Math.abs(i - 1) * 0.02), size, size, 6), z + 0.014);
  });
}

/** Moves the water on. @returns {boolean} whether the picture changed */
function stepDrip(drip, dt) {
  if (drip.mode === 'idle') {
    if (!drip.left) return false;
    drip.left -= 1;
    Object.assign(drip, { mode: 'forming', t: 0 });
  }
  // A drop that hung while nothing moved falls once things move again.
  if (drip.mode === 'hanging') Object.assign(drip, { mode: 'falling', t: 0 });
  drip.t += dt;
  if (drip.mode === 'forming' && drip.t >= (drip.left ? 0.45 : 0.9)) Object.assign(drip, { mode: 'falling', t: 0 });
  else if (drip.mode === 'falling' && drip.t * drip.t * FALL / 2 >= ROSE[1] - 0.06) Object.assign(drip, { mode: 'splash', t: 0 });
  else if (drip.mode === 'splash' && drip.t >= 0.55) Object.assign(drip, { mode: 'idle', t: 0 });
  return true;
}

/** Chives in clumps on the turf, which nod when a wind goes by. */
function makeChives(marks, roots, rnd) {
  return roots.flatMap(([x, y, z]) => [-0.09, -0.045, 0, 0.045, 0.09].map((dx) => ({
    root: /** @type {At} */ ([x + dx, y, z]),
    height: between(rnd, 0.24, 0.4),
    lean: dx * 0.8 + between(rnd, -0.03, 0.03),
    piece: marks.add([[-0.016, 0], [0.016, 0], [0.012, 0.7], [0, 1], [-0.012, 0.7]], CHIVE),
    bloom: Math.abs(dx) < 0.05 ? marks.add(Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785), Math.sin(i * 0.785)]), '#c88ae0') : null,
  })));
}

/** @returns the living part of one level of the garden */
export function patchLife(info) {
  const { lawn, rnd, grass } = info;
  const spots = patchSpots(info);
  const inward = /** @type {1|-1} */ (-spots.side);
  const marks = sheet();
  const snailParts = makeSnail(marks);
  const water = makeDrip(marks);
  const chives = makeChives(marks, grass.slice(0, 2), rnd);
  const snail = createSnail(spots.cabbage, inward);
  const drip = { mode: 'idle', t: 0, left: 0 };
  // The can stands on the other side of the middle and pours towards the cabbage.
  const rose = /** @type {[number, number]} */ ([spots.can + spots.side * ROSE[0], lawn + ROSE[1]]);
  let gust = 0;

  function paint(array) {
    paintSnail(array, snailParts, { x: snail.x, ground: lawn, z: SNAIL_Z, facing: snail.facing, out: snail.out, stalks: snail.stalks, lift: snail.lift, wave: snail.wave });
    paintDrip(array, water, drip, rose, lawn);
    for (const { root, height, lean, piece, bloom } of chives) {
      const bend = gust > 0 ? Math.sin((1.8 - gust) * 6 - root[0] * 1.3) * Math.sin((gust / 1.8) * Math.PI) * 0.12 : 0;
      write(array, piece, (x, y) => [root[0] + x + (lean * y + bend * y * y), root[1] + y * height, root[2]]);
      if (bloom) write(array, bloom, (x, y) => [root[0] + lean + bend + x * 0.035, root[1] + height + y * 0.03, root[2] + 0.002]);
    }
  }

  const life = createLife({
    marks,
    rnd,
    paint,
    step(dt) {
      let moved = snail.step(dt);
      moved = stepDrip(drip, dt) || moved;
      if (gust > 0) {
        gust = Math.max(0, gust - dt);
        moved = true;
      }
      return moved;
    },
    rest() {
      // A drop that a finger let out in calm motion hangs there; any other is gone.
      const wet = !['idle', 'hanging'].includes(drip.mode);
      const moved = snail.rest() || wet || gust > 0;
      if (wet) Object.assign(drip, { mode: 'idle', t: 0 });
      drip.left = 0;
      gust = 0;
      return moved;
    },
    turns: [
      () => { drip.left = 1; },
      () => { snail.peek(); },
      () => { gust = 1.8; },
    ],
    busy: () => drip.mode !== 'idle' || gust > 0 || !['hid', 'rest'].includes(snail.mode),
    tap(plane, calm) {
      const [cx, cy] = plane(CAN_Z);
      if (Math.abs(cx - spots.can) < 0.45 && cy > lawn - 0.1 && cy < lawn + 0.6) {
        // In calm motion the drop just hangs at the rose.
        if (calm) drip.mode = drip.mode === 'idle' ? 'hanging' : 'idle';
        else drip.left = 3;
        return true;
      }
      const [x, y] = plane(SNAIL_Z);
      const near = (at) => Math.abs(x - at) < 0.38 && y > lawn - 0.1 && y < lawn + 0.55;
      if (!near(spots.cabbage) && !near(snail.x)) return false;
      snail.touch(calm);
      return true;
    },
  });

  return Object.assign(life, {
    /** For a test. */
    snail,
    drip,
    spots,
  });
}
