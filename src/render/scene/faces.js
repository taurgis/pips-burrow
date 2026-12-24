/**
 * @file Small flat faces of the families, the mouse and the badger, for a name sign or a picture: each
 * is told apart by its outline alone (long ears, spikes, eyes on top, a bill), so that it reads in grey
 * too. A face is about 1 wide and 1 high, faces +z, and is built from flat shapes that lie just before
 * each other: together at most `FACE_DEEP` times its size deep. Glue them with `solidMesh(parts, name, false)`
 * (places/hill.js): they have no attribute for an ink line.
 */

import { flatShape } from './flat.js';

/** @typedef {import('../../contracts.js').Animal} Animal */

/** The dark line round every face, and round eyes and noses. */
const LINE = '#26353f';
/** How wide the dark line is, and how far each layer stands out, in the measure of a face. */
const EDGE = 0.045;
const STEP = 0.005;
/** The deepest face, as a share of its size. */
export const FACE_DEEP = 0.1;

/** An outline: an oval, turned by `tilt`. */
function oval(cx, cy, rx, ry, tilt, sides) {
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  return Array.from({ length: sides }, (_, i) => {
    const at = (i / sides) * Math.PI * 2;
    const [x, y] = [Math.cos(at) * rx, Math.sin(at) * ry];
    return /** @type {[number, number]} */ ([cx + x * cos - y * sin, cy + x * sin + y * cos]);
  });
}

/**
 * Draws one face. `shape` is a part with a dark line round it, `dot` one without; a later part lies on
 * the earlier ones.
 * @param {keyof typeof DRAW} animal a family, 'mouse' or 'badger'
 * @param {{ detail: (typeof import('../engine/geo.js').DETAIL)['high'], size: number, at: [number, number, number] }} how
 *   `size`: the width and height of a face; `at`: its middle, and the plane it lies on
 * @returns {any[]} geometries
 */
export function faceOf(animal, { detail, size, at: [x, y, z] }) {
  const parts = [];
  let layer = 0;
  const place = (points) => points.map(([px, py]) => /** @type {[number, number]} */ ([x + px * size, y + py * size]));
  const flat = (points, colour) => {
    layer += 1;
    parts.push(flatShape(place(points), z + layer * STEP * size, colour));
  };
  // fewer corners on a weaker device: a face is small on the screen
  const sides = 8 + detail.level * 2;
  /** An oval with its line. */
  const shape = (cx, cy, rx, ry, colour, tilt = 0) => {
    flat(oval(cx, cy, rx + EDGE, ry + EDGE, tilt, sides + 2), LINE);
    flat(oval(cx, cy, rx, ry, tilt, sides + 2), colour);
  };
  const dot = (cx, cy, rx, ry, colour, tilt = 0) => flat(oval(cx, cy, rx, ry, tilt, sides - 2), colour);
  const eyes = (dx, cy, r) => [-dx, dx].forEach((ex) => dot(ex, cy, r, r * 1.15, LINE));

  DRAW[animal]({ shape, dot, eyes, flat });
  return parts;
}

const DRAW = /** @satisfies {Partial<Record<Animal, (pen: any) => void>>} */ ({
  // two long ears
  rabbit({ shape, dot, eyes }) {
    for (const side of [-1, 1]) {
      shape(side * 0.14, 0.2, 0.085, 0.27, '#f6f1e8', -side * 0.14);
      dot(side * 0.14, 0.21, 0.035, 0.19, '#ffa7b5', -side * 0.14);
    }
    shape(0, -0.17, 0.3, 0.27, '#f6f1e8');
    eyes(0.12, -0.11, 0.045);
    dot(0, -0.22, 0.05, 0.035, '#ff6f91');
  },
  // no ears at all, tiny eyes, a pointed pink snout and two broad digging paws
  mole({ shape, dot, eyes, flat }) {
    shape(0, 0.07, 0.34, 0.35, '#5a62b8');
    eyes(0.13, 0.19, 0.03);
    shape(0, -0.02, 0.085, 0.13, '#ffa7b5');
    dot(0, -0.1, 0.075, 0.055, '#ff6f91');
    for (const side of [-1, 1]) {
      shape(side * 0.29, -0.27, 0.16, 0.12, '#ffa7b5', -side * 0.35);
      for (const k of [-1, 0, 1]) {
        const x = side * (0.3 + k * 0.085);
        flat([[x - 0.035, -0.36], [x + 0.035, -0.36], [x + side * 0.015, -0.47]], LINE);
      }
    }
  },
  // a crown of spikes
  hedgehog({ shape, dot, eyes, flat }) {
    const crown = (grow) => {
      /** @type {[number, number][]} */
      const points = [];
      for (let i = 0; i <= 14; i += 1) {
        const at = -0.3 + (i / 14) * (Math.PI + 0.6);
        const reach = i % 2 ? 0.48 + grow : 0.33 + grow;
        points.push([Math.cos(at) * reach, -0.04 + Math.sin(at) * reach]);
      }
      points.push([-0.28 - grow, -0.24 - grow], [0.28 + grow, -0.24 - grow]);
      return points;
    };
    flat(crown(EDGE), LINE);
    flat(crown(0), '#8a4f28');
    shape(0, -0.14, 0.24, 0.23, '#ffe6c4');
    eyes(0.1, -0.09, 0.04);
    dot(0, -0.21, 0.065, 0.05, LINE);
  },
  // eyes on top of a wide head, and a wide mouth
  toad({ shape, dot }) {
    for (const side of [-1, 1]) shape(side * 0.22, 0.17, 0.14, 0.14, '#86a63a');
    shape(0, -0.1, 0.43, 0.26, '#86a63a');
    for (const side of [-1, 1]) {
      dot(side * 0.22, 0.19, 0.085, 0.085, '#ffb72b');
      dot(side * 0.22, 0.19, 0.055, 0.03, LINE);
    }
    dot(0, -0.13, 0.27, 0.025, LINE);
  },
  // a flat round head, very small ears, whiskers
  otter({ shape, dot, eyes }) {
    for (const side of [-1, 1]) shape(side * 0.32, 0.2, 0.08, 0.08, '#8a5a38');
    shape(0, 0.01, 0.4, 0.32, '#8a5a38');
    shape(0, -0.14, 0.24, 0.15, '#f3ddba');
    eyes(0.16, 0.08, 0.042);
    dot(0, -0.08, 0.08, 0.055, LINE);
    for (const side of [-1, 1]) {
      for (const [dy, tilt] of [[-0.13, 0.05], [-0.2, -0.22]]) dot(side * 0.28, dy, 0.13, 0.012, LINE, side * tilt);
    }
  },
  // seen from the side: a red bill with a knob on a dark green head
  shelduck({ shape, dot, flat }) {
    shape(-0.09, -0.27, 0.27, 0.16, '#fbf8f0');
    shape(-0.09, 0.05, 0.25, 0.27, '#1f6b50');
    flat([[0.08, 0.16], [0.27, 0.05], [0.5, 0.01], [0.49, -0.08], [0.11, -0.08]], LINE);
    flat([[0.11, 0.11], [0.27, 0.01], [0.46, -0.02], [0.455, -0.05], [0.13, -0.05]], '#ef4a55');
    shape(0.14, 0.14, 0.055, 0.075, '#ef4a55');
    dot(-0.04, 0.11, 0.05, 0.055, '#ffffff');
    dot(-0.03, 0.11, 0.028, 0.033, LINE);
  },
  // two very big pointed ears
  bat({ shape, dot, eyes, flat }) {
    for (const side of [-1, 1]) {
      const ear = (tip, inner, base) => [[side * inner, -0.02], [side * base, -0.16], [side * tip, 0.46]];
      flat(ear(0.49, 0.02, 0.43), LINE);
      flat(ear(0.44, 0.07, 0.37), '#6e5a7e');
    }
    shape(0, -0.13, 0.26, 0.24, '#8d759c');
    eyes(0.1, -0.09, 0.04);
    dot(0, -0.19, 0.045, 0.03, LINE);
    for (const side of [-1, 1]) flat([[side * 0.03, -0.25], [side * 0.09, -0.25], [side * 0.06, -0.32]], '#ffffff');
  },
  // two big round ears and a pointed nose
  mouse({ shape, dot, eyes, flat }) {
    for (const side of [-1, 1]) {
      shape(side * 0.27, 0.17, 0.18, 0.19, '#d99548');
      dot(side * 0.27, 0.17, 0.11, 0.12, '#ff93a8');
    }
    flat([[-0.28, 0], [-0.19, 0.17], [0.19, 0.17], [0.28, 0], [0, -0.45]], LINE);
    flat([[-0.23, 0], [-0.16, 0.13], [0.16, 0.13], [0.23, 0], [0, -0.39]], '#d99548');
    eyes(0.1, -0.02, 0.038);
    dot(0, -0.34, 0.05, 0.04, '#ff93a8');
  },
  // a white head with two black stripes over the eyes
  badger({ shape, dot }) {
    for (const side of [-1, 1]) shape(side * 0.3, 0.25, 0.1, 0.1, '#2e303b');
    shape(0, -0.04, 0.36, 0.36, '#f8f5ee');
    for (const side of [-1, 1]) {
      dot(side * 0.17, 0.02, 0.09, 0.27, '#2e303b', side * 0.25);
      dot(side * 0.15, -0.02, 0.028, 0.032, '#ffffff');
    }
    dot(0, -0.3, 0.08, 0.06, LINE);
  },
});
