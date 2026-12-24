/**
 * @file What moves at the stream: two dragonflies and the reeds they sit on, a
 * trout in the brook and glints on the water. All of it is one drawing whose
 * points are worked out here.
 *
 * Things take turns, one at a time: a dragonfly moves to another reed, the
 * trout leaps, or a gust goes through the reeds. The glints are the water
 * itself. In calm motion all of it rests. A finger on the brook makes the trout
 * leap, a finger near a reed brings a dragonfly to it.
 *
 * They move as the real ones do (sources in docs/progress/G3.md): a dragonfly
 * darts, stops dead and hovers, its fore and hind wings beating against each
 * other, and at rest holds all four wings flat; a fish leaps by beating its
 * tail until it has left the water, flies an arc and goes back in head first.
 * The wingbeat is slower than the real one, which thirty pictures a second
 * could not show.
 */

import { DoubleSide, Mesh, MeshBasicMaterial } from 'three';
import { topAt } from './hill.js';
import { between, sheet, write } from './shapes.js';
import { INK, KINDS, flightAt, makeDragonfly, oval, paintDragonfly, restHeading, rim } from './stream-dragonfly.js';

/** @typedef {[number, number, number]} At */

/** The first reeds stand on top of the hill, the ones after them beside it. */
const ONTOP = 3;

/** From where to where the brook lies, in depth. stream.js draws the water. */
export const BROOK = Object.freeze({ near: 3.05, far: 6.45 });
/** Where the trout leaps, and how high: low enough to stay below the walkers' feet. */
const LEAP = Object.freeze({ z: 4.45, high: 0.3, long: 0.5, air: 0.75 });
const APPROACH = 0.7;
const SPLASH = 1.3;
const HIDDEN = (lawn) => () => [0, lawn - 0.5, -3];

/* ------------------------------------------------------------------ trout */

/** A trout facing right, its nose at +x. The body is 0.36 long. */
const TROUT = [[0.19, 0], [0.15, 0.04], [0.06, 0.062], [-0.05, 0.05], [-0.12, 0.022], [-0.14, 0], [-0.12, -0.022], [-0.04, -0.048], [0.07, -0.056], [0.155, -0.032]];
const BELLY = [[0.175, -0.012], [0.07, -0.015], [-0.05, -0.012], [-0.12, -0.008], [-0.04, -0.047], [0.07, -0.054], [0.152, -0.031]];
const TAIL = [[-0.12, 0.012], [-0.215, 0.072], [-0.19, 0], [-0.215, -0.072], [-0.12, -0.012]];
const FIN = [[0.05, 0.058], [-0.02, 0.108], [-0.055, 0.047]];
const SIDEFIN = [[0.08, -0.02], [0.01, -0.075], [0.05, -0.03]];

function makeTrout(marks) {
  return [
    marks.add(rim(TAIL), INK), marks.add(TAIL, '#7d6430'), marks.add(rim(FIN), INK), marks.add(FIN, '#8a6a30'),
    marks.add(rim(TROUT), INK), marks.add(TROUT, '#7e8a3a'), marks.add(BELLY, '#f2cf6a'),
    ...[[0.07, 0.018], [-0.005, 0.026], [-0.06, 0.006], [0.02, -0.004], [-0.09, -0.01]].map(([x, y], i) => marks.add(oval(x, y, 0.012, 0.012, 6), i % 2 ? '#e2513a' : '#3b2a2f')),
    marks.add(SIDEFIN, '#d79c3c'), marks.add(oval(0.135, 0.012, 0.024, 0.024, 8), '#ffffff'), marks.add(oval(0.142, 0.012, 0.013, 0.013, 6), INK),
  ];
}

/** Where the trout is at `t` seconds of its leap: in the air from APPROACH to APPROACH + LEAP.air. */
function leapAt(t, { x, facing }, lawn) {
  const u = (t - APPROACH) / LEAP.air;
  const at = /** @type {At} */ ([x + facing * LEAP.long * (u - 0.5), lawn + 0.008 + LEAP.high * 4 * u * (1 - u), LEAP.z]);
  const rise = (LEAP.high * 4 * (1 - 2 * u)) / LEAP.long;
  return { u, at, pitch: Math.atan(rise * 0.8) };
}

function paintTrout(array, fish, jump, t, lawn) {
  const { u, at, pitch } = leapAt(t, jump, lawn);
  const hide = !(u > 0 && u < 1);
  // The tail drives it out of the water; in the air it only trails after it.
  const push = Math.max(0, 1 - u * 2.2);
  const beat = (t - APPROACH) * 34;
  const [c, s] = [Math.cos(pitch), Math.sin(pitch)];
  const water = lawn + 0.01;
  fish.forEach((piece, i) => write(array, piece, hide ? HIDDEN(lawn) : (x, y) => {
    const bent = y + Math.sin(beat + x * 22) * (0.01 + 0.04 * push) * Math.max(0, (0.12 - x) / 0.33);
    const along = x * 1.15;
    const up = bent * 1.15;
    return [at[0] + jump.facing * (along * c - up * s), Math.max(water, at[1] + along * s + up * c), at[2] + i * 0.0006];
  }));
}

/* ------------------------------------------------------------------ the water */

/** A ring on the water, flat: r its radius, thick how broad it is. */
function ringOutline(inner, outer) {
  const n = 14;
  const points = Array.from({ length: n + 1 }, (_, i) => (i / n) * Math.PI * 2);
  return [...points.map((a) => [Math.cos(a) * outer, Math.sin(a) * outer]), ...points.reverse().map((a) => [Math.cos(a) * inner, Math.sin(a) * inner])];
}

function makeWater(marks) {
  const shadow = marks.add(oval(0, 0, 0.17, 0.045, 10), '#2c6a78');
  const rings = [0, 1, 2].map(() => marks.add(ringOutline(0.85, 1), '#eafdff'));
  const drops = Array.from({ length: 6 }, () => marks.add([[0, 0.028], [0.017, 0], [0, -0.018], [-0.017, 0]], '#d8f4ff'));
  const glints = Array.from({ length: 4 }, () => marks.add([[0, 0.075], [0.012, 0.012], [0.075, 0], [0.012, -0.012], [0, -0.075], [-0.012, -0.012], [-0.075, 0], [-0.012, 0.012]], '#ffffff'));
  return { shadow, rings, drops, glints };
}

/** A ring at `[x, z]` of radius `r`, its line thinning as it grows. */
function paintRing(array, piece, x, z, k, lawn) {
  if (!(k > 0 && k < 1)) return write(array, piece, HIDDEN(lawn));
  const r = 0.09 + k * 0.42;
  const thick = 0.16 * (1 - k) + 0.02;
  write(array, piece, (px, py) => {
    const long = Math.hypot(px, py) || 1;
    const out = long > 0.92 ? r : r * (1 - thick);
    return [x + (px / long) * out, lawn + 0.014, z + (py / long) * out];
  });
}

function paintWater(array, water, jump, t, lawn) {
  const { shadow, rings, drops } = water;
  if (!jump || t >= APPROACH + LEAP.air + SPLASH) {
    write(array, shadow, HIDDEN(lawn));
    for (const ring of rings) write(array, ring, HIDDEN(lawn));
    for (const drop of drops) write(array, drop, HIDDEN(lawn));
    return;
  }
  const { x, facing } = jump;
  const from = x - facing * LEAP.long / 2;
  const to = x + facing * LEAP.long / 2;
  // It comes closer under the water, a dark shape.
  const near = t / APPROACH;
  write(array, shadow, near < 1 ? (px, py) => [from - facing * 0.55 * (1 - near) + px, lawn + 0.011, LEAP.z + py * 3] : HIDDEN(lawn));
  const out = t - APPROACH;
  const back = out - LEAP.air;
  paintRing(array, rings[0], from, LEAP.z, out / 0.9, lawn);
  paintRing(array, rings[1], to, LEAP.z, back / 0.9, lawn);
  paintRing(array, rings[2], to, LEAP.z, (back - 0.25) / 0.9, lawn);
  drops.forEach((drop, i) => {
    const since = i < 3 ? out : back;
    const where = i < 3 ? from : to;
    const k = since / 0.5;
    if (!(k > 0 && k < 1)) return write(array, drop, HIDDEN(lawn));
    const way = (i % 3) - 1;
    write(array, drop, (px, py) => [where + way * 0.17 * k + px, lawn + 0.02 + Math.sin(k * Math.PI) * (0.14 - Math.abs(way) * 0.04) + py, LEAP.z]);
  });
}

/* ------------------------------------------------------------------ reeds */

const HEAD = [[-0.028, -0.085], [0.028, -0.085], [0.034, 0], [0.028, 0.075], [0, 0.092], [-0.028, 0.075], [-0.034, 0]];

/** A cattail whose tip is the perch, with a leaf beside it. */
function makeReed(marks, foot, tip, lean) {
  const stem = marks.add([[-0.016, 0], [0.016, 0], [0.01, 1], [-0.01, 1]], '#4e9a6a');
  const head = marks.add(HEAD, '#8a5530');
  const leaf = marks.add([[-0.022, 0], [0.022, 0], [0.012, 0.55], [0.09, 1]], '#66b586');
  return { foot, tip, lean, stem, head, leaf };
}

function paintReed(array, { foot, tip, stem, head, leaf, lean }, bend) {
  const [x0, y0, z] = foot;
  const tall = tip[1] - y0;
  const xAt = (v) => x0 + (tip[0] - x0) * v + bend * v * v;
  write(array, stem, (x, v) => [xAt(v) + x, y0 + tall * v * 0.97, z - 0.004]);
  write(array, head, (x, y) => [xAt(0.82) + x, y0 + tall * 0.8 + y, z]);
  write(array, leaf, (x, v) => [x0 + x + lean * v * v + bend * v * v * 0.7, y0 + tall * 0.8 * v, z - 0.008]);
}

/* ------------------------------------------------------------------ all of it */

/**
 * Five reeds: three on top of the hill, so that one of them is always free, and
 * two beside it, for a wide screen. The middle one keeps away from the thing on top.
 */
function reedsOf(layout, shape, line, landmarkX) {
  const floor = layout.lawn;
  const middle = [0.02, -0.22, 0.24].map((share) => shape.middle + share * shape.half)
    .sort((a, b) => Math.abs(b - landmarkX) - Math.abs(a - landmarkX))[0];
  const top = [shape.middle - 0.62 * shape.half, shape.middle + 0.56 * shape.half, middle].map((x, i) => {
    const way = i ? 1 : -1;
    const y = topAt(line, x);
    return { foot: /** @type {At} */ ([x, y - 0.08, -0.45]), tip: /** @type {At} */ ([x + way * 0.05, y + (i === 2 ? 0.72 : 0.55), -0.45]), lean: way * 0.2 };
  });
  const side = layout.springs[1][0] + 0.85;
  const beside = [-1, 1].map((way) => ({
    foot: /** @type {At} */ ([way * side, floor, -0.3]), tip: /** @type {At} */ ([way * (side + 0.04), floor + 0.95, -0.3]), lean: way * 0.24,
  }));
  return [...top, ...beside];
}

/**
 * @param {object} info what the kit gives a place that brings its own moving things
 * @param {import('../../contracts.js').Layout} info.layout
 * @param {any} info.shape the outline of the mound (hill.js)
 * @param {[number, number][]} info.line
 * @param {number} info.landmarkX where the one big thing on top stands
 * @param {() => number} info.rnd
 */
export function createStreamLiving({ layout, shape, line, landmarkX, rnd }) {
  const lawn = layout.lawn;
  const marks = sheet();
  const water = makeWater(marks);
  const reeds = reedsOf(layout, shape, line, landmarkX).map((r) => makeReed(marks, r.foot, r.tip, r.lean));
  const trout = makeTrout(marks);
  const flies = KINDS.map((kind, i) => ({ ...makeDragonfly(marks, kind), perch: i, flight: null, facing: i ? -1 : 1 }));
  const geometry = marks.build();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'living';
  const array = /** @type {Float32Array} */ (geometry.attributes.position.array);

  const half = Math.min(1.5, shape.half);
  // High enough to clear the hill: a flight that goes round it passes here.
  const over = Math.max(...line.map(([, y]) => y)) + 0.2;
  const glints = water.glints.map((piece) => ({ piece, x: 0, z: 3.4, t: -1 }));
  let jump = /** @type {{ t: number, x: number, facing: 1|-1 } | null} */ (null);
  let clock = 0;
  let wait = 2;
  let turn = 0;
  let gust = 0;
  let spark = 0.8;
  let dirty = true;

  const perchOf = (fly) => {
    const [x, y, z] = reeds[fly.perch].tip;
    return /** @type {At} */ ([x, y + 0.035, z + 0.01]);
  };
  const taken = () => new Set(flies.map((fly) => (fly.flight ? fly.flight.to : fly.perch)));
  const free = () => reeds.map((_, i) => i).filter((i) => !taken().has(i));

  function send(fly, to) {
    const from = fly.flight ? flightAt(fly.flight).at : perchOf(fly);
    const goal = /** @type {At} */ ([reeds[to].tip[0], reeds[to].tip[1] + 0.035, reeds[to].tip[2] + 0.01]);
    const heading = fly.flight ? flightAt(fly.flight).heading : restHeading(fly.facing);
    const points = [from];
    // To or from a reed beside the hill: up outside it, over the top and down,
    // never across its face, where the tunnels are and somebody stands in them.
    const round = fly.perch >= ONTOP || to >= ONTOP || (fly.flight?.to ?? 0) >= ONTOP;
    for (let i = 1; i <= 2; i += 1) {
      const k = i / 3;
      // Stops on the way, each a little above the straight line.
      points.push(/** @type {At} */ (round
        ? [i === 1 ? from[0] : goal[0], over + between(rnd, 0, 0.3), goal[2] + 0.15]
        : [from[0] + (goal[0] - from[0]) * k + between(rnd, -0.4, 0.4), from[1] + (goal[1] - from[1]) * k + between(rnd, 0.2, 0.55), goal[2] + 0.15]));
    }
    points.push(goal);
    fly.facing = goal[0] >= from[0] ? 1 : -1;
    // A long way takes longer darts, so that a child can follow them.
    const longest = Math.max(...points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])));
    fly.flight = { points, t: 0, dart: Math.max(0.42, longest / 3.5), hover: 0.45, to, from: heading, rest: restHeading(fly.facing) };
  }

  function land(fly) {
    fly.perch = fly.flight.to;
    fly.flight = null;
    dirty = true;
  }

  function leap(x) {
    if (jump) return false;
    jump = { t: 0, x: Math.max(-half, Math.min(half, x)), facing: rnd() < 0.5 ? 1 : -1 };
    return true;
  }

  function next() {
    turn += 1;
    if (turn % 3 === 0) gust = 1.8;
    else if (turn % 3 === 1) leap(between(rnd, -half, half));
    else {
      const open = free();
      send(flies[(turn >> 1) % flies.length], open[Math.floor(rnd() * open.length)]);
    }
  }

  function step(dt) {
    for (const fly of flies) {
      if (!fly.flight) continue;
      fly.flight.t += dt;
      dirty = true;
      if (flightAt(fly.flight).done) land(fly);
    }
    if (jump) {
      jump.t += dt;
      dirty = true;
      if (jump.t >= APPROACH + LEAP.air + SPLASH) jump = null;
    }
    if (gust > 0) {
      gust = Math.max(0, gust - dt);
      dirty = true;
    }
    spark -= dt;
    if (spark <= 0) {
      spark = between(rnd, 1.1, 2.4);
      const glint = glints.find((one) => one.t < 0);
      if (glint) Object.assign(glint, { t: 0, x: between(rnd, -half - 0.6, half + 0.6), z: between(rnd, BROOK.near + 0.35, BROOK.near + 2.3) });
    }
    for (const glint of glints) {
      if (glint.t < 0) continue;
      glint.t += dt;
      dirty = true;
      if (glint.t > 0.8) glint.t = -1;
    }
  }

  function paint() {
    for (const { piece, x, z, t } of glints) {
      const k = t < 0 ? 0 : Math.sin((t / 0.8) * Math.PI);
      write(array, piece, k > 0.02 ? (px, py) => [x + px * k, lawn + 0.05 + py * k * 0.8, z] : HIDDEN(lawn));
    }
    paintWater(array, water, jump, jump?.t ?? 0, lawn);
    reeds.forEach((reed) => {
      const bend = gust > 0 ? Math.sin((1.8 - gust) * 6 - reed.foot[0] * 1.3) * Math.sin((gust / 1.8) * Math.PI) * 0.09 : 0;
      paintReed(array, reed, bend);
    });
    paintTrout(array, trout, jump ?? { x: 0, facing: 1 }, jump ? jump.t : 0, lawn);
    for (const fly of flies) {
      if (fly.flight) {
        const { at, heading } = flightAt(fly.flight);
        paintDragonfly(array, fly, at, heading, clock * 60);
      } else paintDragonfly(array, fly, perchOf(fly), restHeading(fly.facing), null);
    }
    geometry.attributes.position.needsUpdate = true;
    dirty = false;
  }

  paint();
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 3;

  return {
    mesh,
    /** For a test. */
    flies,
    reeds,
    leaping: () => (jump ? jump.t : null),
    /** @param {number} dt seconds @param {boolean} [calm] */
    update(dt, calm = false) {
      clock += dt;
      if (calm) {
        for (const fly of flies) if (fly.flight) land(fly);
        for (const glint of glints) {
          if (glint.t >= 0) dirty = true;
          glint.t = -1;
        }
        if (jump || gust) dirty = true;
        jump = null;
        gust = 0;
      } else {
        step(dt);
        if (!jump && !gust && !flies.some((fly) => fly.flight)) {
          wait -= dt;
          if (wait <= 0) {
            wait = between(rnd, 3, 6);
            next();
          }
        }
      }
      if (dirty) paint();
    },
    /** @param {(z: number) => [number, number]} plane where the finger is, at depth z */
    tap(plane) {
      // Where the finger's ray meets the ground.
      const [a, b] = [plane(0), plane(4)];
      const z = (4 * (lawn - a[1])) / (b[1] - a[1]);
      const x = a[0] + ((b[0] - a[0]) * z) / 4;
      if (z >= BROOK.near && z <= BROOK.far && Math.abs(x) < half + 2) {
        leap(x);
        return true;
      }
      const near = reeds.map(({ tip }, i) => {
        const [fx, fy] = plane(tip[2]);
        return { i, far: Math.hypot(tip[0] - fx, (tip[1] - fy) * 0.8) };
      }).sort((one, other) => one.far - other.far)[0];
      if (near.far > 1.1) return false;
      if (flies.some((one) => one.flight)) return true;
      // Whoever sits there moves on; to an empty reed somebody comes.
      const sitting = flies.find((one) => one.perch === near.i);
      if (sitting) {
        const open = free().sort((one, other) => Math.abs(reeds[one].tip[0] - reeds[near.i].tip[0]) - Math.abs(reeds[other].tip[0] - reeds[near.i].tip[0]));
        send(sitting, open[0]);
      } else {
        const far = (one) => Math.abs(perchOf(one)[0] - reeds[near.i].tip[0]);
        send([...flies].sort((one, other) => far(other) - far(one))[0], near.i);
      }
      return true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
