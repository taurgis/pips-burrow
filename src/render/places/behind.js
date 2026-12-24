/**
 * @file The board of a goal hangs above the hill and has to be seen whole
 * (`layout.board`, scene/goal-board.js). So whatever a place puts there goes
 * behind it: of what never moves, the part in front of the board is cut away,
 * where nobody can miss it, since the board is what one sees there; what moves
 * is not drawn there, so that it passes behind.
 */

import { BufferAttribute, BufferGeometry, Vector2, Vector3 } from 'three';

/** A little wider than the board, for the camera that looks down and along. */
const EDGE = 0.04;
/** What moves at a place with materials of its own, by the names of the meshes. */
const OWN = new Set(['living', 'shine']);

/**
 * The room in front of the face of the board, or null in a level without one.
 * @param {import('../../contracts.js').Layout} layout
 */
export function boardRoom(layout) {
  if (!layout.board) return null;
  const [[x0, y0], [x1, y1, front]] = layout.board;
  return { x0: x0 - EDGE, x1: x1 + EDGE, y0: y0 - EDGE, y1: y1 + EDGE, z: front - 0.03 };
}

/** One flat shape cut in two by a side of the room: what lies within, and what lies outside. */
function split(corners, side) {
  const within = [];
  const outside = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const [from, to] = [side(a), side(b)];
    (from > 0 ? within : outside).push(a);
    if ((from > 0) !== (to > 0)) {
      const k = from / (from - to);
      const at = a.map((value, n) => value + (b[n] - value) * k);
      within.push(at);
      outside.push(at);
    }
  });
  return [within, outside];
}

/** The same shape with nothing left of it in the room. */
function without(geometry, sides) {
  const names = Object.keys(geometry.attributes);
  const attributes = names.map((name) => geometry.attributes[name]);
  const corner = (i) => attributes.flatMap(({ array, itemSize }) => Array.from(array.subarray(i * itemSize, (i + 1) * itemSize)));
  // The position comes first in a record, wherever it stands among the attributes.
  const first = names.indexOf('position');
  [names[0], names[first]] = [names[first], names[0]];
  [attributes[0], attributes[first]] = [attributes[first], attributes[0]];
  const { count } = attributes[0];
  const index = geometry.index ? geometry.index.array : Array.from({ length: count }, (_, i) => i);
  const position = attributes[0].array;
  const kept = [];
  const added = [];
  let cut = false;
  for (let t = 0; t < index.length; t += 3) {
    const three = [index[t], index[t + 1], index[t + 2]];
    if (sides.some((side) => three.every((i) => side(position.subarray(i * 3, i * 3 + 3)) <= 0))) {
      kept.push(...three);
      continue;
    }
    cut = true;
    let rest = three.map(corner);
    for (const side of sides) {
      const [within, outside] = split(rest, side);
      for (let n = 1; n + 1 < outside.length; n += 1) {
        for (const point of [outside[0], outside[n], outside[n + 1]]) {
          kept.push(count + added.length);
          added.push(point);
        }
      }
      rest = within;
      if (rest.length < 3) break;
    }
  }
  if (!cut) return geometry;
  const made = new BufferGeometry();
  let offset = 0;
  attributes.forEach(({ array, itemSize, normalized }, n) => {
    const values = new array.constructor((count + added.length) * itemSize);
    values.set(array.subarray(0, count * itemSize));
    added.forEach((point, i) => values.set(point.slice(offset, offset + itemSize), (count + i) * itemSize));
    made.setAttribute(names[n], new BufferAttribute(values, itemSize, normalized));
    offset += itemSize;
  });
  made.setIndex(kept);
  geometry.dispose();
  return made;
}

/**
 * Shapes of a place that never move, with the board kept free. A shape that has
 * nothing there comes back as it is.
 * @param {any[]} shapes geometries @param {ReturnType<typeof boardRoom>} room
 */
export function behindBoard(shapes, room) {
  if (!room) return shapes;
  const sides = [(p) => p[2] - room.z, (p) => p[0] - room.x0, (p) => room.x1 - p[0], (p) => p[1] - room.y0, (p) => room.y1 - p[1]];
  return shapes.map((shape) => without(shape, sides));
}

/**
 * For what moves: its materials draw nothing in front of the board, so that it
 * passes behind, whole or in part, wherever it is. The graphics card does it, so
 * nothing has to be worked out anew while it moves. Only for the meshes of
 * `OWN`: what else is in the group, such as the friends at the party with the
 * materials that all animals share, stands on the grass and is left alone.
 * @param {any} object a mesh or a group @param {ReturnType<typeof boardRoom>} room
 */
export function hideBehind(object, room) {
  if (!room) return;
  const { x0, x1, y0, y1, z } = room;
  object.traverse((node) => {
    if (!node.isMesh || !OWN.has(node.name)) return;
    const { material } = node;
    material.userData.behind = room;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.boardLow = { value: new Vector3(x0, y0, z) };
      shader.uniforms.boardHigh = { value: new Vector2(x1, y1) };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nuniform vec3 boardLow;\nuniform vec2 boardHigh;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (vPlace.z > boardLow.z && vPlace.x > boardLow.x && vPlace.x < boardHigh.x && vPlace.y > boardLow.y && vPlace.y < boardHigh.y) discard;`);
    };
    // One program for every board: where it is, is in the uniforms.
    material.customProgramCacheKey = () => 'behind the board';
  });
}
