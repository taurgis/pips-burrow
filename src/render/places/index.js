/**
 * @file The seven places of the journey. Stand-ins from package A0: a cut hill of
 * plain blocks, grass, two mushrooms and a lamp for each home, in the colours of
 * the place. Package G1 makes the kit and the first place, G2 to G4 the others
 * (docs/plan.md).
 */

import {
  BoxGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry,
} from 'three';

/** @typedef {import('../../contracts.js').Place} Place */
/** @typedef {import('../../contracts.js').PlaceName} PlaceName */
/** @typedef {import('../../contracts.js').Block} Block */

/** Sky above, sky below, front of the earth, deep in a tunnel, grass.
 *  @type {Record<PlaceName, [number, number, string, string, string]>} */
const COLOURS = {
  meadow: [0x9fd6f2, 0xd8f0f7, '#8a5a3b', '#4a2f22', '#7cbf4f'],
  patch: [0xa8d8ef, 0xfbeed2, '#955f38', '#50321f', '#8ab846'],
  roots: [0x93c6d6, 0xdcefe4, '#76513a', '#3c281e', '#5f9e52'],
  stream: [0x8fd0ee, 0xd6f2f4, '#86603f', '#473325', '#6bb76b'],
  autumn: [0xb9cfe0, 0xf7e2c4, '#8d5533', '#48291b', '#b59a3e'],
  evening: [0x4d5a8f, 0xf0a983, '#6d4634', '#35221c', '#4f8350'],
  feast: [0x2f3763, 0x8b6ea8, '#6b4436', '#33211c', '#47774f'],
};

/** Frees the meshes of an object that leaves the scene. @param {any} object */
export function freeScenery(object) {
  object?.traverse((node) => {
    node.geometry?.dispose();
    node.material?.dispose?.();
  });
}

/** A block of one colour. @param {Block} block @param {number|string} color */
function block([from, to], color) {
  const mesh = new Mesh(
    new BoxGeometry(to[0] - from[0], to[1] - from[1], to[2] - from[2]),
    new MeshBasicMaterial({ color }),
  );
  mesh.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
  return mesh;
}

/** The hill of one level. */
function front(name, layout) {
  const [, , earth, deep] = COLOURS[name];
  const object = new Group();
  const [half, height] = layout.size;
  const { lawn } = layout;
  object.add(block([[-half - 0.1, lawn, -0.9], [half + 0.1, lawn + height, -0.6]], deep));
  // The floors, and the roof of the top tunnel.
  for (const solid of layout.solids) object.add(block(solid, earth));
  object.add(block([[-half, lawn + height - 0.3, -0.6], [half, lawn + height, 0.4]], earth));
  const mushrooms = layout.springs.map((foot) => {
    const mushroom = new Group();
    mushroom.position.set(...foot);
    const stem = block([[-0.12, 0, -0.12], [0.12, 0.28, 0.12]], 0xf6ead2);
    const cap = new Mesh(new SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new MeshBasicMaterial({ color: 0xd9583b }));
    cap.position.y = 0.24;
    cap.scale.y = 0.6;
    mushroom.add(stem, cap);
    object.add(mushroom);
    return mushroom;
  });
  // A lamp on the back wall above the middle of each home: dark until it is right.
  const lamps = layout.hill.homes.map(({ spots }) => {
    const at = spots.map((spot) => layout.spots[spot]);
    const mean = (axis) => at.reduce((sum, point) => sum + point[axis], 0) / at.length;
    const lamp = new Mesh(new CircleGeometry(0.13, 20), new MeshBasicMaterial({ color: 0x6b5a4a }));
    lamp.position.set(mean(0), mean(1) + 0.92, -0.58);
    object.add(lamp);
    return lamp;
  });
  return {
    object,
    /** @param {number[]} on how bright each home is, 0 to 1 */
    lamps(on) {
      lamps.forEach((lamp, i) => {
        lamp.material.color.setHex(0x6b5a4a).lerp(lamp.material.color.clone().setHex(0xffd257), on[i] ?? 0);
        lamp.scale.setScalar(1 + 0.4 * (on[i] ?? 0));
      });
    },
    /** @param {0|1} side @param {number} k how far the mushroom is pressed down */
    press(side, k) {
      mushrooms[side].scale.y = 1 - 0.3 * k;
    },
    dispose: () => freeScenery(object),
  };
}

/** @param {PlaceName} name @returns {Place} */
export function placeFor(name) {
  const [top, low, earth, deep, grass] = COLOURS[name] ?? COLOURS.meadow;
  const known = COLOURS[name] ? name : 'meadow';
  return {
    name,
    build() {
      const ground = new Group();
      // Far wider and deeper than any hill: the lawn at height -1.42 (shared/layout.js).
      ground.add(block([[-20, -1.9, -2], [20, -1.42, 2.4]], grass));
      return ground;
    },
    front: (layout) => front(known, layout),
    sky: { top, low },
    light: { sky: 0xffffff, ground: 0x8fbf6a, sun: 0xfff2d8 },
    earth: { front: earth, deep, grass },
  };
}
