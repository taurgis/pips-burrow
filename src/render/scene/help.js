/**
 * @file Pip's first step of help: the tunnel where something can be done lights
 * up, a frame along its floor and along its roof, so that it covers nobody. The
 * second step lights one arrow (things.js), the third is a push.
 */

import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** @typedef {import('../../contracts.js').Layout} Layout */

/** How thick the frame is, and how far it lies in front of the floors. */
const LINE = 0.07;
const FRONT = 0.5;
/** From a floor to the underside of what is above it. */
const HIGH = 1.06;
const PULSE_S = 1.1;

/** The frame of one way: round each of its tunnels. @param {Layout} layout @param {number} way */
function frameOf(layout, way) {
  const { rows: [first, last], kind, column } = layout.hill.ways[way];
  const parts = [];
  const rows = kind === 'bend' ? [first, last] : layout.hill.rows.map((_, r) => r).filter((r) => r >= first && r <= last);
  for (const row of rows) {
    const spots = layout.hill.rows[row].map((spot) => layout.spots[spot]);
    const floor = spots[0][1];
    let from = Math.min(...spots.map(([x]) => x)) - 0.9;
    let to = Math.max(...spots.map(([x]) => x)) + 0.9;
    // A shaft lights up its column only.
    if (kind === 'shaft' && column !== undefined) {
      const at = layout.mouths[way][0][0];
      from = at - 0.55;
      to = at + 0.55;
    }
    const middle = (from + to) / 2;
    for (const y of [floor - LINE, floor + HIGH]) parts.push(new BoxGeometry(to - from, LINE, 0.02).translate(middle, y, FRONT));
    for (const x of [from, to]) parts.push(new BoxGeometry(LINE, HIGH + 2 * LINE, 0.02).translate(x, floor + (HIGH - LINE) / 2, FRONT));
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

/** @param {any} root */
export function createHelp(root) {
  const material = new MeshBasicMaterial({ color: 0xffd21f, toneMapped: false });
  const bright = material.color.clone();
  const pale = bright.clone().lerp(bright.clone().set(0xffffff), 0.65);
  /** @type {Mesh|null} */
  let mesh = null;
  let shown = '';
  let t = 0;

  function drop() {
    if (mesh) {
      root.remove(mesh);
      mesh.geometry.dispose();
    }
    mesh = null;
    shown = '';
  }

  return {
    /** @param {Layout} layout @param {number|null} way */
    show(layout, way) {
      const key = way === null ? '' : `${layout.hill.level.id} ${way}`;
      if (key === shown) return;
      drop();
      if (way === null) return;
      mesh = new Mesh(frameOf(layout, way), material);
      mesh.name = 'help';
      root.add(mesh);
      shown = key;
      t = 0;
    },
    /** @param {number} dt @param {boolean} calm */
    update(dt, calm) {
      if (!mesh) return;
      t += dt;
      const k = calm ? 0 : (1 - Math.cos((t / PULSE_S) * 2 * Math.PI)) / 2;
      material.color.copy(bright).lerp(pale, k);
    },
    dispose() {
      drop();
      material.dispose();
    },
  };
}
