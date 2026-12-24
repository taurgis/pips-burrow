/**
 * @file The small round doors of an own hill (docs/design.md section 9): one before every place, so
 * that nobody is seen while the hill is shaken. They close one after the other, giggle and rumble,
 * and open again. One mesh, and behind them nobody moves. With calm motion they only come and go.
 */

import { Group, InstancedMesh, Object3D } from 'three';
import { DETAIL, box, cyl, merge, ring, soft } from '../engine/geo.js';
import { actorInk, plainMaterial } from '../engine/materials.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */

const RADIUS = 0.51;
/** The middle of a door above its floor, and how far in front of the places it stands. */
const UP = 0.5;
const AHEAD = 0.56;
/** Seconds a door takes to close or open, and how much later each next one begins. */
const MOVE_S = 0.22;
const LATER_S = 0.04;
const MOST = 16;
const WOOD = '#b9773f';
const PLANK = '#8a5530';
const METAL = '#f2c14e';

/** A round door of planks with a rim, a knob and a step that hides the feet, about the origin,
 *  facing +z. */
function doorShape(/** @type {QualityPreset} */ preset) {
  const detail = DETAIL[preset];
  const sides = detail.sides + 4;
  const parts = [
    cyl({ c: [0, 0, 0], r: RADIUS, len: 0.07, axis: 'z', sides }, soft(WOOD)),
    ring({ c: [0, 0, 0.035], radius: RADIUS - 0.04, tube: 0.04, seg: [6, sides] }, soft(PLANK)),
    ring({ c: [0, 0, 0.036], radius: RADIUS * 0.52, tube: 0.016, seg: [4, sides] }, soft(PLANK)),
    cyl({ c: [0.17, -0.02, 0.07], r: 0.06, top: 0.045, len: 0.07, axis: 'z', sides: detail.sides }, soft(METAL)),
    // Under a round door the floor shows left and right of where it touches: there stand the paws.
    box({ c: [0, -0.43, 0.02], size: [0.86, 0.16, 0.09], radius: 0.05, detail }, soft(PLANK)),
  ];
  return merge(parts);
}

/** Grows past its size a little and settles. */
const pop = (/** @type {number} */ u) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;

/** @param {QualityPreset} preset */
export function createDoors(preset) {
  const geometry = doorShape(preset);
  const solid = new InstancedMesh(geometry, plainMaterial, MOST);
  solid.name = 'doors';
  const line = new InstancedMesh(geometry, actorInk, MOST);
  line.name = 'doors ink';
  line.userData.ink = true;
  line.instanceMatrix = solid.instanceMatrix;
  const object = new Group();
  object.name = 'own doors';
  object.visible = false;
  for (const mesh of [solid, line]) {
    mesh.frustumCulled = false;
    object.add(mesh);
  }

  /** Where each door hangs, and when it starts to move. @type {{ at: number[], wait: number }[]} */
  let doors = [];
  const dummy = new Object3D();
  let shut = false;
  /** Seconds since the doors were last told to close or open. */
  let since = 10;
  let shaking = false;
  let time = 0;
  let still = false;

  function paint() {
    let seen = false;
    doors.forEach(({ at, wait }, i) => {
      const u = Math.max(0, Math.min(1, (since - wait) / MOVE_S));
      let size = shut ? pop(u) : 1 - u * u;
      if (still) size = shut ? Number(since > 0) : Number(since <= 0);
      seen ||= size > 0.001;
      const giggle = shaking && !still ? Math.sin(time * 21 + i * 2.3) : 0;
      dummy.position.set(at[0], at[1] + Math.abs(giggle) * 0.035, at[2]);
      dummy.rotation.set(0, 0, giggle * 0.14);
      dummy.scale.setScalar(Math.max(0.0001, size));
      dummy.updateMatrix();
      solid.setMatrixAt(i, dummy.matrix);
    });
    solid.instanceMatrix.needsUpdate = true;
    // Doors that are on their way to close have no size yet, but time has to go on for them.
    object.visible = seen || (shut && doors.length > 0);
  }

  return {
    object,
    /** Hang one before every place of a hill. @param {Layout} layout */
    hang(layout) {
      const columns = [...new Set(layout.spots.map(([x]) => x))].sort((a, b) => a - b);
      doors = layout.spots.slice(0, MOST).map(([x, y, z], i) => ({
        at: [x, y + UP, z + AHEAD],
        wait: (columns.indexOf(x) + layout.hill.at[i][0]) * LATER_S,
      }));
      solid.count = doors.length;
      line.count = doors.length;
      paint();
    },
    /** @param {boolean} calm */
    close(calm) {
      still = calm;
      shut = true;
      since = calm ? 0.001 : 0;
      paint();
    },
    /** @param {boolean} calm */
    open(calm) {
      still = calm;
      shut = false;
      shaking = false;
      since = calm ? 1 : 0;
      paint();
    },
    /** Gone at once, as when the maker is left. */
    clear() {
      shut = false;
      shaking = false;
      since = 10;
      object.visible = false;
    },
    /** They rumble and giggle, until told otherwise. */
    shake(/** @type {boolean} */ on) {
      shaking = on;
    },
    /** Something of them moves. */
    get moving() { return object.visible && (shaking || since < MOVE_S + 7 * LATER_S); },
    /** @param {number} dt */
    update(dt) {
      if (!object.visible) return;
      time += dt;
      since += dt;
      paint();
    },
    dispose() {
      geometry.dispose();
      solid.dispose();
      line.dispose();
      object.removeFromParent();
    },
  };
}
