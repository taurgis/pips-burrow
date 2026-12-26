/**
 * @file The lamps of the homes. A home that is right lights up: its wall turns
 * warm, the lantern at each of its ends shines and bunting hangs under its roof.
 * Without colour it still shows: the bunting, the rays round the lantern and a
 * lighter wall. Battery saver has no corners to spare for the bunting.
 */

import { Color, DoubleSide, Mesh, MeshBasicMaterial } from 'three';
import { HEADROOM } from './anchors.js';
import { rowsOf } from './hill.js';
import { roundRect, sheet, write } from './shapes.js';
import { DETAIL } from '../engine/geo.js';

const WARM = new Color('#ffd27a');
const FLAGS = ['#e8584f', '#fff6e4', '#2fa7a0', '#ffc53d', '#7a6bd0'];
const DARK_GLASS = new Color('#57422f');
const LIT_GLASS = new Color('#fff6b8');
const FRAME = '#241509';
const RAY = '#ffe25c';
/** How far the lantern hangs beyond the last place of its home. */
const BEYOND = 0.36;

const circle = (cx, cy, r, count = 10) => Array.from({ length: count }, (_, i) => (
  [cx + Math.cos((i / count) * Math.PI * 2) * r, cy + Math.sin((i / count) * Math.PI * 2) * r]));

/** The spots of each home, row by row. */
function pieces(layout) {
  const rows = rowsOf(layout);
  return layout.hill.homes.flatMap((home, index) => layout.hill.rows.flatMap((row, r) => {
    const xs = home.spots.filter((spot) => row.includes(spot)).map((spot) => layout.spots[spot][0]);
    if (!xs.length) return [];
    const [left, right] = [Math.min(...xs) - 0.5, Math.max(...xs) + 0.5];
    const ends = [
      ...(left <= rows[r].left + 0.1 ? [left + 0.5 - BEYOND] : []),
      ...(right >= rows[r].right - 0.1 ? [right - 0.5 + BEYOND] : []),
    ];
    return [{ home: index, floor: rows[r].floor, left, right, ends }];
  }));
}

/** Where the flags of one home hang: along a line from `from` to `to` that sags twice. */
function bunting(from, to, high) {
  const count = Math.max(3, Math.round((to - from) / 0.27));
  return Array.from({ length: count }, (_, i) => {
    const u = (i + 0.5) / count;
    const y = high - 0.07 * Math.sin(Math.PI * u) - 0.03 * Math.abs(Math.sin(Math.PI * 2 * u));
    return { x: from + (to - from) * u, y, wide: ((to - from) / count) * 0.42 };
  });
}

/**
 * @param {import('../../contracts.js').Layout} layout
 * @param {import('./dress.js').Look} look
 * @param {import('../../contracts.js').QualityPreset} preset
 */
export function createLamps(layout, look, preset) {
  const detail = DETAIL[preset];
  const { earth } = look.colours;
  const marks = sheet();
  const flat = (outline, colour, z) => Object.assign(marks.add(outline, colour), { z });
  const parts = pieces(layout).map(({ home, floor, left, right, ends }) => {
    const wall = flat(roundRect(left, floor, right, floor + HEADROOM - 0.04, 0.34, detail), earth.deep, -0.595);
    const lanterns = ends.map((x) => {
      const y = floor + 0.8;
      flat([[x - 0.012, y + 0.1], [x + 0.012, y + 0.1], [x + 0.012, floor + HEADROOM], [x - 0.012, floor + HEADROOM]], FRAME, -0.585);
      const rays = Array.from({ length: 7 }, (_, i) => {
        const at = -0.35 + (i / 6) * (Math.PI + 0.7) + Math.PI;
        const [c, s] = [Math.cos(at), Math.sin(at)];
        return flat([[0.125 * c + 0.022 * s, 0.125 * s - 0.022 * c], [0.215 * c, 0.215 * s], [0.125 * c - 0.022 * s, 0.125 * s + 0.022 * c]], RAY, -0.575);
      });
      flat(circle(x, y, 0.105), FRAME, -0.57);
      const glass = flat(circle(x, y, 0.078), DARK_GLASS, -0.56);
      flat([[x - 0.13, y + 0.085], [x + 0.13, y + 0.085], [x + 0.05, y + 0.155], [x - 0.05, y + 0.155]], FRAME, -0.555);
      return { x, y, glass, rays };
    });
    const flags = detail.level ? bunting(left + 0.12, right - 0.12, floor + HEADROOM - 0.09).map(({ x, y, wide }, i) => ({
      x,
      y,
      rim: flat([[-wide - 0.018, 0.018], [0, -0.235], [wide + 0.018, 0.018]], FRAME, -0.553),
      flag: flat([[-wide, 0], [0, -0.2], [wide, 0]], FLAGS[i % FLAGS.length], -0.55),
    })) : [];
    return { home, floor, wall, lanterns, flags };
  });
  const geometry = marks.build();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'lamps';
  const positions = geometry.attributes.position.array;
  const colours = geometry.attributes.color.array;
  for (const { local, start, z } of /** @type {any[]} */ (marks.pieces)) {
    local.forEach(([x, y], i) => positions.set([x, y, z], (start + i) * 3));
  }
  const paint = (piece, colour) => piece.local.forEach((_, i) => colours.set([colour.r, colour.g, colour.b], (piece.start + i) * 3));
  const deep = new Color(earth.deep);
  const top = new Color(earth.deepTop);
  const shade = new Color();

  /** @param {number[]} on how bright each home is, 0 to 1 */
  function set(on) {
    for (const { home, floor, wall, lanterns, flags } of parts) {
      const k = on[home] ?? 0;
      // the same shade as the slot behind it, and warm on top of that
      wall.local.forEach(([, y], i) => {
        shade.copy(deep).lerp(top, Math.max(0, Math.min(1, (y - floor) / HEADROOM))).lerp(WARM, k * (1 - 0.25 * (y - floor)));
        colours.set([shade.r, shade.g, shade.b], (wall.start + i) * 3);
      });
      // The bunting unfolds from its line in the second half of the light.
      const hung = Math.max(0, k * 2 - 1);
      for (const { x, y, rim, flag } of flags) {
        write(positions, rim, (dx, dy) => [x + dx * hung, y + dy * hung, -0.553]);
        write(positions, flag, (dx, dy) => [x + dx * hung, y + dy * hung, -0.55]);
      }
      for (const { x, y, glass, rays } of lanterns) {
        paint(glass, shade.copy(DARK_GLASS).lerp(LIT_GLASS, k));
        for (const ray of rays) write(positions, ray, (dx, dy) => [x + dx * k, y + dy * k, -0.575]);
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  }

  set([]);
  geometry.computeBoundingSphere();
  return {
    mesh,
    set,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
