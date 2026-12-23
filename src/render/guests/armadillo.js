/**
 * @file The nine-banded armadillo: a front shield, nine bands and a hind shield,
 * a long snout, tall ears and a long ringed tail. It lives under a bramble. It
 * snuffles along with its nose to the ground, stands up on its hind legs with
 * its tail as a third one to sniff the air, and at a tap it is startled and
 * jumps straight up. It arrives nose first, digs and goes in. Sources:
 * docs/progress/K2.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, dome, tuft } from './burrow.js';
import { feetOf, leg, legParts, onBody, pawAt, pawsOf, setLeg } from './four-legs.js';
import { walker } from './gait.js';
import { banded, eye } from './shapes.js';
import { blink, during } from './tween.js';

const PLATE = '#9c8f84';
const BAND = '#c6b8a6';
const GROOVE = '#776b63';
const SKIN = '#d9ab94';
const DARK = '#2c2522';

const LEGS = [
  leg('FL', [0.09, 0.17, 0.12], [0.115, 0, 0.165], 0, 0.035),
  leg('FR', [-0.09, 0.17, 0.12], [-0.115, 0, 0.165], 0.5, 0.035),
  leg('HL', [0.095, 0.17, -0.13], [0.12, 0, -0.15], 0.5, 0.035),
  leg('HR', [-0.095, 0.17, -0.13], [-0.12, 0, -0.15], 0, 0.035),
];

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: dome(-0.34, 0.58, 0.66), hole: { x: -0.32, y: 0, wide: 0.25, high: 0.45 },
  front: -0.04, deep: 0.82, tunnel: 0.6, taper: 0.6,
};

const SPOT = [0.26, 0.56];
const FACE = 0.6;
const ROOT = [0.58, 0.62];
const DOOR = [-0.32, 0.5];
const INSIDE = -0.12;
const AWAY = Math.PI;
const HIPS = [0, 0.13, -0.11];

const walks = (list) => walker({ stride: 0.13, duty: 0.6, lift: 0.032, perRadian: 0.14, feet: feetOf(LEGS) }, list);
const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds. */
const DAY = 15;
const stroll = walks([
  { from: 1.8, to: 3.8, way: [place(SPOT, FACE), place(ROOT, 1.15)] },
  { from: 10.6, to: 12.6, way: [place(ROOT, 1.15), place(SPOT, FACE)] },
]);

const FROM = [1.3, 0.74];
const enter = walks([
  { from: 0, to: 2.7, way: [place(FROM, -1.55), place([0.34, 0.64], -1.6), place(DOOR, -AWAY)] },
  { from: 3.7, to: 4.8, way: [place(DOOR, -AWAY), place([DOOR[0], INSIDE], -AWAY)] },
  { from: 5.1, to: 6.3, way: [place([DOOR[0], INSIDE], -AWAY), place(DOOR, -AWAY)] },
  { from: 6.3, to: 7.8, way: [place(DOOR, -AWAY), place([-0.02, 0.62], -1.5 * AWAY), place(SPOT, FACE - 2 * AWAY)] },
]);

function standing() {
  return {
    x: SPOT[0], z: SPOT[1], y: 0, turn: FACE, sit: 0, crouch: 0, air: 0, head: 0, look: 0, sniff: 0, puff: 0,
    wag: 0, ears: 0, eyes: 1, dig: 0, clock: 0, bob: 0, feet: null,
  };
}

function live(p, t, calm) {
  p.puff = Math.sin(t * 2.6) * 0.5;
  if (calm) return;
  const day = t % DAY;
  Object.assign(p, stroll(day));
  p.bob = Math.abs(Math.sin(p.gone * 24)) * 0.008 * p.going;
  p.eyes = blink(t, 0.9);
  p.clock = t;
  // Nose to the ground, snuffling, on the way and where it finds something.
  const nose = during(0.8, 6, day, 0.7);
  p.head = 0.4 * nose;
  p.sniff = nose;
  p.dig = during(4, 5.8, day, 0.3);
  // Up on its hind legs, braced on its tail, to smell who is about.
  p.sit = during(6.2, 10.4, day, 0.8);
  p.head -= 0.12 * p.sit;
  p.look = Math.sin((day - 6) * 1.8) * 0.45 * during(7, 10, day, 0.5);
  p.sniff += p.sit;
  p.ears = Math.sin(t * 2.2) * 0.12;
}

function act(p, t) {
  // Startled: down, straight up, and down again.
  p.crouch = during(0.05, 0.5, t, 0.2) + 0.8 * during(1.15, 1.7, t, 0.2);
  const k = Math.max(0, Math.min(1, (t - 0.42) / 0.78));
  p.y = 0.52 * 4 * k * (1 - k);
  p.air = during(0.42, 1.2, t, 0.18);
  p.ears = -0.25 * during(0.3, 2.4, t, 0.3);
  p.look = Math.sin((t - 1.7) * 3.6) * 0.5 * during(1.7, 3.2, t, 0.35);
  p.wag = Math.sin((t - 1.7) * 9) * 0.25 * during(2.2, 3.2, t, 0.3);
  p.sniff = during(2, 3.4, t, 0.4);
  p.clock = t;
  p.eyes = blink(t, 0.9);
}

function arrive(p, t) {
  Object.assign(p, enter(t));
  p.bob = Math.abs(Math.sin(p.gone * 24)) * 0.008 * p.going;
  p.eyes = blink(t, 0.9);
  p.clock = t;
  p.head = 0.38 * during(0.2, 3.9, t, 0.5);
  p.sniff = during(0.2, 3.9, t, 0.5);
  p.dig = during(2.7, 3.7, t, 0.25);
}

function apply(bone, p) {
  bone.root.position.set(p.x, p.y, p.z);
  bone.root.rotation.y = p.turn;
  const { body, head } = bone;
  const rise = 0.05 * p.sit - 0.035 * p.crouch;
  body.position.y += p.bob + rise + p.puff * 0.005;
  body.rotation.x = -0.95 * p.sit + 0.3 * p.air * (p.y > 0.3 ? 0 : 1 - p.y / 0.3);
  body.scale.set(1 + p.puff * 0.014, 1 + p.puff * 0.014 - 0.06 * p.crouch, 1);
  head.rotation.set(0.65 * p.sit + p.head, p.look, 0, 'YXZ');
  // The nose never rests while it sniffs.
  bone.nose.rotation.set(Math.sin(p.clock * 14) * 0.12 * p.sniff, Math.sin(p.clock * 9) * 0.14 * p.sniff, 0);
  for (const [side, s] of [['L', 1], ['R', -1]]) bone[`ear${side}`].rotation.set(p.ears, 0, -s * p.ears * 0.5);
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  bone.tail.rotation.set(1.06 * p.sit - 0.2 * p.air, p.wag, 0, 'YXZ');
  for (const spec of LEGS) {
    const front = spec.key[0] === 'F';
    const sign = spec.hip[0] > 0 ? 1 : -1;
    const hip = front ? onBody(body, HIPS, spec.hip) : [spec.hip[0], spec.hip[1] + p.bob + rise, spec.hip[2]];
    let at = front
      ? pawAt(spec, p.feet?.[spec.key], p.sit, onBody(body, HIPS, [sign * 0.065, 0.03, 0.17]))
      : pawAt(spec, p.feet?.[spec.key]);
    // In the air the legs hang stiff under it.
    at = [at[0], at[1] - 0.015 * p.air, at[2]];
    if (p.y === 0) at[1] = Math.max(0, at[1]);
    if (front && p.dig) {
      const scrape = p.dig * Math.max(0, Math.sin(p.clock * 14 + (sign > 0 ? 0 : Math.PI)));
      at = [at[0], at[1] + 0.05 * scrape, at[2] + 0.045 * scrape];
    }
    setLeg(bone, spec, hip, at, front ? 0.8 * p.sit : 0);
  }
}

const belly = (detail) => blob({ c: [0, 0.14, -0.01], r: [0.118, 0.085, 0.215], seg: detail.mid }, soft(SKIN));

/** The two shields and the nine bands between them. */
const armour = (detail) => {
  const bands = [[0.29, PLATE]];
  for (let i = 0; i < 9; i += 1) bands.push([0.29 + ((i + 1) * 0.42) / 9, i % 2 ? GROOVE : BAND]);
  bands.push([1, PLATE]);
  return banded({ c: [0, 0.19, -0.02], r: [0.15, 0.135, 0.25], sides: detail.sides + 2, rows: detail.level ? 20 : 11, bands });
};

const BODY = { c: [0, 0.19, -0.02], r: [0.15, 0.135, 0.25] };
const HEAD = { c: [0, 0.19, 0.27], r: [0.074, 0.066, 0.085] };

function trunk(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    { name: 'body', in: 'root', pivot: HIPS, shapes: [...armour(detail), belly(detail)] },
    {
      name: 'tail', in: 'body', pivot: [0, 0.17, -0.24],
      shapes: [tube({
        path: [[0, 0.175, -0.23], [0, 0.11, -0.36], [0, 0.065, -0.48], [0, 0.04, -0.6]], steps: detail.level ? 12 : 6, sides: detail.level ? 6 : 4,
        radius: (t) => 0.048 * (1 - 0.75 * t), color: (t, theta, out) => out.set(Math.floor(t * 9) % 2 ? PLATE : BAND),
      })],
    },
  ];
}

function skull(detail) {
  const ears = [['L', 1], ['R', -1]].map(([side, s]) => ({
    name: `ear${side}`, in: 'head', pivot: [s * 0.045, 0.235, 0.245],
    shapes: [blob({ c: [s * 0.058, 0.29, 0.232], r: [0.026, 0.064, 0.015], seg: detail.small, rot: [-0.15, s * 0.35, -s * 0.22] }, soft(SKIN))],
  }));
  return [
    {
      name: 'head', in: 'body', pivot: [0, 0.19, 0.2],
      shapes: [blob({ c: HEAD.c, r: HEAD.r, seg: detail.mid }, soft(PLATE))],
    },
    {
      name: 'nose', in: 'head', pivot: [0, 0.18, 0.32],
      shapes: [tube({
        path: [[0, 0.182, 0.31], [0, 0.155, 0.39], [0, 0.132, 0.455]], steps: detail.level ? 4 : 2, sides: detail.level ? 7 : 4,
        radius: (t) => 0.046 - 0.028 * t, color: (t, theta, out) => out.set(t > 0.55 ? SKIN : PLATE),
      })],
      details: [blob({ c: [0, 0.133, 0.462], r: [0.019, 0.017, 0.012], seg: detail.tiny }, soft('#b97b6c'))],
    },
    ...ears,
    {
      name: 'eyes', in: 'head', pivot: [0, 0.213, 0.31],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.054, 0.213, 0.318], r: 0.018, look: [s * 0.65, 0.15, 1], white: null, dark: DARK }, detail)),
    },
  ];
}

const limbs = (detail) => legParts(LEGS, detail, { fur: SKIN, paw: '#bd9383', thick: 0.04, size: [0.03, 0.02, 0.045], claw: detail.level ? '#efe6d2' : null, end: 0.7 });

function burrow(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#a5805c', top: '#7f9f58', rim: '#c49c74' });
  // A bramble over its door: two long arms with leaves and a few blackberries.
  const arm = (path) => tube({ path, steps: detail.level ? 8 : 4, sides: detail.level ? 4 : 3, radius: () => 0.02, color: (t, theta, out) => out.set('#7a4a44') });
  const leaf = ([x, y, z], tip) => blob({ c: [x, y, z], r: [0.07, 0.022, 0.045], seg: detail.tiny, rot: [0.5, 0, tip] }, soft('#4e8f4a'));
  const berry = ([x, y, z]) => blob({ c: [x, y, z], r: [0.032, 0.034, 0.032], seg: detail.tiny }, soft('#4a2a55'));
  return [{
    name: 'home', pivot: [0, 0, 0],
    shapes: [...shapes,
      arm([[-0.98, 0, 0.02], [-0.82, 0.5, 0.01], [-0.5, 0.66, 0.02], [-0.16, 0.56, 0.01]]),
      arm([[0.3, 0, -0.02], [0.18, 0.44, 0.01], [-0.06, 0.6, 0.02], [-0.34, 0.55, 0.03]]),
      leaf([-0.86, 0.42, 0.06], -0.7), leaf([-0.62, 0.64, 0.05], -0.2), leaf([-0.12, 0.62, 0.05], 0.3), leaf([0.21, 0.4, 0.05], 0.9),
      berry([-0.74, 0.55, 0.07]), berry([0.12, 0.52, 0.07]), ...(detail.level ? [berry([0.18, 0.56, 0.05]), leaf([-0.4, 0.67, 0.04], 0.1)] : [])],
    details: [...details, ...tuft([0.46, 0, -0.04], 0.07, detail), ...tuft([-0.99, 0, 0.14], 0.06, detail)],
  }];
}

/** @type {import('./rig.js').Kind} */
export const armadillo = {
  long: 3.6,
  sounds: [[0.45, 'hop'], [1.2, 'step'], [2.4, 'chirp']],
  arrive: {
    long: 7.9,
    from: [FROM[0], 0, FROM[1]],
    sounds: [[0.3, 'step'], [1.4, 'step'], [2.8, 'dig'], [3.3, 'dig'], [4, 'step'], [6.6, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => skull(detail), () => limbs(detail), () => burrow(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < armadillo.long) act(p, t);
    else if (what === 'arrive' && t < armadillo.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['pawFL', 'pawFR'], of: 'body', ...BODY, slack: 0.022 },
    { parts: ['pawFL', 'pawFR'], of: 'head', ...HEAD, slack: 0.015 },
    { parts: ['tail'], of: 'body', ...BODY, tip: 0.5 },
  ],
  feet: pawsOf(LEGS),
};
