/**
 * @file The space each guest, each treasure and Pip take on Pip's hill, so that
 * nobody is in front of or reaches into anybody (home-hill-layout.js). A box is
 * `[u0, u1, v0, v1, z0, z1]` about the foot: across the screen, up the screen as
 * the camera of the hill sees it, and from back to front.
 *
 * `reach` holds everything somebody does where it lives: its day, a tap, and its
 * home. `way` holds its way in as well, for the picture in which it moves in.
 * The numbers are measured on the meshes; `tests/render/stage/home-hill-room.test.js`
 * fails, and prints the new line, when a shape has grown out of its box.
 */

/** @typedef {import('./home-hill-layout.js').Box} Box */

/** @type {Record<string, { reach: Box, way: Box }>} */
export const ROOMS = {
  bumblebee: { reach: [-0.8, 0.92, -0.32, 1.05, -0.84, 1], way: [-0.8, 1.84, -0.32, 1.13, -0.84, 1.09] },
  kingfisher: { reach: [-0.72, 1.05, -0.5, 1.21, -0.76, 1.1], way: [-0.8, 1.99, -0.5, 1.3, -0.76, 1.44] },
  cricket: { reach: [-0.81, 0.8, -0.33, 0.83, -0.73, 0.92], way: [-0.81, 1.87, -0.37, 0.83, -0.73, 0.92] },
  waterVole: { reach: [-0.81, 1.11, -0.42, 0.85, -0.78, 0.92], way: [-0.81, 1.96, -0.42, 0.85, -0.78, 0.92] },
  sandMartin: { reach: [-1.05, 0.82, 0.01, 1.16, -0.73, 1.04], way: [-1.08, 1.94, 0.01, 1.25, -0.73, 1.37] },
  hamster: { reach: [-0.86, 0.55, -0.34, 0.85, -0.79, 0.76], way: [-0.86, 1.75, -0.34, 0.85, -0.79, 0.76] },
  wombat: { reach: [-1.05, 1.01, -0.37, 0.91, -0.93, 0.91], way: [-1.05, 1.52, -0.37, 0.91, -0.93, 0.91] },
  fennec: { reach: [-0.97, 1, -0.34, 0.75, -0.85, 0.87], way: [-0.97, 1.94, -0.34, 0.75, -0.85, 0.87] },
  kiwi: { reach: [-1.26, 1.06, -0.34, 0.78, -0.84, 1.01], way: [-1.26, 1.76, -0.34, 0.78, -0.84, 1.01] },
  aardvark: { reach: [-1.03, 1.21, -0.44, 0.86, -0.9, 1.09], way: [-1.03, 2.08, -0.44, 0.86, -0.9, 1.09] },
  beeEater: { reach: [-0.99, 1.44, -0.12, 1.02, -0.54, 0.85], way: [-0.99, 2.19, -0.12, 1.39, -0.54, 1.06] },
  meerkats: { reach: [-1.04, 0.94, -0.27, 0.58, -0.73, 0.72], way: [-1.04, 2.5, -0.3, 0.58, -0.73, 0.72] },
  vixen: { reach: [-1.09, 1.1, -0.43, 0.84, -0.79, 1.23], way: [-1.09, 2.21, -0.43, 0.84, -0.79, 1.23] },
  marmot: { reach: [-1.11, 0.92, -0.39, 0.92, -0.9, 0.9], way: [-1.11, 1.84, -0.43, 0.92, -0.9, 1.09] },
  prairieDog: { reach: [-1.06, 0.97, -0.32, 0.68, -0.81, 0.73], way: [-1.06, 1.66, -0.42, 0.68, -0.81, 0.93] },
  armadillo: { reach: [-1.06, 1.05, -0.42, 0.77, -0.9, 1.03], way: [-1.06, 1.94, -0.49, 0.77, -0.9, 1.14] },
  gopherTortoise: { reach: [-1.16, 1.08, -0.44, 0.77, -0.91, 1.03], way: [-1.16, 1.51, -0.46, 0.77, -0.91, 1.05] },
  platypus: { reach: [-1.12, 1.48, -0.54, 0.77, -0.91, 1.19], way: [-1.12, 1.54, -0.54, 0.77, -0.91, 1.19] },
  burrowingOwl: { reach: [-1.13, 1.05, -0.35, 0.76, -0.87, 0.93], way: [-1.13, 1.76, -0.35, 1.16, -0.87, 1.28] },
  puffin: { reach: [-1.21, 1.43, -0.55, 0.84, -0.86, 1.23], way: [-1.21, 1.56, -0.55, 0.86, -0.86, 1.3] },
};

/** Pip, at the size he has on the hill (`PIP_SIZE` in home-hill.js). @type {Box} */
export const PIP_ROOM = [-0.59, 0.56, -0.09, 1.52, -0.61, 0.59];

/** The treasures: what they cover at rest and at a tap. @type {Record<string, Box>} */
export const TREASURE_ROOMS = {
  shortest: [-0.52, 0.52, -0.23, 1.09, -0.5, 0.5],
  own: [-0.47, 0.68, -0.05, 1.37, -0.08, 0.08],
  reopen: [-0.57, 0.57, -0.28, 0.67, -0.62, 0.62],
  double: [-0.44, 0.49, -0.08, 1.09, -0.23, 0.23],
  look: [-0.34, 0.47, -0.1, 0.96, -0.32, 0.43],
  crowd: [-0.63, 0.63, -0.05, 0.98, -0.18, 0.18],
  straight: [-0.32, 0.32, -0.08, 1.21, -0.32, 0.32],
  onward: [-0.36, 0.32, -0.08, 1.01, -0.19, 0.19],
};

/** A guest that has no line here yet takes this, which is larger than any. @type {{ reach: Box, way: Box }} */
export const SPARE = { reach: [-1.25, 1.45, -0.55, 1.2, -0.95, 1.2], way: [-1.25, 2.5, -0.55, 1.4, -0.95, 1.4] };

/** @param {string} name a guest */
export const roomOf = (name) => ROOMS[name] ?? SPARE;
