/**
 * @file Name signs on the board (design.md section 4): a small wooden sign on the front of the floor
 * under a tunnel, with the face of the family that belongs there. Never a word. Where the signs hang
 * is `layout.signs`, so that the travels and the gap test know them too.
 */

import { Group } from 'three';
import { familyOfLetter } from '../../../shared/hill.js';
import { DETAIL } from '../../engine/geo.js';
import { solidMesh } from '../../places/hill.js';
import { roundRect } from '../../places/shapes.js';
import { faceOf } from '../faces.js';
import { flatRect, flatShape } from '../flat.js';

/** @typedef {import('../../../contracts.js').Family} Family */

/** A dark rim round a light board, as on the board of a goal, so that it stands out in grey too. */
const RIM = '#4a2c17';
const BOARD = '#f5d999';
const NAIL = '#9a6432';
/** How wide and high a face is on its sign. */
const FACE = 0.45;

/** @type {import('./index.js').BoardIdea} */
export const signs = {
  name: 'signs',
  uses: (level) => !!level.signs && /[^.]/.test(level.signs),
  props(level, layout, preset) {
    const detail = DETAIL[preset];
    const families = [...(level.signs ?? '')].flatMap((letter) => (letter === '.' ? [] : [/** @type {Family} */ (familyOfLetter(letter))]));
    const parts = (layout.signs ?? []).flatMap(([[x0, y0, z0], [x1, y1, z1]], i) => {
      const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const depth = z1 - z0;
      return [
        flatShape(roundRect(x0, y0, x1, y1, 0.09, detail), z0 + depth * 0.2, RIM),
        flatShape(roundRect(x0 + 0.025, y0 + 0.025, x1 - 0.025, y1 - 0.025, 0.07, detail), z0 + depth * 0.3, BOARD),
        ...[x0 + 0.055, x1 - 0.055].map((nail) => flatRect(nail - 0.015, y1 - 0.07, nail + 0.015, y1 - 0.04, z0 + depth * 0.4, NAIL)),
        ...faceOf(families[i], { detail, size: FACE, at: [x, y, z0 + depth * 0.4] }),
      ];
    });
    const object = new Group();
    object.name = 'name signs';
    object.add(solidMesh(parts, 'name signs', false));
    return { object, dispose() {} };
  },
};
