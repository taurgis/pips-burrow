/**
 * @file Pip's own sign on the grass (docs/design.md section 5): a board with his
 * face, two faces where the squirrel has to be outside too. It lights up, with
 * rays round it, as soon as they are out: with the lamps of the tunnels,
 * everything lit means done. Where it stands is `Layout.spot`, so that nobody
 * walks through it.
 */

import { Group, Mesh } from 'three';
import { DETAIL } from '../engine/geo.js';
import { faceParts, glue } from './badge-face.js';
import { flatRect, flatShape } from './flat.js';

const EDGE = '#26353f';
const POST = '#5b3a1e';
const WOOD = '#f0c98c';
const LIT = '#ffe98a';
const RAY = '#ffe25c';
/** Seconds to light up, and to go out. */
const LIGHT_S = 0.25;
/** Two faces stand this far apart. */
const APART = 0.56;

/**
 * @param {NonNullable<import('../../contracts.js').Layout['spot']>} spot
 * @param {Object} deps
 * @param {import('../../contracts.js').QualityPreset} deps.preset
 * @param {import('three').Material} deps.material one that shows the colours as they are
 */
export function createSpot(spot, { preset, material }) {
  const { x, y, z, half, friends } = spot;
  const detail = DETAIL[preset === 'saver' ? 'balanced' : 'high'];
  const object = new Group();
  object.name = 'pip sign';
  object.position.set(x, y, z);

  const faces = friends.flatMap((animal, i) => {
    const parts = faceParts({ animal }, detail);
    for (const part of parts) part.translate((i - (friends.length - 1) / 2) * APART, 0.02, 0.03);
    return parts;
  });
  const board = new Mesh(glue([
    flatRect(-0.05, -0.72, 0.05, -0.2, 0, POST),
    flatRect(-half - 0.04, -0.33, half + 0.04, 0.33, 0.01, EDGE),
    flatRect(-half, -0.29, half, 0.29, 0.015, WOOD),
    ...faces,
  ]), material);
  const glow = new Mesh(glue([flatRect(-half, -0.29, half, 0.29, 0.02, LIT)]), material);
  const rays = new Mesh(glue(Array.from({ length: 11 }, (_, i) => {
    const at = (i / 10) * Math.PI;
    const [c, s] = [Math.cos(at), Math.sin(at)];
    const [rx, ry] = [(half + 0.1) * c, 0.2 + 0.2 * s];
    return flatShape([[rx + 0.03 * s, ry - 0.03 * c], [rx + 0.15 * c, ry + 0.15 * s], [rx - 0.03 * s, ry + 0.03 * c]], 0.005, RAY);
  })), material);
  glow.name = 'pip sign light';
  rays.name = 'pip sign rays';
  object.add(board, glow, rays);

  let k = 0;
  let want = 0;
  /** A level opens with it as it is. */
  let fresh = true;
  function show() {
    glow.visible = k > 0.5;
    rays.visible = k > 0.05;
    rays.scale.set(k, k, 1);
  }
  show();

  return {
    object,
    /** @param {boolean} on @param {boolean} calm at once */
    set(on, calm) {
      want = on ? 1 : 0;
      if (calm || fresh) {
        fresh = false;
        k = want;
        show();
      }
    },
    /** @param {number} dt */
    update(dt) {
      if (k === want) return;
      k = want > k ? Math.min(1, k + dt / LIGHT_S) : Math.max(0, k - dt / LIGHT_S);
      show();
    },
    get busy() { return k !== want; },
    dispose() {
      for (const mesh of [board, glow, rays]) mesh.geometry.dispose();
      object.clear();
    },
  };
}
