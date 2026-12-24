/** Pip in the hill, stepped through time, and where every drawn vertex of him is. For his tests. */
import { Group, Vector3 } from 'three';
import { createPip } from '../../src/render/pip/Pip.js';
import { PIP_SIZE } from '../../src/render/travel/gaits/pip.js';

/** @typedef {import('../../src/contracts.js').How} How */

/** @type {How[]} */
export const HOWS = ['stand', 'go', 'gather', 'leap', 'peek', 'climb', 'nest', 'cheer'];
/** @type {(import('../../src/contracts.js').PipMood|null)[]} */
export const MOODS = [null, 'talk', 'cheer', 'point', 'oops', 'tired', 'wave', 'shake'];

export function posedPip({ preset = /** @type {const} */ ('balanced'), calm = false, seed = 7, size = PIP_SIZE } = {}) {
  const pip = createPip({ preset, seed });
  pip.setCalm(calm);
  const holder = new Group();
  holder.scale.setScalar(size);
  holder.add(pip.group);
  const mesh = pip.group.getObjectByName('pip');

  return {
    pip,
    /** Step to a pose, given in world units. @param {any} pose @param {number} [seconds] */
    step(pose, seconds = 1 / 60) {
      for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
        pip.pose?.({
          turn: 0, k: 0, ...pose, x: (pose.x ?? 0) / size, y: (pose.y ?? 0) / size, z: (pose.z ?? 0) / size,
        });
        pip.update(1 / 60);
      }
    },
    /** Every vertex, in world units. */
    vertices() {
      holder.updateMatrixWorld(true);
      const { position } = mesh.geometry.attributes;
      return Array.from({ length: position.count }, (_, i) => (
        mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld)));
    },
    /** The bone that carries a vertex most, for naming the worst. */
    boneOf(i) {
      const { skinIndex, skinWeight } = mesh.geometry.attributes;
      let best = 0;
      for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, best)) best = j;
      return mesh.skeleton.bones[skinIndex.getComponent(i, best)].name;
    },
    bone(name) {
      holder.updateMatrixWorld(true);
      return pip.bones[name].getWorldPosition(new Vector3());
    },
    /** His four paws: front left and right, hind left and right (`toes` carry the hind ones). */
    paws() {
      holder.updateMatrixWorld(true);
      return ['pawL', 'pawR', 'toesL', 'toesR'].map((name) => pip.bones[name].getWorldPosition(new Vector3()));
    },
    dispose: () => pip.dispose(),
  };
}

/**
 * Every pose and mood he can be in, a picture at a time: `see(vertices, label, how, pose)`.
 * With the feet at 0 and looking along z, as his balls are given.
 */
export function everyPose(see, { moodSeconds = 4, every = 0.25 } = {}) {
  const ks = [0, 0.2, 0.4, 0.5, 0.6, 0.8, 1];
  for (const low of [0, 1]) {
    for (const how of HOWS) {
      const made = posedPip();
      const list = how === 'go' ? ks.flatMap((k) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ how, k, low, far: (0.62 * i) / 8 })))
        : how === 'climb' ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ how, k: 1, low, y: (0.44 * i) / 8 }))
          : ks.map((k) => ({ how, k, low }));
      for (const pose of list) {
        made.step(pose, 0.35);
        const floor = pose.y ?? 0;
        const vertices = made.vertices();
        for (const v of vertices) v.y -= floor;
        see(vertices, `${how} k${pose.k} low${low}`, how, pose, made);
      }
      made.dispose();
    }
    // Moods go on in his face, standing and walking.
    for (const mood of MOODS) {
      for (const how of /** @type {How[]} */ (['stand', 'go', 'peek'])) {
        const made = posedPip();
        made.pip.setPose(mood);
        for (let t = 0, i = 0; t < moodSeconds; t += every, i++) {
          const pose = { how, k: 1, low, far: how === 'go' ? t * 0.7 : 0 };
          made.step(pose, every);
          see(made.vertices(), `${how} ${mood} t${t.toFixed(2)} low${low}`, how, pose, made);
        }
        made.dispose();
      }
    }
  }
}
