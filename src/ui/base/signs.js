/**
 * @file Drawing with SVG nodes, and the two signs that more than one screen
 * shows: Pip's hill and the child's own. A child who cannot read yet knows
 * them again on the start screen, the map and the last card of the journey.
 */

import { INK } from '../../shared/colors.js';

const SVG = 'http://www.w3.org/2000/svg';

/** @param {string} tag @param {Record<string, string|number>} attributes */
export function node(tag, attributes) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

/** @param {string} viewBox @param {string} classes @param {Element[]} children */
export function picture(viewBox, classes, children) {
  const svg = node('svg', { viewBox, class: classes, 'aria-hidden': 'true', focusable: 'false' });
  svg.append(...children);
  return svg;
}

/** A shape with the ink line of the series. */
export const shape = (d, fill, extra = {}) => node('path', { d, fill, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round', ...extra });
/** A stroke without a fill. */
export const line = (d, stroke, width = 2) => node('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
export const circle = (cx, cy, r, fill, extra = {}) => node('circle', { cx, cy, r, fill, ...extra });

/** A hill with three holes and somebody looking out: the button for Pip's hill. */
export const hillSign = () => picture('0 0 48 48', 'home-sign', [
  shape('M2 44C2 24 12 8 24 8s22 16 22 36z', '#8a5a3b'),
  shape('M9 17c4-6 9-9 15-9s11 3 15 9c-5 2-10-1-15 1s-10 0-15-1z', '#7cbf4f'),
  shape('M9 40c0-9 12-9 12 0z', '#4a2f22'),
  shape('M28 40c0-9 12-9 12 0z', '#4a2f22'),
  shape('M18 30c0-9 12-9 12 0z', '#4a2f22'),
  circle(22, 27, 1.4, '#fffbf1'), circle(26, 27, 1.4, '#fffbf1'),
]);

/** The child's own hill: a little hill with a flag that they planted. */
export function mineSign() {
  return picture('0 0 48 48', 'home-mine-sign', [
    line('M24 20V5', INK, 3),
    shape('M25 5h15l-5 5.5 5 5.5H25z', '#ffd257'),
    shape('M3 45c0-16 9-27 21-27s21 11 21 27z', '#7cbf4f'),
    shape('M17 45v-7c0-10 14-10 14 0v7z', '#4a2f22'),
  ]);
}
