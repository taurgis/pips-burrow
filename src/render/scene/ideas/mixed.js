/**
 * @file The sleepover on the board (docs/design.md section 4): a pillow behind
 * every place, the board above the hill that shows the goal turned round, and two
 * of one family who look at each other and shrug.
 *
 * The board shows it without a word: on the left two of the same in one tunnel,
 * faded and crossed out, on the right everybody different, under a heart. After
 * 45 levels of putting families together a child has to see that first.
 */

import { BoxGeometry, Color, Group } from 'three';
import { crewOf, familyOf } from '../../../shared/hill.js';
import { pillowsOf } from '../../../shared/layout.js';
import { DETAIL, paint } from '../../engine/geo.js';
import { solidMesh } from '../../places/hill.js';
import { plate, roundRect } from '../../places/shapes.js';
import { faceOf, FACE_DEEP } from '../faces.js';
import { PICTURE } from '../goal-board.js';
import { FACE_S } from '../react.js';
import { flat } from './flat.js';

/** @typedef {import('../../../contracts.js').State} State */
/** @typedef {import('../../../contracts.js').Level} Level */
/** @typedef {import('../../../contracts.js').Layout} Layout */

/** A pillow: its rim, its middle and the dots on it, light so that a dark coat shows on it; the slot on the board where all are different, and where not. */
const PILLOW_RIM = '#7482bd';
const PILLOW_FILL = '#e6e9ff';
const SLOT_RIM = '#3b2416';
const SLOT = '#8a5a3a';
/** Where not: a pale wall, grey faces dark enough to be seen on it, and a red cross over both. */
const FADED = '#d8d1c8';
const FADE_TO = '#8d857e';
const NOT = '#b3232f';
const HEART = '#e2527a';
const WHITE = '#fffaf0';
/** How far a face on the board stands out of its pillow, and where each layer of the picture begins. */
const LAYER = 0.003;
/** Seconds after the level comes in until the first two shrug, and between two shrugs. */
const FIRST_S = 1.6;
const NEXT_S = FACE_S + 0.3;

/** A pillow with its four corners out and its sides pinched in, as points. */
function cushion(cx, cy, halfW, halfH, sag, detail) {
  const steps = 2 + detail.level * 3;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  /** @type {[number, number][]} */
  const points = [];
  corners.forEach(([x0, y0], i) => {
    const [x1, y1] = corners[(i + 1) % 4];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const pinch = sag * Math.sin(Math.PI * t);
      points.push([cx + (x0 + (x1 - x0) * t) * (halfW - (x0 === x1 ? pinch : 0)),
        cy + (y0 + (y1 - y0) * t) * (halfH - (y0 === y1 ? pinch : 0))]);
    }
  });
  return points;
}

/** A darker rim, a light middle and a dot in each corner, from `z0` to `z1`: a pattern that is a shape. */
function pillow(cx, cy, halfW, halfH, z0, z1, detail) {
  const middle = (z0 + z1) / 2;
  const top = z1 - (z1 - middle) * 0.2;
  const r = halfH * 0.16;
  const dots = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const [x, y] = [cx + u * halfW * 0.55, cy + v * halfH * 0.42];
    return flat(plate([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], { z0: top, z1, detail }, PILLOW_RIM));
  });
  return [
    plate(cushion(cx, cy, halfW, halfH, halfH * 0.18, detail), { z0, z1: middle, detail }, PILLOW_RIM),
    plate(cushion(cx, cy, halfW * 0.82, halfH * 0.76, halfH * 0.12, detail), { z0: middle, z1: top, detail }, PILLOW_FILL),
    ...dots,
  ];
}

/** Each family that lives in this level, once, in the order of the hill. */
const familiesOf = (/** @type {Level} */ level) => [...new Set(crewOf(level).map(({ animal }) => familyOf(animal)).filter(Boolean))];

/** A face, squashed to lie on the picture within `deep`. */
function face(animal, size, x, y, z, deep, detail) {
  return faceOf(animal, { detail, size, at: [x, y, z] }).map((shape) => {
    const k = Math.min(1, deep / (FACE_DEEP * size));
    return shape.translate(0, 0, -z).scale(1, 1, k).translate(0, 0, z);
  });
}

/** A faded face: grey, so that it is seen as what does not count. */
function fade(shapes) {
  const grey = new Color(FADE_TO);
  const colour = new Color();
  for (const shape of shapes) {
    const at = shape.attributes.color;
    for (let i = 0; i < at.count; i += 1) {
      colour.fromBufferAttribute(at, i);
      const l = colour.r * 0.3 + colour.g * 0.6 + colour.b * 0.1;
      colour.setRGB(l, l, l).lerp(grey, 0.12);
      at.setXYZ(i, colour.r, colour.g, colour.b);
    }
  }
  return shapes;
}

/** A slot as in the hill: dark at the rim, the wall of a tunnel inside. */
const slot = (cx, w, h, wall, detail) => [
  plate(roundRect(cx - w / 2, -h / 2, cx + w / 2, h / 2, 0.13, detail), { z0: 0, z1: LAYER, detail }, SLOT_RIM),
  plate(roundRect(cx - w / 2 + 0.03, -h / 2 + 0.03, cx + w / 2 - 0.03, h / 2 - 0.03, 0.1, detail), { z0: LAYER, z1: 2 * LAYER, detail }, wall),
];

/** Faces side by side, each on a pillow of its own. */
function row(animals, cx, width, faded, detail) {
  const each = width / animals.length;
  const size = Math.min(0.42, each * 0.92);
  return animals.flatMap((animal, i) => {
    const x = cx - width / 2 + each * (i + 0.5);
    // Faded ones lie flatter, so that the cross goes over them.
    const faces = face(animal, size, x, 0.04, 3 * LAYER, (faded ? 1 : 2) * LAYER, detail);
    const soft = pillow(x, -PICTURE.height / 2 + 0.14, each * 0.46, 0.09, 2 * LAYER, 3 * LAYER, detail);
    return faded ? fade([...soft, ...faces]) : [...soft, ...faces];
  });
}

/** A big red cross with a white edge over the whole slot: not this. */
function cross(cx, w, h, z) {
  const long = Math.hypot(w, h) * 0.78;
  const lean = Math.atan2(h, w);
  const bar = (turn, length, thick, at, colour) => {
    const geometry = new BoxGeometry(length, thick, LAYER / 2).rotateZ(turn).translate(cx, 0, at + LAYER / 4);
    geometry.deleteAttribute('uv');
    return paint(geometry, colour);
  };
  // Both white edges lie under both bars, so that the middle of the cross is whole.
  return [-lean, lean].flatMap((turn) => [
    bar(turn, long + 0.03, 0.074, z, WHITE),
    bar(turn, long, 0.042, z + LAYER / 2, NOT),
  ]);
}

/** A heart: this is how it has to be. */
function heart(cx, cy, r, z, detail) {
  /** @type {[number, number][]} */
  const points = [];
  const steps = 10 + detail.level * 6;
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    points.push([cx + r * (Math.sin(t) ** 3), cy + (r / 16) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
  }
  return [
    // On white: in grey a red heart alone is lost on the dark slot.
    plate(roundRect(cx - r * 1.35, cy - r * 1.35, cx + r * 1.35, cy + r * 1.35, r * 1.35, detail), { z0: z - LAYER / 2, z1: z, detail }, WHITE),
    plate(points, { z0: z, z1: z + LAYER, detail }, HEART),
  ];
}

/** The picture of the goal (`BoardIdea.goal`). @param {Level} level */
function goal(level, preset) {
  const detail = DETAIL[preset];
  const animals = familiesOf(level);
  const h = PICTURE.height - 0.02;
  const half = PICTURE.width / 2;
  // Left: two of the first family. Right: everybody, once each.
  const notW = 0.74;
  const not = -half + notW / 2;
  const yesW = PICTURE.width - notW - 0.08;
  const yes = half - yesW / 2;
  const parts = [
    ...slot(not, notW, h, FADED, detail),
    ...row([animals[0], animals[0]], not, notW - 0.1, true, detail),
    ...cross(not, notW - 0.1, h - 0.1, 4 * LAYER),
    ...slot(yes, yesW, h, SLOT, detail),
    ...row(animals, yes, yesW - 0.24, false, detail),
    ...heart(half - 0.13, h / 2 - 0.13, 0.09, 4 * LAYER, detail),
  ];
  const object = new Group();
  object.name = 'sleepover picture';
  object.add(solidMesh(parts.map(flat), 'sleepover', false));
  return { object, dispose() {} };
}

/** Two of one family in each home that has two alike, the nearest two first. @returns {[number, number][]} */
function alike(level, hill, state) {
  const crew = crewOf(level);
  return hill.homes.flatMap(({ spots }) => {
    const found = [];
    for (let gap = 1; gap < spots.length && !found.length; gap += 1) {
      for (let i = 0; i + gap < spots.length && !found.length; i += 1) {
        const [a, b] = [state.spots[spots[i]], state.spots[spots[i + gap]]];
        const family = familyOf(crew[a].animal);
        if (family && family === familyOf(crew[b].animal)) found.push(/** @type {[number, number]} */ ([a, b]));
      }
    }
    return found;
  });
}

/** @param {Level} level @param {Layout} layout @returns {import('./index.js').IdeaProps} */
function props(level, layout, preset, acts) {
  const detail = DETAIL[preset];
  const { hill } = layout;
  // Each in its block, in front of the dark back of the tunnel (places/hill.js draws that 0.02 out).
  const parts = pillowsOf(hill, layout.spots).flatMap(([[x0, y0, z0], [x1, y1, z1]]) => (
    pillow((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, z0 + 0.022, z1, detail)));
  const object = new Group();
  object.name = 'pillows';
  object.add(solidMesh(parts, 'pillows', preset === 'high'));

  /** Who is waiting to shrug. @type {[number, number][]} */
  let queue = [];
  let wait = FIRST_S;
  let opened = false;

  return {
    object,
    turn(turn, story) {
      const before = alike(level, hill, story.backwards ? turn.state : turn.before).map(String);
      const fresh = alike(level, hill, story.backwards ? turn.before : turn.state).filter((pair) => !before.includes(String(pair)));
      queue = [];
      // Two who have just come together look at each other when everybody stands still.
      if (level.lesson?.idea === 'mixed') story.at(story.end, () => { queue = fresh; wait = 0.2; });
    },
    update(picture, state, dt) {
      if (!opened) {
        opened = true;
        queue = alike(level, hill, state);
      }
      if (!queue.length) return;
      wait -= dt;
      if (wait > 0) return;
      const [a, b] = /** @type {[number, number]} */ (queue.shift());
      wait = NEXT_S;
      acts.face(a, b);
    },
    dispose() {},
  };
}

/** @type {import('./index.js').BoardIdea} */
export const mixed = {
  name: 'mixed',
  uses: (level) => !!level.mixed,
  props,
  goal,
};
