/**
 * @file Who is on Pip's hill and in what order, where a newcomer and Pip stand
 * when one moves in, and the soft shades under everybody. No figures are made
 * here (home-hill.js does that).
 */

import { Matrix4, Quaternion, Vector3 } from 'three';
import { FEATS } from '../../core/feats.js';
import { GUESTS } from '../../shared/guests.js';
import { KINDS } from '../guests/index.js';
import { closeFrame } from './home-hill-layout.js';
import { PIP_ROOM, roomOf, TREASURE_ROOMS } from './home-hill-rooms.js';
import { TREASURES } from './home-hill-treasures.js';

/** Who lives by the water, at the foot of the hill. */
const WATERY = ['kingfisher', 'waterVole', 'platypus', 'puffin'];
/** What lies in front of a newcomer on its way in: the front of its terrace. */
const FRONT = -0.08;

/**
 * @typedef {{ key: string, name: string, kind: 'pip'|'guest'|'treasure', box: import('./home-hill-layout.js').Box,
 *   crown?: boolean, spot: { x: number, y: number, z: number }, figure: any, since: number|null }} Item
 */

/** @returns {Item} */
const item = (key, name, kind, box, crown) => ({
  key, name, kind, box, crown, spot: { x: 0, y: 0, z: 0 }, figure: null, since: null,
});
const guest = (name) => item(name, name, 'guest', roomOf(name).reach);

/**
 * Who is there, from the foot of the hill up. A guest whose package is not done
 * yet, or an unknown name, holds nothing up.
 * @param {{ guests: string[], treasures: string[], arriving?: string }} home
 */
export function company({ guests, treasures, arriving }) {
  const pip = item('pip', 'pip', 'pip', PIP_ROOM);
  if (arriving) return [pip, ...(arriving in KINDS ? [guest(arriving)] : [])];
  const here = GUESTS.map(({ name }) => name).filter((name) => guests.includes(name) && name in KINDS);
  const order = [...here.filter((name) => WATERY.includes(name)), ...here.filter((name) => !WATERY.includes(name))];
  const gold = FEATS.filter((feat) => treasures.includes(feat) && feat in TREASURES)
    .map((feat) => item(`treasure:${feat}`, feat, 'treasure', TREASURE_ROOMS[feat], Boolean(TREASURES[feat].crown)));
  return [pip, ...order.map(guest), ...gold];
}

/**
 * Sets the newcomer and Pip on a terrace of their own, and says what the two
 * pictures of them show: all of the way in, and where it lives.
 * @param {Item[]} items Pip and at most one guest @param {number} aspect of the canvas
 */
export function arrangeNewcomer(items, aspect) {
  const newcomer = items.find((each) => each.kind === 'guest');
  const pip = items.find((each) => each.kind === 'pip');
  const room = newcomer ? roomOf(newcomer.name) : null;
  const reach = room?.reach ?? PIP_ROOM;
  const all = room?.way ?? PIP_ROOM;
  if (newcomer) newcomer.spot = { x: 0, y: 0, z: FRONT - all[5] };
  pip.spot = { x: newcomer ? reach[0] - PIP_ROOM[1] - 0.14 : 0, y: 0, z: FRONT - PIP_ROOM[5] };
  const at = (each, box) => ({ box, spot: each.spot });
  const home = newcomer ? [at(newcomer, reach)] : [];
  const far = closeFrame([...home, ...(newcomer ? [at(newcomer, all)] : []), at(pip, PIP_ROOM)], aspect);
  const near = closeFrame([...home, at(pip, PIP_ROOM)], aspect);
  const depth = Math.max(all[5] - all[4], 1.4);
  return {
    far,
    near,
    /** The ground they stand on. */
    ground: { terraces: [{ y: 0, front: 0, back: -depth - 0.2, half: Math.max(far.view.width / 2, 1.5) }], horizon: -depth - 2.2 },
  };
}

/**
 * A soft shade under everybody that is there; it stays where it is.
 * @param {import('three').InstancedMesh} shade one instance for each item @param {Item[]} items
 * @param {any} walking the figure that is still on its way in
 */
export function drawShades(shade, items, walking) {
  const matrix = new Matrix4();
  items.forEach((each, i) => {
    const there = each.since !== null && !(each.figure && each.figure === walking);
    const [u0, u1] = each.box;
    const pip = each.kind === 'pip';
    let wide = (u1 - u0) * (each.kind === 'guest' ? 0.42 : 0.34);
    let deep = 0.3;
    if (pip) [wide, deep] = [0.45, 0.28];
    matrix.compose(
      new Vector3(each.spot.x + (pip ? 0 : (u0 + u1) / 2), each.spot.y + 0.012, each.spot.z),
      new Quaternion(), there ? new Vector3(wide, 1, deep) : new Vector3(0, 0, 0),
    );
    shade.setMatrixAt(i, matrix);
  });
  shade.instanceMatrix.needsUpdate = true;
}
