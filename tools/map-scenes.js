/**
 * @file What the map shows of each place, and Pip on it, for `npm run map` of
 * pips-engine (its docs/how-to.md, "A game's map walks through its places").
 * The pictures are the game's own drawing: a level of the place as it stands on
 * a tablet, with only the lawn and the land far off left in it.
 */

import { Box3, Vector3 } from 'three';
import { start } from '../src/core/rules.js';
import { LEVELS } from '../src/levels/index.js';
import { createEngine } from '../src/render/engine/Engine.js';
import { createPip } from '../src/render/pip/Pip.js';
import { placeFor } from '../src/render/places/index.js';
import { createBoard } from '../src/render/scene/BoardScene.js';
import { readLevel } from '../src/shared/hill.js';

/** One level of each place, halfway through it: its light and its trees stand for the whole stretch. */
const LEVEL_OF = { meadow: 5, patch: 30, roots: 60, stream: 90, autumn: 120, evening: 150, feast: 190 };
/** What stays in a picture of a place (render/places/kit.js). */
const LAND = new Set(['lawn', 'far']);

export const map = { folder: 'src/ui/home/places', places: Object.keys(LEVEL_OF) };

const meshes = (scene, seen) => scene.traverse((node) => { if (node.isMesh) node.visible = seen(node); });

/** @param {keyof typeof LEVEL_OF} name @param {HTMLCanvasElement} canvas */
export function place(name, canvas) {
  const engine = createEngine(canvas, { quality: 'high' });
  const board = createBoard(engine);
  const level = LEVELS[LEVEL_OF[name] - 1];
  const where = placeFor(level.place);
  if (where.name !== name) throw new Error(`level ${level.id} is not in ${name}`);
  board.load(level, start(readLevel(level)), where);
  // Once with everything: the hill sets the light of the hour as it is drawn.
  board.update(0);
  engine.render(true);
  // No board is in the picture, so nothing has to step back for one.
  engine.setPlace?.(null);
  meshes(engine.scene, (mesh) => LAND.has(mesh.name));
  const { renderer, scene, camera } = engine;
  const hex = (colour) => `#${colour.toString(16).padStart(6, '0')}`;
  return { renderer, scene, camera, sky: hex(where.sky.top), behind: hex(where.sky.low) };
}

/** Pip sitting, as he waits beside the stop where the child is. @param {HTMLCanvasElement} canvas */
export function pip(canvas) {
  const engine = createEngine(canvas, { quality: 'high' });
  const { renderer, scene, camera } = engine;
  const fox = createPip({ preset: 'high' });
  scene.add(fox.group);
  fox.update(0);
  fox.group.updateMatrixWorld(true);
  const box = new Box3().setFromObject(fox.group);
  const size = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  // Far enough that all of him is in the picture, seen a little from above.
  const away = (Math.max(size.y, size.x) * 0.75) / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(middle.x, middle.y + away * 0.12, middle.z + away);
  camera.lookAt(middle);
  camera.updateProjectionMatrix();
  return { renderer, scene, camera };
}
