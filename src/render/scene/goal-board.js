/**
 * @file The board above the hill that shows what has to come true in a level with a goal
 * (docs/design.md section 4): a wooden board on two posts. The picture on it belongs to
 * the idea (`BoardIdea.goal` in `ideas/index.js`); this file only hangs it up. Where the
 * board is, is `layout.board`, so that the travels and the gap test know it too.
 */

import { Group } from 'three';
import { BOARD } from '../../shared/layout.js';
import { DETAIL } from '../engine/geo.js';
import { solidMesh } from '../places/hill.js';
import { plate, roundRect } from '../places/shapes.js';

/** @typedef {import('../../contracts.js').Layout} Layout */

/** How thick the rim of the board is, and how deep a post. */
const THICK = 0.035;
const POST = 0.02;
/** The room of the picture: inside the frame. */
export const PICTURE = Object.freeze({ width: BOARD.width - 0.2, height: BOARD.height - 0.16, depth: 0.015 });
/** Wood, and the dark rim round a board and its posts, so that it stands out in grey too. */
const RIM = '#4a2c17';
const FACE = '#fff1d0';
const WOOD = '#9a6432';

/**
 * @param {Layout} layout one with a `board`
 * @param {import('./ideas/index.js').GoalPicture} picture
 * @param {import('../../contracts.js').QualityPreset} preset
 * @returns {import('./ideas/index.js').IdeaProps}
 */
export function createGoalBoard(layout, picture, preset) {
  const [[x0, y0, z0], [x1, y1, front]] = /** @type {NonNullable<Layout['board']>} */ (layout.board);
  const detail = DETAIL[preset];
  // The two posts are the blocks that end where the board begins.
  const posts = layout.solids.filter(([low, high]) => high[1] === y0 && low[2] === z0);
  const parts = [
    plate(roundRect(x0, y0, x1, y1, 0.14, detail), { z0, z1: z0 + THICK, detail }, RIM),
    plate(roundRect(x0 + 0.07, y0 + 0.07, x1 - 0.07, y1 - 0.07, 0.09, detail), { z0, z1: front - PICTURE.depth, detail }, FACE),
    ...posts.map(([[px0, py0], [px1, py1]]) => plate(roundRect(px0, py0, px1, py1, 0.02, detail), { z0, z1: z0 + POST, detail }, WOOD)),
  ];
  const object = new Group();
  object.name = 'goal board';
  object.add(solidMesh(parts, 'goal wood', preset === 'high'));
  picture.object.position.set((x0 + x1) / 2, (y0 + y1) / 2, front - PICTURE.depth);
  object.add(picture.object);
  return {
    object,
    update: picture.update && ((now, state, dt, calm) => picture.update?.(now, state, dt, calm)),
    // things.js frees what the object holds; this frees what the picture made beside it
    dispose: () => picture.dispose(),
  };
}
