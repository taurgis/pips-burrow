/**
 * @file The drawing of one butterfly, two ways. Flying or sunning it is seen
 * from above: the body upright, a fore and a hind wing to each side. Sitting it
 * is seen from the side: the wings closed above its back, so that their pale or
 * dark underside shows, the body level on its legs, the feelers forward.
 */

import { write } from './shapes.js';

/** The outline of a right wing seen from above, x outward and y to the head. */
const FORE = [[0.012, 0.02], [0.05, 0.1], [0.11, 0.165], [0.17, 0.195], [0.202, 0.175], [0.206, 0.122], [0.186, 0.07], [0.148, 0.034], [0.08, 0.012]];
const HIND = [[0.012, 0.008], [0.09, 0.022], [0.146, 0.002], [0.162, -0.044], [0.144, -0.094], [0.098, -0.13], [0.05, -0.12], [0.022, -0.078]];
const round = (cx, cy, r) => Array.from({ length: 9 }, (_, i) => [cx + Math.cos(i * 0.7) * r, cy + Math.sin(i * 0.7) * r]);
const SPOT = round(0.142, 0.118, 0.034);
const PUPIL = round(0.142, 0.118, 0.015);
const INK = '#3b2a2f';

/** `under`: the colour of the wings when they are closed. `opens`: whether it suns itself with open wings. */
export const KINDS = [
  { wing: '#ffe44d', hind: '#f5d52b', spot: '#e8952c', pupil: null, under: '#dce883', opens: false, size: 1.35 },
  { wing: '#c6462c', hind: '#a93a2a', spot: '#f6e27a', pupil: '#3c62c4', under: '#5b4038', opens: true, size: 1.45 },
  { wing: '#ffffff', hind: '#eef0fa', spot: '#57505e', pupil: null, under: '#f1ecc4', opens: true, size: 1.15 },
];

/** A little bigger than the outline, so that it can be seen against anything. */
export const rim = (outline) => {
  const cx = outline.reduce((sum, [x]) => sum + x, 0) / outline.length;
  const cy = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length;
  return outline.map(([x, y]) => {
    const length = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / length) * 0.015, y + ((y - cy) / length) * 0.015];
  });
};

/** Where a point of a wing is when the wings are closed: it stands up from the back and sweeps behind. */
const closed = ([x, y]) => [y - x * 0.75, x * 0.95 + 0.012];

/** @param {{ add(outline: number[][], colour: string): any }} marks @param {typeof KINDS[number]} kind */
export function makeButterfly(marks, kind) {
  const wings = [];
  // The far wing first: the near one is drawn over it.
  for (const side of [-1, 1]) {
    for (const [outline, colour, back] of [[HIND, kind.hind, 1], [FORE, kind.wing, 0]]) {
      wings.push({ side, piece: marks.add(rim(outline), INK), lift: -0.003 + side * 0.008 - back * 0.001 });
      wings.push({ side, piece: marks.add(outline, colour), lift: side * 0.008 + 0.001 - back * 0.0005, colour, under: kind.under });
    }
    wings.push({ side, piece: marks.add(SPOT, kind.spot), lift: side * 0.008 + 0.004, colour: kind.spot, under: kind.opens ? kind.under : kind.spot });
    if (kind.pupil) wings.push({ side, piece: marks.add(PUPIL, kind.pupil), lift: side * 0.008 + 0.006, colour: kind.pupil, under: kind.under });
  }
  const body = marks.add([[-0.022, 0.05], [0, 0.092], [0.022, 0.05], [0.016, -0.07], [0, -0.11], [-0.016, -0.07]], INK);
  const feelers = [-1, 1].map((side) => ({
    above: [[0, 0.072], [side * 0.05, 0.158], [side * 0.072, 0.17], [side * 0.052, 0.18], [side * 0.008, 0.092]],
    beside: [[0.078, 0.012], [0.15, 0.07 + side * 0.02], [0.175, 0.086 + side * 0.02], [0.158, 0.092 + side * 0.02], [0.07, 0.022]],
  })).map((shape) => ({ ...shape, piece: marks.add(shape.above, INK) }));
  const legs = [0.045, -0.02].map((h) => {
    const beside = [[h - 0.008, -0.012], [h + 0.014, -0.062], [h + 0.028, -0.062], [h + 0.008, -0.012]];
    return { beside, piece: marks.add(beside, INK) };
  });
  return { wings, body, feelers, legs, shown: null };
}

/** Gives the wings the colour of the side that shows. */
function turnOver(colours, parts, under) {
  parts.shown = under;
  for (const wing of parts.wings) {
    if (!wing.colour) continue;
    const { r, g, b } = wing.piece.colour.set(under ? wing.under : wing.colour);
    wing.piece.local.forEach((_, i) => colours.set([r, g, b], (wing.piece.start + i) * 3));
  }
}

/**
 * Writes one butterfly. `shut` 0: seen from above, the wings raised by `angle`.
 * `shut` 1: seen from the side, the two wings closed above its back.
 * @param {{ array: Float32Array, colours: Float32Array }} into the sheet's positions and colours
 * @returns {boolean} whether the colours changed
 */
export function paintButterfly({ array, colours }, parts, { at, size, angle, shut, facing, tilt }) {
  const [ox, oy, oz] = at;
  const open = 1 - shut;
  const roll = tilt * open + 0.1 * facing * shut;
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  // Where a point of the drawing lands: turned with the body, then put in place.
  const world = (x, y, z) => [ox + (x * c - y * s) * size, oy + (x * s + y * c) * size, oz + z * size];
  /** A point that is at `[x, y]` seen from above and at `[h, v]` seen from the side. */
  const both = (x, y, h, v, z) => world(x * open + h * facing * shut, y * open + v * shut, z);
  for (const { side, piece, lift } of parts.wings) {
    write(array, piece, (x, y) => {
      const [h, v] = closed([x, y]);
      // The far wing shows a little above the near one.
      return both(x * Math.cos(angle) * side, y + x * Math.sin(angle) * 0.9, h - side * 0.006, v - side * 0.006, lift);
    });
  }
  write(array, parts.body, (x, y) => both(x, y, y, x * 0.8, 0.02));
  for (const feeler of parts.feelers) {
    feeler.piece.local.forEach(([x, y], i) => array.set(both(x, y, feeler.beside[i][0], feeler.beside[i][1], 0.022), (feeler.piece.start + i) * 3));
  }
  // Its legs are under it while it flies and sits.
  for (const leg of parts.legs) {
    leg.piece.local.forEach(([h, v], i) => array.set(both(0, -0.02, h, v, 0.018), (leg.piece.start + i) * 3));
  }
  const under = shut > 0.5;
  if (parts.shown === under) return false;
  turnOver(colours, parts, under);
  return true;
}
