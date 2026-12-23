/**
 * @file The alpine marmot: big, round and short-legged, with a dark cap, a pale
 * muzzle and a bushy tail with a dark end. It lives in a burrow among rocks,
 * with hay at the door. It waddles, grazes, lies flat to warm itself and sits up
 * on its haunches to keep watch, and at a tap it stands up and whistles. It
 * arrives on foot, digs with its front paws and goes in head first. Sources:
 * docs/progress/K2.md.
 */

import { blob, box, soft, tube } from '../engine/geo.js';
import { bank, dome, flower, tuft } from './burrow.js';
import { feetOf, leg, legParts, onBody, pawAt, pawsOf, setLeg } from './four-legs.js';
import { walker } from './gait.js';
import { eye } from './shapes.js';
import { arch, blink, during, ease } from './tween.js';

const BACK = '#7d6a5d';
const SIDE = '#a07a5a';
const BELLY = '#d9bc8c';
const CAP = '#4d3f3a';
const MUZZLE = '#f1e0c2';
const DARK = '#2c2523';
const ROCK = '#a7aaad';

const LEGS = [
  leg('FL', [0.11, 0.19, 0.13], [0.14, 0, 0.19], 0.25),
  leg('FR', [-0.11, 0.19, 0.13], [-0.14, 0, 0.19], 0.75),
  leg('HL', [0.12, 0.19, -0.15], [0.16, 0, -0.17], 0),
  leg('HR', [-0.12, 0.19, -0.15], [-0.16, 0, -0.17], 0.5),
];

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.36, 0.6, 0.84), hole: { x: -0.34, y: 0, wide: 0.29, high: 0.6 },
  front: -0.04, deep: 0.82, tunnel: 0.58, taper: 0.62,
};

const SPOT = [0.25, 0.46];
const FACE = 0.5;
const GRAZE = [0.52, 0.55];
const DOOR = [-0.34, 0.56];
const INSIDE = -0.18;
const AWAY = Math.PI;
/** The hips, which it sits up on. */
const HIPS = [0, 0.13, -0.14];

const walks = (list) => walker({ stride: 0.16, duty: 0.65, lift: 0.04, perRadian: 0.2, feet: feetOf(LEGS) }, list);
const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds. */
const DAY = 17;
const stroll = walks([
  { from: 2.6, to: 4, way: [place(SPOT, FACE), place(GRAZE, 0.95)] },
  { from: 11.6, to: 13, way: [place(GRAZE, 0.95), place(SPOT, FACE)] },
]);

/** Coming home: on foot, to the door, in, out backwards, and to its place. */
const FROM = [1.32, 0.74];
const enter = walks([
  { from: 0, to: 2.9, way: [place(FROM, -1.5), place([0.3, 0.68], -1.6), place(DOOR, -AWAY)] },
  { from: 3.9, to: 5.2, way: [place(DOOR, -AWAY), place([DOOR[0], INSIDE], -AWAY)] },
  { from: 5.3, to: 6.6, way: [place([DOOR[0], INSIDE], -AWAY), place(DOOR, -AWAY)] },
  { from: 6.6, to: 8, way: [place(DOOR, -AWAY), place([0, 0.6], -1.5 * AWAY), place(SPOT, FACE - 2 * AWAY)] },
]);

/** Everything about how it holds itself, as it stands. */
function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, sit: 0, flat: 0, head: 0, look: 0, jaw: 0, puff: 0, tail: 0,
    wag: 0, eyes: 1, dig: 0, clock: 0, bob: 0, feet: null,
  };
}

function live(p, t, calm) {
  p.puff = Math.sin(t * 2.1) * 0.5;
  if (calm) return;
  const day = t % DAY;
  Object.assign(p, stroll(day));
  p.bob = Math.abs(Math.sin(p.gone * 16.5)) * 0.012 * p.going;
  p.eyes = blink(t, 0.7);
  p.look = Math.sin(t * 0.8) * 0.25 * (1 - p.going);
  // It bites at the grass, chewing.
  const graze = during(4.1, 6.6, day, 0.5);
  p.head = 0.55 * graze;
  p.jaw = graze * (0.5 + 0.5 * Math.sin(t * 9)) * 0.3;
  // It sits up to keep watch, and looks to both sides.
  p.sit = during(6.6, 10.4, day, 0.8);
  p.look += Math.sin((day - 7) * 1.7) * 0.55 * during(7.4, 10, day, 0.5);
  // And lies flat in the sun.
  p.flat = during(13.4, 16.6, day, 0.8);
  p.eyes *= 1 - 0.85 * during(14.2, 16, day, 0.5);
  p.wag = Math.sin(t * 6) * 0.3 * during(11, 12, day, 0.3);
}

/** It stands up and whistles, three times. */
const CALLS = [1.05, 2.05, 3.05];

function act(p, t) {
  p.sit = during(0.05, 4.9, t, 0.85);
  for (const at of CALLS) {
    const call = arch(at, at + 0.55, t);
    p.jaw += call;
    p.head -= 0.28 * call;
    p.puff += call * 1.6;
    p.tail += call * 0.5;
  }
  p.eyes = blink(t, 0.7);
}

function arrive(p, t) {
  Object.assign(p, enter(t));
  p.bob = Math.abs(Math.sin(p.gone * 16.5)) * 0.012 * p.going;
  p.eyes = blink(t, 0.7);
  p.wag = Math.sin(t * 7) * 0.25 * during(2.8, 3.9, t, 0.3);
  // It scrapes with one front paw and the other before it goes in.
  p.dig = during(2.9, 3.9, t, 0.25);
  p.clock = t;
  p.head = 0.3 * during(2.7, 4, t, 0.3);
}

function apply(bone, p) {
  bone.root.position.set(p.x, 0, p.z);
  bone.root.rotation.y = p.turn;
  const { body, head } = bone;
  // Sitting up, it is a little taller at the hips, so that its tail stays off the ground.
  const rise = 0.04 * p.sit;
  body.position.y += p.bob + rise - 0.06 * p.flat;
  body.rotation.x = -1.2 * p.sit;
  body.scale.set(1 + 0.1 * p.flat + p.puff * 0.012, 1 - 0.12 * p.flat + p.puff * 0.015, 1);
  head.rotation.set(1.08 * p.sit + p.head, p.look, 0, 'YXZ');
  bone.jaw.rotation.x = p.jaw * 0.55;
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  // The tail lies along the ground and stays off it when it sits.
  bone.tail.rotation.set(1.55 * p.sit + p.tail * 0.25, p.wag, 0, 'YXZ');
  for (const spec of LEGS) {
    const front = spec.key[0] === 'F';
    const sign = spec.hip[0] > 0 ? 1 : -1;
    const hip = front ? onBody(body, HIPS, spec.hip) : [spec.hip[0], spec.hip[1] - 0.04 * p.flat + p.bob + rise, spec.hip[2]];
    let at;
    let tilt = 0;
    if (front) {
      // Sitting up, its paws hang before its chest.
      at = pawAt(spec, p.feet?.[spec.key], p.sit, onBody(body, HIPS, [sign * 0.075, 0.045, 0.2]));
      const scrape = p.dig * Math.max(0, Math.sin(p.clock * 13 + (sign > 0 ? 0 : Math.PI)));
      at[1] += 0.06 * scrape;
      at[2] += 0.05 * scrape;
      tilt = 0.9 * p.sit;
    } else {
      at = pawAt(spec, p.feet?.[spec.key]);
    }
    setLeg(bone, spec, hip, at, tilt);
  }
}

const bodyPaint = {
  dark: '#86695a', light: '#98775f', gradient: 0.4,
  masks: [
    { color: BACK, w: (x, y, z, nx, ny) => ease(0.35, 0.85, ny) },
    { color: SIDE, w: (x, y, z, nx) => ease(0.6, 0.95, Math.abs(nx)) },
    { color: BELLY, w: (x, y, z, nx, ny, nz) => ease(0.15, 0.7, -ny * 0.6 + nz * 0.55) },
  ],
};

const BODY = { c: [0, 0.213, -0.02], r: [0.19, 0.175, 0.27] };
const HEAD = { c: [0, 0.338, 0.265], r: [0.125, 0.11, 0.12] };

function trunk(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: HIPS,
      shapes: [blob({ c: BODY.c, r: BODY.r, seg: detail.big }, bodyPaint),
        // Its thick neck, so that head and body are one round shape.
        blob({ c: [0, 0.268, 0.19], r: [0.135, 0.125, 0.12], seg: detail.mid }, bodyPaint)],
    },
    {
      name: 'tail', in: 'body', pivot: [0, 0.19, -0.26],
      shapes: [tube({
        path: [[0, 0.19, -0.24], [0, 0.15, -0.36], [0, 0.11, -0.47]], steps: detail.level ? 5 : 3, sides: detail.level ? 7 : 4,
        radius: (t) => 0.045 + 0.028 * Math.sin(Math.PI * Math.min(1, t * 0.9)), color: (t, theta, out) => out.set(t > 0.62 ? CAP : BACK),
      })],
    },
  ];
}

function skull(detail) {
  const at = [0, 0.298, 0.33];
  return [
    {
      name: 'head', in: 'body', pivot: [0, 0.308, 0.22],
      shapes: [
        blob({ c: HEAD.c, r: HEAD.r, seg: detail.big }, {
          dark: '#94745e', light: '#a8866b',
          masks: [{ color: CAP, w: (x, y, z, nx, ny) => ease(0.45, 0.75, ny) }],
        }),
        ...[-1, 1].map((s) => blob({ c: [s * 0.095, 0.423, 0.23], r: [0.037, 0.04, 0.024], seg: detail.small }, soft(CAP))),
        // The pale muzzle, round its nose.
        blob({ c: at, r: [0.085, 0.058, 0.062], seg: detail.mid }, soft(MUZZLE)),
      ],
      details: [
        blob({ c: [0, 0.328, 0.392], r: [0.028, 0.02, 0.018], seg: detail.tiny }, soft(DARK)),
        // Two long front teeth.
        ...[-1, 1].map((s) => box({ c: [s * 0.012, 0.258, 0.372], size: [0.02, 0.036, 0.012], radius: 0.004, detail: { box: 0 } }, '#fffdf2')),
      ],
    },
    {
      name: 'jaw', in: 'head', pivot: [0, 0.268, 0.3],
      shapes: [blob({ c: [0, 0.25, 0.325], r: [0.055, 0.025, 0.05], seg: detail.small }, soft(MUZZLE))],
      details: [blob({ c: [0, 0.265, 0.335], r: [0.033, 0.012, 0.036], seg: detail.tiny }, soft('#8a3b3b'))],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.368, 0.34],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.068, 0.368, 0.362], r: 0.027, look: [s * 0.45, 0.12, 1], white: null }, detail)),
    },
  ];
}

const limbs = (detail) => legParts(LEGS, detail, { fur: '#8d6a50', paw: CAP, thick: 0.062, size: [0.05, 0.028, 0.065], claw: detail.level ? DARK : null, end: 0.72 });

const rock = (c, r, detail) => blob({ c, r, seg: detail.small }, soft(ROCK));

function burrow(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#a98663', top: '#8fae62', rim: '#c9a57d' });
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes,
      rock([-0.92, 0.09, -0.02], [0.16, 0.14, 0.14], detail), rock([-0.78, 0.04, 0.12], [0.08, 0.06, 0.07], detail),
      rock([0.2, 0.08, -0.12], [0.15, 0.13, 0.13], detail), rock([-0.55, 0.74, -0.14], [0.14, 0.1, 0.13], detail),
      // Blue gentians of the high meadows.
      ...tuft([-0.16, 0.76, -0.1], 0.08, detail), ...flower([0.4, 0, -0.04], 0.06, detail, '#3f6fd1', '#e9f0ff'),
      ...(detail.level ? flower([0.52, 0, 0.06], 0.045, detail, '#3f6fd1', '#e9f0ff') : [])],
    // Hay that it carried to its door.
    details: [...details, ...tuft([-0.68, 0, 0.1], 0.07, detail, '#dcbc5f'), ...tuft([0.02, 0, 0.06], 0.06, detail, '#dcbc5f')],
  }];
}

/** @type {import('./rig.js').Kind} */
export const marmot = {
  long: 5.2,
  sounds: [[1.1, 'call'], [2.1, 'call'], [3.1, 'call']],
  arrive: {
    long: 8,
    from: [FROM[0], 0, FROM[1]],
    sounds: [[0.3, 'step'], [1.5, 'step'], [3, 'dig'], [3.5, 'dig'], [4.2, 'step'], [6.5, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => skull(detail), () => limbs(detail), () => burrow(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < marmot.long) act(p, t);
    else if (what === 'arrive' && t < marmot.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['pawFL', 'pawFR'], of: 'body', ...BODY, slack: 0.03 },
    { parts: ['pawFL', 'pawFR'], of: 'head', ...HEAD, slack: 0.015 },
    { parts: ['tail'], of: 'body', ...BODY, tip: 0.6 },
  ],
  feet: pawsOf(LEGS),
};
