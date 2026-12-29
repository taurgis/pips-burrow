/**
 * @file The place behind and round a level, and the hill of that level. The
 * scenery of every place seen is kept; the hill is made new for another level.
 */

import { freeScenery } from '../places/index.js';

/** @typedef {import('../../contracts.js').Place} Place */

/** The line round a figure on the light floor of a tunnel: thinner than the engine's own for such a
 *  floor, or the light animals look drawn over. */
const LINE = 0.03;

/**
 * @param {import('../../contracts.js').Engine} engine
 * @param {any} root
 */
export function createScenery(engine, root) {
  /** @type {Map<string, any>} */
  const built = new Map();
  /** @type {{ key: string, front: ReturnType<Place['front']> }|null} */
  let shown = null;
  let extraClear = false;

  /** The scenery of a place, hidden until a level there is shown. @param {Place} place */
  function make(place) {
    const key = `${place.name} ${engine.preset}`;
    let object = built.get(key);
    if (!object) {
      object = place.build(engine.preset);
      object.visible = false;
      root.add(object);
      built.set(key, object);
    }
    return object;
  }

  function drop() {
    if (!shown) return;
    root.remove(shown.front.object);
    shown.front.dispose();
    shown = null;
  }

  return {
    make,
    /** @param {boolean} on */
    setExtraClear(on) {
      extraClear = on;
      shown?.front.setExtraClear?.(on);
    },
    /**
     * The hill of a level in its place. The same level again (after `rehearse`, or
     * played again) keeps what is there.
     * @param {Place} place
     * @param {import('../../contracts.js').Level} level
     * @param {import('../../contracts.js').Layout} layout
     */
    show(place, level, layout) {
      const object = make(place);
      for (const other of built.values()) other.visible = other === object;
      const key = `${place.name} ${level.id} ${engine.preset}`;
      if (shown?.key === key) return;
      drop();
      const front = place.front(layout, engine.preset);
      front.setExtraClear?.(extraClear);
      root.add(front.object);
      shown = { key, front };
      engine.setPlace?.({ floor: 'light', line: { width: LINE }, mist: front.mist });
    },
    /** The hill on the screen: lamps, mushrooms, what moves and what answers a finger. */
    get front() { return shown?.front ?? null; },
    dispose() {
      drop();
      engine.setPlace?.(null);
      for (const object of built.values()) freeScenery(object);
      built.clear();
    },
  };
}
