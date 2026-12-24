/**
 * @file The photo on the board (docs/design.md section 4): a picture in a frame
 * under its tunnel, one face under each place in the order they have to sit, a
 * star at every place where the right one is, and the same picture with a
 * camera on the board above the hill.
 */

import { Group, InstancedMesh, Matrix4 } from 'three';
import { familyOfLetter, lettersOf } from '../../../shared/hill.js';
import { framesOf } from '../../../shared/layout.js';
import { DETAIL, merge } from '../../engine/geo.js';
import { plainMaterial } from '../../engine/materials.js';
import { solidMesh } from '../../places/hill.js';
import { plate, roundRect } from '../../places/shapes.js';
import { faceOf, FACE_DEEP } from '../faces.js';
import { PICTURE } from '../goal-board.js';
import { flat } from './flat.js';

/** @typedef {import('../../../contracts.js').Level} Level */
/** @typedef {import('../../../contracts.js').Layout} Layout */
/** @typedef {import('../../../contracts.js').State} State */

const RIM = '#3b2416';
const CARD = '#fffaf0';
const SKY = '#a9d3ea';
const CORNER = '#c1502e';
const CAMERA = '#3b4a55';
const GOLD = '#ffd23e';
const EMPTY = '#8b8078';
/** One layer of the picture on the board. */
const LAYER = 0.003;
/** How near its place somebody sits to count as being there. */
const NEAR = 0.25;

/** A face, squashed to lie on the card within `deep`. */
function face(letter, size, x, y, z, deep, detail) {
  const animal = familyOfLetter(letter) ?? 'mouse';
  const k = Math.min(1, deep / (FACE_DEEP * size));
  return faceOf(animal, { detail, size, at: [x, y, z] }).map((shape) => shape.translate(0, 0, -z).scale(1, 1, k).translate(0, 0, z));
}

/** The four little corners that hold a photo in an album: what makes a card a photo. */
function corners(x0, y0, x1, y1, side, z0, z1, detail) {
  return [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]].map(([x, y, dx, dy]) => (
    plate([[x, y], [x + dx * side, y], [x, y + dy * side]], { z0, z1, detail }, CORNER)));
}

/** A disc. */
const disc = (cx, cy, r, z0, z1, colour, detail) => plate(roundRect(cx - r, cy - r, cx + r, cy + r, r, detail), { z0, z1, detail }, colour);

/** The points of a star with five tips round (0, 0). */
function starShape(r) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const out = i % 2 ? r * 0.48 : r;
    return /** @type {[number, number]} */ ([Math.cos(a) * out, Math.sin(a) * out]);
  });
}

/** A camera, drawn round (cx, 0). */
function camera(cx, detail) {
  return [
    plate(roundRect(cx - 0.22, -0.17, cx + 0.22, 0.12, 0.06, detail), { z0: 0, z1: 2 * LAYER, detail }, CAMERA),
    plate(roundRect(cx - 0.11, 0.09, cx + 0.07, 0.19, 0.03, detail), { z0: 0, z1: 2 * LAYER, detail }, CAMERA),
    disc(cx, -0.025, 0.11, 2 * LAYER, 3 * LAYER, CARD, detail),
    disc(cx, -0.025, 0.075, 3 * LAYER, 4 * LAYER, CAMERA, detail),
    disc(cx - 0.025, 0, 0.022, 4 * LAYER, 4.5 * LAYER, CARD, detail),
    disc(cx + 0.15, 0.06, 0.028, 2 * LAYER, 3 * LAYER, GOLD, detail),
  ];
}

/** The picture of the goal (`BoardIdea.goal`): the camera, and each photo. @param {Level} level */
function goal(level, preset) {
  const detail = DETAIL[preset];
  const shown = (level.photos ?? []).filter(Boolean);
  const left = -PICTURE.width / 2;
  const from = left + 0.56;
  const to = PICTURE.width / 2;
  const each = (PICTURE.height - 0.02) / shown.length;
  const parts = [...camera(left + 0.25, detail)];
  shown.forEach((photo, i) => {
    const top = (PICTURE.height - 0.02) / 2 - each * i;
    const [y0, y1] = [top - each + 0.012, top - 0.012];
    const step = Math.min((to - from - 0.1) / photo.length, (y1 - y0) * 1.05);
    const middle = (from + to) / 2;
    const [x0, x1] = [middle - (step * photo.length) / 2 - 0.05, middle + (step * photo.length) / 2 + 0.05];
    parts.push(
      plate(roundRect(x0, y0, x1, y1, 0.04, detail), { z0: 0, z1: LAYER, detail }, RIM),
      plate(roundRect(x0 + 0.02, y0 + 0.02, x1 - 0.02, y1 - 0.02, 0.03, detail), { z0: LAYER, z1: 2 * LAYER, detail }, CARD),
      ...corners(x0 + 0.02, y0 + 0.02, x1 - 0.02, y1 - 0.02, 0.07, 2 * LAYER, 3 * LAYER, detail),
    );
    [...photo].forEach((letter, k) => {
      parts.push(...face(letter, Math.min(step, y1 - y0) * 0.92, middle + (k - (photo.length - 1) / 2) * step, (y0 + y1) / 2,
        2 * LAYER, 3 * LAYER, detail));
    });
  });
  const object = new Group();
  object.name = 'photo picture';
  object.add(solidMesh(parts.map(flat), 'photo', false));
  return { object, dispose() {} };
}

/** Every place that the photos show: its number and the letter it has to hold. */
function wanted(level, hill) {
  return hill.homes.flatMap(({ spots }, h) => (
    level.photos?.[h] ? spots.map((spot, i) => ({ spot, letter: level.photos[h][i], first: i === 0 })) : []));
}

/** The frames under the tunnels, one drawing, and the stars, another. */
function props(level, layout, preset) {
  const detail = DETAIL[preset];
  const { hill } = layout;
  const places = wanted(level, hill);
  const letters = lettersOf(level);
  const frames = framesOf(hill, layout.spots);
  const parts = [];
  /** Where the star of each place is. @type {[number, number, number][]} */
  const stars = [];
  let next = 0;
  for (const [[x0, y0, z0], [x1, y1]] of frames) {
    parts.push(
      plate(roundRect(x0, y0, x1, y1, 0.05, detail), { z0: z0 + 0.005, z1: z0 + 0.025, detail }, RIM),
      plate(roundRect(x0 + 0.022, y0 + 0.022, x1 - 0.022, y1 - 0.022, 0.035, detail), { z0: z0 + 0.025, z1: z0 + 0.035, detail }, CARD),
      ...corners(x0 + 0.022, y0 + 0.022, x1 - 0.022, y1 - 0.022, 0.11, z0 + 0.035, z0 + 0.042, detail),
    );
    // One window under each place of this tunnel, in the order in which they sit.
    do {
      const { spot, letter } = places[next];
      const [x] = layout.spots[spot];
      const middle = (y0 + y1) / 2;
      parts.push(plate(roundRect(x - 0.3, y0 + 0.04, x + 0.3, y1 - 0.04, 0.05, detail), { z0: z0 + 0.035, z1: z0 + 0.04, detail }, SKY));
      parts.push(...face(letter, y1 - y0 - 0.08, x, middle, z0 + 0.04, 0.03, detail));
      parts.push(disc(x + 0.36, y1 - 0.1, 0.06, z0 + 0.035, z0 + 0.045, EMPTY, detail));
      stars.push([x + 0.36, y1 - 0.1, z0 + 0.05]);
      next += 1;
    } while (next < places.length && !places[next].first);
  }
  const object = new Group();
  object.name = 'photo frames';
  object.add(solidMesh(parts.map(flat), 'frames', false));

  const star = merge([
    flat(plate(starShape(0.13), { z0: 0, z1: 0.012, detail }, RIM)),
    flat(plate(starShape(0.095), { z0: 0.012, z1: 0.02, detail }, GOLD)),
  ]);
  const lamps = new InstancedMesh(star, plainMaterial, places.length);
  lamps.name = 'photo stars';
  // They grow from nothing, so what they measured at first says nothing.
  lamps.frustumCulled = false;
  object.add(lamps);

  const matrix = new Matrix4();
  /** How far each star is out, 0 to 1. @type {number[]|null} */
  let out = null;
  const set = (/** @type {number} */ i, /** @type {number} */ k) => {
    const [x, y, z] = stars[i];
    matrix.makeScale(k, k, 1).setPosition(x, y, z);
    lamps.setMatrixAt(i, matrix);
    lamps.instanceMatrix.needsUpdate = true;
  };
  places.forEach((_, i) => set(i, 0));

  return {
    object,
    update(picture, state, dt, calm) {
      // By what is drawn: a star goes out as soon as its one leaves, and comes when the right one sits.
      const on = places.map(({ spot, letter }) => {
        const [x, y] = layout.spots[spot];
        for (const [id, pose] of picture.poses) {
          if (letters[id] === letter && Math.abs(pose.x - x) < NEAR && Math.abs(pose.y - y) < 0.15 && Math.abs(pose.z) < 0.1) return 1;
        }
        return 0;
      });
      const first = !out;
      out ??= on.map(() => 0);
      on.forEach((target, i) => {
        const now = /** @type {number[]} */ (out);
        const k = first || calm ? target : now[i] + (target - now[i]) * Math.min(1, dt * 14);
        const value = Math.abs(k - target) < 0.02 ? target : k;
        if (value === now[i] && !first) return;
        now[i] = value;
        set(i, value);
      });
    },
    // The camera clicks when a tunnel has come to look like its photo. Only such a tunnel can close.
    turn(turn, story) {
      if (!story.backwards && turn.closed.length) story.cue(story.end, 'photo');
    },
    dispose() {},
  };
}

/** @type {import('./index.js').BoardIdea} */
export const photos = {
  name: 'photos',
  uses: (level) => !!level.photos,
  props,
  goal,
};
