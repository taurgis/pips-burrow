/**
 * @file The platypus: low and long, with a soft flat bill, a broad furry tail
 * and webbed feet that stick out at its sides. Its burrow is in the bank of a
 * stream. On land it walks sprawled with its webs folded; in the water its webs
 * open and it paddles, and dives head first. It scratches itself with a hind
 * foot. At a tap it slips in, dives, comes back and has a scratch. It arrives
 * paddling, climbs out, digs and goes in. Sources: docs/progress/K2.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, dome, pool, tuft } from './burrow.js';
import { feetOf, leg, legParts, pawsOf, setLeg } from './four-legs.js';
import { walker } from './gait.js';
import { eye } from './shapes.js';
import { blink, during, ease, mix } from './tween.js';

const FUR = '#5d4132';
const BELLY = '#c8ad8e';
const BILL = '#4c5466';
const DARK = '#23211f';

const LEGS = [
  leg('FL', [0.1, 0.12, 0.13], [0.21, 0, 0.19], 0.22, 0.03),
  leg('FR', [-0.1, 0.12, 0.13], [-0.21, 0, 0.19], 0.72, 0.03),
  leg('HL', [0.1, 0.12, -0.13], [0.2, 0, -0.17], 0, 0.03),
  leg('HR', [-0.1, 0.12, -0.13], [-0.2, 0, -0.17], 0.5, 0.03),
];

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.42, 0.66, 0.6), hole: { x: -0.42, y: 0, wide: 0.37, high: 0.4 },
  front: -0.06, deep: 0.82, tunnel: 0.62, taper: 0.66,
};
const POOL = { x: 0.72, z: 0.62, rx: 0.68, rz: 0.5 };

const SPOT = [-0.02, 0.52];
const FACE = 0.6;
const EDGE = [0.2, 0.6];
const DEEP = [0.72, 0.62];
const DOOR = [-0.42, 0.56];
const INSIDE = -0.04;
const AWAY = Math.PI;
const EAST = Math.PI / 2;
/** How deep its root goes to paddle: its back and bill stay above the water. */
const PADDLE = 0.095;

const walks = (list) => walker({ stride: 0.14, duty: 0.7, lift: 0.036, perRadian: 0.18, feet: feetOf(LEGS) }, list);
const place = ([x, z], turn) => ({ x, z, turn });

/** A trip into the water and back, from `t0`: in, round and under, out, and home. `slow` stretches it. */
function trip(t0, slow) {
  const at = (s) => t0 + s * slow;
  return [
    { from: at(0), to: at(0.9), way: [place(SPOT, FACE), place(EDGE, EAST)] },
    { from: at(0.9), to: at(2.1), way: [place(EDGE, EAST), place(DEEP, EAST)] },
    // Round in the water, the long way about.
    { from: at(2.6), to: at(3.8), way: [place(DEEP, EAST), place([0.74, 0.62], EAST + AWAY)] },
    { from: at(3.8), to: at(4.95), way: [place([0.74, 0.62], EAST + AWAY), place(EDGE, EAST + AWAY)] },
    { from: at(4.95), to: at(6.3), way: [place(EDGE, EAST + AWAY), place(SPOT, FACE + 2 * AWAY)] },
  ];
}

/** Its day, again every DAY seconds. */
const DAY = 18;
const day = walks(trip(2, 1.35));
// A tap may find it elsewhere: it is home again before it sets off.
const TAP = { from: 1.15, slow: 0.885 };
const tap = walks(trip(TAP.from, TAP.slow));
const enter = walks([
  { from: 0.2, to: 2, way: [place([1.02, 0.64], -EAST), place(EDGE, -EAST)] },
  { from: 2, to: 3.65, way: [place(EDGE, -EAST), place([-0.2, 0.66], -EAST), place(DOOR, -AWAY)] },
  { from: 4, to: 5.2, way: [place(DOOR, -AWAY), place([DOOR[0], INSIDE], -AWAY)] },
  { from: 5.2, to: 6.3, way: [place([DOOR[0], INSIDE], -AWAY), place(DOOR, -AWAY)] },
  { from: 6.3, to: 8, way: [place(DOOR, -AWAY), place([-0.3, 0.72], -1.5 * AWAY), place(SPOT, FACE - 2 * AWAY)] },
]);

function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, wet: 0, dive: 0, scratch: 0, head: 0, look: 0, sway: 0, puff: 0,
    wag: 0, eyes: 1, dig: 0, clock: 0, feet: null,
  };
}

/** It paddles where it is over the water, and lets itself down as it goes in. */
const afloat = (x) => ease(0.1, 0.56, x);

/** Where it is on a trip that has `walk`, and how wet, from `t0` with the same `slow`. */
function paddling(p, t, walk, t0, slow) {
  Object.assign(p, walk(t));
  const s = (t - t0) / slow;
  p.wet = afloat(p.x);
  // Under, head first, and up again.
  p.dive = during(1.95, 3, s, 0.45);
  p.eyes = 1 - 0.9 * during(1.9, 3.05, s, 0.2);
  p.clock = t;
  p.sway = Math.sin(p.gone * 21) * p.going * (1 - p.wet);
}

/** A hind foot goes to its neck and scratches. */
function scratching(p, t, from, to) {
  p.scratch = during(from, to, t, 0.45);
  p.clock = t;
  p.look = -0.5 * p.scratch;
  p.eyes = Math.min(p.eyes, 1 - 0.75 * p.scratch);
}

function live(p, t, calm) {
  p.puff = Math.sin(t * 2.4) * 0.5;
  if (calm) return;
  const d = t % DAY;
  p.eyes = blink(t, 0.4);
  paddling(p, d, day, 2, 1.35);
  p.eyes = Math.min(p.eyes, blink(t, 0.4));
  p.clock = t;
  p.look = Math.sin(t * 0.9) * 0.25 * (1 - p.going) * (1 - p.wet);
  if (d > 10.5) scratching(p, d, 11.5, 15);
  p.wag = Math.sin(t * 3) * 0.12 * p.wet;
}

function act(p, t) {
  paddling(p, t, tap, TAP.from, TAP.slow);
  p.wag = Math.sin(t * 8) * 0.18 * p.wet;
  p.look += Math.sin(t * 10) * 0.35 * during(0.1, 0.8, t, 0.2);
  if (t > 6.6) scratching(p, t, 6.7, 7.95);
}

function arrive(p, t) {
  Object.assign(p, enter(t));
  p.eyes = blink(t, 0.4);
  p.clock = t;
  // In the water at first, low, and up to the edge.
  p.wet = afloat(p.x);
  p.dive = 0.8 * (1 - ease(0.1, 0.8, t));
  p.sway = Math.sin(p.gone * 21) * p.going * (1 - p.wet);
  p.dig = during(3.5, 4.2, t, 0.2);
  p.head = 0.3 * during(3.4, 4.3, t, 0.3);
}

function apply(bone, p) {
  const low = PADDLE * p.wet + 0.07 * p.dive;
  bone.root.position.set(p.x, -low, p.z);
  bone.root.rotation.y = p.turn;
  const { body, head } = bone;
  body.position.y += p.puff * 0.004;
  body.rotation.set(0.5 * p.dive, p.sway * 0.13, -0.16 * p.scratch);
  body.scale.set(1 + p.puff * 0.016, 1 + p.puff * 0.016, 1);
  head.rotation.set(p.head + 0.25 * p.dive, p.look - p.sway * 0.16, 0, 'YXZ');
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  bone.tail.rotation.set(0.25 * p.dive, p.wag - p.sway * 0.2, 0, 'YXZ');
  // In the water it paddles with its front feet, webs wide; its hind feet steer.
  for (const spec of LEGS) {
    const front = spec.key[0] === 'F';
    const sign = spec.hip[0] > 0 ? 1 : -1;
    const out = p.feet?.[spec.key] ?? [0, 0, 0];
    let at = [spec.foot[0] + out[0], out[1], spec.foot[2] + out[2]];
    const wet = p.wet;
    if (wet > 0) {
      const phase = p.clock * 9 + (sign > 0 ? 0 : Math.PI) + (front ? 0 : 1.6);
      const stroke = front ? 0.075 : 0.03;
      const paddle = [spec.foot[0] * 0.92, 0, spec.foot[2] + Math.sin(phase) * stroke];
      const along = ease(0.15, 1, wet);
      // Just above the water, where their strokes can be seen.
      const up = low + 0.012 + Math.max(0, Math.cos(phase)) * 0.02;
      at = [mix(at[0], paddle[0], along), mix(at[1], up, ease(0, 0.25, wet)), mix(at[2], paddle[2], along)];
    }
    if (spec.key === 'HR' && p.scratch) {
      const k = ease(0, 1, p.scratch);
      const rub = Math.sin(p.clock * 24) * 0.025 * k;
      at = [mix(at[0], -0.19, k), mix(at[1], 0.135 + rub * 0.5, ease(0, 0.6, p.scratch)), mix(at[2], 0.075 + rub, k)];
    }
    if (front && p.dig) {
      const scrape = p.dig * Math.max(0, Math.sin(p.clock * 14 + (sign > 0 ? 0 : Math.PI)));
      at = [at[0], at[1] + 0.05 * scrape, at[2] + 0.05 * scrape];
    }
    setLeg(bone, spec, spec.hip, at);
    if (front) {
      const web = bone[`web${sign > 0 ? 'L' : 'R'}`];
      const open = 0.35 + 0.65 * ease(0, 0.6, p.wet);
      web.scale.set(open, 1, open);
    }
  }
}

const coat = {
  dark: '#533a2d', light: '#6a4b39', gradient: 0.4,
  masks: [{ color: BELLY, w: (x, y, z, nx, ny) => ease(0.25, 0.75, -ny) }],
};

const BODY = { c: [0, 0.12, -0.02], r: [0.14, 0.09, 0.24] };
const HEAD = { c: [0, 0.122, 0.25], r: [0.092, 0.07, 0.11] };

function trunk(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: [0, 0.11, 0],
      shapes: [blob({ c: BODY.c, r: BODY.r, seg: detail.big }, coat)],
    },
    {
      name: 'tail', in: 'body', pivot: [0, 0.11, -0.22],
      shapes: [blob({ c: [0, 0.095, -0.36], r: [0.105, 0.033, 0.17], seg: detail.mid }, soft('#4a3328'))],
    },
  ];
}

function skull(detail) {
  return [
    {
      name: 'head', in: 'body', pivot: [0, 0.12, 0.18],
      shapes: [
        blob({ c: HEAD.c, r: HEAD.r, seg: detail.big }, coat),
        // The bill: broad, flat and soft, with a ridge where it begins.
        blob({ c: [0, 0.103, 0.395], r: [0.078, 0.02, 0.095], seg: detail.mid }, soft(BILL)),
        blob({ c: [0, 0.112, 0.335], r: [0.066, 0.033, 0.03], seg: detail.small }, soft('#3f4655')),
      ],
      details: [
        ...[-1, 1].map((s) => blob({ c: [s * 0.02, 0.121, 0.455], r: [0.008, 0.006, 0.01], seg: detail.tiny }, soft(DARK))),
        // A pale spot behind each eye.
        ...[-1, 1].map((s) => blob({ c: [s * 0.062, 0.168, 0.263], r: [0.016, 0.012, 0.018], seg: detail.tiny }, soft('#d8c3a5'))),
      ],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.172, 0.3],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.05, 0.172, 0.31], r: 0.018, look: [s * 0.5, 0.45, 0.8], white: null, dark: DARK }, detail)),
    },
  ];
}

function limbs(detail) {
  const webs = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `web${side}`, in: `pawF${side}`, pivot: [s * 0.21, 0, 0.19],
    shapes: [blob({ c: [s * 0.215, 0.012, 0.228], r: [0.062, 0.007, 0.052], seg: detail.small }, soft('#7b6a60'))],
  }));
  return [...legParts(LEGS, detail, { fur: FUR, paw: '#4a3a32', thick: 0.038, size: [0.032, 0.018, 0.042], claw: detail.level ? DARK : null, end: 0.75 }), ...webs];
}

function burrow(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#9b7658', top: '#72a25c', rim: '#bd9873' });
  const reed = (x, z, high) => [
    tube({ path: [[x, 0, z], [x + 0.02, high * 0.6, z], [x + 0.05, high, z]], steps: 3, sides: 3, radius: (t) => 0.018 * (1 - 0.7 * t), color: (t, theta, out) => out.set('#5f9446') }),
  ];
  const bulrush = (x, z, high) => [
    ...reed(x, z, high),
    blob({ c: [x + 0.045, high * 0.93, z], r: [0.028, 0.07, 0.028], seg: detail.tiny }, soft('#7a4b30')),
  ];
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes, ...pool(POOL, detail), ...bulrush(1.28, 0.3, 0.52), ...bulrush(1.38, 0.46, 0.4),
      ...tuft([-0.98, 0.3, -0.12], 0.08, detail), ...tuft([0.12, 0.34, -0.14], 0.09, detail)],
    details: [...details, ...reed(1.2, 0.24, 0.4), ...reed(1.34, 0.34, 0.33), ...reed(0.34, 0.04, 0.3),
      ...reed(0.42, 0.08, 0.22)],
  }];
}

/** @type {import('./rig.js').Kind} */
export const platypus = {
  long: 8,
  sounds: [[0.8, 'step'], [2, 'splash'], [3.6, 'splash'], [5.6, 'step']],
  arrive: {
    long: 8,
    from: [1.02, 0, 0.64],
    sounds: [[0.4, 'splash'], [1.9, 'splash'], [2.6, 'step'], [3.6, 'dig'], [4, 'dig'], [6.6, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => skull(detail), () => limbs(detail), () => burrow(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < platypus.long) act(p, t);
    else if (what === 'arrive' && t < platypus.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  water: [POOL],
  clear: [
    { parts: ['pawHL', 'pawHR'], of: 'head', ...HEAD, slack: 0.015 },
    { parts: ['pawFL', 'pawFR', 'pawHL', 'pawHR'], of: 'body', ...BODY, slack: 0.022 },
  ],
  feet: pawsOf(LEGS),
};
