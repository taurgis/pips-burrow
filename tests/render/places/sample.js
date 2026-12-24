/** What the tests of the places share: the levels, every shape of hill, and what a picture costs. */
import { EXAMPLES, LEVELS } from '../../../docs/reference/rules/levels.mjs';
import drafts from '../../../docs/reference/level-variety/data/levels200.json' with { type: 'json' };
import { sceneInk } from '../../../src/render/engine/materials.js';
import { readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';

export const PRESETS = /** @type {const} */ (['high', 'balanced', 'saver']);

export const ALL = /** @type {any[]} */ ([...LEVELS, ...EXAMPLES, ...drafts]);

export const layoutFor = (level) => layoutOf(readLevel(level));

/** One level of every shape of hill the references know: rows, ways and where they stand. */
export const SHAPES = [...new Map(ALL.map((level) => {
  const layout = layoutFor(level);
  return [JSON.stringify([layout.spots, layout.mouths, layout.floors.length]), level];
})).values()];

export function meshes(...objects) {
  const found = [];
  for (const object of objects) {
    object.updateWorldMatrix(true, true);
    object.traverse((node) => {
      if (node.isMesh) found.push(node);
    });
  }
  return found;
}

export const trianglesOf = (mesh) => (mesh.geometry.index ?? mesh.geometry.attributes.position).count / 3;

/** What the engine draws of it in one frame at a quality (render/engine/Engine.js). */
export function cost(list, preset) {
  let calls = 0;
  let triangles = 0;
  for (const mesh of list) {
    if (mesh.material === sceneInk && preset !== 'high') continue;
    const passes = mesh.castShadow && preset !== 'saver' ? 2 : 1;
    calls += passes;
    triangles += trianglesOf(mesh) * passes * (mesh.isInstancedMesh ? mesh.count : 1);
  }
  return { calls, triangles };
}

/** The sky and the land behind are the place; the rest of a front is the hill. */
export const BACK = new Set(['sky', 'far mark', 'far', 'lawn', 'heavens', 'guest']);
