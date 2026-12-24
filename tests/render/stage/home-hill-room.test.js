/**
 * Nobody on Pip's hill is in front of or reaches into anybody else: every shape
 * stays in its box (measured on the meshes), and no two boxes overlap on the
 * screen, whoever is there and whatever the shape of the screen.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { FEATS } from '../../../src/core/feats.js';
import { DETAIL } from '../../../src/render/engine/geo.js';
import { depthIn } from '../../../src/render/guests/burrow.js';
import { KINDS } from '../../../src/render/guests/index.js';
import { createRigged, shaping } from '../../../src/render/guests/rig.js';
import { createPip } from '../../../src/render/pip/Pip.js';
import { createArrival, RISE_S } from '../../../src/render/stage/home-hill-arrival.js';
import { arrangeNewcomer, company } from '../../../src/render/stage/home-hill-company.js';
import { hillLayout, rectOf, screenV } from '../../../src/render/stage/home-hill-layout.js';
import { PIP_ROOM, roomOf, ROOMS, TREASURE_ROOMS } from '../../../src/render/stage/home-hill-rooms.js';
import { POKE_S, treasureKind, TREASURES } from '../../../src/render/stage/home-hill-treasures.js';
import { PIP_SIZE } from '../../../src/render/stage/home-hill.js';
import { GUESTS } from '../../../src/shared/guests.js';
import { one, whole } from '../guests/drawn.js';

const fresh = () => [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
/** What is under the ground is not seen: it is in its own water or litter. */
function add(box, v) {
  if (v.y < -0.05) return;
  const up = screenV(v.y, v.z);
  box[0] = Math.min(box[0], v.x);
  box[1] = Math.max(box[1], v.x);
  box[2] = Math.min(box[2], up);
  box[3] = Math.max(box[3], up);
  box[4] = Math.min(box[4], v.z);
  box[5] = Math.max(box[5], v.z);
}

/** The line to write in home-hill-rooms.js, with a little to spare. */
const line = (box) => `[${box.map((n, i) => (i % 2 ? Math.ceil((n + 0.02) * 100) : Math.floor((n - 0.02) * 100)) / 100).join(', ')}]`;

function holds(room, box, what) {
  const inside = box.every((n, i) => (i % 2 ? n <= room[i] + 0.005 : n >= room[i] - 0.005));
  assert.ok(inside, `${what} has grown out of its box in home-hill-rooms.js; it needs ${line(box)}`);
}

test('every guest that is made has a box of its own on the hill', () => {
  for (const name of Object.keys(KINDS)) assert.ok(ROOMS[name], `${name} has no line in home-hill-rooms.js`);
});

test('every guest stays in its box: a day, a tap, and its way in', () => {
  for (const name of Object.keys(KINDS)) {
    const { guest, vertices } = one(name, 'high');
    const reach = fresh();
    const way = fresh();
    for (const [what, seconds] of whole(name)) {
      for (let t = 0; t <= seconds; t += 1 / 20) {
        guest.pose(what, t);
        for (const v of vertices()) if (v) add(what === 'arrive' ? way : reach, v);
      }
    }
    holds(roomOf(name).reach, reach, `${name}, at home`);
    holds(roomOf(name).way, way.map((n, i) => (i % 2 ? Math.max(n, reach[i]) : Math.min(n, reach[i]))), `${name}, moving in`);
  }
});

test('nobody is inside its home while that still comes up out of the ground', () => {
  for (const name of Object.keys(KINDS)) {
    const { guest, vertices, own, part } = one(name);
    const { earth = [], living = [] } = KINDS[name];
    const way = createArrival(new Scene(), () => {});
    way.start(guest, { x: 0, y: 0, z: 0 }, 1, living);
    for (let t = 0; t < RISE_S; t += 1 / 60) {
      way.update(t ? 1 / 60 : 0);
      const k = Math.max(0.001, 1 - (1 - t / RISE_S) ** 3);
      vertices().forEach((v, i) => {
        if (!v || !own[i]) return;
        // As deep as the same point is in the home that is all the way up.
        for (const home of earth) {
          const depth = depthIn(home, [v.x, v.y / k, v.z]);
          assert.ok(depth <= 0.03, `${name} at ${t.toFixed(2)}: ${part[i]} ${depth.toFixed(3)} into its rising home`);
        }
      });
    }
    way.dispose();
  }
});

test('every treasure stays in its box, at rest and at a tap', () => {
  for (const feat of FEATS) {
    assert.ok(TREASURES[feat], `${feat} has no shape on the hill`);
    let poked = null;
    const kind = treasureKind([feat], { spot: () => ({ x: 0, y: 0, z: 0 }), poked: () => poked, calm: () => false });
    let shape;
    for (const step of shaping(kind, DETAIL.high, 'high', (made) => { shape = made; })) step();
    const figure = createRigged(kind, shape);
    const mesh = /** @type {any} */ (figure.object.children[0]);
    const box = fresh();
    const v = new Vector3();
    for (let t = 0; t < 12; t += 1 / 20) {
      for (const tap of [null, t < POKE_S ? t : null]) {
        poked = tap;
        figure.pose('live', t);
        figure.object.updateMatrixWorld(true);
        for (let i = 0; i < mesh.geometry.attributes.position.count; i += 1) add(box, mesh.getVertexPosition(i, v));
      }
    }
    holds(TREASURE_ROOMS[feat], box, feat);
  }
});

test('Pip stays in his box, waving and cheering', () => {
  const pip = createPip({ preset: 'high' });
  pip.group.scale.setScalar(PIP_SIZE);
  pip.group.rotation.y = 0.25;
  const box = fresh();
  const v = new Vector3();
  for (const mood of /** @type {const} */ ([null, 'wave', 'cheer'])) {
    pip.setPose(mood);
    for (let t = 0; t < 8; t += 1 / 20) {
      pip.update(1 / 20);
      pip.group.updateMatrixWorld(true);
      pip.group.traverse((node) => {
        const mesh = /** @type {any} */ (node);
        if (!mesh.isMesh || !mesh.visible || mesh.isInstancedMesh) return;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i += 2) {
          add(box, mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld));
        }
      });
    }
  }
  holds(PIP_ROOM, box, 'Pip');
});

/** From a narrow phone to a wide card. */
const SHAPES = [0.48, 0.62, 0.85, 1.35, 1.9, 2.9];
const NAMES = GUESTS.map((guest) => guest.name).filter((name) => name in KINDS);

/**
 * Who could be there: from one guest to all of them, with none, some and all treasures.
 * @yields {{ guests: string[], treasures: string[] }}
 */
function* hills() {
  for (const guests of [0, 1, 2, 3, 5, 8, 12, 16, NAMES.length]) {
    for (const treasures of [[], FEATS.slice(0, 1), ['own', 'straight'], [...FEATS]]) {
      yield { guests: NAMES.slice(0, guests), treasures };
      if (guests > 1 && guests < NAMES.length) yield { guests: NAMES.slice(-guests), treasures };
    }
  }
}

const apart = (a, b) => a.u1 <= b.u0 + 1e-6 || b.u1 <= a.u0 + 1e-6 || a.v1 <= b.v0 + 1e-6 || b.v1 <= a.v0 + 1e-6;

test('no two boxes overlap on the screen, everybody is on the picture and on their terrace', () => {
  for (const home of hills()) {
    for (const aspect of SHAPES) {
      const items = company(home);
      const layout = hillLayout(items, aspect);
      const what = `${home.guests.length} guests, ${home.treasures.length} treasures at ${aspect}`;
      const rects = items.map((item) => {
        const spot = layout.spots.get(item.key);
        assert.ok(spot, `${what}: ${item.key} has no place`);
        const terrace = layout.terraces.find((each) => each.y === spot.y);
        assert.ok(spot.z + item.box[5] <= terrace.front + 1e-6 && spot.z + item.box[4] >= terrace.back - 1e-6, `${what}: ${item.key} off its terrace`);
        assert.ok(spot.x + item.box[0] >= -terrace.half && spot.x + item.box[1] <= terrace.half, `${what}: ${item.key} over the edge`);
        return { key: item.key, ...rectOf(item.box, spot) };
      });
      for (let i = 0; i < rects.length; i += 1) {
        const r = rects[i];
        assert.ok(r.u0 >= -layout.view.width / 2 && r.u1 <= layout.view.width / 2, `${what}: ${r.key} off the side`);
        assert.ok(r.v0 >= layout.middle.v - layout.view.height / 2 && r.v1 <= layout.middle.v + layout.view.height / 2, `${what}: ${r.key} off the top or bottom`);
        for (let j = i + 1; j < rects.length; j += 1) assert.ok(apart(r, rects[j]), `${what}: ${r.key} and ${rects[j].key} overlap`);
      }
      assert.ok(Math.abs(layout.view.width / layout.view.height - aspect) < 1e-6);
      // Each terrace is higher than the one in front, and never wider.
      for (let k = 1; k < layout.terraces.length; k += 1) {
        const [low, high] = [layout.terraces[k - 1], layout.terraces[k]];
        assert.ok(high.y > low.y && high.front < low.back && high.half <= low.half, what);
      }
    }
  }
});

test('the picture of a newcomer holds its whole way in, with Pip clear of it', () => {
  for (const name of NAMES) {
    for (const aspect of SHAPES) {
      const items = company({ guests: [], treasures: [], arriving: name });
      const { far, near } = arrangeNewcomer(items, aspect);
      const [pip, newcomer] = items;
      const room = roomOf(name);
      assert.ok(rectOf(pip.box, pip.spot).u1 < rectOf(room.reach, newcomer.spot).u0, `${name}: Pip stands in its way`);
      for (const [frame, box] of [[far, room.way], [near, room.reach]]) {
        const shown = rectOf(box, newcomer.spot);
        assert.ok(shown.u1 <= frame.middle.u + frame.view.width / 2 + 1e-6, `${name} at ${aspect}: off the side`);
        assert.ok(shown.v1 <= frame.middle.v + frame.view.height / 2 + 1e-6, `${name} at ${aspect}: off the top`);
      }
    }
  }
});
