/**
 * @file Two rooms on the board: the homes are the left and the right half of two
 * tunnels. A post stands in the middle from the roof down, and each half is
 * painted its own way, rose with stripes on the left and blue with dots on the
 * right, so that they differ also without colour. The paint is only the marks:
 * the wall between them is the lamps', which light the room (places/lamps.js).
 * All of it is flat, within the blocks of `layout.solids`: against the back
 * wall, and on the front of the floors, where nobody comes. Where a ladder
 * passes there is nothing.
 */

import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import { COLUMN, HOLE } from '../../../shared/layout.js';
import { ROOF, WALL_Z } from '../../places/anchors.js';
import { roundRect, sheet } from '../../places/shapes.js';
import { DETAIL } from '../../engine/geo.js';

/** @typedef {import('../../../contracts.js').Layout} Layout */

/** The paint of the two sides: [left, right], on the wall and, deeper, on the floors. */
const PAINT = ['#bd6f80', '#6f93bd'];
const STRIP = ['#c4677c', '#5f8ac0'];
const MARK = '#fff4e6';
const POST = { edge: '#3b2416', wood: '#d9a066', light: '#f2c48c' };
/** Depths: the paint lies on the lamps' wall and behind their lanterns; the post stands before the paint. */
const ON_WALL = WALL_Z + 0.028;
const POST_Z = WALL_Z + 0.064;
/** Just before the front of a floor (places/hill.js). */
const ON_FLOOR = 0.452;
/** A floor's front reaches this far under it. */
const SLAB = 0.38;

const circle = (cx, cy, r, count) => /** @type {[number, number][]} */ (Array.from({ length: count }, (_, i) => (
  [cx + Math.cos((i / count) * Math.PI * 2) * r, cy + Math.sin((i / count) * Math.PI * 2) * r])));

const rect = (x0, y0, x1, y1) => /** @type {[number, number][]} */ ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);

/** Each half of each tunnel: its floor and from where to where it goes. @param {Layout} layout */
export function halvesOf(layout) {
  return layout.hill.rows.flatMap((row) => {
    const xs = row.map((spot) => layout.spots[spot][0]);
    const floor = layout.spots[row[0]][1];
    const [from, to] = [Math.min(...xs) - COLUMN / 2, Math.max(...xs) + COLUMN / 2];
    const middle = (from + to) / 2;
    return [{ side: 0, floor, from, to: middle }, { side: 1, floor, from: middle, to }];
  });
}

/** From where to where there is no ladder between `x0` and `x1`. @param {number[]} ladders x of each */
function between(x0, x1, ladders) {
  const spans = [];
  let left = x0;
  for (const x of [...ladders].sort((a, b) => a - b)) {
    if (x - HOLE > left) spans.push([left, Math.min(x - HOLE, x1)]);
    left = Math.max(left, x + HOLE);
  }
  if (x1 > left) spans.push([left, x1]);
  return spans.filter(([from, to]) => to - from > 0.02);
}

/** @type {import('./index.js').BoardIdea} */
export const rooms = {
  name: 'rooms',
  uses: (level) => Boolean(level.rooms),
  props(level, layout, preset) {
    const detail = DETAIL[preset];
    const marks = sheet();
    const ladders = layout.hill.ways.flatMap((way, i) => (way.kind === 'shaft' ? [layout.mouths[i][0][0]] : []));
    // A mark that would reach into the way of a ladder is left out; a long strip is cut there.
    const flat = (outline, colour, z) => {
      const xs = outline.map(([x]) => x);
      const [low, high] = [Math.min(...xs), Math.max(...xs)];
      if (ladders.every((x) => high <= x - HOLE || low >= x + HOLE)) Object.assign(marks.add(outline, colour), { z });
    };
    const strip = (x0, y0, x1, y1, colour, z) => {
      for (const [from, to] of between(x0, x1, ladders)) flat(rect(from, y0, to, y1), colour, z);
    };
    const count = detail.level ? 12 : 8;
    const halves = halvesOf(layout);
    for (const { side, floor, from, to } of halves) {
      // Clear of the post in the middle and of the round end of the tunnel.
      const [x0, x1] = side ? [from + 0.12, to - 0.1] : [from + 0.1, to - 0.12];
      const width = x1 - x0;
      if (side) {
        // Dots, in two rows that stand between each other.
        for (let row = 0; row < 3; row += 1) {
          const across = row % 2 ? 4 : 5;
          for (let i = 0; i < across; i += 1) {
            const x = x0 + (width * (i + (row % 2 ? 1 : 0.5))) / 5;
            flat(circle(x, floor + 0.3 + row * 0.27, 0.078, count), PAINT[1], ON_WALL);
          }
        }
      } else {
        // Stripes from the floor up, shorter at the round end.
        for (let i = 0; i < 5; i += 1) {
          const x = x0 + (width * (i + 0.5)) / 5;
          const top = floor + (i === 0 ? 0.88 : 1.0);
          flat(roundRect(x - 0.065, floor + 0.04, x + 0.065, top, 0.06, detail), PAINT[0], ON_WALL);
        }
      }
      // The same on the front of the floor, where nobody ever stands before it.
      const [a, b] = [from + 0.07, to - 0.07];
      const [low, high] = [floor - 0.33, floor - 0.13];
      strip(a, low, b, high, POST.edge, ON_FLOOR - 0.002);
      strip(a + 0.025, low + 0.025, b - 0.025, high - 0.025, STRIP[side], ON_FLOOR);
      for (let x = a + 0.2; x < b - 0.12; x += 0.3) {
        flat(side ? circle(x, (low + high) / 2, 0.048, count)
          : [[x - 0.035, low + 0.025], [x + 0.035, low + 0.025], [x + 0.095, high - 0.025], [x + 0.025, high - 0.025]], MARK, ON_FLOOR + 0.002);
      }
    }
    // The post: in every tunnel, and over the floors and the roof, so that it runs through.
    for (const { side, floor, to } of halves) {
      if (side) continue;
      flat(rect(to - 0.085, floor, to + 0.085, floor + ROOF - 0.02), POST.edge, POST_Z - 0.004);
      flat(rect(to - 0.055, floor, to + 0.055, floor + ROOF - 0.02), POST.wood, POST_Z - 0.002);
      flat(rect(to - 0.03, floor, to - 0.008, floor + ROOF - 0.02), POST.light, POST_Z);
      // over the front of the floor under it
      flat(rect(to - 0.11, floor - SLAB + 0.02, to + 0.11, floor), POST.edge, ON_FLOOR + 0.003);
      flat(rect(to - 0.075, floor - SLAB + 0.05, to + 0.075, floor - 0.025), POST.wood, ON_FLOOR + 0.004);
    }
    const top = halves.reduce((most, one) => (one.floor > most.floor ? one : most), halves[0]);
    const middle = top.side ? top.from : top.to;
    // and on the roof of the top tunnel
    flat(rect(middle - 0.11, top.floor + ROOF + 0.002, middle + 0.11, top.floor + ROOF + 0.19), POST.edge, 0.352);
    flat(rect(middle - 0.075, top.floor + ROOF + 0.01, middle + 0.075, top.floor + ROOF + 0.16), POST.wood, 0.354);

    const geometry = marks.build();
    const positions = geometry.attributes.position.array;
    for (const { local, start, z } of /** @type {any[]} */ (marks.pieces)) {
      local.forEach(([x, y], i) => positions.set([x, y, z], (start + i) * 3));
    }
    geometry.computeBoundingSphere();
    const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false });
    const mesh = new Mesh(geometry, material);
    mesh.name = 'rooms';
    const object = new Group();
    object.name = 'two rooms';
    object.add(mesh);
    return { object, dispose() {} };
  },
};
