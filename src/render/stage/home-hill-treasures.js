/**
 * @file The eight treasures as they stand on Pip's hill (docs/design.md section
 * 8). All of them are one figure, made like a guest (render/guests/rig.js): two
 * calls however many there are. Each has its own shape and moves at a tap.
 *
 * A treasure is built about its own foot, at x = z = 0 on the ground.
 */

import { blob, box, cyl, soft, tube } from '../engine/geo.js';

const WOOD = '#8a6248';
const ROPE = '#d8c28e';
const RED = '#ff6f61';
const TEAL = '#8fd0c2';
const SUN = '#ffc53d';
const BLUE = '#2a9be6';
const BRASS = '#d9a441';
const CREAM = '#fff6dc';
const DARK = '#3b3033';

/** How long a treasure takes to do what it does at a tap. */
export const POKE_S = 3;

const stick = (path, r, colour, detail) => tube({
  path, steps: Math.max(3, detail.level * 3 + 2), sides: Math.max(4, detail.sides - 4),
  radius: () => r, color: (t, theta, out) => out.set(colour),
});
const ball = (c, r, colour, detail, seg = 'small') => blob({ c, r: typeof r === 'number' ? [r, r, r] : r, seg: detail[seg] }, soft(colour));
const plank = (c, size, colour, detail, rot) => box({ c, size, radius: 0.02, detail, rot }, soft(colour));

/** A part that hangs at `pivot` from `in`. */
const part = (name, parent, pivot, shapes, details = []) => ({ name, in: parent, pivot, shapes, details });

const up = (t, long = POKE_S) => (t === null ? 0 : Math.sin(Math.PI * Math.min(1, t / long)));
/** 0 to 1 and back, gently, over the time of a tap. */
const swell = (t) => up(t) ** 0.7;

/**
 * Each treasure: `parts(detail)` makes its shapes about its own foot, `move(bone,
 * t, tapped)` places them. `t` is the time, `tapped` the seconds since its tap or
 * null. `crown`: it stands on top of the hill.
 */
export const TREASURES = {
  // A swing on two ropes in a frame, turned so that it is seen to swing.
  shortest: {
    parts: (detail) => [
      part('swing', 'root', [0, 0, 0], [
        ...[-0.4, 0.4].flatMap((x) => [stick([[x, 0, 0.22], [x, 0.98, 0]], 0.04, WOOD, detail),
          stick([[x, 0, -0.22], [x, 0.98, 0]], 0.04, WOOD, detail)]),
        stick([[-0.48, 0.98, 0], [0.48, 0.98, 0]], 0.045, WOOD, detail),
      ]),
      part('swingSeat', 'swing', [0, 0.96, 0], [
        plank([0, 0.3, 0], [0.4, 0.07, 0.2], RED, detail),
      ], [stick([[-0.17, 0.96, 0], [-0.17, 0.32, 0]], 0.012, ROPE, detail),
        stick([[0.17, 0.96, 0], [0.17, 0.32, 0]], 0.012, ROPE, detail)]),
    ],
    move: (bone, t, tapped) => {
      bone.swing.rotation.y = 0.7;
      bone.swingSeat.rotation.x = Math.sin(t * 2.4) * (0.07 + 0.5 * swell(tapped));
    },
  },
  // A kite on its string from a peg, with a tail of bows.
  own: {
    crown: true,
    parts: (detail) => [
      part('kite', 'root', [0, 0, 0], [cyl({ c: [-0.4, 0.07, 0], r: 0.045, len: 0.14, sides: detail.sides }, soft(WOOD))]),
      part('kiteString', 'kite', [-0.4, 0.1, 0], [], [stick([[-0.4, 0.12, 0], [-0.05, 0.55, 0], [0.16, 0.92, 0]], 0.008, DARK, detail)]),
      part('kiteSail', 'kiteString', [0.16, 0.95, 0], [
        blob({ c: [0.18, 1.02, 0], r: [0.26, 0.34, 0.03], seg: [4, 2] }, soft(TEAL)),
      ], [stick([[0.18, 1.36, 0.035], [0.18, 0.68, 0.035]], 0.012, WOOD, detail),
        stick([[-0.08, 1.02, 0.035], [0.44, 1.02, 0.035]], 0.012, WOOD, detail)]),
      part('kiteTail', 'kiteSail', [0.18, 0.69, 0], [
        ball([0.27, 0.53, 0], [0.07, 0.04, 0.02], SUN, detail, 'tiny'), ball([0.3, 0.36, 0], [0.07, 0.04, 0.02], RED, detail, 'tiny'),
        ball([0.4, 0.23, 0], [0.07, 0.04, 0.02], SUN, detail, 'tiny'),
      ], [stick([[0.18, 0.69, 0], [0.3, 0.5, 0], [0.3, 0.34, 0], [0.42, 0.22, 0]], 0.008, DARK, detail)]),
    ],
    move: (bone, t, tapped) => {
      const k = swell(tapped);
      bone.kiteString.rotation.z = Math.sin(t * 1.3) * 0.08 + Math.sin((tapped ?? 0) * 4) * 0.3 * k;
      bone.kiteSail.rotation.z = Math.sin(t * 2.1) * 0.1 - Math.sin((tapped ?? 0) * 4) * 0.35 * k;
      bone.kiteTail.rotation.z = Math.sin(t * 3.4) * (0.2 + 0.4 * k);
    },
  },
  // A little bridge over a brook. At a tap a leaf sails under it.
  reopen: {
    parts: (detail) => {
      const arch = (x) => 0.1 + 0.26 * Math.cos((x / 0.52) * (Math.PI / 2));
      const xs = [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45];
      return [
        part('bridge', 'root', [0, 0, 0], [
          ...xs.map((x) => plank([x, arch(x), 0], [0.19, 0.05, 0.4], '#c98d54', detail, [0, 0, -x * 0.95])),
          ...[0.2, -0.2].flatMap((z) => [
            stick([[-0.5, arch(-0.5) + 0.2, z], [0, arch(0) + 0.22, z], [0.5, arch(0.5) + 0.2, z]], 0.028, WOOD, detail),
            ...[-0.46, 0, 0.46].map((x) => stick([[x, arch(x), z], [x, arch(x) + 0.21, z]], 0.024, WOOD, detail)),
          ]),
        ], [ball([0, 0.004, 0], [0.34, 0.006, 0.6], BLUE, detail, 'mid')]),
        part('boat', 'bridge', [0, 0.03, 0.42], [ball([0, 0.035, 0.42], [0.09, 0.025, 0.05], '#7cbf4f', detail, 'tiny')],
          [stick([[0, 0.04, 0.42], [0.02, 0.1, 0.42]], 0.008, '#5f9446', detail)]),
      ];
    },
    move: (bone, t, tapped) => {
      bone.boat.position.y += Math.sin(t * 2.2) * 0.008;
      // It goes round under the bridge and comes back to where it lay.
      if (tapped !== null) {
        const k = tapped / POKE_S;
        bone.boat.position.z += -0.84 * Math.sin(Math.PI * Math.min(1, k * 1.0)) ** 2;
        bone.boat.rotation.y = Math.sin(k * Math.PI * 2) * 0.7;
      }
    },
  },
  // A wind chime on a post: four tubes of different lengths.
  double: {
    parts: (detail) => [
      part('chime', 'root', [0, 0, 0], [
        stick([[-0.3, 0, 0], [-0.3, 1.02, 0], [-0.2, 1.14, 0], [0.12, 1.1, 0]], 0.04, WOOD, detail),
        ball([-0.3, 0.02, 0], [0.12, 0.05, 0.12], WOOD, detail),
      ], [stick([[0.12, 1.1, 0], [0.12, 0.98, 0]], 0.008, DARK, detail)]),
      part('chimeTop', 'chime', [0.12, 0.98, 0], [cyl({ c: [0.12, 0.95, 0], r: 0.2, len: 0.05, sides: detail.sides }, soft(RED))]),
      ...[-0.135, -0.045, 0.045, 0.135].map((x, i) => part(`chimeTube${i}`, 'chimeTop', [0.12 + x, 0.93, 0], [
        cyl({ c: [0.12 + x, 0.78 - [0.34, 0.46, 0.4, 0.52][i] / 2, 0], r: 0.033, len: [0.34, 0.46, 0.4, 0.52][i], sides: detail.sides }, soft(i % 2 ? BRASS : TEAL)),
      ], [stick([[0.12 + x, 0.93, 0], [0.12 + x, 0.78, 0]], 0.006, DARK, detail)])),
    ],
    move: (bone, t, tapped) => {
      const k = swell(tapped);
      bone.chimeTop.rotation.z = Math.sin(t * 1.4) * 0.03 + Math.sin((tapped ?? 0) * 6) * 0.12 * k;
      for (let i = 0; i < 4; i += 1) {
        bone[`chimeTube${i}`].rotation.z = Math.sin(t * 1.9 + i) * 0.04 + Math.sin((tapped ?? 0) * 9 + i * 1.7) * 0.2 * k;
      }
    },
  },
  // A telescope of brass on three legs. At a tap it looks about.
  look: {
    parts: (detail) => [
      part('glass', 'root', [0, 0, 0], [
        ...[[-0.24, 0.14], [0.24, 0.14], [0, -0.24]].map(([x, z]) => stick([[x, 0, z], [0, 0.56, 0]], 0.028, WOOD, detail)),
        ball([0, 0.58, 0], 0.06, DARK, detail),
      ]),
      part('glassTube', 'glass', [0, 0.62, 0], [
        cyl({ c: [0.06, 0.66, 0], r: 0.085, len: 0.5, axis: 'x', sides: detail.sides }, soft(BRASS)),
        cyl({ c: [0.37, 0.66, 0], r: 0.11, len: 0.14, axis: 'x', sides: detail.sides }, soft(BRASS)),
        cyl({ c: [-0.24, 0.66, 0], r: 0.055, len: 0.12, axis: 'x', sides: detail.sides }, soft(DARK)),
      ], [ball([0.445, 0.66, 0], [0.012, 0.09, 0.09], '#bfe6ff', detail, 'tiny')]),
    ],
    move: (bone, t, tapped) => {
      const k = swell(tapped);
      bone.glassTube.rotation.order = 'YZX';
      bone.glassTube.rotation.set(0, -0.35 + Math.sin((tapped ?? 0) * 2.1) * 0.9 * k, 0.42 + Math.sin((tapped ?? 0) * 3.2) * 0.2 * k);
    },
  },
  // Bunting: a string of flags between two posts.
  crowd: {
    parts: (detail) => {
      const sag = (x) => 0.92 - 0.18 * (1 - (x / 0.55) ** 2);
      const xs = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42];
      return [
        part('bunting', 'root', [0, 0, 0], [
          ...[-0.55, 0.55].flatMap((x) => [stick([[x, 0, 0], [x, 0.98, 0]], 0.038, WOOD, detail), ball([x, 1, 0], 0.055, SUN, detail, 'tiny')]),
        ], [stick([[-0.55, 0.92, 0], [-0.28, sag(-0.28), 0], [0, sag(0), 0], [0.28, sag(0.28), 0], [0.55, 0.92, 0]], 0.009, DARK, detail)]),
        // Flags of two shapes and three colours: told apart without colour.
        ...xs.map((x, i) => part(`flag${i}`, 'bunting', [x, sag(x), 0], [
          i % 2
            ? ball([x, sag(x) - 0.1, 0], [0.058, 0.09, 0.012], [SUN, TEAL, RED][i % 3], detail, 'tiny')
            : blob({ c: [x, sag(x) - 0.09, 0], r: [0.065, 0.11, 0.012], seg: [4, 2] }, soft([RED, TEAL, SUN][i % 3])),
        ])),
      ];
    },
    move: (bone, t, tapped) => {
      const k = swell(tapped);
      for (let i = 0; i < 7; i += 1) {
        bone[`flag${i}`].rotation.x = Math.sin(t * 2.6 + i * 0.9) * 0.18 + Math.sin((tapped ?? 0) * 11 - i * 1.1) * 0.7 * k;
      }
    },
  },
  // A weathercock on a post on top of the hill.
  straight: {
    crown: true,
    parts: (detail) => [
      part('vane', 'root', [0, 0, 0], [
        stick([[0, 0, 0], [0, 0.82, 0]], 0.035, DARK, detail), ball([0, 0.03, 0], [0.12, 0.06, 0.12], WOOD, detail),
        stick([[-0.24, 0.6, 0], [0.24, 0.6, 0]], 0.018, DARK, detail), stick([[0, 0.6, -0.24], [0, 0.6, 0.24]], 0.018, DARK, detail),
        ...[[-0.26, 0], [0.26, 0], [0, -0.26], [0, 0.26]].map(([x, z]) => ball([x, 0.6, z], 0.035, BRASS, detail, 'tiny')),
      ]),
      part('cock', 'vane', [0, 0.84, 0], [
        ball([0, 0.99, 0], [0.16, 0.12, 0.035], BRASS, detail, 'mid'),
        ball([0.15, 1.1, 0], [0.075, 0.075, 0.035], BRASS, detail),
        ball([0.15, 1.19, 0], [0.04, 0.045, 0.02], RED, detail, 'tiny'),
        ball([0.235, 1.09, 0], [0.04, 0.022, 0.018], SUN, detail, 'tiny'),
        ball([-0.17, 1.07, 0], [0.07, 0.14, 0.022], '#b9822f', detail),
      ], [stick([[0, 0.82, 0], [0, 0.92, 0]], 0.022, DARK, detail), ball([0.17, 1.115, 0.036], 0.012, DARK, detail, 'tiny')]),
    ],
    move: (bone, t, tapped) => {
      // The wind turns it a little; a tap sends it round, and it swings out.
      const spin = tapped === null ? 0 : (1 - (1 - Math.min(1, tapped / POKE_S)) ** 3) * Math.PI * 4;
      bone.cock.rotation.y = Math.sin(t * 0.7) * 0.35 + Math.sin(t * 1.9) * 0.08 + spin;
    },
  },
  // A warm lantern on a crook. At a tap it glows and sways.
  onward: {
    parts: (detail) => [
      part('lampPost', 'root', [0, 0, 0], [
        stick([[-0.22, 0, 0], [-0.22, 0.92, 0], [-0.1, 1.06, 0], [0.1, 1.02, 0]], 0.038, DARK, detail),
        ball([-0.22, 0.02, 0], [0.12, 0.05, 0.12], '#a7aaad', detail),
      ]),
      part('lamp', 'lampPost', [0.1, 1.01, 0], [
        cyl({ c: [0.1, 0.91, 0], r: 0.16, top: 0.03, len: 0.1, sides: detail.sides }, soft(DARK)),
        cyl({ c: [0.1, 0.6, 0], r: 0.12, len: 0.05, sides: detail.sides }, soft(DARK)),
        ...[[-0.11, 0], [0.11, 0], [0, 0.11], [0, -0.11]].map(([x, z]) => stick([[0.1 + x, 0.62, z], [0.1 + x, 0.87, z]], 0.012, DARK, detail)),
      ], [stick([[0.1, 1.01, 0], [0.1, 0.95, 0]], 0.012, DARK, detail)]),
      part('glow', 'lamp', [0.1, 0.74, 0], [], [ball([0.1, 0.74, 0], [0.085, 0.115, 0.085], '#ffd75e', detail, 'mid'),
        ball([0.1, 0.72, 0.075], [0.03, 0.045, 0.02], CREAM, detail, 'tiny')]),
    ],
    move: (bone, t, tapped) => {
      const k = swell(tapped);
      bone.lamp.rotation.z = Math.sin(t * 1.6) * 0.05 + Math.sin((tapped ?? 0) * 3.5) * 0.22 * k;
      bone.glow.scale.setScalar(1 + Math.sin(t * 3.1) * 0.04 + 0.22 * k);
    },
  },
};

/**
 * All treasures that were earned, as one kind for `createRigged`.
 * @param {string[]} feats names in `TREASURES`
 * @param {{ spot(feat: string): { x: number, y: number, z: number },
 *           poked(feat: string): number|null, calm(): boolean }} state
 * @returns {import('../guests/rig.js').Kind}
 */
export function treasureKind(feats, state) {
  return /** @type {import('../guests/rig.js').Kind} */ ({
    long: POKE_S,
    sounds: [],
    arrive: { long: 1, from: [0, 0, 0], sounds: [] },
    build: (detail) => [
      () => [{ name: 'root', pivot: [0, 0, 0] }],
      // Each treasure hangs from a bone that carries it to its spot on the hill.
      ...feats.map((feat) => () => {
        const parts = TREASURES[feat].parts(detail);
        parts[0].in = `at-${feat}`;
        return [{ name: `at-${feat}`, in: 'root', pivot: [0, 0, 0] }, ...parts];
      }),
    ],
    moves: () => (bone, { t }) => {
      for (const feat of feats) {
        const { x, y, z } = state.spot(feat);
        bone[`at-${feat}`].position.set(x, y, z);
        const calm = state.calm();
        TREASURES[feat].move(bone, calm ? 0 : t, calm ? null : state.poked(feat));
      }
    },
  });
}
