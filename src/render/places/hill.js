/**
 * @file The hill of one level, cut open: the mound behind, a slot and a frame
 * for every tunnel, the floors and ledges, the roof and its turf. Everything
 * comes from the layout: the floors are `layout.floors`, block for block, so
 * that what is drawn is what `render/travel/` walks on. Ladders, bends, posts
 * and beds are drawn by their ideas. All of it is one drawing with the colours
 * in its vertices; `dress.js` adds what grows on it.
 */

import {
  BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Mesh, Shape, ShapeGeometry, Vector2,
} from 'three';
import { SPRING } from '../../shared/layout.js';
import { DETAIL, merge, paint } from '../engine/geo.js';
import { plainMaterial, sceneInk } from '../engine/materials.js';
import { HEADROOM, ROOF, WALL_Z } from './anchors.js';
import { ball, between, blend, glue, plate, roundRect, smoothLine } from './shapes.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('./dress.js').Look} Look */

/**
 * The shapes of a mound. `top`: points over the roof as (share of the half width,
 * rise above it). `side`: how far the sides stand out beyond the widest places,
 * by the number of rows below the top one; a second list for a lopsided one.
 */
const SHAPES = {
  dome: { top: [[0.92, 0.3], [0.66, 0.68], [0.34, 0.9], [0, 0.96]], side: [(r) => 0.42 + Math.sin(Math.min(1, r / 3) * 2) * 0.34 + r * 0.06] },
  peak: { top: [[0.72, 0.2], [0.44, 0.5], [0.18, 0.95], [0, 1.18]], side: [(r) => 0.3 + r * 0.29] },
  twin: { top: [[0.86, 0.62], [0.56, 1.1], [0.14, 0.34], [-0.28, 0.66], [-0.56, 0.86], [-0.86, 0.42]], side: [(r) => 0.42 + r * 0.12] },
  flat: { top: [[0.98, 0.34], [0.86, 0.56], [0.45, 0.6], [0, 0.57]], side: [(r) => 0.56 + r * 0.07] },
  lean: { top: [[0.9, 0.18], [0.55, 0.34], [0.08, 0.6], [-0.34, 1.08], [-0.66, 0.96], [-0.9, 0.46]], side: [(r) => 0.34 + r * 0.3, (r) => 0.4 + r * 0.06] },
};

/** Where the rows are: their floor and the outer edges of their first and last place. */
export function rowsOf(layout) {
  return layout.hill.rows.map((row) => {
    const xs = row.map((spot) => layout.spots[spot][0]);
    return { floor: layout.spots[row[0]][1], left: Math.min(...xs) - 0.52, right: Math.max(...xs) + 0.52 };
  });
}

/**
 * The outline of the mound, from its right foot over the top to its left foot.
 * A lower row is at most a little narrower than the one above it, so that every
 * shape of rows makes its own silhouette and still looks like a hill.
 * @param {Layout} layout @param {Look} look
 */
export function moundOf(layout, look) {
  const rows = rowsOf(layout);
  const { lawn } = layout;
  let right = -Infinity;
  let left = Infinity;
  const sides = rows.map((row) => {
    right = Math.max(row.right, right - 0.35);
    left = Math.min(row.left, left + 0.35);
    return { floor: row.floor, left, right };
  });
  const top = sides[0];
  const ceiling = top.floor + ROOF;
  const middle = (top.left + top.right) / 2;
  const half = (top.right - top.left) / 2 + 0.36;
  const low = sides[sides.length - 1];
  const kind = SHAPES[look.crown];
  // A tall hill gets a lower top, so that it stays in the picture.
  const height = sides.length > 3 ? 0.66 : 1;
  const crown = kind.top.map(([x, rise]) => [middle + x * look.flip * half, ceiling + rise * height]);
  // A shape that is the same on both sides is given as one half.
  if (kind.top[kind.top.length - 1][0] === 0) {
    for (let i = crown.length - 2; i >= 0; i -= 1) crown.push([2 * middle - crown[i][0], crown[i][1]]);
  }
  crown.sort((a, b) => b[0] - a[0]);
  /** How far out the side at `way` (1 right, -1 left) stands, r rows below the top. */
  const out = (r, way) => kind.side[way === look.flip ? kind.side.length - 1 : 0](r);
  /** @type {[number, number][]} */
  const knots = [[low.right + out(sides.length, 1) + 0.25, lawn - 0.1]];
  for (let r = sides.length - 1; r >= 0; r -= 1) knots.push([sides[r].right + out(r, 1), sides[r].floor + 0.45]);
  knots.push(.../** @type {[number, number][]} */ (crown));
  for (let r = 0; r < sides.length; r += 1) knots.push([sides[r].left - out(r, -1), sides[r].floor + 0.45]);
  knots.push([low.left - out(sides.length, -1) - 0.25, lawn - 0.1]);
  return { knots, sides, roof: ceiling, middle, half };
}

/** The y of the top of the mound at x, for what stands on it. @param {[number, number][]} line */
export function topAt(line, x) {
  let best = -Infinity;
  for (let i = 1; i < line.length; i += 1) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    if ((x - ax) * (x - bx) <= 0 && ax !== bx) best = Math.max(best, ay + ((x - ax) / (bx - ax)) * (by - ay));
  }
  return best;
}

/** A small hill behind one side of the big one. */
function hump(shape, look, lawn, detail) {
  const way = look.hump;
  const edge = way > 0 ? shape.knots[0][0] : -shape.knots[shape.knots.length - 1][0];
  const x = (v) => way * (edge + v);
  const line = smoothLine([[x(1.9), lawn - 0.1], [x(1.6), lawn + 1.3], [x(0.9), lawn + 2.35], [x(0.2), lawn + 2.55], [x(-0.9), lawn + 1.7]],
    detail.level ? 20 : 10);
  return plate([...line, [x(-0.9), lawn - 0.1]], { z0: -1.9, z1: -1.55, bevel: 0.08, detail }, {
    dark: blend(look.colours.grass.mound, '#2f5a3a', 0.45), light: blend(look.colours.grass.mound, '#2f5a3a', 0.05),
  });
}

/** The turf that hangs over the cut: a band inside the top of the outline, with a scalloped edge. */
function turf(line, shape, colour) {
  const high = shape.roof + 0.05;
  const lip = line.filter(([, y]) => y >= high);
  const inside = lip.map(([x, y], i) => {
    const [ax, ay] = lip[Math.max(0, i - 1)];
    const [bx, by] = lip[Math.min(lip.length - 1, i + 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    // The line runs from right to left over the top: inward is to the left of its way.
    const deep = 0.17 + (i % 3 === 1 ? 0.08 : 0);
    return /** @type {[number, number]} */ ([x - ((by - ay) / length) * deep, y + ((bx - ax) / length) * deep]);
  });
  const geometry = new BufferGeometry();
  const at = lip.flatMap(([x, y], i) => [x, y + 0.02, -0.6, inside[i][0], inside[i][1], -0.6]);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(at.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  const index = [];
  for (let i = 0; i + 1 < lip.length; i += 1) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  geometry.setIndex(index);
  return paint(geometry, colour);
}

/** The grass of the mound as a rounded thing: light towards the sun, dark on the far side. */
function roundedGrass(grass, shape) {
  const lit = blend(grass.lip, '#ffffff', 0.04);
  const mid = blend(grass.mound, grass.lip, 0.1);
  const low = blend(grass.mound, '#1f4630', 0.55);
  return (x, y, z, nx, ny, nz, out) => {
    const side = Math.max(-1, Math.min(1, (x - shape.middle) / (shape.half + 0.3)));
    out.copy(mid).lerp(side < 0 ? lit : low, Math.abs(side));
    if (ny > 0.35) out.lerp(lit, (ny - 0.35) * 0.6);
  };
}

/**
 * The outline from one of its feet up to height `y`: its points below, and the
 * spot where it crosses that height.
 * @param {[number, number][]} points from a foot on @returns {[number, number][]}
 */
export function outlineUpTo(points, y) {
  /** @type {[number, number][]} */
  const walked = [];
  for (const [x, v] of points) {
    if (v >= y) {
      const [lx, ly] = walked[walked.length - 1] ?? [x, v];
      walked.push([v === ly ? x : lx + (x - lx) * ((y - ly) / (v - ly)), y]);
      break;
    }
    walked.push([x, v]);
  }
  return walked;
}

/** A flat shape that looks to the front. @param {[number, number][]} points */
function flat(points, z, colour) {
  const geometry = new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))));
  geometry.deleteAttribute('uv');
  geometry.translate(0, 0, z);
  return paint(geometry, colour);
}

/** The face of the mound below a waving line: its outline down to the foot. */
function layerBelow(line, wave) {
  const right = outlineUpTo(line, wave[wave.length - 1][1]);
  const left = outlineUpTo([...line].reverse(), wave[0][1]);
  // The wave between the two sides, short of them so that the outline stays simple.
  const inner = wave.filter(([x]) => x > left[left.length - 1][0] + 0.05 && x < right[right.length - 1][0] - 0.05);
  return /** @type {[number, number][]} */ ([...left, ...inner, ...right.reverse()]);
}

/** The mound behind the tunnels: turf, cut earth, two bands of another earth, and stones. */
function mound(layout, look, shape, detail) {
  const line = smoothLine(shape.knots, detail.level ? 56 : 24);
  const parts = [];
  const small = [];
  const { lawn } = layout;
  const { earth, grass } = look.colours;
  const grown = line.map(([x, y], i) => /** @type {[number, number]} */ (
    [x + (x - shape.middle >= 0 ? 0.26 : -0.26), i === 0 || i === line.length - 1 ? y : y + 0.24]));
  parts.push(plate(grown, { z0: -1.35, z1: -1.0, bevel: 0.08, detail }, look.relief ? roundedGrass(grass, shape) : {
    dark: blend(grass.mound, '#2f5a3a', 0.35), light: grass.mound,
  }));
  if (look.hump) parts.push(hump(shape, look, lawn, detail));
  parts.push(plate(line, { z0: -1.0, z1: WALL_Z, bevel: 0.03, detail }, {
    dark: blend(earth.face, '#3b2416', 0.3), light: earth.face, gradient: 0.85,
  }));
  // A place with relief paints its own lip of turf (relief.js).
  if (!look.relief) parts.push(turf(line, shape, blend(grass.lip, '#ffffff', 0.1)));
  // Two waving bands in the earth, and stones, all flat against the face.
  const rnd = look.random(3);
  const bottom = shape.sides[shape.sides.length - 1];
  const top = shape.sides[0].floor + 0.3;
  for (const share of [0.06, 0.55]) {
    const y = lawn + 0.45 + (top - lawn) * (share + between(rnd, -0.05, 0.08));
    const from = bottom.left - 0.2;
    const to = bottom.right + 0.2;
    const count = 10;
    const wave = Array.from({ length: count + 1 }, (_, i) => {
      const x = from + ((to - from) * i) / count;
      return /** @type {[number, number]} */ ([x, y + Math.sin(i * 1.7 + share * 9) * 0.09]);
    });
    const thick = between(rnd, 0.07, 0.12);
    // With relief the lower band is a whole layer of darker earth, down to the grass.
    if (look.relief && share < 0.3) {
      small.push(flat(layerBelow(line, wave), WALL_Z + 0.006, blend(earth.face, '#3b2416', 0.3)));
    }
    parts.push(plate([...wave, ...wave.map(([x, v]) => /** @type {[number, number]} */ ([x, v - thick])).reverse()],
      { z0: WALL_Z - 0.01, z1: WALL_Z + 0.008, detail }, earth.band));
  }
  // Stones in the face, most of them where it shows: below the lowest tunnel.
  // Relief paints the face, which then needs fewer stones.
  const stones = look.relief ? [3, 6, 10][detail.level] : [6, 18, 18][detail.level];
  for (let i = 0; i < stones; i += 1) {
    const x = between(rnd, bottom.left - 0.3, bottom.right + 0.3);
    const y = i % 2 ? between(rnd, lawn + 0.15, bottom.floor - 0.5)
      : between(rnd, bottom.floor, Math.max(bottom.floor, Math.min(topAt(line, x) - 0.35, shape.roof - 0.2)));
    const r = between(rnd, 0.05, 0.13);
    small.push(ball([x, y, WALL_Z], [r, r * 0.7, 0.025], earth.pebble, detail, 'tiny'));
  }
  return { parts, small, line };
}

/** The dark back of a tunnel and the frame round it, which shows how deep it is. */
function slot(row, look, detail) {
  const { earth } = look.colours;
  const x0 = row.left - 0.24;
  const x1 = row.right + 0.24;
  const inner = roundRect(x0, row.floor - 0.1, x1, row.floor + HEADROOM + 0.02, 0.44, detail);
  const outer = roundRect(x0 - 0.1, row.floor - 0.16, x1 + 0.1, row.floor + HEADROOM + 0.12, 0.52, detail);
  return [
    plate(inner, { z0: WALL_Z - 0.01, z1: WALL_Z + 0.02, detail }, (x, y, z, nx, ny, nz, out) => {
      out.set(earth.deep).lerp(out.clone().set(earth.deepTop), Math.max(0, Math.min(1, (y - row.floor) / HEADROOM)));
    }),
    // a ring: the outer outline, and the inner one walked back
    plate([...outer, outer[0], inner[0], ...inner.slice().reverse()], { z0: WALL_Z - 0.02, z1: -0.5, detail }, {
      dark: blend(earth.frame, '#3b2416', 0.35), light: earth.frame, gradient: 0.3,
    }),
  ];
}

/** Floors and roofs are many and their corners small: High rounds them no finer than Balanced. */
const slab = (detail) => (detail.level > 1 ? DETAIL.balanced : detail);

/** One block of floor, with its walked-on top, pebbles in its face and grass at its ends. */
function floor([from, to], look, rnd, detail) {
  const { earth, grass } = look.colours;
  const [x0, y0, z0] = from;
  const [x1, y1, z1] = to;
  const coarse = slab(detail);
  const parts = [
    plate(roundRect(x0, y0, x1, y1 - 0.07, 0.16, coarse), { z0, z1: z1 - 0.02, bevel: 0.04, detail: coarse }, {
      dark: blend(earth.floor, '#3b2416', 0.35), light: earth.floor,
    }),
    plate(roundRect(x0, y1 - 0.11, x1, y1, 0.055, coarse), { z0, z1, bevel: 0.03, detail: coarse }, earth.top),
  ];
  const small = [];
  const count = detail.level ? Math.floor((x1 - x0) * 1.3) : 0;
  for (let i = 0; i < count; i += 1) {
    const r = between(rnd, 0.035, 0.07);
    small.push(ball([between(rnd, x0 + 0.2, x1 - 0.2), between(rnd, y0 + 0.08, y1 - 0.19), z1 - 0.025],
      [r * 1.4, r * 0.8, 0.03], earth.pebble, detail, 'tiny'));
  }
  for (const [end, way] of [[x0, 1], [x1, -1]]) {
    for (let i = 0; i < 3; i += 1) {
      // A shaft may leave a sliver of floor: a tuft that does not fit on it would hang over the hole.
      if (0.19 + i * 0.13 > x1 - x0) break;
      small.push(ball([end + way * (0.1 + i * 0.13), y1 - 0.09 - (i % 2) * 0.03, z1 - 0.01],
        [0.09, 0.06, 0.028], grass.lip, detail, 'tiny'));
    }
  }
  return { parts, small };
}

/**
 * The roof of the top tunnel, within the block the travels know (`layout.solids`):
 * a lintel of darker earth, without the light top of a ledge, since nobody stands there.
 */
function roof(layout, rows, look, detail) {
  const { earth } = look.colours;
  const coarse = slab(detail);
  const from = rows[0].floor + ROOF - 0.01;
  // Narrower than the block it lies in, so that the top of each hill keeps its own shape.
  // Only the roof: the board of a goal hangs above it, and the cut edges of a shaft are on its front
  // (shared/layout.js).
  return layout.solids.filter(([low]) => low[1] >= from && low[1] <= from + 0.02 && low[2] < 0).map(([low, high]) => (
    [[Math.max(low[0], rows[0].left - 0.34), low[1], low[2]], [Math.min(high[0], rows[0].right + 0.34), high[1], high[2]]]
  )).filter(([low, high]) => high[0] > low[0]).map(([[x0, y0, z0], [x1, , z1]]) => (
    plate(roundRect(x0, y0, x1, y0 + 0.19, 0.09, coarse), { z0, z1: z1 - 0.12, bevel: 0.04, detail: coarse }, {
      dark: blend(earth.frame, '#3b2416', 0.4), light: blend(earth.frame, earth.floor, 0.3),
    })
  ));
}

/**
 * Everything of the hill that never moves, as shapes, and the outline of its top.
 * `parts` get an ink line, `small` are too small for one. It stops once, after
 * the mound, so that neither half takes long on a slow device.
 * @yields {void} once
 * @param {Layout} layout @param {Look} look @param {import('../../contracts.js').QualityPreset} preset
 */
export function* hillParts(layout, look, preset) {
  const detail = DETAIL[preset];
  const shape = moundOf(layout, look);
  const { parts, small, line } = mound(layout, look, shape, detail);
  yield;
  const rows = rowsOf(layout);
  for (const row of rows) parts.push(...slot(row, look, detail));
  const rnd = look.random(5);
  for (const block of layout.floors) {
    const made = floor(block, look, rnd, detail);
    parts.push(...made.parts);
    small.push(...made.small);
  }
  parts.push(...roof(layout, rows, look, detail));
  return { parts, small, line, shape };
}

/**
 * Glues shapes into one mesh, with its ink line on High, the one quality that
 * draws it (the engine lowers the quality of the models at a level load only).
 */
export function solidMesh(parts, name, ink) {
  const mesh = new Mesh(ink ? merge(parts) : glue(parts), plainMaterial);
  mesh.name = name;
  mesh.receiveShadow = true;
  if (ink) {
    const line = new Mesh(mesh.geometry, sceneInk);
    line.name = `${name} ink`;
    line.userData.ink = true;
    mesh.add(line);
  }
  return mesh;
}

/** A red toadstool with white spots, its cap `SPRING.top` high, standing at [0, 0, 0]. */
function toadstool(detail, colours) {
  const { top, halfX, halfZ } = SPRING;
  const [rx, ry, rz] = [halfX - 0.02, 0.21, halfZ - 0.01];
  const middle = top - ry;
  const parts = [
    ball([0, 0.08, 0], [0.16, 0.14, 0.15], colours.stem, detail),
    ball([0, middle, 0], [rx, ry, rz], colours.cap, detail, detail.level > 1 ? 'big' : 'mid'),
    ball([0, middle - 0.08, 0], [rx - 0.03, 0.06, rz - 0.04], colours.stem, detail),
  ];
  // Spots on the skin of the cap: a place on it as shares of its three half sizes.
  const spots = [[0, 0.55, 0.085], [0.6, 0.25, 0.06], [-0.62, 0.3, 0.07], [0.08, 0.02, 0.05], [-0.2, 0.9, 0.06], [0.45, 0.75, 0.05]];
  for (const [u, v, r] of spots.slice(0, detail.level ? 6 : 4)) {
    const w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
    parts.push(ball([u * rx, middle + v * ry, w * rz], [r, r * 0.6, r * 0.45], colours.spot, detail, 'tiny'));
  }
  return merge(parts);
}

/** The two mushrooms on which everybody bounces, as one drawing. */
export function mushrooms(layout, look, preset) {
  const geometry = toadstool(DETAIL[preset], look.colours.mushroom);
  const mesh = new InstancedMesh(geometry, plainMaterial, 2);
  mesh.name = 'mushrooms';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const line = preset === 'high' ? new InstancedMesh(geometry, sceneInk, 2) : null;
  if (line) {
    line.name = 'mushrooms ink';
    line.userData.ink = true;
    line.instanceMatrix = mesh.instanceMatrix;
    mesh.add(line);
  }
  const matrix = new Matrix4();
  /** @param {0|1} side @param {number} k how far the cap is pressed down */
  const press = (side, k) => {
    const [x, y, z] = layout.springs[side];
    const squash = (SPRING.top - SPRING.press * k) / SPRING.top;
    const wide = 1 + 0.05 * k;
    matrix.makeScale(wide, squash, wide).setPosition(x, y, z);
    mesh.setMatrixAt(side, matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
  press(0, 0);
  press(1, 0);
  // It moves a little beyond what it measured.
  mesh.computeBoundingSphere();
  if (line) line.boundingSphere = mesh.boundingSphere;
  return { mesh, press };
}
