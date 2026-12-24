/**
 * @file The drawings of these screens, as SVG nodes: a little hill with a hole
 * for a part on the map, a lantern that burns in it once the part is finished,
 * what grows in each place, and the signs on the buttons for the map and Pip's
 * hill. A child who cannot read yet finds the way by these.
 */

import { INK } from '../../shared/colors.js';

const SVG = 'http://www.w3.org/2000/svg';

/** @param {string} tag @param {Record<string, string|number>} attributes */
function node(tag, attributes) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

/** @param {string} viewBox @param {string} classes @param {Element[]} children */
function picture(viewBox, classes, children) {
  const svg = node('svg', { viewBox, class: classes, 'aria-hidden': 'true', focusable: 'false' });
  svg.append(...children);
  return svg;
}

/** A shape with the ink line of the series. */
const shape = (d, fill, extra = {}) => node('path', { d, fill, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round', ...extra });
/** A stroke without a fill. */
const line = (d, stroke, width = 2) => node('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const circle = (cx, cy, r, fill, extra = {}) => node('circle', { cx, cy, r, fill, ...extra });

/** A lantern with its light, 14 wide and 20 high, hanging from `x`, `y`. */
const lantern = (x, y) => [
  circle(x, y + 11, 11, '#ffd257', { opacity: 0.45 }),
  line(`M${x - 3} ${y + 4}c0-5 6-5 6 0`, INK, 2),
  shape(`M${x - 6} ${y + 5}h12l-1.5 12h-9z`, '#ffe27a'),
  line(`M${x - 5} ${y + 18}h10`, INK, 3),
];

/** The lantern on a solved level. */
export const lanternSign = () => picture('0 0 24 24', 'home-lantern', lantern(12, 1));

/** A winding way over the grass, with a place to go: the button for the map. */
export const mapSign = () => picture('0 0 48 48', 'home-sign', [
  line('M14 44c0-10 22-8 22-18S14 20 14 11', INK, 9),
  line('M14 44c0-10 22-8 22-18S14 20 14 11', '#f4dcae', 4),
  circle(14, 9, 6, '#ff6f61', { stroke: INK, 'stroke-width': 2.5 }),
]);

/** A hill with three holes and somebody looking out: the button for Pip's hill. */
export const hillSign = () => picture('0 0 48 48', 'home-sign', [
  shape('M2 44C2 24 12 8 24 8s22 16 22 36z', '#8a5a3b'),
  shape('M9 17c4-6 9-9 15-9s11 3 15 9c-5 2-10-1-15 1s-10 0-15-1z', '#7cbf4f'),
  shape('M9 40c0-9 12-9 12 0z', '#4a2f22'),
  shape('M28 40c0-9 12-9 12 0z', '#4a2f22'),
  shape('M18 30c0-9 12-9 12 0z', '#4a2f22'),
  circle(22, 27, 1.4, '#fffbf1'), circle(26, 27, 1.4, '#fffbf1'),
]);

/**
 * A little hill with a hole, for a part on the map. When the part is finished a
 * lantern burns in it. @param {boolean} lit
 */
export function holeStop(lit) {
  const inside = node('g', { class: 'home-lit' });
  if (lit) inside.append(...lantern(24, 22));
  return picture('0 0 48 48', 'home-hole', [
    shape('M2 45C3 24 12 8 24 8s21 16 22 37z', '#a9713f'),
    shape('M9 18c4-6 9-10 15-10s11 4 15 10c-5 3-10-1-15 1s-10 1-15-1z', '#7cbf4f'),
    shape('M12 45V32c0-16 24-16 24 0v13z', '#4a2f22'),
    inside,
  ]);
}

/** The child's own hill: a little hill with a flag that they planted. */
export function mineSign() {
  return picture('0 0 48 48', 'home-mine-sign', [
    line('M24 20V5', INK, 3),
    shape('M25 5h15l-5 5.5 5 5.5H25z', '#ffd257'),
    shape('M3 45c0-16 9-27 21-27s21 11 21 27z', '#7cbf4f'),
    shape('M17 45v-7c0-10 14-10 14 0v7z', '#4a2f22'),
  ]);
}

/** What grows or stands in each place, 48 by 48. */
const PLACES = {
  meadow: () => [
    line('M24 45V24M24 38c-6 0-10-4-11-8', '#3f7f35', 3),
    ...[0, 60, 120, 180, 240, 300].map((turn) => node('ellipse', {
      cx: 24, cy: 9, rx: 5, ry: 8, fill: '#fffbf1', stroke: INK, 'stroke-width': 2, transform: `rotate(${turn} 24 17)`,
    })),
    circle(24, 17, 5.5, '#ffc53d', { stroke: INK, 'stroke-width': 2 }),
  ],
  patch: () => [
    shape('M16 17c4-4 12-4 16 0 1 9-5 22-8 28-3-6-9-19-8-28z', '#ff9d2e'),
    line('M19 24h5M23 32h4', INK, 2),
    shape('M24 15c-2-8-9-10-12-9 2 6 6 9 12 9zM24 15c0-8 5-12 9-13 1 7-3 12-9 13z', '#5f9e52'),
  ],
  roots: () => [
    shape('M17 3h14l1 20c2 5 8 8 13 10l-2 4c-6-2-10-3-13-1l-1 11h-6l-1-10c-4-2-8 0-13 3l-3-4c6-3 9-6 11-11z', '#8d6346'),
    line('M22 10v8M27 16v9', INK, 2),
  ],
  stream: () => [
    shape('M9 20c7-9 18-9 24 0 3-3 7-5 11-5-2 3-2 7 0 10-4 0-8-2-11-5-6 9-17 9-24 0z', '#ffb15c'),
    circle(16, 18, 2, INK),
    line('M4 34c6-4 9 4 15 0s9 4 15 0 8 3 10 1', '#2a9be6', 4),
    line('M10 43c5-3 8 3 13 0s8 3 13 0', '#2a9be6', 3),
  ],
  autumn: () => [
    shape('M24 4c14 8 17 24 0 36C7 28 10 12 24 4z', '#e8772f'),
    line('M24 14v31M24 22l-7-5M24 30l8-6', INK, 2.5),
  ],
  evening: () => [
    shape('M30 6C18 8 11 17 13 28s14 17 26 12c-13-1-20-8-20-18 0-7 4-13 11-16z', '#ffe27a'),
    ...[[37, 12], [40, 27], [8, 10]].map(([x, y]) => shape(`M${x} ${y - 5}l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6z`, '#fffbf1', { 'stroke-width': 1.5 })),
  ],
  feast: () => [
    line('M3 10c12 12 30 12 42 0', INK, 2.5),
    shape('M7 13l8 4-7 9z', '#ff4f62'),
    shape('M20 19h8l-4 11z', '#ffc62e'),
    shape('M33 17l8-4-1 13z', '#2a9be6'),
    ...lantern(24, 27),
  ],
};

/** @param {import('../../contracts.js').PlaceName} place @param {string} [extra] class names */
export const placeSign = (place, extra = '') => picture('0 0 48 48', `home-grows ${extra}`.trim(), PLACES[place]());

/**
 * A piece of one row of the way, from a point of the row to a later one. It
 * stretches with its row, which cuts off what goes past its edges.
 * @param {number[]} across where the whole row is, 0 to 100 from the left, at even
 *   steps upward: one step below the bottom edge to one above the top, so that rows meet
 * @param {{from?: number, to?: number, lit?: boolean}} [piece] the points it runs
 *   between, both included
 */
export function way(across, { from = 0, to = across.length - 1, lit = false } = {}) {
  const step = 100 / (across.length - 3);
  const point = (k) => `${across[k].toFixed(1)} ${(100 - (k - 1) * step).toFixed(1)}`;
  const d = Array.from({ length: to - from + 1 }, (_, i) => `${i ? 'L' : 'M'}${point(from + i)}`).join(' ');
  const stretch = { d, fill: 'none', 'vector-effect': 'non-scaling-stroke', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const svg = picture('0 0 100 100', lit ? 'home-path is-lit' : 'home-path', [
    node('path', { ...stretch, class: 'home-path-edge' }),
    node('path', { ...stretch, class: 'home-path-sand' }),
    node('path', { ...stretch, class: 'home-path-middle' }),
  ]);
  svg.setAttribute('preserveAspectRatio', 'none');
  return svg;
}
