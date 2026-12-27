/**
 * @file Who goes in and who comes out, as faces at the two mouths of a way
 * (docs/design.md section 5): a round yellow badge at the way in, an orange one
 * with its point outwards at the way out. They stay while a finger holds, and
 * for a moment after a quick tap. Colour is never the only difference: the point
 * is. And the face that goes along under a finger that drags the one outside, and
 * Pip's sign (spot.js).
 */

import { CylinderGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { DETAIL, paintAll } from '../engine/geo.js';
import { faceParts, glue } from './badge-face.js';
import { flatShape } from './flat.js';
import { createSpot } from './spot.js';
import { arrowsOf, exitOf } from './targets.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Figure} Figure */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {import('../../contracts.js').Point} Point */

const EDGE = '#26353f';
const IN = '#ffd23e';
const OUT = '#ff8a1f';
const PAPER = '#fffdf6';
const TURN = { right: 0, up: Math.PI / 2, left: Math.PI, down: -Math.PI / 2 };
/** Seconds that both faces stay after a push has begun, so that a quick tap shows them too. */
export const STAY_S = 0.9;
/** The share of a push after which who comes out is there, and the sign may light up. */
const LATE = 0.8;
/** A badge grows to this size, and takes this long to come and to go. */
const SIZE = 0.84;
const COME_S = 0.12;
const GO_S = 0.15;
/** How far a badge at the side stands towards the middle, so that its point stays on a phone's screen. */
const INWARD = { in: 0.1, out: 0.2 };
/** The face under a finger hangs a little above it, in the plane in front of everybody. */
export const CARRY_Z = 1.55;
const ABOVE = 0.45;

/** A round disc with a dark rim and a light middle. */
function disc(colour) {
  return [[0.4, 0, EDGE], [0.365, 0.012, colour], [0.3, 0.024, PAPER]].map(([radius, z, paint]) => paintAll(
    new CylinderGeometry(radius, radius, 0.02, 32).rotateX(Math.PI / 2).translate(0, 0, /** @type {number} */ (z)),
    /** @type {string} */ (paint),
  ));
}

/** The point of a badge, to the right. */
const pointOf = (colour) => glue([
  flatShape([[0.3, 0.24], [0.66, 0], [0.3, -0.24]], -0.004, EDGE),
  flatShape([[0.33, 0.165], [0.585, 0], [0.33, -0.165]], 0.013, colour),
]);

/** Everybody outside belongs there: then Pip's sign lights up. */
const home = (/** @type {readonly Figure[]} */ crew, /** @type {State} */ state) => state.out.every(
  (id) => crew[id]?.animal === 'pip' || crew[id]?.animal === 'squirrel',
);

/** @param {{ preset: import('../../contracts.js').QualityPreset }} engine @param {Group} root */
export function createPins({ preset }, root) {
  const detail = DETAIL[preset === 'saver' ? 'balanced' : 'high'];
  const object = new Group();
  object.name = 'pins';
  root.add(object);
  /** The colours as they are, without light. */
  const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  /** @type {ReturnType<typeof createSpot>|null} */
  let spot = null;
  /** A disc with a face on it, made once for each colour and face. @type {Map<string, any>} */
  const faces = new Map();
  const points = { in: pointOf(IN), out: pointOf(OUT) };

  function badgeOf(/** @type {string} */ colour, /** @type {Figure} */ who) {
    const key = `${colour} ${who.animal} ${Boolean(who.little)}`;
    let made = faces.get(key);
    if (!made) {
      const face = faceParts(who, detail);
      for (const part of face) part.translate(0, 0, 0.04);
      made = glue([...disc(colour), ...face]);
      faces.set(key, made);
    }
    return made;
  }

  function badge(/** @type {string} */ name, /** @type {'in'|'out'} */ kind) {
    const group = new Group();
    group.name = name;
    const point = new Mesh(points[kind], material);
    const face = new Mesh(undefined, material);
    point.name = `${name} point`;
    face.name = `${name} face`;
    group.add(point, face);
    group.visible = false;
    object.add(group);
    return { group, point, face, colour: kind === 'in' ? IN : OUT, k: 0, want: false };
  }
  const pins = { in: badge('pin in', 'in'), out: badge('pin out', 'out'), hand: badge('pin hand', 'in') };
  pins.hand.point.visible = false;

  function size(/** @type {ReturnType<typeof badge>} */ pin) {
    pin.group.visible = pin.k > 0.02;
    pin.group.scale.setScalar(pin.k * SIZE);
  }

  /**
   * @param {ReturnType<typeof badge>} pin
   * @param {{ at: Point, way?: keyof typeof TURN, who: Figure|undefined }|null} now
   * @param {boolean} calm all there at once
   */
  function set(pin, now, calm) {
    pin.want = Boolean(now?.who);
    if (now?.who) {
      pin.group.position.set(now.at[0], now.at[1], now.at[2]);
      pin.point.rotation.z = now.way ? TURN[now.way] : 0;
      pin.face.userData.who = now.who.animal;
      pin.face.geometry = badgeOf(pin.colour, now.who);
      pin.k = calm ? 1 : Math.max(pin.k, 0.55);
    } else if (calm) pin.k = 0;
    size(pin);
  }

  /** Where the badge of a mouth stands. */
  function mouthOf(/** @type {Point} */ [x, y, z], way, /** @type {'in'|'out'} */ kind) {
    const inward = way === 'right' || way === 'left' ? -Math.sign(x) * INWARD[kind] : 0;
    return /** @type {Point} */ ([x + inward, y + 0.06, z + 0.35]);
  }

  function unload() {
    if (!spot) return;
    object.remove(spot.object);
    spot.dispose();
    spot = null;
  }

  return {
    /** Pip's sign of a level that opens. */
    load(/** @type {Layout} */ layout) {
      unload();
      if (!layout.spot) return;
      spot = createSpot(layout.spot, { preset, material });
      object.add(spot.object);
    },
    /**
     * The two badges of this frame, of the way that is held or of the push that has just begun, and
     * whether the sign is lit.
     * @param {{ layout: Layout, crew: readonly Figure[], state: State, calm: boolean,
     *   move: { backwards: boolean, t: number, from: State, to: State, plan: { end: number },
     *     turn: import('../../contracts.js').Turn }|null,
     *   held: import('../../contracts.js').Push|null, peek: import('../../contracts.js').Peek|null }} now
     */
    paint({ layout, crew, state, calm, move, held, peek }) {
      // While somebody is on the way it is lit only if it was and stays so; it comes on as they arrive.
      const late = move && move.t > move.plan.end * LATE;
      spot?.set(move ? home(crew, move.to) && (Boolean(late) || home(crew, move.from)) : home(crew, state), calm);
      const early = move && !move.backwards && move.t < STAY_S;
      const push = early ? move.turn.push : (!move && held) || null;
      const from = early ? move.from : state;
      let comes = null;
      if (early) comes = move.turn.popped;
      else if (peek?.ok) comes = peek.popped;
      // A way that is not there has no mouth, and nothing is shown.
      const mouth = push && arrowsOf(layout).find((one) => one.way === push.way && one.side === push.side);
      set(pins.in, mouth ? { at: mouthOf(mouth.at, mouth.points, 'in'), way: mouth.points, who: crew[from.out[push.who ?? 0]] } : null, calm);
      const exit = mouth && comes !== null ? exitOf(layout, push) : null;
      set(pins.out, exit ? { at: mouthOf(exit.at, exit.points, 'out'), way: exit.points, who: crew[comes] } : null, calm);
    },
    /**
     * The face that goes along with a finger, at a point of the plane at `CARRY_Z`; null when it lets go.
     * @param {{ at: [number, number], who: Figure|undefined }|null} now @param {boolean} calm
     */
    carry(now, calm) {
      set(pins.hand, now ? { at: [now.at[0], now.at[1] + ABOVE, CARRY_Z], who: now.who } : null, calm);
    },
    /** @param {number} dt @param {boolean} calm */
    update(dt, calm) {
      for (const pin of Object.values(pins)) {
        let by = pin.want ? dt / COME_S : -dt / GO_S;
        if (calm) by = pin.want ? 1 : -1;
        pin.k = Math.max(0, Math.min(1, pin.k + by));
        size(pin);
      }
      spot?.update(dt);
    },
    /** A finger carries somebody along. */
    get carrying() { return pins.hand.want; },
    /** Something is still coming or going. */
    get busy() { return Boolean(spot?.busy) || Object.values(pins).some((pin) => (pin.want ? pin.k < 1 : pin.k > 0)); },
    dispose() {
      unload();
      material.dispose();
      for (const geometry of [...faces.values(), points.in, points.out]) geometry.dispose();
      faces.clear();
      object.clear();
    },
  };
}
