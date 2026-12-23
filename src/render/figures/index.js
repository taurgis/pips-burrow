/**
 * @file Everybody in the hill, and the signs on it. Stand-ins from package A0:
 * boxes with a letter. The letter is the one of the level data, so who is who is
 * told by more than a colour. Pip is not one of them: he is his own figure.
 * Package F1 makes rabbits, moles and hedgehogs (docs/plan.md).
 */

import {
  BoxGeometry, CanvasTexture, CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, Shape,
  ShapeGeometry, SRGBColorSpace,
} from 'three';

/** @typedef {import('../../contracts.js').Figure} Figure */
/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').Marks} Marks */

const LOOKS = {
  rabbit: ['r', '#e9e1d8'], mole: ['m', '#8f7f9c'], hedgehog: ['h', '#d59a4e'], toad: ['t', '#7fb35a'],
  otter: ['o', '#b98560'], shelduck: ['d', '#f6f6f2'], bat: ['b', '#7d8ab5'], squirrel: ['s', '#e8763a'],
  mouse: ['*', '#c9c3c9'], badger: ['#', '#9aa0a6'], pip: ['p', '#ff8f3f'],
};

/** A square face with its letter; a plain colour without a page. */
function face(letter, color) {
  if (typeof document === 'undefined') return new MeshBasicMaterial({ color });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const draw = canvas.getContext('2d');
  draw.fillStyle = color;
  draw.fillRect(0, 0, 64, 64);
  draw.fillStyle = '#173f45';
  draw.font = 'bold 44px sans-serif';
  draw.textAlign = 'center';
  draw.textBaseline = 'middle';
  draw.fillText(letter, 32, 36);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return new MeshBasicMaterial({ map });
}

/**
 * @param {readonly Figure[]} crew
 * @param {{ preset?: import('../../contracts.js').QualityPreset }} [_options]
 * @returns {import('../../contracts.js').Animals}
 */
export function createAnimals(crew, _options) {
  const object = new Group();
  const geometry = new BoxGeometry(0.62, 0.68, 0.5);
  const materials = new Map();
  const meshes = crew.map((figure) => {
    if (figure.animal === 'pip') return null;
    const [plain, color] = LOOKS[figure.animal];
    const letter = figure.little ? plain.toUpperCase() : plain;
    if (!materials.has(letter)) materials.set(letter, face(letter, color));
    const mesh = new Mesh(geometry, materials.get(letter));
    mesh.scale.setScalar(figure.little ? 0.75 : 1);
    object.add(mesh);
    return mesh;
  });

  return {
    object,
    set(id, pose) {
      const mesh = meshes[id];
      if (!mesh) return;
      const half = 0.34 * mesh.scale.x;
      mesh.position.set(pose.x, pose.y + half + (pose.how === 'cheer' ? pose.k * 0.2 : 0), pose.z);
      mesh.rotation.y = pose.turn * 0.3;
      mesh.rotation.z = pose.how === 'peek' ? pose.k * 0.12 : 0;
    },
    update() {},
    dispose() {
      geometry.dispose();
      for (const material of materials.values()) {
        material.map?.dispose();
        material.dispose();
      }
    },
  };
}

/** An arrow that points to the right, to be turned. */
function arrowShape() {
  const shape = new Shape();
  shape.moveTo(0.18, 0);
  shape.lineTo(-0.1, 0.19);
  shape.lineTo(-0.1, -0.19);
  shape.closePath();
  return new ShapeGeometry(shape);
}

const TURNS = { right: 0, up: Math.PI / 2, left: Math.PI, down: -Math.PI / 2 };

/**
 * @param {{ preset?: import('../../contracts.js').QualityPreset }} [_options]
 * @returns {{ object: any, set(marks: Marks): void, update(dt: number): void, dispose(): void }}
 */
export function createMarks(_options) {
  const object = new Group();
  const geometries = [arrowShape(), new RingGeometry(0.36, 0.46, 28).rotateX(-Math.PI / 2), new CircleGeometry(0.17, 24)];
  const looks = {
    soft: new MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.75 }),
    on: new MeshBasicMaterial({ color: 0xffc53d }),
    help: new MeshBasicMaterial({ color: 0xff7a2f }),
    hand: new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }),
  };
  const arrows = [];
  const ring = new Mesh(geometries[1], looks.on);
  const hand = new Mesh(geometries[2], looks.hand);
  ring.visible = hand.visible = false;
  hand.renderOrder = 2;
  object.add(ring, hand);
  let time = 0;
  let resting = true;

  return {
    object,
    set(marks) {
      const given = marks.arrows ?? [];
      while (arrows.length < given.length) {
        const arrow = new Mesh(geometries[0], looks.soft);
        arrows.push(arrow);
        object.add(arrow);
      }
      arrows.forEach((arrow, i) => {
        arrow.visible = i < given.length;
        if (!arrow.visible) return;
        const { at, way, kind } = given[i];
        arrow.position.set(at[0], at[1], at[2]);
        arrow.rotation.z = TURNS[way];
        arrow.material = looks[kind];
        arrow.scale.setScalar(kind === 'soft' ? 1 : 1.35);
      });
      ring.visible = Boolean(marks.ring);
      if (marks.ring) ring.position.set(marks.ring[0], marks.ring[1] + 0.03, marks.ring[2]);
      hand.visible = Boolean(marks.hand);
      if (marks.hand) {
        hand.position.set(...marks.hand.at);
        resting = Boolean(marks.hand.rest);
      }
    },
    update(dt) {
      time += dt;
      hand.scale.setScalar(resting ? 1.2 : 1 + 0.35 * Math.abs(Math.sin(time * 3.5)));
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of Object.values(looks)) material.dispose();
    },
  };
}
