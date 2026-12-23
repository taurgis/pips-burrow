/**
 * @file Puffs of earth where somebody comes out and lands, and confetti at the
 * end of a level: one drawing of little squares. None of it in calm motion.
 */

import {
  Color, DoubleSide, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry,
} from 'three';

/** @typedef {import('../../contracts.js').Point} Point */

const MOST = 90;
const EARTH = [0x8a5a33, 0xa8734a, 0xc99b6b];
const PARTY = [0xff5a5f, 0xffc93c, 0x3bb273, 0x3a86ff, 0xb678ff];

/** @param {any} root */
export function createEffects(root) {
  const geometry = new PlaneGeometry(1, 1);
  const material = new MeshBasicMaterial({ side: DoubleSide, toneMapped: false });
  const mesh = new InstancedMesh(geometry, material, MOST);
  mesh.name = 'effects';
  mesh.frustumCulled = false;
  mesh.visible = false;
  const paint = new Color();
  for (let i = 0; i < MOST; i += 1) mesh.setColorAt(i, paint.set(0xffffff));
  root.add(mesh);
  const dummy = new Object3D();
  /** @type {{ at: number[], speed: number[], pull: number, size: number, colour: number, t: number, long: number }[]} */
  let bits = [];
  let n = 0;
  /** The same numbers each time, so that a picture can be made twice. */
  const rnd = () => {
    n += 1;
    const v = Math.sin(n * 91.7) * 43758.5453;
    return v - Math.floor(v);
  };

  function add(bit) {
    bits.push(bit);
    if (bits.length > MOST) bits = bits.slice(-MOST);
  }

  return {
    /** Earth flies up at somebody's feet. @param {Point} at */
    puff([x, y, z]) {
      for (let i = 0; i < 9; i += 1) {
        const a = rnd() * Math.PI * 2;
        add({
          at: [x, y + 0.04, z], speed: [Math.cos(a) * (0.4 + rnd() * 0.5), 0.5 + rnd() * 0.7, Math.sin(a) * 0.3],
          pull: 3.4, size: 0.05 + rnd() * 0.05, colour: EARTH[i % EARTH.length], t: 0, long: 0.4 + rnd() * 0.2,
        });
      }
    },
    /** Confetti over the hill. @param {number} half half of its width @param {number} top */
    confetti(half, top) {
      for (let i = 0; i < 70; i += 1) {
        add({
          at: [(rnd() * 2 - 1) * (half + 0.4), top - rnd() * 1.2, 1.3 + rnd() * 0.6],
          speed: [(rnd() - 0.5) * 0.5, -0.5 - rnd() * 0.6, 0],
          pull: 0.25, size: 0.08 + rnd() * 0.05, colour: PARTY[i % PARTY.length], t: -rnd() * 0.5, long: 2.2 + rnd(),
        });
      }
    },
    clear() {
      bits = [];
      mesh.visible = false;
    },
    get active() { return bits.length > 0; },
    /** @param {number} dt */
    update(dt) {
      if (!bits.length) {
        mesh.visible = false;
        return;
      }
      for (const bit of bits) bit.t += dt;
      bits = bits.filter((bit) => bit.t < bit.long);
      let count = 0;
      for (const { at, speed, pull, size, colour, t, long } of bits) {
        if (t < 0) continue;
        dummy.position.set(at[0] + speed[0] * t, at[1] + speed[1] * t - (pull * t * t) / 2, at[2] + speed[2] * t);
        dummy.rotation.set(t * 7 * speed[0], t * 5, size * 90);
        dummy.scale.setScalar(size * Math.min(1, (long - t) * 4));
        dummy.updateMatrix();
        mesh.setMatrixAt(count, dummy.matrix);
        mesh.setColorAt(count, paint.set(colour));
        count += 1;
      }
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      root.remove(mesh);
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
