/**
 * @file What moves in the autumn wood: leaves that come down behind the hill, a
 * heap of fallen leaves and a horse chestnut in its husk. All of it is one
 * drawing whose points are worked out here.
 *
 * Things take turns: a few leaves come down, one after the other, or a little
 * wind goes through the heap. In calm motion all of it rests. A finger on the
 * heap makes it rustle; a finger on the husk pops it open.
 *
 * A leaf falls as flat things do (sources in docs/progress/G3.md): it swings
 * from side to side, tips into each swing and hangs a moment at the end of it,
 * where it can even rise a little; some tumble over and over instead. The husk
 * of a horse chestnut splits and lets the conker out.
 */

import { DoubleSide, Mesh, MeshBasicMaterial } from 'three';
import { LEAVES } from './autumn-leaf.js';
import { between, sheet, write } from './shapes.js';

/** @typedef {[number, number, number]} At */

const COLOURS = ['#e0451f', '#f08a14', '#f7c21c', '#b8531a', '#d9641a', '#c9a018'];
const INK = '#4a2a1a';
const SPEED = 0.42;
const RUSTLE = 1;
const OPEN_S = 0.55;
/** In front of the walkers: low enough to hide no foot, far enough to be seen. */
const HEAP_Z = 3.6;
const HUSK_Z = 3.3;

const oval = (cx, cy, rx, ry, n = 10) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});
const HIDDEN = (lawn) => () => [0, lawn - 0.5, -3];
const grow = (outline, by) => outline.map(([x, y]) => {
  const length = Math.hypot(x, y) || 1;
  return [x + (x / length) * by, y + (y / length) * by];
});

/** A leaf: its rim, its blade and its midrib. */
function makeLeaf(marks, kind, colour) {
  const outline = LEAVES[kind];
  return [
    marks.add(grow(outline, 0.011), INK), marks.add(outline, colour),
    marks.add([[-0.006, -0.1], [0.006, -0.1], [0.002, 0.08], [-0.002, 0.08]], '#8a4410'),
  ];
}

/** Writes a leaf turned by `turn`, seen `wide` of its full width. */
function paintLeaf(array, leaf, [ox, oy, oz], turn, wide, size) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  leaf.forEach((piece, i) => write(array, piece, (x, y) => {
    const u = x * wide * size;
    const v = y * size;
    return [ox + u * c - v * s, oy + u * s + v * c, oz + i * 0.0008];
  }));
}

/* ------------------------------------------------------------- falling */

/** Where a falling leaf is, and how it is turned, `t` seconds after it let go. */
export function fallingAt({ x, top, z, phase, sway, tumbles, side }, t) {
  if (tumbles) {
    // Over and over, drifting one way.
    return { at: /** @type {At} */ ([x + side * t * 0.22 + Math.sin(t * 2) * 0.04, top - t * SPEED * 1.2, z]), turn: side * -t * 4.2, wide: 0.9 };
  }
  const w = 2.4;
  const swing = Math.sin(t * w + phase);
  const lean = Math.cos(t * w + phase);
  // It hangs, and even lifts a little, at the end of each swing.
  return {
    at: /** @type {At} */ ([x + swing * sway, top - t * SPEED + swing * swing * 0.12, z]),
    turn: -lean * 0.7,
    wide: 0.45 + 0.55 * Math.abs(Math.cos(t * w * 0.5 + phase)),
  };
}

/* ------------------------------------------------------------- chestnut */

/** A third of the spiky husk, from `from` to `from + span`, round its middle. */
function wedge(from, span) {
  const n = 8;
  const outer = Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (i / n) * span;
    const r = i % 2 ? 0.215 : 0.155;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.95];
  });
  return [...outer, [0, 0]];
}

function makeHusk(marks) {
  const lining = marks.add(oval(0, 0, 0.14, 0.12, 12), '#efe4b8');
  const conker = [
    marks.add(oval(0, 0, 0.128, 0.115, 12), INK), marks.add(oval(0, 0, 0.114, 0.102, 12), '#7a3014'),
    marks.add(oval(0.01, -0.046, 0.066, 0.042, 9), '#e9d5ab'), marks.add(oval(-0.045, 0.042, 0.028, 0.019, 7), '#e8926a'),
  ];
  const husk = [0, 1, 2].map((i) => {
    const from = Math.PI / 2 + (i - 0.5) * (Math.PI * 2 / 3);
    const outline = wedge(from, Math.PI * 2 / 3);
    return { middle: from + Math.PI / 3, rim: marks.add(grow(outline, 0.014), '#4a5a14'), skin: marks.add(outline, i === 1 ? '#8fae2a' : '#a4c236') };
  });
  return { lining, conker, husk };
}

/** `k` 0: closed. `k` 1: split, the three pieces folded out and the conker rolled free. */
function paintHusk(array, parts, [x, y, z], k, roll) {
  const open = k * k * (3 - 2 * k);
  write(array, parts.lining, (px, py) => [x + px * open, y + py * open * 0.6 - 0.05 * open, z - 0.004]);
  const cx = x + open * 0.16 + roll;
  const [c, s] = [Math.cos(-roll * 8 - open * 1.3), Math.sin(-roll * 8 - open * 1.3)];
  parts.conker.forEach((piece, i) => write(array, piece, (px, py) => [cx + px * c - py * s, y - 0.045 * open + px * s + py * c, z - 0.003 + i * 0.0008]));
  for (const { middle, rim, skin } of parts.husk) {
    // Each piece slides away from the middle, turning its point outward, and sags.
    const off = 0.17 * open;
    const move = [Math.cos(middle) * off, Math.sin(middle) * off * 0.45 - 0.03 * open];
    const shrink = 1 - 0.18 * open;
    const lay = (lift) => (px, py) => [x + px * shrink + move[0], y + py * shrink * (1 - 0.25 * open) + move[1], z + lift];
    write(array, rim, lay(0.004));
    write(array, skin, lay(0.006));
  }
}

/* ------------------------------------------------------------- the heap */

/** The leaves of the heap: where each lies, from the bottom of the pile up. */
function heapOf(marks, rnd, count) {
  return Array.from({ length: count }, (_, i) => {
    const up = i < count * 0.46 ? 0 : i < count * 0.8 ? 1 : 2;
    const spread = [0.45, 0.28, 0.13][up];
    return {
      leaf: makeLeaf(marks, i % 3, COLOURS[(i * 5) % COLOURS.length]),
      x: between(rnd, -spread, spread), y: 0.035 + up * 0.055 + between(rnd, -0.01, 0.015),
      turn: between(rnd, -1.6, 1.6), up, phase: between(rnd, 0, 6), z: (i % 4) * 0.02 + up * 0.02,
    };
  });
}

/**
 * @param {object} info what the kit gives a place that brings its own moving things
 * @param {import('../../contracts.js').Layout} info.layout
 * @param {any} info.shape
 * @param {import('../../contracts.js').QualityPreset} info.preset
 * @param {() => number} info.rnd
 */
export function createAutumnLiving({ layout, shape, preset, rnd }) {
  const lawn = layout.lawn;
  const flip = rnd() < 0.5 ? -1 : 1;
  const marks = sheet();
  const falls = Array.from({ length: 5 }, (_, i) => ({ leaf: makeLeaf(marks, i % 3, COLOURS[i % COLOURS.length]), t: -1, way: null }));
  const heap = heapOf(marks, rnd, { high: 24, balanced: 18, saver: 12 }[preset]);
  const husk = makeHusk(marks);
  const geometry = marks.build();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'living';
  const array = /** @type {Float32Array} */ (geometry.attributes.position.array);

  const half = shape.half;
  const top = lawn + layout.size[1] + 2;
  const heapAt = /** @type {At} */ ([flip * Math.min(1.3, half * 0.8), lawn, HEAP_Z]);
  const huskAt = /** @type {At} */ ([-flip * Math.min(1.2, half * 0.75), lawn + 0.17, HUSK_Z]);
  let wait = 0.6;
  let turn = 0;
  let queue = 0;
  let next = 0;
  let rustle = 0;
  let open = 0;
  let opening = false;
  let wobble = 0;
  let dirty = true;
  let beside = 1;

  /** Lets a leaf go: above the hill or beside it, always behind it. */
  function drop(start = top) {
    const one = falls.find((fall) => fall.t < 0);
    if (!one) return;
    // Every other one comes down beside the hill, where it is seen all the way.
    beside = -beside;
    const x = rnd() < 0.5 ? shape.middle + beside * (half + between(rnd, 0.35, 1.1)) : shape.middle + between(rnd, -half, half);
    one.way = { x, top: start + between(rnd, -0.3, 0.5), z: between(rnd, -2.3, -1.75), phase: between(rnd, 0, 6), sway: between(rnd, 0.22, 0.4), tumbles: rnd() < 0.25, side: x > shape.middle ? -1 : 1 };
    one.t = 0;
  }

  function step(dt) {
    for (const one of falls) {
      if (one.t < 0) continue;
      one.t += dt;
      dirty = true;
      if (fallingAt(one.way, one.t).at[1] < lawn) one.t = -1;
    }
    if (queue > 0) {
      next -= dt;
      if (next <= 0) {
        drop();
        queue -= 1;
        next = between(rnd, 0.7, 1.4);
      }
    }
    if (rustle > 0) {
      rustle = Math.max(0, rustle - dt);
      dirty = true;
    }
    if (wobble > 0) {
      wobble = Math.max(0, wobble - dt);
      dirty = true;
    }
  }

  function paint() {
    for (const one of falls) {
      if (one.t < 0) {
        for (const piece of one.leaf) write(array, piece, HIDDEN(lawn));
        continue;
      }
      const { at, turn: angle, wide } = fallingAt(one.way, one.t);
      paintLeaf(array, one.leaf, at, angle, wide, 1.35);
    }
    const shaken = rustle > 0 ? Math.sin((1 - rustle / RUSTLE) * Math.PI) : 0;
    for (const { leaf, x, y, z, turn: angle, up, phase } of heap) {
      const wriggle = shaken * Math.sin((RUSTLE - rustle) * 22 + phase);
      const hop = shaken * (0.015 + up * 0.03) * Math.abs(Math.sin((RUSTLE - rustle) * 11 + phase));
      paintLeaf(array, leaf, [heapAt[0] + x + wriggle * 0.035, heapAt[1] + y + hop, heapAt[2] + z], angle + wriggle * 0.45, 0.9, 0.95);
    }
    paintHusk(array, husk, huskAt, open, wobble > 0 ? Math.sin((0.8 - wobble) * 12) * wobble * 0.05 : 0);
    geometry.attributes.position.needsUpdate = true;
    dirty = false;
  }

  // Some are on their way when the level opens.
  for (const [start, gone] of [[top - 0.6, 0.5], [top - 1, 1.6]]) {
    drop(start);
    falls.filter((one) => one.t === 0).forEach((one) => { one.t = gone; });
  }
  paint();
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 6;

  return {
    mesh,
    /** For a test. */
    falls,
    heapAt,
    huskAt,
    state: () => ({ open, rustle }),
    /** @param {number} dt seconds @param {boolean} [calm] */
    update(dt, calm = false) {
      if (calm) {
        for (const one of falls) {
          if (one.t >= 0) dirty = true;
          one.t = -1;
        }
        if (rustle || wobble || queue) dirty = true;
        rustle = 0;
        wobble = 0;
        queue = 0;
      } else {
        step(dt);
        if (!queue && !rustle && falls.filter((one) => one.t >= 0).length < 2) {
          wait -= dt;
          if (wait <= 0) {
            wait = between(rnd, 2.5, 5);
            turn += 1;
            if (turn % 3 === 0) rustle = RUSTLE;
            else queue = 2 + (turn % 2);
          }
        }
      }
      if (opening && open < 1) {
        open = calm ? 1 : Math.min(1, open + dt / OPEN_S);
        dirty = true;
      }
      if (dirty) paint();
    },
    /** @param {(z: number) => [number, number]} plane where the finger is, at depth z */
    tap(plane) {
      const near = ([x, y, z], wide) => {
        const [fx, fy] = plane(z);
        return Math.abs(fx - x) < wide && Math.abs(fy - y) < 0.45;
      };
      if (near(huskAt, 0.4)) {
        if (open < 1) opening = true;
        else wobble = 0.8;
        return true;
      }
      if (near(heapAt, 0.6)) {
        rustle = RUSTLE;
        return true;
      }
      return false;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
