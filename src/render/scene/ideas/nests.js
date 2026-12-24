/**
 * @file The little one (docs/design.md section 4): the middle place of every tunnel is a straw nest.
 * Seen from the front it is a bowl of straw in the face of the floor, and behind whoever stands there
 * a low rim of straw against the back wall, inside the block that `shared/layout.js` gives it. The
 * little one waves when it arrives in a nest.
 */

import { Group } from 'three';
import { crewOf } from '../../../shared/hill.js';
import { DETAIL } from '../../engine/geo.js';
import { solidMesh } from '../../places/hill.js';
import { plate, random, stick } from '../../places/shapes.js';
import { WALL_Z } from '../../places/anchors.js';

/** @typedef {import('../../../contracts.js').Level} Level */
/** @typedef {import('../../../contracts.js').Layout} Layout */

/** Half the width of the bowl and how deep it hangs under the floor; a little one is about 0.3 wide. */
const HALF = 0.36;
const DEEP = 0.2;
/** The front face of a floor, and how far before it each layer of the bowl lies. A floor reaches to 0.46. */
const FACE = 0.4605;
/** The rim behind: half its width, and how high it stands (the block is 0.12). */
const BACK = 0.43;
const TALL = 0.115;

const DARK = '#3d2207';
const STRAW = '#d9a441';
const LIGHT = '#f3d77e';
const SHADE = '#8a5a1f';

/** The middle place of each tunnel. */
export const nestSpots = (/** @type {Layout} */ layout) => layout.hill.rows.map((row) => row[row.length >> 1]);

/** A point of a half oval that hangs under the floor, `u` from 0 at the left to 1 at the right. */
const under = (x, floor, half, deep, u) => /** @type {[number, number]} */ (
  [x - Math.cos(u * Math.PI) * half, floor - Math.sin(u * Math.PI) * deep]);

/** The half oval, its edge ragged where the ends of the straws stick out. */
function bowl(x, floor, half, deep, ragged, detail) {
  const steps = 10 + detail.level * 6;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const out = i && i < steps && i % 2 ? ragged : 0;
    return under(x, floor, half + out, deep + out, i / steps);
  });
}

/** A short flat blade of straw from one point to another, in the face of the floor. */
function blade([ax, ay], [bx, by], width, z, colour, detail) {
  const length = Math.hypot(bx - ax, by - ay) || 1;
  const [nx, ny] = [(-(by - ay) / length) * width, ((bx - ax) / length) * width];
  return plate([[ax - nx, ay - ny], [bx, by], [ax + nx, ay + ny]], { z0: z - 0.0005, z1: z, detail }, colour);
}

/** The bowl in the face of the floor under one nest: straws woven round and round. */
function front(x, floor, detail) {
  const rnd = random(Math.round(x * 100) + Math.round(floor * 10));
  const parts = [
    plate(bowl(x, floor, HALF + 0.02, DEEP + 0.02, 0.035, detail), { z0: FACE, z1: FACE + 0.001, detail }, DARK),
    plate(bowl(x, floor, HALF, DEEP, 0.022, detail), { z0: FACE + 0.001, z1: FACE + 0.002, detail }, SHADE),
  ];
  // Three rounds of the weave, each of short straws that bend with the bowl and overlap.
  const count = 3 + detail.level;
  [0.9, 0.68, 0.44].forEach((ring, r) => {
    for (let i = 0; i < count; i += 1) {
      const u = (i + 0.1 + (r % 2) * 0.3 + rnd() * 0.15) / (count + 0.4);
      const tilt = (i + r) % 2 ? 0.1 : -0.1;
      parts.push(blade(under(x, floor, HALF * (ring + tilt), DEEP * (ring + tilt), u),
        under(x, floor, HALF * (ring - tilt), DEEP * (ring - tilt), Math.min(1, u + 1.3 / count)),
        0.013, FACE + 0.0035, (i + r) % 3 ? STRAW : LIGHT, detail));
    }
  });
  // A few loose ends hang out of it.
  for (const u of [0.1, 0.27, 0.72, 0.92]) {
    const from = under(x, floor, HALF * 0.9, DEEP * 0.9, u);
    const to = under(x, floor, HALF + 0.09, DEEP + 0.06, u + (rnd() - 0.5) * 0.14);
    parts.push(blade(from, to, 0.012, FACE + 0.004, STRAW, detail));
  }
  // The edge of the nest lies along the floor, a rope of straw.
  const edge = HALF + 0.035;
  parts.push(plate([[x - edge, floor - 0.012], [x - edge + 0.03, floor - 0.036], [x + edge - 0.03, floor - 0.036],
    [x + edge, floor - 0.012], [x + edge - 0.02, floor], [x - edge + 0.02, floor]],
  { z0: FACE + 0.003, z1: FACE + 0.0035, detail }, STRAW));
  const twists = 6 + detail.level * 2;
  for (let i = 0; i < twists; i += 1) {
    const a = x - edge + ((2 * edge - 0.05) * i) / twists;
    parts.push(blade([a, floor - 0.032], [a + 0.08, floor - 0.004], 0.006, FACE + 0.004, LIGHT, detail));
  }
  return parts;
}

/** The rim of straw behind whoever stands there, within its block against the back wall. */
function back(x, floor, detail) {
  const rnd = random(Math.round(x * 100) + Math.round(floor * 10) + 7);
  const steps = 8 + detail.level * 4;
  /** A low wall that is highest at its two ends, as the side of a bowl is seen. */
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const u = -1 + (2 * i) / steps;
    return /** @type {[number, number]} */ ([x + u * BACK, floor + TALL * (0.45 + 0.55 * u * u) - (i % 2) * 0.012]);
  });
  const outline = /** @type {[number, number][]} */ ([[x - BACK, floor], [x + BACK, floor], ...line.slice().reverse()]);
  const parts = [plate(outline, { z0: WALL_Z, z1: WALL_Z + 0.04, detail }, SHADE)];
  const count = 8 + detail.level * 5;
  for (let i = 0; i < count; i += 1) {
    const u = -0.92 + (1.84 * i) / (count - 1);
    const top = floor + TALL * (0.45 + 0.55 * u * u) - 0.018;
    const from = [x + u * BACK - 0.05, floor + 0.012 + rnd() * 0.02, WALL_Z + 0.048];
    const to = [x + u * BACK + 0.05, top - rnd() * 0.015, WALL_Z + 0.048];
    if (i % 2) [from[1], to[1]] = [to[1], from[1]];
    parts.push(stick(from, to, 0.01, i % 3 ? STRAW : LIGHT, detail));
  }
  return parts;
}

/** Everything of the nests of one hill, as one drawing. */
function straw(layout, preset) {
  const detail = DETAIL[preset];
  const parts = nestSpots(layout).flatMap((spot) => {
    const [x, floor] = layout.spots[spot];
    return [...front(x, floor, detail), ...back(x, floor, detail)];
  });
  return solidMesh(parts, 'nest straw', false);
}

/** @type {import('./index.js').BoardIdea} */
export const nests = {
  name: 'nests',
  uses: (/** @type {Level} */ level) => !!level.nests,
  props(level, layout, preset, acts) {
    const crew = crewOf(level);
    const object = new Group();
    object.name = 'nests';
    object.add(straw(layout, preset));
    const spots = nestSpots(layout);
    return {
      object,
      turn(turn, story) {
        const [from, to] = story.backwards ? [turn.state, turn.before] : [turn.before, turn.state];
        const spot = spots.find((one) => to.spots[one] !== from.spots[one] && crew[to.spots[one]]?.little);
        if (spot === undefined) return;
        const at = Math.max(0, story.end - 0.05);
        story.cue(at, 'nest');
        story.at(at, () => acts.wave(to.spots[spot]));
      },
      dispose() {},
    };
  },
};
