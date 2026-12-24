/**
 * @file Friends from Pip's hill who come to look on at the party: two or three
 * guests of `render/guests/`, another choice each level, without their burrows,
 * each living its own quiet day. A guest is shown only where it fits whole on
 * this screen and stands in front of nothing: below the grass where everybody
 * walks on a screen that stands up, beside the hill on a wide one, and nowhere
 * when there is no such place.
 */

import { Group, Vector3 } from 'three';
import { DETAIL } from '../engine/geo.js';
import { KINDS } from '../guests/index.js';
import { createRigged, shaping } from '../guests/rig.js';

/**
 * How far each reaches in its day without its home, in its own measures: left,
 * right, lowest, highest, back, front. The guests that live on a bank or in the
 * water are not asked: without it they would hang in the air or sink. A test
 * holds the shapes to these.
 */
export const FOOTPRINT = {
  bumblebee: [-0.08, 0.68, -0.02, 0.44, 0.02, 0.8],
  cricket: [-0.17, 0.65, -0.02, 0.4, -0.02, 0.92],
  wombat: [0.06, 1.01, -0.02, 0.47, 0.14, 0.9],
  fennec: [-0.02, 0.99, -0.02, 0.69, -0.12, 0.86],
  kiwi: [-0.04, 1.05, -0.04, 0.48, -0.03, 0.99],
  aardvark: [-0.19, 1.02, -0.02, 0.65, -0.06, 1.09],
  meerkats: [-0.08, 0.93, -0.02, 0.52, -0.16, 0.71],
  vixen: [-0.01, 1.1, -0.04, 0.7, -0.22, 0.78],
  marmot: [-0.05, 0.91, -0.04, 0.78, -0.01, 0.89],
  prairieDog: [0.04, 0.88, -0.02, 0.57, 0.09, 0.72],
  armadillo: [-0.11, 1.04, -0.03, 0.67, 0.03, 0.98],
  gopherTortoise: [-0.04, 1.07, -0.04, 0.37, 0.21, 1.03],
  burrowingOwl: [0.02, 1.04, -0.02, 0.61, 0.23, 0.92],
};
const WHO = Object.keys(FOOTPRINT);

/** The guest without its home: its bones stay, the shapes of all that is not the animal go. */
function visiting(kind) {
  return {
    ...kind,
    build(detail, preset) {
      const animal = new Set(['root']);
      return kind.build(detail, preset).map((make) => () => make().map((part) => {
        if (part.name !== 'root' && !animal.has(part.in)) return { ...part, shapes: [], details: [] };
        animal.add(part.name);
        return part;
      }));
    },
  };
}

/** Who comes to this level. */
export function friendsAt(id, preset) {
  const count = preset === 'high' && (id % 10 === 0 || id % 3 === 0) ? 3 : 2;
  return Array.from({ length: count }, (_, i) => WHO[(id * 5 + i * 4) % WHO.length]);
}

/**
 * The places a friend may take, the best first. Those in front are below the
 * walking grass, for a screen that stands up; the others are beside the hill,
 * a step behind it.
 */
function slots(layout, shape) {
  const low = layout.springs[1][0] - 0.66;
  const beside = shape.half + 0.56 + 0.5;
  const front = [5.6, 4.4, 3.5, 6.6].flatMap((z) => [0, 0.7, -0.6].flatMap((inward) => [-1, 1].map((side) => (
    { x: side * (low - inward), z }))));
  const by = [-0.6, -1.8, 1.4, 3, -3.2, -4.6].flatMap((z) => [0.7, 1.3, 2.1].flatMap((out) => [-1, 1].map((side) => (
    { x: shape.middle + side * (beside + out), z }))));
  return [...front, ...by];
}

/** How large a friend is shown, in its own measures: as large as there is room for. */
const SIZES = [1, 0.82, 0.65];

const corner = new Vector3();

/** What a box covers on the screen: left, right, bottom, top, from -1 to 1. */
export function onScreen(camera, x, y, z) {
  const rect = [Infinity, -Infinity, Infinity, -Infinity];
  for (const a of x) {
    for (const b of y) {
      for (const c of z) {
        corner.set(a, b, c).project(camera);
        rect[0] = Math.min(rect[0], corner.x);
        rect[1] = Math.max(rect[1], corner.x);
        rect[2] = Math.min(rect[2], corner.y);
        rect[3] = Math.max(rect[3], corner.y);
      }
    }
  }
  return rect;
}

const meets = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];

/** What a friend may not be drawn over: the hill, the walkers and the corners with buttons. */
export function keepOut(camera, layout, shape) {
  const half = shape.half + 0.56 + 0.45;
  const walk = layout.springs[1][0] + 0.5;
  const upright = camera.aspect < 1;
  return [
    onScreen(camera, [shape.middle - half, shape.middle + half], [layout.lawn, shape.roof + 1.1], [-0.75, 0.46]),
    onScreen(camera, [-walk, walk], [layout.lawn, layout.lawn + 1.1], [0.7, 1.72]),
    // The step back button below; on a wide screen it is at one side, Pip's
    // words at the other and home and level above them.
    ...(upright ? [[-0.5, 0.5, -1, -0.7]] : [[0.6, 1, -0.75, -0.3], [-1, -0.6, -1, -0.3], [-1, -0.7, 0.45, 1]]),
  ];
}

/**
 * @param {any} info see kit.js
 * @param {any} shape the hill's measures
 */
export function partyFriends(info, shape) {
  const { layout, preset } = info;
  const object = new Group();
  object.name = 'friends';
  const queue = [];
  const friends = friendsAt(layout.hill.level.id, preset).map((name, i) => {
    const friend = { name, figure: null, stand: new Group(), t: i * 6.5 };
    const kind = visiting(KINDS[name]);
    let made;
    queue.push(...shaping(kind, DETAIL[preset], preset, (one) => { made = one; }), () => {
      friend.figure = createRigged(kind, made);
      // Battery saver draws no line round a figure, so it is not made to be drawn.
      if (preset === 'saver') friend.figure.object.getObjectByName('guest ink').removeFromParent();
      friend.stand.add(friend.figure.object);
      seated = false;
    });
    friend.stand.visible = false;
    object.add(friend.stand);
    return friend;
  });
  const places = slots(layout, shape);
  let seen = '';
  let seated = false;

  /** A friend's place and size if it may stand there, or null. */
  function fitsAt(camera, friend, place, size, taken) {
    const [x0, x1, y0, y1, z0, z1] = FOOTPRINT[friend.name];
    const [x, z] = [place.x - ((x0 + x1) / 2) * size, place.z - ((z0 + z1) / 2) * size];
    // Where everybody walks and stands, nothing of a place rises out of the grass.
    const walk = layout.springs[1][0] + 0.5;
    if (z + z0 * size < 2.7 && z + z1 * size > 0.47 && x + x0 * size < walk && x + x1 * size > -walk) return null;
    const rect = onScreen(camera, [x + x0 * size, x + x1 * size], [layout.lawn + y0 * size, layout.lawn + y1 * size], [z + z0 * size, z + z1 * size]);
    const whole = rect[0] > -0.98 && rect[1] < 0.98 && rect[2] > -0.98 && rect[3] < 0.98;
    return whole && !taken.some((other) => meets(rect, other)) ? { x, z, size, rect } : null;
  }

  /** The best of the places that is still free. */
  function find(camera, friend, taken) {
    for (const size of SIZES) {
      for (const place of places) {
        const spot = fitsAt(camera, friend, place, size, taken);
        if (spot) return spot;
      }
    }
    return null;
  }

  /** Puts everybody where the screen has room for them. */
  function seat(camera) {
    const taken = keepOut(camera, layout, shape);
    for (const friend of friends) {
      const spot = friend.figure && find(camera, friend, taken);
      friend.stand.visible = Boolean(spot);
      if (!spot) continue;
      friend.stand.position.set(spot.x, layout.lawn, spot.z);
      friend.stand.scale.setScalar(spot.size);
      taken.push(spot.rect);
    }
  }

  return {
    object,
    /** For a test. */
    friends,
    /**
     * Who stands where follows the camera; to be called before a picture is
     * drawn. Nobody is moved while the camera is, as when a level comes in.
     */
    look(camera) {
      const now = `${camera.projectionMatrix.elements.join()} ${camera.matrixWorld.elements.join()}`;
      if (now !== seen) {
        seen = now;
        seated = false;
      } else if (!seated) {
        seated = true;
        seat(camera);
      }
    },
    /** @param {number} dt seconds @param {boolean} [calm] */
    update(dt, calm = false) {
      // One small step of their making a picture, so that no picture is late.
      queue.shift()?.();
      for (const friend of friends) {
        if (!friend.figure) continue;
        if (!calm) friend.t += dt;
        friend.figure.pose('live', friend.t, calm);
      }
    },
    dispose() {
      queue.length = 0;
      for (const friend of friends) friend.figure?.dispose();
    },
  };
}
