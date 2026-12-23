/**
 * @file What moves on a hill: butterflies, two flower buds and a few tall
 * grasses. All of it is one drawing, whose points are worked out here.
 *
 * Things take turns, one at a time: a butterfly flies to another flower, one
 * slowly opens its wings where it sits, or a gust goes through the grass. In
 * calm motion everything rests. A tap is answered once: a bud opens, or a
 * butterfly comes to sit where the finger was.
 *
 * A butterfly moves as the real ones do (sources in docs/progress/G1.md): it
 * bounces along, its body dipping as the wings come up, and at rest it holds
 * its wings closed above its back, where some kinds open them slowly to sun
 * themselves. Its wingbeat is slower than the real ten a second, which thirty
 * pictures a second could not show.
 */

import { DoubleSide, Mesh, MeshBasicMaterial } from 'three';
import { between, sheet, write } from './shapes.js';

/** @typedef {[number, number, number]} At */

const BEAT = 4.5;
const SPEED = 0.85;
const OPEN_S = 1.6;
const STAYS_S = 9;

/** The outline of a right wing, x outward and y to the head. */
const FORE = [[0.012, 0.01], [0.07, 0.135], [0.165, 0.19], [0.205, 0.115], [0.15, 0.03]];
const HIND = [[0.012, 0.005], [0.15, 0.012], [0.158, -0.075], [0.085, -0.135], [0.018, -0.082]];
const SPOT = Array.from({ length: 7 }, (_, i) => [0.13 + Math.cos(i * 0.9) * 0.032, 0.105 + Math.sin(i * 0.9) * 0.032]);
const PUPIL = SPOT.map(([x, y]) => [0.13 + (x - 0.13) * 0.45, 0.105 + (y - 0.105) * 0.45]);
const INK = '#3b2a2f';

const KINDS = [
  { wing: '#ffe44d', hind: '#f5d52b', spot: '#e8952c', pupil: null, opens: false, size: 1.35 },
  { wing: '#c6462c', hind: '#a93a2a', spot: '#f6e27a', pupil: '#3c62c4', opens: true, size: 1.45 },
  { wing: '#ffffff', hind: '#eef0fa', spot: '#57505e', pupil: null, opens: true, size: 1.15 },
];

/** A little bigger than the outline, so that it can be seen against anything. */
const rim = (outline) => {
  const cx = outline.reduce((sum, [x]) => sum + x, 0) / outline.length;
  const cy = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length;
  return outline.map(([x, y]) => [x + Math.sign(x - cx) * 0.014, y + Math.sign(y - cy) * 0.014]);
};

function makeButterfly(marks, kind) {
  const wings = [];
  for (const side of [1, -1]) {
    for (const [outline, colour, back] of [[FORE, kind.wing, 0], [HIND, kind.hind, 1]]) {
      wings.push({ side, piece: marks.add(rim(outline), INK), lift: -0.004 - back * 0.001 });
      wings.push({ side, piece: marks.add(outline, colour), lift: back * 0.001 });
    }
    wings.push({ side, piece: marks.add(SPOT, kind.spot), lift: 0.006 });
    if (kind.pupil) wings.push({ side, piece: marks.add(PUPIL, kind.pupil), lift: 0.009 });
  }
  const body = marks.add([[-0.02, 0.05], [0, 0.085], [0.02, 0.05], [0.014, -0.07], [0, -0.1], [-0.014, -0.07]], INK);
  const feelers = [-1, 1].map((side) => marks.add([[0, 0.07], [side * 0.05, 0.155], [side * 0.066, 0.162], [side * 0.052, 0.17], [side * 0.008, 0.09]], INK));
  const legs = marks.add([[-0.04, -0.07], [-0.05, -0.12], [-0.035, -0.122], [-0.022, -0.075], [0.022, -0.075], [0.035, -0.122], [0.05, -0.12], [0.04, -0.07]], INK);
  return { wings, body, feelers, legs };
}

/**
 * Writes one butterfly. `shut` 0: seen from above, flying or sunning, the wings
 * raised by `angle`. `shut` 1: sitting, seen from the side, the two wings closed
 * above its back as one.
 */
function paintButterfly(array, parts, { at, size, angle, shut, facing, tilt }) {
  const [ox, oy, oz] = at;
  const open = 1 - shut;
  // Where a point of the drawing lands: turned with the body, then put in place.
  const world = (x, y, z) => {
    const roll = tilt * open + (-1.25 * facing) * shut;
    const [c, s] = [Math.cos(roll), Math.sin(roll)];
    return [ox + (x * c - y * s) * size, oy + (x * s + y * c) * size, oz + z * size];
  };
  for (const { side, piece, lift } of parts.wings) {
    write(array, piece, (x, y) => {
      const spread = x * Math.cos(angle) * side;
      const raised = x * Math.sin(angle) * 0.9;
      // Closed: both wings stand up from the back, the far one just behind.
      const folded = x * facing;
      return world(spread * open + folded * shut, y, raised * open + lift + side * 0.004 * shut);
    });
  }
  write(array, parts.body, (x, y) => world(x, y, 0.02));
  parts.feelers.forEach((piece) => write(array, piece, (x, y) => world(x * open + (x * 0.4 + 0.02 * facing) * shut, y, 0.02)));
  write(array, parts.legs, (x, y) => world(x * (0.5 + 0.5 * shut), -0.07 + (y + 0.07) * shut, 0.01));
}

/** A bud: a stem, and petals that go from a closed drop to an open flower. */
function makeBud(marks, colour) {
  const petal = [[0, 0], [0.04, 0.05], [0.034, 0.12], [0, 0.155], [-0.034, 0.12], [-0.04, 0.05]];
  const stem = marks.add([[-0.014, -0.18], [0.014, -0.18], [0.012, 0.01], [-0.012, 0.01]], '#4f8a36');
  const petals = Array.from({ length: 7 }, (_, i) => ({
    i, edge: marks.add(rim(petal), INK), fill: marks.add(petal, i % 2 ? colour : '#ffd9ea'),
  }));
  const cup = marks.add([[-0.055, 0.035], [0, -0.035], [0.055, 0.035], [0, 0.008]], '#3f8a3a');
  const heart = marks.add(Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785) * 0.04, Math.sin(i * 0.785) * 0.04]), '#ffc53d');
  return { stem, petals, cup, heart };
}

function paintBud(array, parts, [ox, oy, oz], k) {
  const open = k * k * (3 - 2 * k);
  write(array, parts.stem, (x, y) => [ox + x, oy + y, oz]);
  for (const { i, edge, fill } of parts.petals) {
    const out = (i / 7) * Math.PI * 2;
    const up = (i - 3) * 0.13;
    let angle = out - Math.PI;
    angle = up + (angle - up) * open;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const long = 0.85 + 0.15 * open;
    const lay = (lift) => (x, y) => [ox + (x * c - y * s * long), oy + 0.01 + (x * s + y * c * long), oz + lift + i * 0.001];
    write(array, edge, lay(-0.002));
    write(array, fill, lay(0));
  }
  write(array, parts.cup, (x, y) => [ox + x * (1 - 0.3 * open), oy + y * (1 - 0.2 * open), oz + 0.012 - open * 0.02]);
  write(array, parts.heart, (x, y) => [ox + x * open, oy + 0.01 + y * open, oz + 0.014 * open - 0.01 * (1 - open)]);
}

/** A few blades that bend together. */
function makeGrass(marks, colour, roots, rnd) {
  return roots.flatMap(([x, y, z]) => [-0.06, 0, 0.06].map((dx) => {
    const height = between(rnd, 0.34, 0.5);
    const lean = dx * 1.2 + between(rnd, -0.04, 0.04);
    const piece = marks.add([[-0.02, 0], [0.02, 0], [0.012, 0.55], [0, 1], [-0.012, 0.55]], colour);
    return { piece, root: /** @type {At} */ ([x + dx, y, z]), height, lean };
  }));
}

/**
 * @param {object} place what the hill gives
 * @param {At[]} place.perches where a butterfly may sit, all of them above the tunnels
 * @param {At[]} place.buds
 * @param {At[]} place.grass the feet of the tall grasses
 * @param {string} place.blade their colour
 * @param {number} place.top a finger above this height is a finger on the top of the hill
 * @param {() => number} place.rnd
 */
export function createLiving({ perches, buds, grass, blade, top, rnd }) {
  const marks = sheet();
  const flies = KINDS.map((kind, i) => ({
    kind, parts: makeButterfly(marks, kind), perch: (i * 2) % perches.length, flight: null, sun: null,
    facing: i % 2 ? -1 : 1,
  }));
  const flowers = buds.map((at, i) => ({ at, parts: makeBud(marks, i ? '#ff9bc0' : '#c79bff'), k: 0, want: 0, left: 0 }));
  const blades = makeGrass(marks, blade, grass, rnd);
  const geometry = marks.build();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'living';
  const array = geometry.attributes.position.array;

  let clock = 0;
  let wait = 2;
  let turn = 0;
  let gust = 0;
  let dirty = true;

  /** A perch that nobody has and nobody is on the way to. */
  const taken = () => new Set(flies.map((fly) => (fly.flight ? fly.flight.to : fly.perch)));
  const free = () => perches.map((_, i) => i).filter((i) => !taken().has(i));

  function send(fly, to) {
    const from = fly.flight ? fly.flight.now : perches[fly.perch];
    const goal = perches[to];
    const length = Math.hypot(goal[0] - from[0], goal[1] - from[1]);
    fly.sun = null;
    fly.facing = goal[0] >= from[0] ? 1 : -1;
    fly.flight = {
      from, to, goal, t: 0, long: length / SPEED + 0.9,
      high: Math.max(from[1], goal[1]) + 0.35 + Math.min(0.5, length * 0.2),
      now: from,
    };
  }

  function land(fly) {
    fly.perch = fly.flight.to;
    fly.flight = null;
    dirty = true;
  }

  /** The next thing that moves. */
  function next() {
    turn += 1;
    const fly = flies[turn % flies.length];
    if (turn % 4 === 3) gust = 1.8;
    else if (turn % 4 === 1 && fly.kind.opens) fly.sun = { t: 0, long: 3.6 };
    else {
      const open = free();
      if (open.length) send(fly, open[Math.floor(rnd() * open.length)]);
    }
  }

  function step(dt) {
    for (const fly of flies) {
      if (fly.flight) {
        fly.flight.t += dt;
        dirty = true;
        if (fly.flight.t >= fly.flight.long) land(fly);
      }
      if (fly.sun) {
        fly.sun.t += dt;
        dirty = true;
        if (fly.sun.t >= fly.sun.long) fly.sun = null;
      }
    }
    if (gust > 0) {
      gust = Math.max(0, gust - dt);
      dirty = true;
    }
  }

  function bloom(dt, calm) {
    for (const bud of flowers) {
      if (bud.left > 0) {
        bud.left -= dt;
        if (bud.left <= 0) bud.want = 0;
      }
      if (bud.k === bud.want) continue;
      bud.k = calm ? bud.want : Math.max(0, Math.min(1, bud.k + (dt / OPEN_S) * Math.sign(bud.want - bud.k)));
      dirty = true;
    }
  }

  function paint() {
    for (const fly of flies) {
      const { flight, sun, kind, parts, facing } = fly;
      if (flight) {
        const k = Math.min(1, flight.t / flight.long);
        const ease = k * k * (3 - 2 * k);
        const phase = clock * BEAT * Math.PI * 2;
        const [ax, ay, az] = flight.from;
        const [bx, by, bz] = flight.goal;
        const lift = Math.sin(ease * Math.PI);
        const at = /** @type {At} */ ([
          ax + (bx - ax) * ease + Math.sin(flight.t * 5.3) * 0.06 * lift,
          // it dips as the wings come up, and bounces on its way
          ay + (by - ay) * ease + (flight.high - Math.max(ay, by)) * lift
            - Math.sin(phase) * 0.035 * lift + Math.abs(Math.sin(flight.t * 2.9)) * 0.08 * lift,
          az + (bz - az) * ease + 0.02 * lift,
        ]);
        flight.now = at;
        const shut = Math.max(0, 1 - flight.t * 4, (k - 0.92) / 0.08);
        paintButterfly(array, parts, { at, size: kind.size, angle: 0.55 + Math.sin(phase) * 0.75, shut, facing, tilt: -facing * 0.35 });
      } else {
        const bask = sun ? Math.sin(Math.min(1, sun.t / sun.long) * Math.PI) : 0;
        const [x, y, z] = perches[fly.perch];
        paintButterfly(array, parts, {
          at: [x, y + 0.1 * kind.size, z + 0.03], size: kind.size, angle: 0.15 + (1 - bask) * 0.9,
          shut: 1 - Math.min(1, bask * 1.6), facing, tilt: 0,
        });
      }
    }
    for (const bud of flowers) paintBud(array, bud.parts, bud.at, bud.k);
    for (const { piece, root, height, lean } of blades) {
      const bend = gust > 0 ? Math.sin((1.8 - gust) * 6 - root[0] * 1.3) * Math.sin((gust / 1.8) * Math.PI) * 0.14 : 0;
      write(array, piece, (x, y) => [root[0] + x + (lean * y + bend * y * y), root[1] + y * height, root[2]]);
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
    flowers,
    /** @param {number} dt seconds @param {boolean} [calm] */
    update(dt, calm = false) {
      clock += dt;
      if (calm) {
        for (const fly of flies) {
          if (fly.flight) land(fly);
          if (fly.sun) {
            fly.sun = null;
            dirty = true;
          }
        }
        if (gust) {
          gust = 0;
          dirty = true;
        }
      } else {
        step(dt);
        const busy = gust > 0 || flies.some((fly) => fly.flight || fly.sun);
        if (!busy) {
          wait -= dt;
          if (wait <= 0) {
            wait = between(rnd, 3, 6);
            next();
          }
        }
      }
      bloom(dt, calm);
      if (dirty) paint();
    },
    /**
     * A finger on something that answers.
     * @param {(z: number) => [number, number]} plane where the finger is, at depth z
     * @returns {boolean} whether something does
     */
    tap(plane) {
      const [x, y] = plane(-0.55);
      const bud = flowers.find((one) => Math.hypot(x - one.at[0], y - one.at[1]) < 0.4);
      if (bud) {
        bud.want = 1;
        bud.left = STAYS_S;
        return true;
      }
      if (y < top) return false;
      const open = free();
      if (!open.length) return false;
      const near = open.reduce((best, i) => (Math.hypot(perches[i][0] - x, perches[i][1] - y)
        < Math.hypot(perches[best][0] - x, perches[best][1] - y) ? i : best), open[0]);
      if (Math.hypot(perches[near][0] - x, perches[near][1] - y) > 2.5) return false;
      // The one that sits furthest off comes.
      const away = (fly) => Math.hypot(perches[fly.perch][0] - x, perches[fly.perch][1] - y);
      const sitting = flies.filter((fly) => !fly.flight).sort((a, b) => away(b) - away(a));
      if (!sitting.length) return false;
      send(sitting[0], near);
      return true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
