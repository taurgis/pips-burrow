/**
 * @file The figures of a level: all animals in one drawing, and Pip, who is his
 * own figure, the same outside and in the hill.
 */

import { Group } from 'three';
import { createAnimals } from '../figures/index.js';
import { createPip } from '../pip/Pip.js';
import { PIP_SIZE } from '../travel/gaits/pip.js';

/** @typedef {import('../../contracts.js').Pose} Pose */

/**
 * @param {import('../../contracts.js').Engine} engine
 * @param {any} root
 */
export function createCast(engine, root) {
  /** @type {import('../../contracts.js').Animals|null} */
  let animals = null;
  let made = '';
  /** @type {ReturnType<typeof createPip>|null} */
  let pip = null;
  let pipId = -1;
  let looking = false;
  let calm = false;
  const holder = new Group();
  holder.name = 'pip holder';
  holder.scale.setScalar(PIP_SIZE);
  root.add(holder);

  /** Pip's numbers are in his own size. */
  const his = (/** @type {number} */ v) => v / PIP_SIZE;

  function placePip(/** @type {Pose} */ pose) {
    if (!pip) return;
    const { look, ...rest } = pose;
    // A look that is over is let go, or he would stare at the same place for ever.
    if (looking && !look) pip.look(null);
    looking = Boolean(look);
    pip.pose({
      ...rest, x: his(pose.x), y: his(pose.y), z: his(pose.z),
      ...(look ? { look: [his(look[0]), his(look[1]), his(look[2])] } : {}),
    });
  }

  return {
    /** @param {import('../../contracts.js').Level} level @param {readonly import('../../contracts.js').Figure[]} crew */
    load(level, crew) {
      const key = `${level.id} ${engine.preset}`;
      if (key !== made) {
        if (animals) {
          root.remove(animals.object);
          animals.dispose();
        }
        animals = createAnimals(crew, { preset: engine.preset });
        root.add(animals.object);
        made = key;
      }
      pipId = crew.findIndex((figure) => figure.animal === 'pip');
      if (pipId >= 0 && !pip) {
        pip = createPip({ preset: engine.preset });
        pip.setCalm(calm);
        holder.add(pip.group);
      }
      holder.visible = pipId >= 0;
    },
    get pipId() { return pipId; },
    /** Null until a level with Pip is loaded. */
    get pip() { return pip; },
    /** Everybody for this picture. @param {Map<number, Pose>} poses */
    place(poses) {
      for (const [id, pose] of poses) {
        if (id === pipId) placePip(pose);
        else animals?.set(id, pose);
      }
    },
    /** A finger on somebody outside: Pip answers one on him. Says whether it was him.
     *  @param {import('../../contracts.js').Target} on @param {readonly number[]} [out] who stands outside */
    poke(on, out = []) {
      const his = 'pip' in on || ('who' in on && out[on.who] === pipId);
      if (his) pip?.poke();
      return his;
    },
    /** After `place`, once a frame. While the child holds somebody back or along, Pip starts nothing by himself.
     *  @param {number} dt @param {boolean} [held] */
    update(dt, held = false) {
      pip?.hush(held);
      pip?.update(dt);
      animals?.update(dt, calm);
    },
    setCalm(next) {
      calm = next;
      pip?.setCalm(next);
    },
    dispose() {
      if (animals) {
        root.remove(animals.object);
        animals.dispose();
      }
      pip?.dispose();
      root.remove(holder);
      animals = null;
      pip = null;
    },
  };
}
