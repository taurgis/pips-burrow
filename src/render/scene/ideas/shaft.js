/**
 * @file The shaft on the board (design.md section 4): a ladder against the back wall that sticks out
 * above the hill, the frame of a gate round its foot, the cut edges of the floors it goes through, and
 * the lids over its holes, which slide open while somebody climbs through. Where all of it stands is
 * `layout.shafts` and `layout.hatches`, so that the travels and the gap test know it too. With two
 * shafts the first has round signs and the second pointed ones, so that they differ without colour.
 */

import { Group, InstancedMesh, Matrix4, Vector3 } from 'three';
import { DETAIL } from '../../engine/geo.js';
import { plainMaterial } from '../../engine/materials.js';
import { solidMesh } from '../../places/hill.js';
import { glue, plate } from '../../places/shapes.js';
import { flatRect, flatShape } from '../flat.js';

/** @typedef {import('../../../contracts.js').Layout} Layout */
/** @typedef {(typeof DETAIL)['high']} Detail */

/** A dark rim round dark wood, so that the ladder reads in grey against the light back of a tunnel. */
const RIM = '#3d2410';
export const WOOD = '#7d4a22';
const FRAME = '#a8703a';
const DARK = '#2a190c';
const LID = '#b98048';
/** The signs of the first and the second shaft: a yellow round one, a blue pointed one. */
const SIGNS = [
  { colour: '#ffd23e', outline: (r) => Array.from({ length: 12 }, (_, i) => at(r, (i / 12) * Math.PI * 2)) },
  { colour: '#9fd8ff', outline: (r) => [at(r * 1.3, Math.PI / 2), at(r * 1.2, Math.PI * 1.17), at(r * 1.2, -Math.PI * 0.17)] },
];
/** Between two rungs, and how far the rails are from the middle. */
const RUNG = 0.24;
const RAIL = 0.245;

const at = (r, a) => /** @type {[number, number]} */ ([Math.cos(a) * r, Math.sin(a) * r]);
const moved = (points, x, y) => points.map(([px, py]) => /** @type {[number, number]} */ ([px + x, py + y]));

/** A bar with a dark rim: the rim behind, the wood a little in front of it. */
function bar(x0, y0, x1, y1, [z0, z1], colour) {
  const rim = 0.014;
  return [
    flatRect(x0, y0, x1, y1, z0 + (z1 - z0) * 0.6, RIM),
    flatRect(x0 + rim, y0 + rim, x1 - rim, y1 - rim, z1, colour),
  ];
}

/** A round or a pointed sign at [x, y], its front at `z1`. */
function sign(which, x, y, r, [z0, z1]) {
  const { colour, outline } = SIGNS[which % SIGNS.length];
  return [
    flatShape(moved(outline(r), x, y), z0 + (z1 - z0) * 0.8, RIM),
    flatShape(moved(outline(r * 0.68), x, y), z1, colour),
  ];
}

/** An arch on two legs: its outline from the foot of the left leg over the top to the right one. */
function arch(x, ground, half, top, detail) {
  const steps = 5 + detail.level * 3;
  const spring = top - half * 0.7;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = Math.PI - (i / steps) * Math.PI;
    return /** @type {[number, number]} */ ([x + Math.cos(a) * half, spring + Math.sin(a) * half * 0.7]);
  }).reduce((list, point) => [...list, point], [/** @type {[number, number]} */ ([x - half, ground])])
    .concat([[x + half, ground]]);
}

/** Everything of one shaft that stands still. */
function still(shaft, which, detail) {
  const [[x0, ground, back], [x1, top, front]] = shaft.ladder;
  const x = (x0 + x1) / 2;
  const deep = front - back;
  const layer = (k) => /** @type {[number, number]} */ ([back, back + deep * k]);
  const [[gx0], [gx1, gateTop]] = shaft.gate;
  const half = (gx1 - gx0) / 2;
  const outer = arch(x, ground, half, gateTop, detail);
  const inner = arch(x, ground, half - 0.11, gateTop - 0.14, detail);
  const rungs = [];
  for (let y = ground + 0.2; y < top - 0.18; y += RUNG) rungs.push(y);
  return [
    // the gate: a dark opening in a wooden frame, with its sign on top
    flatShape(inner, back + deep * 0.2, DARK),
    flatShape([...outer, ...inner.slice().reverse()], back + deep * 0.45, FRAME),
    ...sign(which, x, gateTop - 0.11, 0.105, layer(1)),
    ...rungs.flatMap((y) => bar(x - RAIL, y - 0.028, x + RAIL, y + 0.028, layer(0.8), WOOD)),
    ...[-RAIL, RAIL].flatMap((side) => [
      ...bar(x + side - 0.036, ground, x + side + 0.036, top - 0.05, layer(0.9), WOOD),
      ...sign(which, x + side, top - 0.062, 0.048, layer(1)),
    ]),
    ...shaft.edges.flatMap(([[ex0, ey0, ez0], [ex1, ey1, ez1]]) => bar(ex0, ey0, ex1, ey1, [ez0, ez1], FRAME)),
  ];
}

/**
 * One half of a lid, 1 wide from x 0, its top at y 0: the two halves of a hole slide apart.
 * @param {number} thick @param {number} back @param {number} front @param {Detail} detail
 */
function halfLid(thick, back, front, detail) {
  const [low, high] = [-thick, -0.004];
  const lines = [[0, low, 1, low + 0.022], [0, high - 0.022, 1, high],
    ...(detail.level ? [[0, low, 0.05, high], [0.95, low, 1, high]] : [])];
  return glue([
    plate([[0, low], [1, low], [1, high], [0, high]], { z0: back, z1: front - 0.012, detail }, LID),
    ...lines.map(([x0, y0, x1, y1]) => flatRect(x0, y0, x1, y1, front - 0.004, RIM)),
  ]);
}

const matrix = new Matrix4();
const place = new Vector3();

/** The lids of every hole, as one drawing. @param {Layout} layout @param {Detail} detail */
function lids(layout, detail) {
  const holes = layout.hatches ?? [];
  const [[, low, back], [, high, front]] = holes[0];
  const mesh = new InstancedMesh(halfLid(high - low, back, front, detail), plainMaterial, holes.length * 2);
  mesh.name = 'shaft lids';
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const shown = holes.map(() => -1);

  /** @param {readonly number[]} hatches how far each lid is open */
  function set(hatches) {
    holes.forEach(([[x0], [x1, top]], i) => {
      const open = hatches[i] ?? 0;
      if (open === shown[i]) return;
      shown[i] = open;
      const half = ((x1 - x0) / 2) * (1 - open);
      [x0, x1 - half].forEach((x, side) => {
        matrix.makeScale(half, half > 0 ? 1 : 0, half > 0 ? 1 : 0).setPosition(place.set(x, top, 0));
        mesh.setMatrixAt(i * 2 + side, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
  set([]);
  return { mesh, set };
}

/** One lid, made once, to have the shader of the lids ready before the first shaft. */
let warmed = null;

/** @type {import('./index.js').BoardIdea} */
export const shaft = {
  name: 'shaft',
  uses: (level) => !!level.shafts?.length,
  *steps(preset, compile) {
    warmed ??= new InstancedMesh(halfLid(0.1, -0.5, 0.4, DETAIL[preset]), plainMaterial, 1);
    yield compile(warmed);
  },
  props(level, layout, preset) {
    const detail = DETAIL[preset];
    const parts = (layout.shafts ?? []).flatMap((one, i) => still(one, i, detail));
    const object = new Group();
    object.name = 'shaft';
    object.add(solidMesh(parts, 'shaft wood', false));
    const covers = lids(layout, detail);
    object.add(covers.mesh);
    return { object, update: (picture) => covers.set(picture.hatches), dispose: () => covers.mesh.dispose() };
  },
};
