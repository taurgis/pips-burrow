/**
 * @file One way on the board (docs/design.md section 4): where nobody may go in,
 * a round red sign with a white bar stands where the arrow of that mouth would
 * be. Like the arrows it faces the viewer, and like them it is away while a push
 * plays, so that it never lies over somebody who comes out. While a finger holds
 * the way from its other end, the sign makes way for the arrow that says: somebody
 * comes out here. A sign that is asked anyway wobbles.
 *
 * Its shape reads without colour too: an arrow is a light disc with a dark point,
 * this is a dark disc with a light bar.
 */

import {
  BoxGeometry, Color, CylinderGeometry, InstancedMesh, MeshBasicMaterial, Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintAll } from '../../engine/geo.js';
import { arrowAt } from '../targets.js';

/** @typedef {import('./index.js').BoardIdea} BoardIdea */
/** @typedef {import('../../../contracts.js').Layout} Layout */
/** @typedef {import('../../../contracts.js').State} State */

/** Half of the sign, with its dark edge; an arrow that rests is 0.21. */
export const SIGN = 0.24;
const EDGE = '#26353f';
const RED = '#c4222f';
const WHITE = '#ffffff';
/** Seconds of a wobble, how far it swings, and how much it grows in calm motion. */
const WOBBLE_S = 0.8;
const SWING = 0.4;
const SWELL = 0.15;

/** The sign, facing +z, round [0, 0, 0]. */
function signShape() {
  const flat = (/** @type {any} */ geometry, /** @type {string} */ colour, /** @type {number} */ z) => {
    geometry.deleteAttribute('uv');
    geometry.deleteAttribute('normal');
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) geometry.dispose();
    plain.translate(0, 0, z);
    return paintAll(plain, colour);
  };
  const disc = (/** @type {number} */ radius, /** @type {number} */ depth) => (
    new CylinderGeometry(radius, radius, depth, 24, 1).rotateX(Math.PI / 2));
  const parts = [
    flat(disc(SIGN, 0.05), EDGE, 0),
    flat(disc(SIGN - 0.04, 0.06), RED, 0.012),
    flat(new BoxGeometry(SIGN * 1.22, SIGN * 0.38, 0.02), EDGE, 0.046),
    flat(new BoxGeometry(SIGN * 1.1, SIGN * 0.27, 0.02), WHITE, 0.052),
  ];
  const whole = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return whole;
}

/** The mouths where nobody goes in. @param {Layout} layout */
export function closedMouths(layout) {
  return layout.hill.ways.flatMap((way, index) => /** @type {const} */ ([0, 1])
    .filter((side) => !way.open[side])
    .map((side) => ({ way: index, side, at: arrowAt(layout, { way: index, side }) })));
}

/** @type {BoardIdea} */
export const ends = {
  name: 'ends',
  uses: (level) => Boolean(level.ends?.some(Boolean)),
  props(level, layout) {
    const signs = closedMouths(layout);
    const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const mesh = new InstancedMesh(signShape(), material, signs.length);
    mesh.name = 'one way signs';
    mesh.frustumCulled = false;
    const dummy = new Object3D();
    const white = new Color(WHITE);
    /** The sign that wobbles, and for how long it has. */
    let shaken = -1;
    let since = 0;
    /** The sign that has made way for an arrow out. */
    let aside = -1;
    let still = false;
    /** While a push plays: the state it leads to, and the seconds that it has left. */
    let away = /** @type {{ to: State, left: number }|null} */ (null);

    function place(/** @type {boolean} */ calm) {
      signs.forEach(({ at }, i) => {
        const k = i === shaken ? since / WOBBLE_S : 0;
        const arch = i === shaken ? Math.sin(Math.PI * k) : 0;
        dummy.position.set(at[0], at[1], at[2]);
        dummy.rotation.set(0, 0, calm ? 0 : Math.sin(k * Math.PI * 6) * arch * SWING);
        dummy.scale.setScalar(i === aside ? 0 : 1 + (calm ? SWELL * arch : 0));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    // Coloured instances, as the arrows are: then both are drawn with one program.
    signs.forEach((_, i) => mesh.setColorAt(i, white));
    place(false);

    return {
      object: mesh,
      turn(turn, story) {
        away = { to: story.backwards ? turn.before : turn.state, left: story.end };
        shaken = -1;
        mesh.visible = false;
      },
      exit(mouth) {
        const next = signs.findIndex((sign) => sign.way === mouth?.way && sign.side === mouth.side);
        if (next === aside) return;
        aside = next;
        place(still);
      },
      refuse(push) {
        shaken = signs.findIndex((sign) => sign.way === push.way && sign.side === push.side);
        since = 0;
      },
      update(_picture, state, dt, calm) {
        still = calm;
        if (away) {
          away.left -= dt;
          // A finger may end a push before its time: then the state is there already.
          if (state === away.to || away.left <= 0) {
            away = null;
            mesh.visible = true;
          }
        }
        if (shaken < 0) return;
        since += dt;
        if (since >= WOBBLE_S) shaken = -1;
        place(calm);
      },
      dispose() {},
    };
  },
};
