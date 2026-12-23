/**
 * @file What is up in the evening: the moon and the stars, a tawny owl on a
 * branch beside the top tunnel, fireflies, and the light that comes out of the
 * holes.
 *
 * Things take turns, as on every hill: a firefly flies, the owl blinks, tips
 * its head or looks round. A flying firefly dips and then climbs while it
 * shines, in the shape of a J; in the dark it is only seen on that flight. One
 * that sits answers a light with one flash of its own, a second or so later
 * (sources in docs/research/animals.md). A finger on the owl turns its head;
 * one in the sky or on the top of the hill gives a little light, which a sitting
 * firefly answers. In calm motion nothing flies or swings: fireflies sit and
 * glow, and an answer is simply there.
 */

import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import { topAt } from './hill.js';
import { makeOwl, oval, paintOwl } from './owl.js';
import { createShine } from './shine.js';
import { between, sheet, write } from './shapes.js';

/** @typedef {[number, number, number]} At */

const GLOW = '#d8ff62';
const WARM = '#ffb04a';
/** How long a swing of the owl's head takes, and how long it then holds. */
const SWING_S = 0.45;
const HOLD_S = 1.7;
/** A finger's light is answered after this long, and the answer lasts this long. */
const REPLY_S = 1.1;
const FLASH_S = 0.8;
const BLINK_S = 0.3;
/** One flight of a firefly, and the part of it in which it shines. */
const FLIGHT_S = 2.6;
const SHINE_FROM_S = 0.5;
const SHINE_S = 1.3;

const ease = (k) => k * k * (3 - 2 * k);
const clamp = (v) => Math.max(0, Math.min(1, v));

/** Which side of the hill the owl has; the moon takes the other one. */
export const owlSide = (look) => look.flip;

/** Where the outline of the mound is furthest out on one side, near a height. */
function edgeAt(line, side, y, middle) {
  let best = 0;
  for (const [x, v] of line) {
    if (Math.abs(v - y) < 0.3) best = Math.max(best, (x - middle) * side);
  }
  return middle + side * best;
}

/** Where the owl's branch leaves the hill and where the owl's feet are. */
export function perchOfOwl(info) {
  const { shape, line, look } = info;
  const side = owlSide(look);
  // high enough to stay clear of the arrow of the top tunnel
  const y = shape.sides[0].floor + 0.86;
  const edge = edgeAt(line, side, y + 0.2, shape.middle);
  return { side, from: /** @type {At} */ ([edge - side * 0.2, y - 0.08, -0.73]), feet: /** @type {At} */ ([edge + side * 0.36, y, -0.66]) };
}

/** The moon, in one of four shapes, and stars: they never move. */
function heavens(info) {
  const marks = sheet();
  const { shape, look, rnd } = info;
  const side = -owlSide(look);
  const placed = [];
  const put = (outline, colour, x, y, z) => placed.push({ piece: marks.add(outline, colour), at: [x, y, z] });

  const moon = [shape.middle + side * (shape.half + 0.46), shape.roof + 0.58];
  const radius = 0.38;
  // 0: full, 1: most of it, 2: half, 3: a crescent; another one from level to level
  const phase = info.layout.hill.level.id % 4;
  const bulge = [-1, -0.5, 0, 0.55][phase];
  put(oval(0, 0, radius, radius, 24), '#55598c', moon[0], moon[1], -2.42);
  const limb = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI / 2 - (i / 12) * Math.PI;
    return [Math.cos(a) * radius * side, Math.sin(a) * radius];
  });
  const terminator = Array.from({ length: 11 }, (_, i) => {
    const a = -Math.PI / 2 + ((i + 1) / 12) * Math.PI;
    return [Math.cos(a) * radius * bulge * side, Math.sin(a) * radius];
  });
  put([...limb, ...terminator], '#fdf3c2', moon[0], moon[1], -2.4);
  for (const [dx, dy, r] of [[0.2, 0.12, 0.075], [0.27, -0.12, 0.05], [0.13, -0.22, 0.038]]) {
    put(oval(0, 0, r, r), '#e6d9a4', moon[0] + side * dx * (phase === 3 ? 1.35 : 1), moon[1] + dy * (phase === 3 ? 0.7 : 1), -2.39);
  }

  const spark = [[0, 0.11], [0.022, 0.022], [0.11, 0], [0.022, -0.022], [0, -0.11], [-0.022, -0.022], [-0.11, 0], [-0.022, 0.022]];
  const stars = [46, 40, 28][info.preset === 'saver' ? 2 : info.preset === 'balanced' ? 1 : 0];
  for (let i = 0; i < stars; i += 1) {
    const x = between(rnd, -11, 11);
    const y = between(rnd, 2.6, 13);
    const big = i % 6 === 0;
    const size = between(rnd, 0.6, 1.2);
    put(big ? spark.map(([u, v]) => [u * size * 1.4, v * size * 1.4]) : oval(0, 0, 0.036 * size, 0.036 * size, 6),
      big ? '#fff6cf' : '#e4e6ff', x, y, -15.5);
  }

  const geometry = marks.build();
  const array = /** @type {Float32Array} */ (geometry.attributes.position.array);
  for (const { piece, at: [x, y, z] } of placed) write(array, piece, (u, v) => [x + u, y + v, z]);
  geometry.computeBoundingSphere();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'heavens';
  return { mesh, geometry, material, moon };
}

/** The open ends of the tunnels, where the light comes out. */
function holes(layout) {
  return layout.hill.ways.flatMap((way, i) => (way.kind === 'shaft' ? [] : [0, 1]
    .filter((side) => way.open[side])
    .map((side) => {
      const [x, y] = layout.mouths[i][side];
      // in from the tip of the ledge, low in the hole: it lies on the floor and
      // leaves the wall behind an animal dark, so that the animal shows
      return { x: x - Math.sign(x) * 0.3, y: y + 0.07 };
    })));
}

/** A firefly: a dark beetle with two pale wings; its light is a patch of `shine`. */
function makeFly(marks) {
  return {
    wings: [-1, 1].map((side) => marks.add([[0, 0], [side * 0.072, 0.052], [side * 0.052, 0.008]], '#c9cdf0')),
    body: marks.add(oval(0, 0.004, 0.022, 0.03, 8), '#2a1c26'),
    head: marks.add(oval(0, 0.036, 0.015, 0.013, 8), '#c46a3a'),
    tail: marks.add(oval(0, -0.022, 0.02, 0.018, 8), '#8d9a45'),
  };
}

/**
 * The recipe's `living`.
 * @param {any} info see kit.js
 */
export function eveningLife(info) {
  const { layout, look, shape, line, rnd, preset } = info;
  const sky = heavens(info);
  const marks = sheet();
  const owlParts = makeOwl(marks);
  const { side, feet } = perchOfOwl(info);
  const crest = (share) => {
    const x = shape.middle + share * shape.half;
    return /** @type {At} */ ([x, Math.max(topAt(line, x), shape.roof) + 0.1, -0.56]);
  };
  /** Where one sits, low in the grass on the hill. */
  const seats = [-0.72, -0.28, 0.34, 0.78].map(crest);
  /** Where the flying ones are: beside the hill and over it. */
  const air = [
    [shape.middle - shape.half - 0.55, shape.roof - 0.5], [shape.middle - shape.half * 0.55, shape.roof + 1.35],
    [shape.middle + shape.half * 0.5, shape.roof + 1.55], [shape.middle + shape.half + 0.6, shape.roof + 0.55],
    [shape.middle - shape.half - 0.5, shape.roof + 0.75],
  ];
  const flying = Array.from({ length: preset === 'saver' ? 2 : 4 }, (_, i) => ({
    home: /** @type {At} */ ([...air[(i + look.landmark) % air.length], -0.55]),
    phase: rnd() * Math.PI * 2, glow: 0, show: 0, t: -1, at: /** @type {At} */ ([0, 0, 0]), flies: true,
  }));
  const sitting = seats.slice(0, preset === 'saver' ? 2 : 3).map((home, i) => ({
    home, phase: i * 2.1, glow: 0, show: 1, t: -1, wait: -1, at: /** @type {At} */ ([...home]), flies: false,
  }));
  const flies = [...flying, ...sitting].map((fly) => ({ ...fly, parts: makeFly(marks) }));
  const spark = { piece: marks.add([[0, 0.09], [0.02, 0.02], [0.09, 0], [0.02, -0.02], [0, -0.09], [-0.02, -0.02], [-0.09, 0], [-0.02, 0.02]], '#fff6b8'), at: [0, 0], left: 0 };

  const geometry = marks.build();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false });
  const life = new Mesh(geometry, material);
  life.name = 'living';
  const array = /** @type {Float32Array} */ (geometry.attributes.position.array);

  const mouths = holes(layout);
  const shine = createShine(mouths.length + flies.length + 2, preset === 'saver' ? 9 : 16);
  mouths.forEach(({ x, y }, i) => shine.set(i, [x, y, -0.55], 0.55, 0.34, WARM, 0.34));
  const group = new Group();
  group.name = 'evening';
  group.add(sky.mesh, life, shine.mesh);

  const owl = { turn: 0, from: 0, to: 0, t: 0, hold: 0, blink: -1, bob: -1 };
  let clock = rnd() * 10;
  let wait = 1.5;
  let count = 0;
  let calmNow = false;
  let dirty = true;

  /** Turns the owl's head to `to` radians, or back with 0. */
  function swing(to, hold = HOLD_S) {
    owl.from = owl.turn;
    owl.to = to;
    owl.t = 0;
    owl.hold = hold;
  }

  function stepOwl(dt, calm) {
    if (owl.turn !== owl.to) {
      owl.t += dt;
      const k = calm ? 1 : clamp(owl.t / SWING_S);
      owl.turn = k === 1 ? owl.to : owl.from + (owl.to - owl.from) * ease(k);
      dirty = true;
    } else if (owl.to !== 0) {
      owl.hold -= dt;
      if (owl.hold <= 0) {
        swing(0);
        // and it blinks as it comes back
        if (!calm) owl.blink = 0;
      }
    }
    for (const [key, long] of [['blink', BLINK_S], ['bob', 1.5]]) {
      if (owl[key] < 0) continue;
      owl[key] += dt;
      if (calm || owl[key] >= long) owl[key] = -1;
      dirty = true;
    }
  }

  function next() {
    count += 1;
    if (count % 4 === 2) owl.blink = 0;
    else if (count % 8 === 4) owl.bob = 0;
    else if (count % 8 === 0) swing(side * between(rnd, 0.7, 1.2), 1.1);
    else {
      const fly = flies[Math.floor(rnd() * flying.length)];
      if (fly.t < 0) fly.t = 0;
    }
  }

  function stepFlies(dt, calm) {
    for (const fly of flies) {
      const [x, y, z] = fly.home;
      let glow = 0.3;
      if (fly.flies) {
        if (calm) fly.t = -1;
        fly.show = 0;
        fly.at = [x, y, z];
        glow = 0;
        if (fly.t >= 0) {
          fly.t += dt;
          if (fly.t >= FLIGHT_S) fly.t = -1;
          else {
            // It crosses its own bit of air, towards the hill, and makes a J:
            // down first, then up, shining on the way up.
            const k = clamp((fly.t - SHINE_FROM_S) / SHINE_S);
            const way = x < shape.middle ? 1 : -1;
            const dx = way * (ease(fly.t / FLIGHT_S) - 0.5) * 0.42;
            const dy = -Math.sin(Math.min(1, k / 0.4) * Math.PI) * 0.13 + ease(clamp((k - 0.4) / 0.6)) * 0.22;
            fly.at = [x + dx, y + dy + Math.sin(fly.t * 3 + fly.phase) * 0.02, z];
            fly.show = ease(clamp(Math.min(fly.t, FLIGHT_S - fly.t) / 0.35));
            glow = fly.show * 0.12;
            if (k > 0.35 && k < 1) glow = Math.sin(((k - 0.35) / 0.65) * Math.PI) * 0.86 + 0.14;
          }
        }
      } else {
        if (fly.wait >= 0) {
          fly.wait -= dt;
          if (fly.wait < 0) fly.t = 0;
        }
        glow = 0.3;
        if (fly.t >= 0) {
          fly.t += dt;
          if (fly.t >= FLASH_S) fly.t = -1;
          else glow = calm ? 1 : Math.sin((fly.t / FLASH_S) * Math.PI) * 0.7 + 0.3;
        }
      }
      fly.glow = glow;
    }
  }

  function paint() {
    paintOwl(array, owlParts, {
      at: feet, size: 1.08, turn: owl.turn,
      shut: owl.blink >= 0 ? Math.sin((owl.blink / BLINK_S) * Math.PI) : 0,
      bob: owl.bob >= 0 ? Math.sin((owl.bob / 1.5) * Math.PI * 2) : 0,
    });
    flies.forEach((fly, i) => {
      const [x, y, z] = fly.at;
      const s = fly.show;
      const beat = fly.flies ? 0.45 + Math.abs(Math.sin(clock * 21 + fly.phase)) * 0.75 : 0.35;
      for (const wing of fly.parts.wings) write(array, wing, (u, v) => [x + u * s, y + (0.012 + v * beat) * s, z - 0.001]);
      write(array, fly.parts.body, (u, v) => [x + u * s, y + v * s, z]);
      write(array, fly.parts.head, (u, v) => [x + u * s, y + v * s, z + 0.001]);
      write(array, fly.parts.tail, (u, v) => [x + u * s, y + v * s, z + 0.002]);
      const r = fly.glow > 0 ? 0.06 + fly.glow * 0.16 : 0;
      shine.set(mouths.length + i, [x, y - 0.022 * s, z + 0.004], r, r, GLOW, 0.2 + fly.glow * 0.8);
    });
    const lit = spark.left > 0 ? 1 : 0;
    write(array, spark.piece, (u, v) => [spark.at[0] + u * lit, spark.at[1] + v * lit, -0.54]);
    const n = mouths.length + flies.length;
    shine.set(n, [spark.at[0], spark.at[1], -0.55], 0.26 * lit, 0.26 * lit, '#fff0a0', 0.5 * lit);
    // the moon's own light
    shine.set(n + 1, [sky.moon[0], sky.moon[1], -2.46], 0.95, 0.95, '#8c96e6', 0.3);
    shine.done();
    geometry.attributes.position.needsUpdate = true;
    dirty = false;
  }

  stepFlies(0, false);
  paint();
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 3;

  return {
    mesh: group,
    /** For a test. */
    owl,
    flies,
    feet,
    /** @param {number} dt seconds @param {boolean} [calm] */
    update(dt, calm = false) {
      if (calm !== calmNow) dirty = true;
      calmNow = calm;
      if (!calm) {
        clock += dt;
        wait -= dt;
        if (wait <= 0) {
          wait = between(rnd, 1.6, 3.2);
          next();
        }
      }
      stepOwl(dt, calm);
      const before = flies.map((fly) => fly.glow);
      stepFlies(dt, calm);
      if (flies.some((fly, i) => fly.glow !== before[i] || (fly.flies && fly.t >= 0))) dirty = true;
      if (spark.left > 0) {
        spark.left -= dt;
        if (spark.left <= 0) dirty = true;
      }
      if (dirty) paint();
    },
    /**
     * @param {(z: number) => [number, number]} plane where the finger is, at depth z
     * @returns {boolean} whether something answers
     */
    tap(plane) {
      const [ox, oy] = plane(feet[2]);
      if (Math.hypot(ox - feet[0], oy - (feet[1] + 0.25)) < 0.4) {
        swing(side * 2.6);
        dirty = true;
        return true;
      }
      const [x, y] = plane(-0.5);
      const beside = Math.abs(x - shape.middle) > shape.half + 0.45;
      if (y < info.top && !beside) return false;
      if (y < info.lawn + 0.6) return false;
      spark.at = [x, y];
      spark.left = 0.4;
      const resting = flies.filter((fly) => !fly.flies && fly.t < 0 && fly.wait < 0);
      const near = resting.sort((a, b) => Math.hypot(a.home[0] - x, a.home[1] - y) - Math.hypot(b.home[0] - x, b.home[1] - y))[0];
      if (near) near.wait = REPLY_S;
      dirty = true;
      return true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      shine.dispose();
    },
  };
}
