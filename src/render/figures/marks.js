/**
 * @file The signs on the hill (contracts.js, `Marks`): a round yellow arrow at
 * the mouth of each way in, the ring under whoever is chosen outside, the paw
 * that shows a tap or a finger that rests, and a halo round what help points at.
 * Every sign has a dark edge, so that it reads in grey as well as in yellow
 * (docs/lessons.md). The hill is seen almost straight on, so the signs face the
 * viewer, and the ring leans back so that it reads as a ring.
 */

import {
  Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion,
  RingGeometry, Shape, ShapeGeometry, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintAll } from '../engine/geo.js';
import { actorInk, plainMaterial } from '../engine/materials.js';
import { handGeometry, HAND_RAISE } from './hand-shape.js';

/** @typedef {import('../../contracts.js').Marks} Marks */
/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */

/** The most arrows a hill has: both ends of five tunnels and of two shafts. */
const MOST = 16;
const EDGE = '#26353f';
const YELLOW = '#ffd23e';
/** Sizes of an arrow that rests, under a finger, pointed at, and where somebody will come out. */
const SIZE = { soft: 0.82, on: 1.12, help: 1.12, out: 1.12 };
/** A quiet one is a shade paler; what is pointed at and the way out are orange. */
const TINT = { soft: '#f4efe0', on: '#ffffff', help: '#ffb36b', out: '#ffb36b' };
/** One under a finger, its way out, and what help points at. */
const HALOS = 3;
const TURNS = { right: 0, up: Math.PI / 2, left: Math.PI, down: -Math.PI / 2 };
const HAND_SIZE = 0.95;
/** Seconds of one tap of the paw. */
const TAP = 1.5;
/** How far the ring under the chosen one leans towards the viewer. */
const LEAN = 0.42;

/** Only positions and colours, so that flat shapes can be glued together. */
function flat(geometry, colour, z = 0) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const plain = geometry.index ? geometry.toNonIndexed() : geometry;
  if (plain !== geometry) geometry.dispose();
  plain.translate(0, 0, z);
  return paintAll(plain, colour);
}

function glue(parts) {
  const whole = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return whole;
}

/** A round button, 0.25 across its half, with a dark rim and a dark arrow to the right. */
function arrowShape() {
  const arrow = new Shape();
  arrow.moveTo(0.14, 0);
  arrow.lineTo(-0.08, 0.135);
  arrow.lineTo(-0.08, -0.135);
  arrow.closePath();
  const disc = (radius, depth) => new CylinderGeometry(radius, radius, depth, 20, 1).rotateX(Math.PI / 2);
  return glue([
    flat(disc(0.25, 0.05), EDGE),
    flat(disc(0.205, 0.06), YELLOW, 0.012),
    flat(new ShapeGeometry(arrow), EDGE, 0.05),
  ]);
}

/** A halo: a white band with a dark edge on both sides. */
function haloShape() {
  return glue([
    flat(new RingGeometry(0.28, 0.305, 28), EDGE),
    flat(new RingGeometry(0.305, 0.365, 28), '#ffffff'),
    flat(new RingGeometry(0.365, 0.39, 28), EDGE),
  ]);
}

/** A thick band that lies round the feet, yellow between two dark rims. */
function ringShape() {
  const band = (radius, tube, colour, lift, sides) => flat(
    new TorusGeometry(radius, tube, sides, 28).rotateX(Math.PI / 2).translate(0, lift, 0), colour,
  );
  return glue([band(0.4, 0.045, YELLOW, 0, 6), band(0.455, 0.02, EDGE, 0, 3), band(0.345, 0.02, EDGE, 0, 3)]);
}

const matrix = new Matrix4();
const turned = new Quaternion();
const spot = new Vector3();
const size = new Vector3();
const axis = new Vector3(0, 0, 1);
const tint = new Color();

/**
 * @param {{ preset?: QualityPreset }} [options]
 * @returns {{ object: any, set(marks: Marks): void, update(dt: number, calm?: boolean): void, dispose(): void }}
 */
export function createMarks({ preset = 'balanced' } = {}) {
  const object = new Group();
  object.name = 'marks';
  const look = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const geometries = [arrowShape(), haloShape(), ringShape(), handGeometry(preset)];
  const [arrowGeometry, haloGeometry, ringGeometry, handShape] = geometries;

  const arrows = new InstancedMesh(arrowGeometry, look, MOST);
  const halos = new InstancedMesh(haloGeometry, look, HALOS);
  arrows.name = 'mark arrows';
  halos.name = 'mark halos';
  for (const mesh of [arrows, halos]) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.setColorAt(0, tint.set('#ffffff'));
    object.add(mesh);
  }
  const ring = new Mesh(ringGeometry, look);
  ring.name = 'mark ring';
  ring.rotation.x = LEAN;
  const hand = new Mesh(handShape, plainMaterial);
  hand.name = 'mark hand';
  const ink = new Mesh(handShape, actorInk);
  ink.name = 'mark hand ink';
  ink.userData.ink = true;
  hand.add(ink);
  ring.visible = hand.visible = false;
  object.add(ring, hand);

  /** @type {Marks} */
  let marks = {};
  let time = 0;
  let tap = 0;
  let calm = false;

  function writeArrows() {
    const list = (marks.arrows ?? []).slice(0, MOST);
    const beat = calm ? 0 : Math.sin(time * 5);
    let helped = 0;
    list.forEach(({ at, way, kind }, i) => {
      const grow = SIZE[kind] * (kind === 'help' ? 1 + beat * 0.08 : 1);
      spot.set(at[0], at[1], at[2]);
      turned.setFromAxisAngle(axis, TURNS[way]);
      arrows.setMatrixAt(i, matrix.compose(spot, turned, size.set(grow, grow, grow)));
      arrows.setColorAt(i, tint.set(TINT[kind]));
      if (kind !== 'soft' && helped < HALOS) {
        const wide = grow * (kind === 'help' ? 1.04 + beat * 0.1 : 0.92);
        halos.setMatrixAt(helped, matrix.compose(spot, turned, size.set(wide, wide, 1)));
        helped += 1;
      }
    });
    for (const [mesh, count] of /** @type {const} */ ([[arrows, list.length], [halos, helped]])) {
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }

  function writeRing() {
    ring.visible = Boolean(marks.ring);
    if (!marks.ring) return;
    const [x, y, z] = marks.ring;
    // Lifted by as much as leaning takes its front down, so that all of it stays above the grass.
    ring.position.set(x, y + 0.46 * Math.sin(LEAN) + 0.03, z);
    const beat = calm ? 1 : 1 + Math.sin(time * 4) * 0.035;
    ring.scale.set(beat, 1, beat);
  }

  function writeHand() {
    hand.visible = Boolean(marks.hand);
    if (!marks.hand) return;
    const [x, y, z] = marks.hand.at;
    const t = calm ? TAP * 0.45 : tap;
    // A tap comes in from below, touches and goes back; a resting finger stays on.
    const away = marks.hand.rest
      ? 0.015 * (1 + Math.sin(time * 3))
      : 0.2 * (1 - Math.sin(Math.PI * Math.min(1, t / (TAP * 0.6))));
    const press = marks.hand.rest || away < 0.04 ? 0.92 : 1;
    hand.scale.setScalar(HAND_SIZE * press);
    // The tip of the finger is HAND_RAISE under the hand's own origin.
    hand.position.set(x + away * 0.56, y - away * 0.82 + HAND_RAISE * HAND_SIZE, z);
  }

  function write() {
    writeArrows();
    writeRing();
    writeHand();
  }
  write();

  return {
    object,
    set(next) {
      if (next.hand && !marks.hand) tap = 0;
      marks = next;
      write();
    },
    update(dt, still = false) {
      calm = still;
      if (!calm) time += dt;
      tap = (tap + dt) % TAP;
      write();
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      look.dispose();
      arrows.dispose();
      halos.dispose();
      object.clear();
    },
  };
}
