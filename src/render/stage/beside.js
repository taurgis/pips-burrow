/**
 * @file The guests that sit beside Pip on the start screen: each is made to fit
 * its place (layout.js), pops up when all of them are there, lives its day, does
 * its own thing at a tap, and is found under a finger.
 */

import { Box3, Group, Vector3 } from 'three';
import { createGuest, guestSteps } from '../guests/index.js';
import { onCanvas } from './camera.js';
import { SLOTS } from './layout.js';
import { arrive, pop } from './making.js';

/** Never a smaller target than a finger needs, in CSS pixels to each side. */
const FINGER = 30;
/** A guest is not blown up more than this to fill its place. */
const LARGEST = 1.6;

/**
 * A guest in a group of its own, sized to fit `slot`. The group stands where its
 * feet are, on the grass, so that it can pop up from there.
 * @param {import('../../contracts.js').Guest} guest @param {typeof SLOTS[number]} slot
 * @param {number} lawn
 */
export function seat(guest, slot, lawn) {
  // Measured as it sits, so that every guest fits its place whatever its size.
  guest.pose('live', 0, true);
  guest.object.updateMatrixWorld(true);
  const box = new Box3().setFromObject(guest.object);
  // A guest whose package is not done yet has no shape: it takes its place unseen.
  const unseen = box.isEmpty();
  const size = unseen ? new Vector3(1, 1, 1) : box.getSize(new Vector3());
  const foot = unseen ? new Vector3() : new Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
  const fit = Math.min(LARGEST, slot.wide / size.x, slot.tall / size.y);
  const sized = new Group();
  sized.add(guest.object);
  sized.scale.setScalar(fit);
  sized.position.copy(foot).multiplyScalar(-fit);
  const stand = new Group();
  stand.position.set(slot.x, lawn, slot.z);
  stand.add(sized);
  return { stand, unseen };
}

/**
 * @param {Object} deps
 * @param {(() => unknown)[]} deps.queue what is still to be made, one step a picture
 * @param {(object: any) => any} deps.thing puts an object in the scene as something to be made
 * @param {(item: any) => void} deps.ready queues the drawing of its meshes
 * @param {(x: number, z: number, wide: number) => any} deps.shadow
 * @param {number} deps.lawn the height of the grass
 * @param {typeof createGuest} [deps.guest] a test passes its own
 */
export function createCompany({ queue, thing, ready, shadow, lawn, guest: makeGuest = createGuest }) {
  /** @type {string[]} who should be there, in the order of the places */
  let wanted = [];
  /** @type {Map<string, any>} */
  const guests = new Map();
  /** @type {Map<string, number>} guest -> seconds since it began its act */
  const acting = new Map();
  let time = 0;

  function drop() {
    for (const item of guests.values()) {
      item.figure?.dispose();
      item.holder?.removeFromParent();
      item.shade?.removeFromParent();
    }
    guests.clear();
    acting.clear();
  }

  function make(name, item, preset) {
    // The company changed while this one was waiting its turn.
    if (guests.get(name) !== item) return;
    const figure = makeGuest(name, { preset });
    const slot = SLOTS[wanted.indexOf(name)];
    const { stand, unseen } = seat(figure, slot, lawn);
    Object.assign(item, thing(stand), { figure, stand, unseen, shade: shadow(slot.x, slot.z, slot.wide) });
    ready(item);
  }

  const items = () => wanted.map((name) => guests.get(name));

  return {
    get count() { return wanted.length; },
    /** Who is to sit there from now on. @param {string[]} names */
    want(names) {
      const next = names.slice(0, SLOTS.length);
      // A guest keeps the place it was made for; new company is made anew.
      if (next.join() !== wanted.join()) drop();
      wanted = next;
      acting.clear();
    },
    /** Queue whoever is missing. @param {import('../../contracts.js').QualityPreset} preset */
    prepare(preset) {
      for (const name of wanted) {
        if (guests.has(name)) continue;
        const item = {};
        guests.set(name, item);
        queue.push(...guestSteps(name, preset), () => make(name, item, preset));
      }
    },
    /** All of them are made and can show together. */
    get ready() { return items().every((item) => item?.ready); },
    /** Who should be there, as they are being made and coming in. */
    items,
    get acting() { return acting.size > 0; },
    /** Put them in or out of the picture. @param {boolean} seen @param {boolean} calm */
    write(seen, calm) {
      for (const item of items()) {
        if (!item?.holder) continue;
        arrive(item, seen, calm);
        item.holder.visible = !item.ready || item.since !== null;
        item.shade.visible = item.since !== null && !item.unseen;
        if (item.since === null) continue;
        item.holder.position.x = 0;
        item.stand.scale.setScalar(pop(item.since));
      }
    },
    /** Each lives its day, or does its own thing once after a tap. @param {number} dt */
    live(dt) {
      time += dt;
      for (const name of wanted) {
        const item = guests.get(name);
        if (item?.since == null) continue;
        const at = acting.get(name);
        if (at === undefined) item.figure.pose('live', time, false);
        else if (at < item.figure.long) {
          item.figure.pose('act', at, false);
          acting.set(name, at + dt);
        } else acting.delete(name);
      }
    },
    /** With calm motion each is simply there. */
    still() {
      acting.clear();
      for (const item of guests.values()) item.figure?.pose('live', 0, true);
    },
    /** Whether it can be seen, and starts doing its own thing. @param {string} name */
    act(name) {
      if (guests.get(name)?.since != null) acting.set(name, 0);
    },
    /**
     * The guest under a finger, the one in front first.
     * @param {import('three').PerspectiveCamera} camera @param {{ width: number, height: number }} canvas
     * @param {number} x @param {number} y in CSS pixels of the canvas
     * @returns {string|null}
     */
    at(camera, canvas, x, y) {
      for (let i = wanted.length - 1; i >= 0; i--) {
        const item = guests.get(wanted[i]);
        if (item?.since == null || item.unseen) continue;
        const slot = SLOTS[i];
        const height = lawn + slot.tall / 2;
        const middle = onCanvas(camera, canvas, slot.x, height, slot.z);
        const side = onCanvas(camera, canvas, slot.x + slot.wide / 2, height, slot.z);
        const top = onCanvas(camera, canvas, slot.x, lawn + slot.tall, slot.z);
        if (Math.abs(x - middle.x) <= Math.max(FINGER, side.x - middle.x)
          && Math.abs(y - middle.y) <= Math.max(FINGER, middle.y - top.y)) return wanted[i];
      }
      return null;
    },
    dispose: drop,
  };
}
