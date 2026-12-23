/**
 * @file The two friends who look on at the party, flat, as the butterflies are:
 * a dunnock and a robin, seen from the side. Each has two legs that stand where
 * they are while the body moves over them, and a wing that turns about its
 * shoulder.
 *
 * As the real ones (sources in docs/progress/G4.md): a dunnock creeps along with
 * a shuffle and flicks its wings, and lifts and holds a wing to wave; a robin
 * bobs up and down where it sits.
 */

import { oval } from './owl.js';
import { write } from './shapes.js';

const INK = '#241820';
const SHOULDER = [0.022, 0.125];

export const BIRDS = {
  dunnock: { back: '#8c6440', wing: '#6e4c32', streak: '#3f2b20', breast: '#9d9aab', face: '#8e8a9d', belly: '#c9c4ca', beak: '#3a2a26' },
  robin: { back: '#86684a', wing: '#6b5440', streak: '#544030', breast: '#f07a2c', face: '#f07a2c', belly: '#ece5da', beak: '#3a2a26' },
};

const grow = (outline, by) => {
  const cx = outline.reduce((sum, [x]) => sum + x, 0) / outline.length;
  const cy = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length;
  return outline.map(([x, y]) => {
    const length = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / length) * by, y + ((y - cy) / length) * by];
  });
};

/**
 * The pieces of one bird looking to the right, its feet at 0, 0.
 * @param {{ add(outline: number[][], colour: string): any }} marks @param {keyof typeof BIRDS} kind
 */
export function makeBird(marks, kind) {
  const paint = BIRDS[kind];
  const body = [[-0.13, 0.115], [-0.075, 0.155], [0.01, 0.175], [0.085, 0.16], [0.115, 0.115], [0.09, 0.065], [0.02, 0.04], [-0.055, 0.052]];
  const tail = [[-0.105, 0.125], [-0.235, 0.168], [-0.248, 0.13], [-0.11, 0.092]];
  const wing = [[0.035, 0.14], [-0.01, 0.155], [-0.085, 0.138], [-0.17, 0.092], [-0.09, 0.083], [-0.015, 0.088], [0.028, 0.11]];
  const head = oval(0.092, 0.19, 0.064, 0.058);
  return {
    legs: [-0.022, 0.028].map((x) => ({ x, piece: marks.add([[-0.008, 0], [0.008, 0], [0.008, 0.07], [-0.008, 0.07]], INK) })),
    tail: [marks.add(grow(tail, 0.012), INK), marks.add(tail, paint.wing)],
    farWing: marks.add(wing, paint.streak),
    body: [
      marks.add(grow(body, 0.013), INK), marks.add(body, paint.back),
      marks.add([[-0.04, 0.062], [0.02, 0.046], [0.088, 0.07], [0.11, 0.11], [0.04, 0.098]], paint.belly),
      marks.add([[0.03, 0.09], [0.085, 0.068], [0.113, 0.115], [0.098, 0.158], [0.045, 0.14]], paint.breast),
    ],
    head: [
      marks.add(grow(head, 0.012), INK), marks.add(head, paint.back),
      marks.add([[0.07, 0.142], [0.135, 0.152], [0.156, 0.19], [0.134, 0.226], [0.1, 0.214], [0.094, 0.178]], paint.face),
      marks.add([[0.145, 0.208], [0.207, 0.186], [0.146, 0.174]], paint.beak),
      marks.add(oval(0.113, 0.202, 0.015, 0.015, 8), INK),
      marks.add(oval(0.118, 0.207, 0.005, 0.005, 6), '#ffffff'),
    ],
    wing: [marks.add(grow(wing, 0.01), INK), marks.add(wing, paint.wing),
      marks.add([[-0.02, 0.138], [-0.1, 0.112], [-0.09, 0.105], [-0.015, 0.126]], paint.streak),
      marks.add([[-0.005, 0.118], [-0.075, 0.096], [-0.066, 0.09], [0, 0.106]], paint.streak)],
  };
}

/** A point turned about another. */
const turned = (x, y, [px, py], angle) => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c];
};

/**
 * @typedef {object} BirdPose
 * @property {[number, number, number]} at the middle between its feet
 * @property {1|-1} facing 1 looks to the right, -1 to the left
 * @property {number} wing how far the near wing is raised, 0 folded to 1 high
 * @property {number} tail how far the tail is lifted, in radians
 * @property {number} bob how far the body dips, 0 to 1
 * @property {[number, number]} step how far each foot is ahead of its place and lifted
 * @property {number} lift how far it is off its perch, in a hop
 */

/**
 * @param {Float32Array} array the sheet's positions
 * @param {ReturnType<typeof makeBird>} parts
 * @param {BirdPose} pose
 */
export function paintBird(array, parts, { at, facing, wing, tail, bob, step, lift }, size = 1.5) {
  const [ox, oy, oz] = at;
  let layer = 0;
  const lay = (piece, place) => {
    layer += 0.0003;
    write(array, piece, (x, y) => {
      const [u, v] = place(x, y);
      return [ox + u * facing * size, oy + (v + lift) * size, oz + layer];
    });
  };
  // The body sinks a little and tips towards its head as it bobs.
  const over = (x, y) => {
    const [u, v] = turned(x, y, [0, 0.07], -bob * 0.3);
    return [u, v - bob * 0.028];
  };
  parts.legs.forEach(({ x, piece }, i) => {
    const forward = i ? step[1] : step[0];
    // The foot stands where it is; the top of the leg stays with the body.
    lay(piece, (u, v) => {
      const share = v / 0.07;
      const [bx, by] = over(x, 0.07);
      return [u + (x + forward) * (1 - share) + bx * share, by * share + (forward > 0 ? forward * 0.5 : 0) * (1 - share)];
    });
  });
  for (const piece of parts.tail) lay(piece, (x, y) => over(...turned(x, y, [-0.1, 0.11], -tail)));
  lay(parts.farWing, (x, y) => over(...turned(x + 0.012, y + 0.012, SHOULDER, -wing * 0.5)));
  for (const piece of parts.body) lay(piece, over);
  for (const piece of parts.head) lay(piece, (x, y) => over(x, y));
  // Raised, the wing opens: it swings up about the shoulder and fans out.
  for (const piece of parts.wing) {
    lay(piece, (x, y) => {
      const fan = 1 + wing * 0.35;
      const low = y < SHOULDER[1] ? 1 + wing * 0.8 : 1;
      return over(...turned(SHOULDER[0] + (x - SHOULDER[0]) * fan, SHOULDER[1] + (y - SHOULDER[1]) * low, SHOULDER, -wing * 1.85));
    });
  }
}
