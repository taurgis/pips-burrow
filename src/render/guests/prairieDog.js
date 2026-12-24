/**
 * @file The black-tailed prairie dog: small, slim and sandy, with a pale belly,
 * big dark eyes and a short tail with a black end. It lives under a crater of
 * bare earth. It stands upright to keep watch, scurries to nibble grass, and at
 * a tap it does its jump-yip: it stretches up, throws its front paws in the air
 * and calls. It arrives at a run, pats the rim of its crater with its nose and
 * dives in. Sources: docs/progress/K2.md.
 */

import { blob, soft, tube } from '../engine/geo.js';
import { bank, tuft } from './burrow.js';
import { feetOf, leg, legParts, onBody, pawAt, pawsOf, setLeg } from './four-legs.js';
import { walker } from './gait.js';
import { eye } from './shapes.js';
import { arch, blink, during, ease, mix } from './tween.js';

const SAND = '#cf9d63';
const BELLY = '#f5e2b8';
const DARK = '#2c2420';

const LEGS = [
  leg('FL', [0.082, 0.152, 0.066], [0.085, 0, 0.13], 0, 0.035),
  leg('FR', [-0.082, 0.152, 0.066], [-0.085, 0, 0.13], 0.5, 0.035),
  leg('HL', [0.075, 0.165, -0.09], [0.095, 0, -0.1], 0.5, 0.035),
  leg('HR', [-0.075, 0.165, -0.09], [-0.095, 0, -0.1], 0, 0.035),
];

/** @type {import('./burrow.js').Earth} */
const HOME = {
  outline: [[-0.88, 0], [-0.62, 0.24], [-0.47, 0.5], [-0.3, 0.56], [-0.13, 0.5], [0.02, 0.24], [0.28, 0]],
  hole: { x: -0.3, y: 0, wide: 0.22, high: 0.43 },
  front: -0.04, deep: 0.74, tunnel: 0.52, taper: 0.6,
};

const SPOT = [0.24, 0.42];
const FACE = 0.35;
const GRAZE = [0.6, 0.5];
const DOOR = [-0.3, 0.44];
const INSIDE = -0.16;
const AWAY = Math.PI;
const HIPS = [0, 0.12, -0.09];

const walks = (list) => walker({ stride: 0.14, duty: 0.55, lift: 0.035, perRadian: 0.12, feet: feetOf(LEGS) }, list);
const place = ([x, z], turn) => ({ x, z, turn });

/** Its day, again every DAY seconds. */
const DAY = 14;
const stroll = walks([
  { from: 4.2, to: 5.6, way: [place(SPOT, FACE), place(GRAZE, 1)] },
  { from: 8.8, to: 10.2, way: [place(GRAZE, 1), place(SPOT, FACE)] },
]);

/** Coming home at a run. */
const FROM = [1.32, 0.78];
const enter = walks([
  { from: 0, to: 2.1, way: [place(FROM, -1.55), place([0.35, 0.62], -1.6), place(DOOR, -AWAY)] },
  { from: 3.4, to: 4.3, way: [place(DOOR, -AWAY), place([DOOR[0], INSIDE], -AWAY)] },
  { from: 4.6, to: 5.5, way: [place([DOOR[0], INSIDE], -AWAY), place(DOOR, -AWAY)] },
  { from: 5.5, to: 6.8, way: [place(DOOR, -AWAY), place([-0.02, 0.56], -1.5 * AWAY), place(SPOT, FACE - 2 * AWAY)] },
]);

/** As it stands: upright, keeping watch. */
function standing() {
  return {
    x: SPOT[0], z: SPOT[1], turn: FACE, sit: 1, hop: 0, stretch: 0, up: 0, head: 0, look: 0, jaw: 0, puff: 0,
    wag: 0, eyes: 1, bob: 0, feet: null,
  };
}

function live(p, t, calm) {
  p.puff = Math.sin(t * 3) * 0.5;
  if (calm) return;
  const day = t % DAY;
  Object.assign(p, stroll(day));
  p.bob = Math.abs(Math.sin(p.gone * 22)) * 0.012 * p.going;
  p.eyes = blink(t, 0.2);
  // Down on all fours while it is away from its watch.
  p.sit = 1 - during(3.3, 11.4, day, 0.8);
  // Watching, it turns its head from side to side; eating, its head is down.
  p.look = (Math.sin(t * 1.3) * 0.37 + Math.sin(t * 2.9) * 0.11) * p.sit;
  const graze = during(5.8, 8.6, day, 0.4);
  p.head = 0.55 * graze;
  p.jaw = graze * (0.5 + 0.5 * Math.sin(t * 11)) * 0.25;
  p.wag = Math.sin(t * 13) * 0.3 * during(2.2, 3.3, day, 0.3);
}

/** The jump-yip, twice. */
const YIPS = [0.35, 2.05];

function act(p, t) {
  for (const at of YIPS) {
    const up = during(at, at + 1.3, t, 0.42);
    const jump = arch(at + 0.22, at + 0.82, t);
    p.up += up;
    p.stretch += up;
    p.hop += 0.09 * jump;
    p.head -= 0.35 * up;
    p.jaw += arch(at + 0.25, at + 0.95, t);
  }
  p.eyes = blink(t, 0.2);
  p.wag = Math.sin(t * 9) * 0.2 * during(0, 3.6, t, 0.4);
}

function arrive(p, t) {
  Object.assign(p, enter(t));
  p.bob = Math.abs(Math.sin(p.gone * 22)) * 0.012 * p.going;
  p.eyes = blink(t, 0.2);
  // It pats the rim down with its nose.
  const pat = during(2.1, 3.4, t, 0.25);
  p.head = pat * (0.5 + 0.35 * Math.sin((t - 2.1) * 11));
  p.sit = ease(7, 7.9, t);
  p.look = 0;
}

function apply(bone, p) {
  bone.root.position.set(p.x, p.hop, p.z);
  bone.root.rotation.y = p.turn;
  const { body, head } = bone;
  const rise = 0.045 * p.sit;
  body.position.y += p.bob + rise + p.puff * 0.006;
  body.rotation.x = -1.35 * p.sit;
  body.scale.set(1 - 0.04 * p.stretch + p.puff * 0.012, 1 + p.puff * 0.012, 1 + 0.14 * p.stretch);
  head.rotation.set(1.28 * p.sit + p.head, p.look, 0, 'YXZ');
  // The head stays round while the body stretches.
  head.scale.set(1 / body.scale.x, 1 / body.scale.z, 1);
  bone.jaw.rotation.x = p.jaw * 0.6;
  bone.eyes.scale.y = Math.max(0.12, p.eyes);
  bone.tail.rotation.set(1.6 * p.sit, p.wag, 0, 'YXZ');
  for (const spec of LEGS) {
    const front = spec.key[0] === 'F';
    const sign = spec.hip[0] > 0 ? 1 : -1;
    const out = p.feet?.[spec.key];
    if (front) {
      // Folded before its chest; in the jump-yip up over its head.
      const chest = onBody(body, HIPS, [sign * 0.055, 0.045, 0.13]);
      const high = [sign * 0.2, chest[1] + 0.15, chest[2] - 0.02];
      const up = Math.min(1, p.up);
      // Out to the sides first and then up, past its head and not through it.
      const [wide, tall] = [ease(0, 0.55, up), ease(0.3, 1, up)];
      const held = [mix(chest[0], high[0], wide), mix(chest[1], high[1], tall), mix(chest[2], high[2], wide)];
      const shoulder = onBody(body, HIPS, [spec.hip[0] + sign * 0.02 * wide, spec.hip[1], spec.hip[2]]);
      setLeg(bone, spec, shoulder, pawAt(spec, out, p.sit, held), 1.1 * p.sit - 2 * p.up, up);
    } else {
      setLeg(bone, spec, [spec.hip[0], spec.hip[1] + p.bob + rise, spec.hip[2]], pawAt(spec, out));
    }
  }
}

const coat = {
  dark: '#b9854f', light: '#d9a86e', gradient: 0.4,
  masks: [{ color: BELLY, w: (x, y, z, nx, ny, nz) => ease(0.1, 0.65, -ny * 0.65 + nz * 0.5) }],
};

const BODY = { c: [0, 0.155, -0.005], r: [0.105, 0.105, 0.18] };
const HEAD = { c: [0, 0.243, 0.175], r: [0.085, 0.08, 0.085] };

function trunk(detail) {
  return [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', in: 'root', pivot: HIPS,
      shapes: [blob({ c: BODY.c, r: BODY.r, seg: detail.big }, coat),
        blob({ c: [0, 0.2, 0.12], r: [0.078, 0.078, 0.08], seg: detail.mid }, coat)],
    },
    {
      name: 'tail', in: 'body', pivot: [0, 0.16, -0.17],
      shapes: [tube({
        path: [[0, 0.16, -0.165], [0, 0.135, -0.23], [0, 0.125, -0.3]], steps: detail.level ? 4 : 3, sides: detail.level ? 6 : 4,
        radius: (t) => 0.03 + 0.012 * Math.sin(Math.PI * Math.min(1, t * 0.85)), color: (t, theta, out) => out.set(t > 0.6 ? DARK : SAND),
      })],
    },
  ];
}

function skull(detail) {
  return [
    {
      name: 'head', in: 'body', pivot: [0, 0.22, 0.14],
      shapes: [
        blob({ c: HEAD.c, r: HEAD.r, seg: detail.big }, coat),
        // Small ears, close to its head.
        ...[-1, 1].map((s) => blob({ c: [s * 0.068, 0.31, 0.15], r: [0.022, 0.026, 0.017], seg: detail.tiny }, soft('#a77545'))),
        blob({ c: [0, 0.22, 0.238], r: [0.055, 0.04, 0.045], seg: detail.mid }, soft(BELLY)),
      ],
      details: [blob({ c: [0, 0.238, 0.281], r: [0.018, 0.013, 0.012], seg: detail.tiny }, soft(DARK))],
    },
    {
      name: 'jaw', in: 'head', pivot: [0, 0.21, 0.22],
      shapes: [blob({ c: [0, 0.19, 0.228], r: [0.036, 0.018, 0.033], seg: detail.small }, soft(BELLY))],
      details: [blob({ c: [0, 0.2, 0.238], r: [0.02, 0.008, 0.023], seg: detail.tiny }, soft('#8a3b3b'))],
    },
    {
      name: 'eyes', in: 'head', pivot: [0, 0.266, 0.23],
      details: [-1, 1].flatMap((s) => eye({ at: [s * 0.05, 0.266, 0.244], r: 0.023, look: [s * 0.55, 0.12, 1], white: null }, detail)),
    },
  ];
}

const limbs = (detail) => legParts(LEGS, detail, { fur: '#c08f58', paw: '#d9ab74', thick: 0.038, size: [0.03, 0.02, 0.042], claw: detail.level ? DARK : null, end: 0.72 });

const clod = (c, size, detail) => blob({ c, r: [size, size * 0.75, size], seg: detail.tiny }, soft('#b98a55'));

function burrow(detail) {
  const { shapes, details } = bank(HOME, detail, { face: '#c2935c', top: '#d8b278', within: '#5a4030', rim: '#e8c992' });
  return [{
    name: 'home', pivot: [0, 0, 0],
    // Bare earth that it heaped up itself, with short grass around it.
    shapes: [...shapes,
      clod([-0.84, 0.04, 0.06], 0.07, detail), clod([0.24, 0.035, 0.02], 0.055, detail), clod([-0.73, 0.03, 0.16], 0.045, detail),
      clod([0.36, 0.028, 0.1], 0.04, detail)],
    details: [...details, ...tuft([-0.98, 0, 0.04], 0.07, detail), ...tuft([0.45, 0, -0.1], 0.08, detail),
      ...tuft([0.9, 0, 0.32], 0.05, detail)],
  }];
}

/** @type {import('./rig.js').Kind} */
export const prairieDog = {
  long: 4,
  sounds: [[0.6, 'call'], [2.3, 'call']],
  arrive: {
    long: 7.9,
    from: [FROM[0], 0, FROM[1]],
    sounds: [[0.3, 'step'], [1.1, 'step'], [2.3, 'dig'], [2.9, 'dig'], [3.6, 'step'], [5.9, 'step']],
  },
  build: (detail) => [() => trunk(detail), () => skull(detail), () => limbs(detail), () => burrow(detail)],
  moves: () => (bone, { what, t, calm }) => {
    const p = standing();
    if (what === 'act' && t < prairieDog.long) act(p, t);
    else if (what === 'arrive' && t < prairieDog.arrive.long) arrive(p, t);
    else live(p, what === 'live' ? t : 0, calm);
    apply(bone, p);
  },
  earth: [HOME],
  clear: [
    { parts: ['pawFL', 'pawFR'], of: 'body', ...BODY, slack: 0.022 },
    { parts: ['pawFL', 'pawFR'], of: 'head', ...HEAD, slack: 0.015 },
    { parts: ['tail'], of: 'body', ...BODY, tip: 0.6 },
  ],
  feet: pawsOf(LEGS),
};
