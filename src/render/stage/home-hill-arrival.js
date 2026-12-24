/**
 * @file A guest that moves into Pip's hill: its home swells up out of the ground
 * with crumbs of earth flying, and it comes (the guest's own `arrive`), digs and
 * takes it. The home is up before the guest is near it.
 */

import { InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { blob, DETAIL, soft } from '../engine/geo.js';
import { plainMaterial } from '../engine/materials.js';

/** How long the home takes to come up out of the ground. */
export const RISE_S = 0.9;
const CRUMBS = 16;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** Up, a little past, and settled: never taller than it will be. */
const rise = (k) => 1 - (1 - clamp01(k)) ** 3;

/**
 * The bones that come up with the home: the home, and whoever lives in it such
 * as young ones in the hole (`living` of the guest's kind).
 */
const rising = (guest, living) => guest.object.children[0]?.skeleton?.bones
  .filter((bone) => bone.name === 'home' || living.includes(bone.name)) ?? [];

/**
 * The way of one guest at a time.
 * @param {import('three').Scene} scene
 * @param {(name: import('../../contracts.js').GuestSound) => void} sound what it is heard doing
 */
export function createArrival(scene, sound) {
  const crumb = blob({ c: [0, 0, 0], r: [0.045, 0.035, 0.04], seg: DETAIL.saver.tiny }, soft('#a87e52'));
  const dust = new InstancedMesh(crumb, plainMaterial, CRUMBS);
  dust.frustumCulled = false;
  dust.visible = false;
  scene.add(dust);
  const matrix = new Matrix4();
  /** @type {{ figure: any, bones: any[], at: number, x: number, y: number, z: number, wide: number }|null} */
  let going = null;

  function pose(at) {
    going.figure.pose('arrive', at);
    // Shrunk towards the ground only: what is in it keeps its place in it.
    const k = Math.max(0.001, rise(at / RISE_S));
    for (const bone of going.bones) {
      bone.position.y *= k;
      bone.scale.y *= k;
    }
  }

  /** Earth that flies up round the home while it rises. */
  function crumbs(at) {
    const k = at / (RISE_S * 1.3);
    dust.visible = k > 0 && k < 1;
    if (!dust.visible) return;
    const { x, y, z, wide } = going;
    for (let i = 0; i < CRUMBS; i += 1) {
      const side = i % 2 ? 1 : -1;
      const out = wide * (0.55 + (i % 5) * 0.08) + k * (0.15 + (i % 3) * 0.08);
      const up = 4 * k * (1 - k) * (0.18 + (i % 4) * 0.1);
      const big = 1 - k * 0.6;
      matrix.compose(
        new Vector3(x + side * out, y + up, z - 0.2 + ((i % 7) / 7) * 0.5), new Quaternion(), new Vector3(big, big, big),
      );
      dust.setMatrixAt(i, matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  }

  function stop() {
    dust.visible = false;
    going = null;
  }

  return {
    /** Who is on the way, or null. */
    get figure() { return going?.figure ?? null; },
    /** How long it has been on its way. */
    get at() { return going?.at ?? 0; },
    /**
     * @param {any} figure a guest @param {{ x: number, y: number, z: number }} spot where it lives
     * @param {number} wide half the width of what it covers
     * @param {string[]} [living] who else lives in its home
     */
    start(figure, spot, wide, living = []) {
      going = { figure, bones: rising(figure, living), at: 0, x: spot.x, y: spot.y, z: spot.z, wide };
      pose(0);
      crumbs(0);
    },
    /** @param {number} dt @returns {boolean} it has arrived */
    update(dt) {
      const { arrive } = going.figure;
      const from = going.at;
      going.at += dt;
      for (const [at, name] of arrive.sounds) if (at >= from && at < going.at) sound(name);
      pose(Math.min(going.at, arrive.long));
      crumbs(going.at);
      if (going.at < arrive.long) return false;
      stop();
      return true;
    },
    stop,
    dispose() {
      stop();
      dust.removeFromParent();
      crumb.dispose();
      dust.dispose();
    },
  };
}
