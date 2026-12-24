/**
 * @file The bend on the board: a round of earth at the side where two tunnels are
 * one long way, so that nobody is seen in the turn. On its face a track goes
 * round from one tunnel to the other, and the earth bulges where somebody is
 * behind it. Everything lies inside the blocks of `layout.solids` that the
 * travels keep clear of: the front of the bend, its far wall and the back wall.
 */

import { Group, Mesh } from 'three';
import { COLUMN } from '../../../shared/layout.js';
import { DETAIL } from '../../engine/geo.js';
import { plainMaterial } from '../../engine/materials.js';
import { autumn } from '../../places/autumn.js';
import { lookOf } from '../../places/dress.js';
import { evening } from '../../places/evening.js';
import { feast } from '../../places/feast.js';
import { solidMesh } from '../../places/hill.js';
import { meadow } from '../../places/meadow.js';
import { patch } from '../../places/patch.js';
import { roots } from '../../places/roots.js';
import { ball, blend, glue, plate } from '../../places/shapes.js';
import { stream } from '../../places/stream.js';

/** @typedef {import('../../../contracts.js').Layout} Layout */
/** @typedef {import('../../../contracts.js').Level} Level */
/** @typedef {NonNullable<Layout['bends']>[number]} Turning */

const PLACES = { meadow, patch, roots, stream, autumn, evening, feast };

/** The depths of the cover and of the back, inside the blocks of shared/layout.js. */
const FRONT = 0.47;
const FACE = 0.53;
const DEEPEST = 0.6;
const BACK = -0.76;
const WALL = -0.62;
/** How far the cover reaches under the lower floor and over the upper one, and past the far wall. */
const UNDER = 0.3;
const OVER = 1.1;
const THICK = 0.15;
/** The outer corners of the round. */
const ROUND = 0.66;
/** The bulge: its half size, and how deep somebody has to be behind the cover before it shows in full. */
const BUMP = 0.34;
const SHOWN = 0.4;
/** The middle of an animal above its feet. */
const MIDDLE = 0.42;

/**
 * Where one round of earth is: `u` grows outwards from its inner edge.
 * @param {Layout} layout @param {Turning} turn
 */
export function roundOf(layout, turn) {
  const { side } = turn;
  const spots = turn.rows.flatMap((row) => layout.hill.rows[row].map((spot) => layout.spots[spot][0]));
  const outer = Math.max(...spots.map((x) => x * side)) * side;
  const inner = outer + side * COLUMN / 2;
  const [upper, lower] = turn.rows.map((row) => layout.spots[layout.hill.rows[row][0]][1]);
  const wide = Math.abs(turn.wall - inner) + THICK;
  return {
    side, inner, wide, upper, lower, low: lower - UNDER, high: upper + OVER,
    /** The x of a distance from the inner edge. */
    x: (/** @type {number} */ u) => inner + side * u,
  };
}

/**
 * The outline of the round, drawn `shrink` inside its block: straight where the
 * tunnels are, rounded away from them.
 * @param {ReturnType<typeof roundOf>} round @returns {[number, number][]}
 */
export function outlineOf(round, shrink = 0) {
  const { wide, low, high } = round;
  const [u1, y0, y1] = [wide - shrink, low + shrink, high - shrink];
  const radius = ROUND - shrink;
  /** @type {[number, number][]} */
  const points = [[0, y0]];
  const corner = (cu, cy, from) => {
    for (let i = 0; i <= 8; i += 1) {
      const at = from + (i / 8) * (Math.PI / 2);
      points.push([cu + Math.cos(at) * radius, cy + Math.sin(at) * radius]);
    }
  };
  corner(u1 - radius, y0 + radius, -Math.PI / 2);
  corner(u1 - radius, y1 - radius, 0);
  points.push([0, y1]);
  return points.map(([u, y]) => [round.x(u), y]);
}

/** The line of the track, from the upper tunnel round to the lower one, as points in `u` and y. */
function track(round, count) {
  const { upper, lower } = round;
  const [from, to] = [upper + MIDDLE, lower + MIDDLE];
  const [start, turn, reach] = [0.08, 0.42, 0.52];
  const middle = (from + to) / 2;
  const half = (from - to) / 2;
  /** @type {[number, number][]} */
  const points = [[start, from]];
  for (let i = 0; i <= count; i += 1) {
    const at = Math.PI / 2 - (i / count) * Math.PI;
    points.push([turn + Math.cos(at) * reach, middle + Math.sin(at) * half]);
  }
  points.push([start, to]);
  return points;
}

/** A flat band along a line of points, `width` across. */
function band(line, width) {
  const left = [];
  const right = [];
  line.forEach(([u, y], i) => {
    const [au, ay] = line[Math.max(0, i - 1)];
    const [bu, by] = line[Math.min(line.length - 1, i + 1)];
    const long = Math.hypot(bu - au, by - ay) || 1;
    const [nu, ny] = [(-(by - ay) / long) * width / 2, ((bu - au) / long) * width / 2];
    left.push([u + nu, y + ny]);
    right.push([u - nu, y - ny]);
  });
  return /** @type {[number, number][]} */ ([...left, ...right.reverse()]);
}

/** Paw prints along the track: a pad and two toes, left and right in turn. */
function prints(round, line, spec, detail) {
  const parts = [];
  let walked = 0;
  let next = 0.2;
  let foot = 1;
  for (let i = 1; i < line.length; i += 1) {
    const [au, ay] = line[i - 1];
    const [bu, by] = line[i];
    const long = Math.hypot(bu - au, by - ay);
    if (!long) continue;
    while (walked + long >= next) {
      const k = (next - walked) / long;
      const [du, dy] = [(bu - au) / long, (by - ay) / long];
      const u = au + (bu - au) * k - dy * 0.05 * foot;
      const y = ay + (by - ay) * k + du * 0.05 * foot;
      parts.push(ball([round.x(u), y, FACE + 0.008], [0.036, 0.032, 0.006], spec, detail, 'tiny'));
      for (const toe of [-1, 1]) {
        parts.push(ball([round.x(u + du * 0.055 - dy * 0.028 * toe), y + dy * 0.055 + du * 0.028 * toe, FACE + 0.008],
          [0.018, 0.018, 0.005], spec, detail, 'tiny'));
      }
      next += 0.3;
      foot = -foot;
    }
    walked += long;
  }
  return parts;
}

/** The round of one bend: its back, its far wall, its face with the turf round it, and the track. */
function roundParts(round, colours, detail) {
  const { earth, grass } = colours;
  const parts = [];
  const small = [];
  const dark = blend(earth.face, '#3b2416', 0.3);
  // Behind the back wall, a little larger, in the turf of the mound: it belongs to the hill.
  parts.push(plate(outlineOf(round, 0.02), { z0: BACK, z1: WALL - 0.01, detail }, { dark: blend(grass.mound, '#2f5a3a', 0.35), light: grass.mound }));
  // The far wall, between the back and the front, where the round is straight.
  const [from, to] = [round.wide - THICK, round.wide - 0.02];
  parts.push(plate([[round.x(from), round.low + ROUND], [round.x(to), round.low + ROUND], [round.x(to), round.high - ROUND], [round.x(from), round.high - ROUND]],
    { z0: WALL, z1: FRONT - 0.02, detail }, dark));
  // The cover: turf round the outside, cut earth within it.
  parts.push(plate(outlineOf(round), { z0: FRONT, z1: FACE - 0.02, detail }, { dark: blend(grass.lip, '#2f5a3a', 0.3), light: grass.lip }));
  parts.push(plate(outlineOf(round, 0.1), { z0: FRONT + 0.01, z1: FACE, bevel: 0.015, detail }, {
    dark: blend(earth.face, '#3b2416', 0.3), light: earth.face, gradient: 0.85,
  }));
  const line = track(round, detail.level ? 16 : 8);
  const shape = (/** @type {number} */ width) => band(line, width).map(([u, y]) => /** @type {[number, number]} */ ([round.x(u), y]));
  parts.push(plate(shape(0.3), { z0: FACE - 0.005, z1: FACE + 0.003, detail }, blend(earth.frame, '#3b2416', 0.25)));
  if (detail.level) small.push(...prints(round, line, earth.top, detail));
  for (const [u, y, r] of [[0.95, round.high - 0.42, 0.07], [0.3, (round.upper + round.lower) / 2 + MIDDLE, 0.09], [0.88, round.low + 0.36, 0.06]]) {
    small.push(ball([round.x(u), y, FACE], [r, r * 0.72, 0.02], earth.pebble, detail, 'tiny'));
  }
  return { parts, small };
}

/**
 * The bump that shows where somebody is: a few lumps of pushed-up earth with a
 * dark foot under them, so that it reads in grey too and looks like no button.
 * [x, y, half size] of each lump, within `BUMP` of the middle.
 */
const LUMPS = [[0, 0.01, 0.22], [-0.17, -0.07, 0.14], [0.17, -0.08, 0.13], [0.11, 0.13, 0.13], [-0.13, 0.12, 0.12]];

function bumpMesh(colours, detail) {
  const { earth } = colours;
  const foot = blend(earth.frame, '#1c0f08', 0.55);
  const lit = blend(earth.floor, '#ffffff', 0.1);
  const parts = [
    ...LUMPS.map(([x, y, r]) => ball([x + 0.012, y - 0.035, -0.008], [r, r * 0.92, 0.01], foot, detail, 'mid')),
    ...LUMPS.map(([x, y, r], i) => ball([x, y, 0.004], [r - 0.022, r * 0.9 - 0.022, i ? 0.035 : 0.05], lit, detail, 'mid')),
    ...[[-0.06, 0.09, 0.05], [0.13, 0.15, 0.03], [-0.19, -0.02, 0.028]].map(([x, y, r]) => (
      ball([x, y, 0.045], [r, r * 0.7, 0.012], blend(earth.top.light, '#ffffff', 0.25), detail, 'tiny'))),
  ];
  const mesh = new Mesh(glue(parts), plainMaterial);
  mesh.name = 'bend bump';
  return mesh;
}

/**
 * How far somebody is behind the cover: 0 not at all, 1 well inside.
 * @param {ReturnType<typeof roundOf>} round @param {import('../../../contracts.js').Pose} pose
 */
export function behind(round, pose) {
  if (pose.z > 0.4 || pose.y < round.low - 0.1 || pose.y > round.high) return 0;
  return Math.max(0, Math.min(1, (round.side * (pose.x - round.inner) + 0.25) / SHOWN));
}

/** @type {import('./index.js').BoardIdea} */
export const bend = {
  name: 'bend',
  uses: (level) => Boolean(level.bends?.some(Boolean)),
  props(level, layout, preset) {
    const detail = DETAIL[preset];
    const { colours } = lookOf(level, PLACES[level.place] ?? autumn);
    const object = new Group();
    object.name = 'bends';
    const rounds = (layout.bends ?? []).map((turn) => roundOf(layout, turn));
    const made = rounds.map((round) => roundParts(round, colours, detail));
    const solid = solidMesh(made.flatMap((one) => one.parts), 'bend round', preset === 'high');
    object.add(solid);
    const small = made.flatMap((one) => one.small);
    if (small.length) object.add(solidMesh(small, 'bend prints', false));
    const bumps = rounds.map(() => {
      const mesh = bumpMesh(colours, detail);
      mesh.visible = false;
      object.add(mesh);
      return mesh;
    });
    /** Seconds the bump has moved, for its wobble, and where each was. */
    let time = 0;
    const was = rounds.map(() => [0, 0]);

    return {
      object,
      update(picture, state, dt, calm) {
        time += dt;
        rounds.forEach((round, i) => {
          let deepest = 0;
          /** @type {import('../../../contracts.js').Pose|null} */
          let who = null;
          for (const pose of picture.poses.values()) {
            const k = behind(round, pose);
            if (k > deepest) [deepest, who] = [k, pose];
          }
          const bump = bumps[i];
          bump.visible = Boolean(who) && deepest > 0.02;
          if (!who) return;
          // Kept on the face of the round, wherever they are behind it.
          const margin = BUMP + 0.06;
          const u = Math.max(margin, Math.min(round.wide - margin, round.side * (who.x - round.inner)));
          const y = Math.max(round.low + margin, Math.min(round.high - margin, who.y + MIDDLE));
          const moving = Math.hypot(u - was[i][0], y - was[i][1]) > 0.002;
          was[i] = [u, y];
          const wobble = calm || !moving ? 0 : Math.sin(time * 17) * 0.05;
          bump.position.set(round.x(u), y, DEEPEST - 0.06);
          bump.scale.set(deepest * (1 + wobble), deepest * (1 - wobble), deepest);
        });
      },
      dispose() {},
    };
  },
};
