/**
 * @file The eight treasures as drawings for the card after a level, as SVG nodes. Each has a shape
 * of its own, so that they are told apart without colour. On Pip's hill they stand in 3D
 * (render/stage/home-hill.js).
 */

import { INK } from '../../shared/colors.js';

const SVG = 'http://www.w3.org/2000/svg';

/** @param {string} tag @param {Record<string, string|number>} attributes */
function node(tag, attributes) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

const line = { stroke: INK, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
/** A shape with the ink line of the series. */
const shape = (d, fill, extra = {}) => node('path', { d, fill, ...line, ...extra });
const stroke = (d, colour = INK, width = 2.4) => node('path', { d, fill: 'none', ...line, stroke: colour, 'stroke-width': width });

const DRAWINGS = {
  // A swing on two ropes in a frame.
  shortest: () => [
    stroke('M8 56 18 8h28l10 48', '#8a6248', 4),
    stroke('M25 9v30M39 9v30'),
    shape('M21 39h22v7H21z', '#ff6f61'),
  ],
  // A kite with a tail of bows.
  own: () => [
    shape('M36 6l18 18-18 20-12-22z', '#8fd0c2'),
    stroke('M36 6v38M24 22l30 2', INK, 1.8),
    stroke('M36 44c-4 6 2 8-6 12s-12-2-18 4'),
    shape('M28 52l8-2-2 8z', '#ffc53d', { 'stroke-width': 1.8 }),
  ],
  // A little bridge over water.
  reopen: () => [
    stroke('M6 54c8-4 12 4 20 0s12 4 20 0 8 2 12 0', '#2a9be6', 3),
    shape('M6 44c10-20 42-20 52 0h-10c-8-10-24-10-32 0z', '#c98d54'),
    stroke('M14 32v-10M32 26V16M50 32v-10M14 22c12-8 24-8 36 0', '#8a6248', 3),
  ],
  // A wind chime: a disc with three tubes of different lengths.
  double: () => [
    stroke('M32 4v10'),
    shape('M14 14h36v6H14z', '#c98d54'),
    shape('M18 24h6v22h-6z', '#cdefff'), shape('M29 24h6v32h-6z', '#cdefff'), shape('M40 24h6v16h-6z', '#cdefff'),
  ],
  // A telescope on three legs.
  look: () => [
    stroke('M30 34 18 58M30 34l2 24M30 34l14 24'),
    shape('M10 38 46 12l8 11-36 24z', '#425e66'),
    shape('M44 10l8-4 9 13-7 6z', '#ffc53d'),
  ],
  // Bunting: a string of pennants of three colours.
  crowd: () => [
    stroke('M4 14c16 16 40 16 56 0'),
    shape('M11 21l12 5-10 14z', '#ff6f61'), shape('M26 27h13l-7 18z', '#ffc53d'), shape('M43 26l12-6-2 18z', '#8fd0c2'),
  ],
  // A weathercock on a roof.
  straight: () => [
    stroke('M32 56V28M16 40h32M16 40l6-4M16 40l6 4M48 40l-6-4M48 40l-6 4'),
    shape('M20 26c0-6 6-8 12-6l4-12c5 0 8 3 8 7l5 2-5 3c0 9-8 12-14 10l-12 6z', '#ff8b3d'),
  ],
  // A lantern with a flame inside and a ring to carry it.
  onward: () => [
    stroke('M25 13c0-10 14-10 14 0'),
    shape('M19 14h26l-3 8H22z', '#425e66'),
    shape('M21 22h22l3 26H18z', '#ffe9a3'),
    shape('M32 29c7 8 6 14 0 14s-7-6 0-14z', '#ff8b3d', { 'stroke-width': 1.8 }),
    shape('M15 48h34v8H15z', '#425e66'),
  ],
};

/** @param {string} feat a name of core/feats.js @returns {Element} */
export function treasureArt(feat) {
  const svg = node('svg', { viewBox: '0 0 64 64', class: `treasure-art treasure-art--${feat}`, 'aria-hidden': 'true', focusable: 'false' });
  svg.append(...(DRAWINGS[feat] ?? DRAWINGS.straight)());
  return svg;
}
