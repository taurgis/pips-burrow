/**
 * @file The drawing of the tawny owl of the evening, flat, as the butterflies
 * are. It sits upright, facing the child. Its head turns on its own, far round,
 * as an owl's does: its eyes cannot move, so it moves its whole head, in one
 * quick swing, and then holds still (sources in docs/progress/G4.md). Turned
 * past the side, the face goes and the streaked back of the head shows. It
 * blinks with its upper lids.
 */

import { write } from './shapes.js';

const INK = '#241820';
const BODY = '#a4714a';
const WING = '#7d5237';
const BELLY = '#e6cba4';
const STREAK = '#8a5c3c';
const FACE = '#f0dab4';
const BEAK = '#e6b13c';

export const oval = (cx, cy, rx, ry, count = 12) => Array.from({ length: count }, (_, i) => {
  const angle = (i / count) * Math.PI * 2;
  return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
});

const HEAD_Y = 0.36;
/** The half width of the head, and how far round each eye sits from its middle. */
const R = 0.165;
const EYE = 0.44;

/**
 * The pieces, back to front. A piece is given round its own middle where it
 * turns with the head, and in the owl's own place (feet at 0, 0) where it does
 * not.
 * @param {{ add(outline: number[][], colour: string): any }} marks
 */
export function makeOwl(marks) {
  const still = [
    marks.add([[-0.07, -0.16], [0.07, -0.16], [0.05, 0.03], [-0.05, 0.03]], WING),
    marks.add(oval(0, 0.165, 0.172, 0.202), INK),
    marks.add(oval(0, 0.165, 0.156, 0.188), BODY),
    marks.add(oval(0, 0.135, 0.108, 0.142), BELLY),
    ...[[-0.045, 0.19], [0.04, 0.2], [-0.01, 0.14], [-0.055, 0.09], [0.05, 0.095], [0.002, 0.052]].map(([x, y]) => (
      marks.add([[x - 0.009, y + 0.012], [x, y - 0.022], [x + 0.009, y + 0.012]], STREAK))),
    ...[-1, 1].map((side) => marks.add([[side * 0.09, 0.3], [side * 0.165, 0.2], [side * 0.14, 0.03], [side * 0.07, -0.03],
      [side * 0.095, 0.12]], WING)),
    ...[-1, 1].map((side) => marks.add(oval(side * 0.112, 0.19, 0.016, 0.026, 8), BELLY)),
    // Toes round the branch.
    ...[-0.062, -0.032, 0.032, 0.062].map((x) => marks.add(oval(x, -0.008, 0.014, 0.028, 8), BEAK)),
  ];
  const head = [
    marks.add(oval(0, 0, R + 0.016, 0.158), INK),
    marks.add(oval(0, 0, R, 0.142), BODY),
  ];
  const back = [-0.07, 0, 0.07].map((x) => marks.add([[-0.014, 0.085], [0.014, 0.085], [0.006, -0.075], [-0.006, -0.075]]
    .map(([u, v]) => [u + x, v]), STREAK));
  /** Each at its own angle round the head, from the middle of the face. */
  const face = [];
  for (const side of [-1, 1]) {
    face.push({ angle: side * EYE, y: -0.006, piece: marks.add(oval(0, 0, 0.082, 0.092), FACE) });
  }
  for (const side of [-1, 1]) {
    face.push(
      { angle: side * EYE, y: 0.002, piece: marks.add(oval(0, 0, 0.049, 0.053), INK) },
      { angle: side * EYE, y: 0.002, piece: marks.add(oval(0.014, 0.018, 0.012, 0.012, 8), '#ffffff'), glint: true },
      { angle: side * EYE, y: 0.002, piece: marks.add([[-0.052, 0.056], [0.052, 0.056], [0.05, 0.02], [0.03, -0.034],
        [0, -0.052], [-0.03, -0.034], [-0.05, 0.02]], '#c89a70'), lid: true },
      // a pale brow, which the owls of this kind have
      { angle: side * EYE * 1.25, y: 0.086, piece: marks.add(oval(0, 0, 0.052, 0.012, 8), '#f7ead0') },
    );
  }
  face.push({ angle: 0, y: -0.045, piece: marks.add([[-0.024, 0.022], [0.024, 0.022], [0, -0.038]], BEAK) });
  return { still, head, back, face };
}

/**
 * Writes the owl with its feet at `at`.
 * @param {Float32Array} array the sheet's positions
 * @param {ReturnType<typeof makeOwl>} parts
 * @param {{ at: [number, number, number], size: number, turn: number, shut: number, bob: number }} pose
 *   `turn`: how far the head is round, in radians; `shut`: the lids, 0 to 1; `bob`: the head to a side
 */
export function paintOwl(array, parts, { at, size, turn, shut, bob }) {
  const [ox, oy, oz] = at;
  let layer = 0;
  const lay = (piece, place) => {
    layer += 0.0004;
    write(array, piece, (x, y) => {
      const [u, v] = place(x, y);
      return [ox + u * size, oy + v * size, oz + layer];
    });
  };
  for (const piece of parts.still) lay(piece, (x, y) => [x, y]);
  const hx = bob * 0.035;
  const hy = HEAD_Y - Math.abs(bob) * 0.012;
  const tilt = bob * 0.22;
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const onHead = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
  for (const piece of parts.head) lay(piece, onHead);
  // The back of the head shows where the face has gone.
  const away = Math.max(0, Math.min(1, -Math.cos(turn) * 2.5));
  const backX = Math.sin(turn + Math.PI) * R * 0.4;
  for (const piece of parts.back) lay(piece, (x, y) => onHead((x + backX) * away, y * away));
  for (const { angle, y, piece, lid, glint } of parts.face) {
    const round = turn + angle;
    const wide = Math.max(0, Math.cos(round));
    // Seen nearly edge on, a part of the face is gone rather than a thin line.
    const tall = wide > 0.2 ? 1 : 0;
    const across = Math.sin(round) * R * 0.86;
    lay(piece, (x, v) => {
      // A lid drops from above the eye; a glint goes with the open eye.
      const down = lid ? 0.056 - (0.056 - v) * shut : v;
      const open = glint ? 1 - shut : 1;
      return onHead(across + x * wide * tall * open, y + down * tall * open);
    });
  }
}
