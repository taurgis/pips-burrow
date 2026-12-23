/**
 * @file One dragonfly of the stream: its drawing and how it gets from reed to
 * reed. It darts, stops dead and hovers, then darts on; its fore and hind wings
 * beat against each other; at rest it holds all four wings flat (sources in
 * docs/progress/G3.md). stream-living.js decides when one moves.
 */

import { write } from './shapes.js';

/** @typedef {[number, number, number]} At */

export const INK = '#21343b';

export const oval = (cx, cy, rx, ry, n = 10) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});
/** A little bigger than the outline, so that it can be seen against anything. */
export const rim = (outline, by = 0.012) => {
  const cx = outline.reduce((sum, [x]) => sum + x, 0) / outline.length;
  const cy = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length;
  return outline.map(([x, y]) => {
    const length = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / length) * by, y + ((y - cy) / length) * by];
  });
};

/* ------------------------------------------------------------------ the drawing */

const BODY = [[-0.19, -0.008], [-0.03, -0.017], [0.02, -0.03], [0.06, -0.022], [0.06, 0.022], [0.02, 0.03], [-0.03, 0.017], [-0.19, 0.008]];
/** A wing to the right of the body (+y), from the shoulder outward. */
const WING = [[0, 0], [0.028, 0.07], [0.034, 0.16], [0.016, 0.205], [-0.016, 0.2], [-0.034, 0.13], [-0.022, 0.04]];
export const KINDS = [
  { body: '#1f8fd0', band: '#12345c', eye: '#58e0c0' },
  { body: '#d5402c', band: '#6c1a12', eye: '#ffb04a' },
];

export function makeDragonfly(marks, kind) {
  const wings = [];
  for (const [root, angle] of [[0.035, 0.18], [-0.012, -0.18]]) {
    for (const side of [-1, 1]) {
      wings.push({
        root, side, angle, fore: root > 0,
        edge: marks.add(rim(WING, 0.009), INK), fill: marks.add(WING, '#dff4ff'), dot: marks.add(oval(0.01, 0.175, 0.011, 0.016, 6), kind.band),
      });
    }
  }
  const body = [marks.add(rim(BODY, 0.008), INK), marks.add(BODY, kind.body)];
  const bands = [-0.16, -0.11, -0.06].map((x) => marks.add([[x, -0.014], [x + 0.016, -0.015], [x + 0.016, 0.015], [x, 0.014]], kind.band));
  const eyes = [-1, 1].map((side) => [marks.add(oval(0.074, side * 0.024, 0.031, 0.029, 8), INK), marks.add(oval(0.076, side * 0.024, 0.025, 0.023, 8), kind.eye)]).flat();
  return { wings, parts: [...body, ...bands, ...eyes] };
}

/** Writes one dragonfly: seen from above, turned by `heading`. `beat` is the phase of its wings, or null at rest. */
export function paintDragonfly(array, fly, [ox, oy, oz], heading, beat) {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const size = 1.2;
  const world = (x, y, lift) => [ox + (x * c - y * s) * size, oy + (x * s + y * c) * size, oz + lift];
  fly.wings.forEach((wing, i) => {
    // Fore and hind wings beat against each other.
    const wave = beat === null ? 0 : Math.sin(beat + (wing.fore ? 0 : Math.PI));
    const reach = beat === null ? 1 : 0.72 + 0.28 * Math.abs(wave);
    const sweep = wing.angle + wave * 0.3;
    const [wc, ws] = [Math.cos(sweep), Math.sin(sweep)];
    const lay = (lift) => (x, y) => {
      const along = x * wc + y * reach * ws;
      const out = y * reach * wc - x * ws;
      return world(wing.root + along, wing.side * out, lift + i * 0.0005);
    };
    write(array, wing.edge, lay(-0.006));
    write(array, wing.fill, lay(-0.004));
    write(array, wing.dot, lay(-0.002));
  });
  fly.parts.forEach((piece, i) => write(array, piece, (x, y) => world(x, y, 0.002 + i * 0.0004)));
}

/* ------------------------------------------------------------------ the flight */

/** A share `k` of the way from one angle to another, the short way round. */
const turned = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.max(0, Math.min(1, k));

/** Where a flight is at `t`: a few darts with a stop in the air after each. It turns as a dart begins. */
export function flightAt({ points, t, dart, hover, from, rest }) {
  const step = dart + hover;
  const n = Math.min(points.length - 2, Math.floor(t / step));
  const inStep = t - n * step;
  const k = Math.min(1, inStep / dart);
  const ease = k * k * (3 - 2 * k);
  const [a, b] = [points[n], points[n + 1]];
  const still = k >= 1 && n < points.length - 2;
  const along = (i) => Math.atan2(points[i + 1][1] - points[i][1], points[i + 1][0] - points[i][0]);
  let heading = turned(n ? along(n - 1) : from, along(n), k * 1.6);
  // The last dart ends in the way it will sit.
  if (n === points.length - 2) heading = turned(heading, rest, (k - 0.6) / 0.4);
  return {
    at: /** @type {At} */ ([
      a[0] + (b[0] - a[0]) * ease + (still ? Math.sin(t * 27) * 0.008 : 0),
      a[1] + (b[1] - a[1]) * ease + (still ? Math.sin(t * 19) * 0.008 : 0),
      a[2] + (b[2] - a[2]) * ease,
    ]),
    heading,
    done: t >= (points.length - 1) * step - hover,
  };
}

/** A dragonfly at rest sits level, its head a little up, looking the way it came. */
export const restHeading = (facing) => (facing > 0 ? 0.16 : Math.PI - 0.16);
