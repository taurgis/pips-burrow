/**
 * @file Pip's face on the help button: the same fox as on the icon
 * (tools/brand/art.mjs), and in every Pip game. A test compares the two.
 */

import { INK } from '../../shared/colors.js';

const SVG = 'http://www.w3.org/2000/svg';
const line = (width) => ({ stroke: INK, 'stroke-width': width });

/** Head and scarf, in a field of 120 by 120. */
export const FACE = /** @type {[string, Record<string, string|number>][]} */ ([
  ['path', { d: 'M28 42 25 12l24 17m43 13L95 12 71 29', fill: '#e87b3c', ...line(4), 'stroke-linejoin': 'round' }],
  ['path', { d: 'm30 25 3 14 10-8zm60 0-3 14-10-8z', fill: INK }],
  ['path', { d: 'M27 47c0-19 15-29 33-29s33 10 33 29v15c0 20-15 31-33 31S27 82 27 62z', fill: '#f29a4a', ...line(4) }],
  ['path', { d: 'M30 60c8-2 15-8 19-17 4 8 9 12 14 12s10-4 14-12c4 9 11 15 17 17 0 18-11 29-29 29S30 78 30 60z', fill: '#fff3d6' }],
  ['circle', { cx: 45, cy: 52, r: 4.5, fill: INK }],
  ['circle', { cx: 75, cy: 52, r: 4.5, fill: INK }],
  ['circle', { cx: 46.5, cy: 50.5, r: 1.4, fill: '#fff' }],
  ['circle', { cx: 76.5, cy: 50.5, r: 1.4, fill: '#fff' }],
  ['path', { d: 'm54 68 6-4 6 4-6 5z', fill: INK }],
  ['path', { d: 'M60 73v4m0 0c-4 5-9 4-11 1m11-1c4 5 9 4 11 1', fill: 'none', ...line(3), 'stroke-linecap': 'round' }],
  ['path', { d: 'M72 95 97 97 90 103 96 110 77 109z', fill: '#19b8d0', ...line(4), 'stroke-linejoin': 'round' }],
  ['path', { d: 'M39 91c12 7 30 7 42 0l4 10c-15 9-35 9-50 0z', fill: '#19b8d0', ...line(4), 'stroke-linejoin': 'round' }],
]);

export function pipFace() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '21 8 78 107');
  svg.setAttribute('class', 'play-face');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.append(...FACE.map(([tag, attributes]) => {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    return node;
  }));
  return svg;
}
