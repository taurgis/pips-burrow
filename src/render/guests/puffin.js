/**
 * @file The puffin: black back, white breast, pale cheeks, a deep bill in
 * stripes and orange webbed feet. It lives in a burrow in the turf of a cliff.
 * It stands upright, jerks its head up, preens, stretches its wings and waddles
 * to the water. At a tap it runs, flies on fast short wings, lands on its belly
 * on the sea, dives and comes home with little fish crosswise in its bill. It
 * lands clumsily. Sources: docs/progress/K2.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, flower, pool, tuft } from './burrow.js';
import { reach, walker } from './gait.js';
import { banded, eye, limb } from './shapes.js';
import { arch, blink, during, ease, flight, mix } from './tween.js';

const BLACK = '#24282e';
const WHITE = '#f6f4ec';
const CHEEK = '#dfe0dc';
const ORANGE = '#f07a2b';
const RED = '#e2552c';
const YELLOW = '#f6cb4a';
const SLATE = '#62738a';

const FEET = [['L', 1], ['R', -1]].map(([side, s]) => ({
  side, s, hip: [s * 0.055, 0.13, -0.015], foot: [s * 0.072, 0, 0.02], phase: s > 0 ? 0 : 0.5,
}));
const ANKLE = 0.026;

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: [[-1.04, 0], [-0.98, 0.34], [-0.82, 0.6], [-0.56, 0.74], [-0.24, 0.74], [0.02, 0.56], [0.14, 0.28], [0.22, 0]],
  hole: { x: -0.4, y: 0, wide: 0.37, high: 0.6 },
  front: -0.05, deep: 0.78, tunnel: 0.52, taper: 0.66,
};
/** The bit of sea below its doorstep. */
const POOL = { x: 0.82, z: 0.74, rx: 0.54, rz: 0.42 };

const SPOT = [0.16, 0.46];
const FACE = 0.2;
const EDGE = [0.42, 0.6];
const DOOR = [-0.4, 0.36];
const INSIDE = 0;
const AWAY = Math.PI;

const walks = (list) => walker({
  stride: 0.11, duty: 0.66, lift: 0.032, perRadian: 0.075,
  feet: Object.fromEntries(FEET.map((f) => [f.side, { at: [f.foot[0], f.foot[2]], phase: f.phase }])),
}, list);
const place = ([x, z], turn) => ({ x, z, turn });

const DAY = 17;
const stroll = walks([
  { from: 5.4, to: 7.2, way: [place(SPOT, FACE), place(EDGE, 1.1)] },
  { from: 10.4, to: 12.4, way: [place(EDGE, 1.1), place(SPOT, FACE)] },
]);

/** The run before it takes off. */
const run = walks([{ from: 0.65, to: 1.55, way: [place(SPOT, FACE), place([0.42, 0.56], 1.2)] }]);
const OUT = [[1.55, 0.42, 0, 0.56], [2.25, 0.62, 0.34, 0.66], [2.95, 0.9, -0.07, 0.76]];
const BACK = [[5.1, 0.9, -0.07, 0.76], [5.75, 0.68, 0.36, 0.7], [6.45, 0.3, 0, 0.52]];
const settle = walks([{ from: 6.65, to: 7.55, way: [place([0.3, 0.52], -1.93), place(SPOT, FACE)] }]);

const LAND = [0.56, 0.58];
const ARRIVE = [[0, 1.36, 0.86, 0.9], [0.8, 0.98, 0.56, 0.76], [1.8, LAND[0], 0, LAND[1]]];
const enter = walks([
  { from: 2.9, to: 4.4, way: [place(LAND, -1.6), place([0.02, 0.52], -1.75), place(DOOR, -AWAY)] },
  { from: 4.45, to: 5, way: [place(DOOR, -AWAY), place([DOOR[0], INSIDE], -AWAY)] },
  { from: 5.5, to: 6.1, way: [place([DOOR[0], INSIDE], -AWAY), place(DOOR, -AWAY)] },
  { from: 6.1, to: 7.7, way: [place(DOOR, -AWAY), place([-0.12, 0.52], -1.5 * AWAY), place(SPOT, FACE - 2 * AWAY)] },
]);

function standing() {
  return {
    x: SPOT[0], y: 0, z: SPOT[1], turn: FACE, dip: 0, bow: 0, roll: 0, look: 0, nod: 0, tilt: 0, gape: 0,
    eyes: 1, open: 0, flap: 0, air: 0, puff: 0, fish: 0, feet: null,
  };
}

/** It waddles: the body leans over the foot that stands. */
function waddle(p, going) {
  Object.assign(p, going);
  p.roll = 4.6 * (p.feet.L[1] - p.feet.R[1]);
}

function live(p, t, calm) {
  p.puff = Math.sin(t * 2.6) * 0.5;
  if (calm) return;
  const day = t % DAY;
  waddle(p, stroll(day));
  const still = 1 - p.going;
  p.eyes = blink(t, 0.62);
  // The head jerk that puffins greet each other with.
  p.nod = -0.75 * (arch(0.8, 1.15, day) + arch(1.45, 1.8, day));
  p.look = 1.1 * during(2, 3, day, 0.35) * still - 0.9 * during(8.9, 10.2, day, 0.4) * still;
  // Preening: the head goes round to its wing and nibbles.
  const preen = during(3, 5.2, day, 0.5);
  p.look += 1.9 * preen;
  p.nod += 0.55 * preen;
  p.tilt = 0.35 * preen;
  p.gape = preen * Math.max(0, Math.sin(day * 17)) * 0.35;
  // Up on its toes and beating its wings, to stretch them.
  const stretch = during(7.5, 9, day, 0.3);
  p.open = stretch;
  p.flap = Math.sin(day * 19) * 0.55 * stretch;
  p.bow -= 0.28 * stretch;
  // A wide gape.
  p.gape += during(13.6, 15, day, 0.4);
  p.nod -= 0.35 * during(13.6, 15, day, 0.4);
}

function act(p, t) {
  p.eyes = 1;
  if (t < 1.55) {
    // It crouches, opens its wings and runs, leaning into it.
    waddle(p, run(t));
    p.dip = 0.6 * during(0.1, 0.85, t, 0.3);
    p.open = ease(0.35, 0.75, t);
    p.bow = 0.55 * ease(0.5, 1.4, t);
    p.nod = -0.4 * ease(0.5, 1.4, t);
  } else if (t < 2.95) {
    const [x, y, z] = flight(t, OUT);
    Object.assign(p, { x, y, z, turn: 1.2, open: 1 });
    p.air = ease(1.55, 1.85, t);
    // Fast, short beats.
    p.flap = Math.sin((t - 1.55) * Math.PI * 7) * 0.65 * (1 - ease(2.75, 2.95, t));
    p.bow = mix(0.55, 1.2, p.air);
    p.nod = -mix(0.4, 0.9, p.air);
  } else if (t < 5.1) {
    // On the sea: flat on its belly, then it floats, turns and dives.
    Object.assign(p, { x: OUT[2][1], z: OUT[2][3], turn: mix(1.2, -1.93, ease(3, 3.9, t)) });
    const settled = ease(2.95, 3.4, t);
    const dive = during(3.9, 4.85, t, 0.35);
    // It sinks in a little, bobs, and tips under, its feet last.
    p.y = mix(-0.07, -0.1, settled) - 0.03 * arch(2.95, 3.35, t)
      + 0.01 * Math.sin((t - 2.95) * 7) * during(3.2, 5.1, t, 0.3) * (1 - dive) - 0.16 * dive;
    p.open = 1 - ease(2.95, 3.3, t) + 0.5 * during(3.85, 4.3, t, 0.2) + ease(4.85, 5.1, t);
    p.air = 1;
    p.bow = mix(1.2, 0.2, settled) + 1.45 * dive + 0.35 * ease(4.85, 5.1, t);
    p.nod = -mix(0.9, 0.15, settled) - 0.45 * ease(4.85, 5.1, t);
    p.fish = ease(4.35, 4.55, t);
  } else if (t < 6.45) {
    const [x, y, z] = flight(t, BACK);
    Object.assign(p, { x, y, z, turn: -1.93, open: 1, fish: 1 });
    p.air = 1 - ease(6.15, 6.45, t);
    p.flap = Math.sin((t - 5.1) * Math.PI * 7) * 0.65 * (1 - ease(6.2, 6.45, t));
    p.bow = mix(0.55, 1.2, ease(5.1, 5.5, t)) - 1.35 * ease(5.95, 6.45, t);
    p.nod = -mix(0.6, 0.9, ease(5.1, 5.5, t)) + 0.9 * ease(5.95, 6.45, t);
  } else {
    // It trips over its own landing, catches itself and turns to show what it has.
    waddle(p, settle(t));
    p.fish = 1 - ease(7.25, 7.6, t);
    p.dip = arch(6.45, 6.95, t);
    p.bow = -0.15 + 0.85 * arch(6.45, 7.15, t) + 0.15 * ease(6.9, 7.2, t);
    p.open = 1 - ease(6.75, 7.25, t);
    p.flap = 0.4 * Math.sin((t - 6.45) * 14) * arch(6.45, 7.15, t);
    // Down it goes.
    p.nod = -0.7 * arch(7.1, 7.7, t);
    p.gape = 0.6 * arch(7.15, 7.6, t);
  }
}

function arrive(p, t) {
  if (t < 1.8) {
    const [x, y, z] = flight(t, ARRIVE);
    Object.assign(p, { x, y, z, turn: -1.6, open: 1, fish: 1 });
    p.air = 1 - ease(1.5, 1.8, t);
    p.flap = Math.sin(t * Math.PI * 7) * 0.65 * (1 - ease(1.55, 1.8, t));
    p.bow = 1.15 - 1.3 * ease(1.3, 1.8, t);
    p.nod = -0.85 + 0.85 * ease(1.3, 1.8, t);
    return;
  }
  waddle(p, enter(t));
  p.eyes = blink(t, 0.62);
  p.fish = 1 - ease(4.95, 5.2, t);
  // A clumsy landing: forward onto its breast, wings out, and up again.
  p.dip = arch(1.8, 2.3, t) + 0.5 * during(4.1, 6.3, t, 0.4);
  p.bow = -0.15 * (1 - ease(1.8, 2, t)) + 0.9 * arch(1.8, 2.75, t) + 0.3 * during(4.1, 6.3, t, 0.4);
  p.open = 1 - ease(2.2, 2.85, t);
  p.flap = 0.4 * Math.sin((t - 1.8) * 14) * arch(1.8, 2.75, t);
  p.nod = -0.35 * p.bow;
}

function apply(bone, p) {
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.y = p.turn;
  const { body, head } = bone;
  const drop = 0.04 * p.dip;
  body.position.y += p.puff * 0.004 - drop;
  body.rotation.set(p.bow, 0, p.roll);
  body.scale.set(1 + p.puff * 0.02, 1 + p.puff * 0.012, 1);
  head.rotation.set(p.nod, p.look, p.tilt - p.roll * 0.6, 'YXZ');
  bone.jaw.rotation.x = 0.4 * p.gape + 0.16 * p.fish;
  bone.fish.scale.setScalar(Math.max(0.001, p.fish));
  bone.eyes.scale.y = Math.max(0.1, p.eyes);
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const wing = bone[`wing${side}`];
    wing.rotation.set(0, 0, sign * (1.45 * p.open + p.flap), 'ZYX');
    wing.scale.set(1, 1 + 0.3 * p.open, 1 + 0.15 * p.open);
  }
  bone.tail.rotation.x = 0.2 * p.air;
  for (const { side, hip, foot } of FEET) {
    const out = p.feet?.[side] ?? [0, 0, 0];
    // In the air its feet trail behind it, spread to steer with.
    // On the water they are never under it: it is what it dives with.
    const high = Math.max(0.085, 0.068 - p.y);
    const at = [mix(foot[0] + out[0], foot[0], p.air), mix(out[1], high, p.air), mix(foot[2] + out[2], -0.15, p.air)];
    bone[`toes${side}`].position.set(at[0], at[1], at[2]);
    bone[`toes${side}`].rotation.x = 0.7 * p.air;
    reach(bone[`leg${side}`], hip, [foot[0], ANKLE, foot[2]], [hip[0], hip[1] - drop, hip[2]], [at[0], at[1] + ANKLE, at[2]]);
  }
}

const BODY = { c: [0, 0.25, -0.012], r: [0.138, 0.168, 0.145] };

function trunk(detail) {
  // A white breast under a black collar.
  const breast = [{ color: WHITE, w: (x, y, z, nx, ny, nz) => ease(0.15, 0.4, nz) * (1 - ease(0.345, 0.375, y)) }];
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, 0.14, -0.015],
      shapes: [blob({ c: BODY.c, r: BODY.r, seg: detail.big }, { dark: BLACK, light: BLACK, masks: breast })],
    },
    {
      name: 'tail', in: 'body', pivot: [0, 0.15, -0.12],
      shapes: [blob({ c: [0, 0.14, -0.155], r: [0.048, 0.022, 0.065], seg: detail.small, rot: [-0.55, 0, 0] }, soft(BLACK))],
    },
  ];
}

function skull(detail) {
  // A black cap; the cheeks are pale, the neck and collar black again.
  const face = [{
    color: CHEEK,
    w: (x, y, z, nx, ny, nz) => ease(-0.35, -0.1, nz) * ease(0.405, 0.425, y) * (1 - ease(0.508, 0.526, y)),
  }];
  const marks = [-1, 1].flatMap((s) => [
    // The dark points over and behind its eyes.
    blob({ c: [s * 0.058, 0.519, 0.087], r: [0.009, 0.02, 0.01], seg: detail.tiny, rot: [0, s * 0.45, 0] }, soft(BLACK)),
    blob({ c: [s * 0.078, 0.48, 0.072], r: [0.022, 0.006, 0.008], seg: detail.tiny, rot: [0, s * 0.75, s * 0.15] }, soft(BLACK)),
  ]);
  return [
    {
      name: 'head', in: 'body', pivot: [0, 0.39, 0],
      shapes: [blob({ c: [0, 0.475, 0.008], r: [0.108, 0.098, 0.102], seg: detail.big }, { dark: BLACK, light: BLACK, masks: face })],
      details: detail.level ? marks : [],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.496, 0.095],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.052, 0.494, 0.095], r: 0.022, look: [s * 0.55, 0.08, 1], white: '#e8734a' }, detail)),
    },
  ];
}

function bill(detail) {
  const bands = [[0.17, RED], [0.23, YELLOW], [0.31, ORANGE], [0.37, YELLOW], [1, SLATE]];
  const seg = { sides: detail.sides, rows: detail.level > 1 ? 13 : 11 };
  const fish = [0, 1, 2].flatMap((i) => {
    const [z, y, s] = [0.132 + i * 0.022, 0.452 - (i % 2) * 0.006, i % 2 ? -1 : 1];
    return [
      blob({ c: [s * 0.014, y, z], r: [0.062, 0.015, 0.011], seg: detail.tiny, rot: [0, 0, -s * 0.12] }, { dark: '#7f9cb5', light: '#e3eef4' }),
      // Its tail hangs out on one side.
      blob({ c: [-s * 0.058, y - 0.012, z], r: [0.011, 0.024, 0.006], seg: detail.tiny, rot: [0, 0, s * 0.3] }, soft('#8aa6bd')),
    ];
  });
  return [
    {
      name: 'bill', in: 'head', pivot: [0, 0.47, 0.095],
      shapes: banded({ c: [0, 0.474, 0.103], r: [0.031, 0.05, 0.092], bands, ...seg }),
      details: detail.level ? [-1, 1].map((s) => blob({ c: [s * 0.024, 0.45, 0.108], r: [0.01, 0.012, 0.01], seg: detail.tiny }, soft(YELLOW))) : [],
    },
    {
      name: 'jaw', in: 'head', pivot: [0, 0.447, 0.095],
      shapes: banded({ c: [0, 0.437, 0.11], r: [0.022, 0.02, 0.064], bands: [[0.3, RED], [0.38, YELLOW], [1, ORANGE]], ...seg }),
    },
    { name: 'fish', in: 'head', pivot: [0, 0.452, 0.152], shapes: fish },
  ];
}

function limbs(detail) {
  const wings = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `wing${side}`, in: 'body', pivot: [s * 0.118, 0.335, -0.02],
    shapes: [blob({ c: [s * 0.14, 0.245, -0.035], r: [0.022, 0.105, 0.058], seg: detail.mid, rot: [0.3, 0, s * 0.08] }, soft(BLACK))],
  }));
  const legs = FEET.flatMap(({ side, s, hip, foot }) => [
    { name: `leg${side}`, in: 'root', pivot: hip, shapes: [limb([hip, [s * 0.066, 0.07, 0], [foot[0], ANKLE, foot[2]]], 0.026, ORANGE, detail, 0.7)] },
    {
      name: `toes${side}`, in: 'root', pivot: foot,
      // A broad webbed paddle with three toes.
      shapes: [blob({ c: [foot[0], 0.012, foot[2] + 0.028], r: [0.042, 0.012, 0.05], seg: detail.small }, soft(ORANGE))],
      details: detail.level > 1 ? [-1, 0, 1].map((i) => tube({
        path: [[foot[0], 0.018, foot[2]], [foot[0] + i * 0.018, 0.019, foot[2] + 0.045], [foot[0] + i * 0.034, 0.012, foot[2] + 0.088 - Math.abs(i) * 0.014]],
        steps: 2, sides: 3, radius: () => 0.009, color: (t, theta, out) => out.set('#d9621c'),
      })) : [],
    },
  ]);
  return [...wings, ...legs];
}

function burrow(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#96785c', top: '#79ab4e', within: '#3d2d22', rim: '#b8986f' });
  const rock = (c, size) => blob({ c, r: [size, size * 0.62, size * 0.85], seg: detail.tiny }, soft('#8f8c86'));
  const pink = (x, y, z, size) => flower([x, y, z], size, detail, '#ef8fb6', '#f8c9da');
  const clump = (x, y, z, size) => tuft([x, y, z], size, detail, '#5f9440');
  const thrift = detail.level
    ? [...pink(-0.93, 0, 0.14, 0.04), ...pink(-0.84, 0, 0.2, 0.032), ...pink(-0.5, 0.71, -0.1, 0.035), ...pink(0.26, 0, 0.06, 0.036)]
    : pink(-0.93, 0, 0.14, 0.045);
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, rock([-1.02, 0.04, 0.02], 0.09), rock([0.2, 0.03, 0.01], 0.07), rock([-0.76, 0.018, 0.2], 0.045)],
    details: [
      ...details, ...thrift, ...clump(-0.72, 0.64, -0.12, 0.07), ...clump(-0.1, 0.66, -0.14, 0.08),
      ...clump(-1.12, 0, 0.12, 0.08), ...pool(POOL, detail, '#4592c4'),
    ],
  }];
}

/** @type {import('./rig.js').Kind} */
export const puffin = {
  long: 7.8,
  sounds: [[0.3, 'chirp'], [0.8, 'step'], [1.1, 'step'], [1.6, 'flutter'], [2.95, 'splash'], [4.0, 'splash'], [5.15, 'flutter'], [6.45, 'step'], [7.3, 'chirp']],
  arrive: {
    long: 7.9,
    from: [ARRIVE[0][1], ARRIVE[0][2], ARRIVE[0][3]],
    sounds: [[0.1, 'flutter'], [1.0, 'flutter'], [1.85, 'step'], [3.2, 'step'], [3.9, 'step'], [5.1, 'chirp'], [6.5, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => skull(detail), () => bill(detail), () => limbs(detail), () => burrow(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < puffin.long) act(p, t);
    else if (what === 'arrive' && t < puffin.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  water: [POOL],
  clear: [
    { parts: ['wingL', 'wingR'], of: 'body', ...BODY, slack: 0.03, tip: 0.5 },
    { parts: ['toesL', 'toesR'], of: 'body', ...BODY, slack: 0.015 },
  ],
  feet: ['toesL', 'toesR'],
};
