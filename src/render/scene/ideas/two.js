/**
 * @file Two outside (docs/design.md section 4): each of the two has a place of their own on the
 * grass, a round trodden patch with a dashed edge, so that it is seen that either of them may go in.
 * Who is chosen stands in the ring that the board draws. The patches lie flat in the lawn, no
 * higher than the tolerance of the gap test.
 */

import { Group } from 'three';
import { DETAIL } from '../../engine/geo.js';
import { solidMesh } from '../../places/hill.js';
import { plate } from '../../places/shapes.js';
import { PIP } from '../../../shared/hill.js';

/** How far out the patch of a place goes, and how thin it is. */
export const PATCH = 0.54;
const THIN = 0.004;
const EARTH = '#e9d3a3';
const DASH = '#5b3a1e';
const DASHES = 14;

/** A ring round a place, lying flat in the lawn: between two radii and two angles.
 *  @param {import('../../../contracts.js').Point} place
 *  @param {{ radii: [number, number], angles: [number, number], steps: number, colour: string }} shape
 *  @param {typeof import('../../engine/geo.js').DETAIL.high} detail */
function arc([x, y, z], { radii: [inner, outer], angles: [from, to], steps, colour }, detail) {
  const at = (/** @type {number} */ r, /** @type {number} */ a) => /** @type {[number, number]} */ ([x + Math.cos(a) * r, -z + Math.sin(a) * r]);
  const along = Array.from({ length: steps + 1 }, (_, i) => from + (to - from) * (i / steps));
  const outline = [...along.map((a) => at(outer, a)), ...along.reverse().map((a) => at(inner, a))];
  return plate(outline, { z0: 0, z1: THIN, detail }, colour).rotateX(-Math.PI / 2).translate(0, y, 0);
}

/** @type {import('./index.js').BoardIdea} */
export const two = {
  name: 'two',
  uses: (level) => (level.out ?? PIP).length > 1 && !level.queue,

  props(level, layout, preset) {
    const detail = DETAIL[preset];
    const steps = 2 + detail.level * 2;
    const full = Math.PI * 2;
    const inner = PATCH - 0.09;
    const parts = layout.outside.flatMap((place) => [
      arc(place, { radii: [0, inner], angles: [0, full], steps: 8 + detail.level * 8, colour: EARTH }, detail),
      ...Array.from({ length: DASHES }, (_, i) => arc(place, {
        radii: [inner, PATCH], angles: [(i / DASHES) * full, ((i + 0.62) / DASHES) * full], steps, colour: DASH,
      }, detail)),
    ]);
    const object = new Group();
    object.name = 'two places';
    object.add(solidMesh(parts, 'two places patches', false));
    return { object, dispose() {} };
  },
};
