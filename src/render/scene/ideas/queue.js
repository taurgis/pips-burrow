/**
 * @file The queue (docs/design.md section 4): two stand in line on the grass, the front one goes in
 * and whoever comes out joins the end. In front of them is a low rope with paw prints on small flags,
 * the toes pointing to the front of the line, and the post at the front has a yellow knob. The front
 * one stands in the ring that the board draws for who is chosen.
 *
 * The rope stands nearer to the child than anybody ever walks (`ROPE_Z`; its test measures that with
 * the plans), so it needs no block in `Layout.solids`. The camera keeps its foot above the buttons
 * (`keep`); where it would still hang below the screen, it is not drawn, rather than the tops of its
 * posts. The picture on the board above the hill is in
 * `queue-picture.js`.
 */

import { Group, Vector3 } from 'three';
import { DETAIL } from '../../engine/geo.js';
import { solidMesh } from '../../places/hill.js';
import { plate, roundRect, stick } from '../../places/shapes.js';
import { queuePicture } from './queue-picture.js';
import { paw } from './queue-shapes.js';

/** How far to the front the rope hangs: who walks round in front is at z 2.2, and reaches 0.46. */
export const ROPE_Z = 2.78;
/** The posts stand this far beyond the two places in line. */
const BEYOND = 0.62;
const POST = 0.028;
/** The height of the rope at a post, and how far it hangs through between two. */
const HIGH = 0.33;
const SAG = 0.05;
const FLAG = 0.18;

const WOOD = '#7a4a26';
const ROPE = '#5a3518';
const CLOTH = '#fff4d6';
const RIM = '#4a2c17';
const KNOB = '#ffd23e';

/** @type {import('./index.js').BoardIdea} */
export const queue = {
  name: 'queue',
  uses: (level) => Boolean(level.queue),

  props(level, layout, preset) {
    const detail = DETAIL[preset];
    const y = layout.lawn;
    const xs = layout.outside.map(([x]) => x);
    const [from, to] = [Math.min(...xs) - BEYOND, Math.max(...xs) + BEYOND];
    const posts = [from, (from + to) / 2, to];
    const parts = posts.flatMap((x, i) => [
      stick([x, y, ROPE_Z], [x, y + HIGH + 0.04, ROPE_Z], POST, WOOD, detail),
      // the front of the line: a yellow knob with a dark rim, which reads in grey too
      ...(i === 0 ? [disc(x, y + HIGH + 0.09, 0.075, RIM, ROPE_Z, detail), disc(x, y + HIGH + 0.09, 0.052, KNOB, ROPE_Z + 0.012, detail)] : []),
    ]);
    for (let i = 0; i + 1 < posts.length; i += 1) {
      const [a, b] = [posts[i], posts[i + 1]];
      // the rope between two posts, hanging through, in a few straight pieces
      const at = (/** @type {number} */ k) => /** @type {[number, number, number]} */ (
        [a + (b - a) * k, y + HIGH - SAG * 4 * k * (1 - k), ROPE_Z]);
      const pieces = 3 + detail.level * 2;
      for (let p = 0; p < pieces; p += 1) parts.push(stick(at(p / pieces), at((p + 1) / pieces), 0.012, ROPE, detail));
      // one paw on each stretch, halfway, its toes towards the front of the line
      const [mx, my] = at(0.5);
      const top = my - 0.008;
      parts.push(
        plate(roundRect(mx - FLAG / 2 - 0.014, top - FLAG - 0.014, mx + FLAG / 2 + 0.014, top, 0.03, detail), { z0: ROPE_Z - 0.006, z1: ROPE_Z + 0.004, detail }, RIM),
        plate(roundRect(mx - FLAG / 2, top - FLAG, mx + FLAG / 2, top - 0.012, 0.022, detail), { z0: ROPE_Z - 0.004, z1: ROPE_Z + 0.008, detail }, CLOTH),
        ...paw(mx, top - 0.012 - (FLAG - 0.012) / 2, FLAG * 0.42, RIM, ROPE_Z + 0.012, detail),
      );
    }
    const rope = solidMesh(parts, 'queue rope wood', preset === 'high');
    // the lower part of a flag: the rope is drawn when this is on the screen
    const low = new Vector3((from + (from + to) / 2) / 2, y + HIGH - SAG - FLAG * 0.7, ROPE_Z);
    const point = new Vector3();
    rope.onBeforeRender = (_renderer, _scene, camera) => {
      rope.geometry.setDrawRange(0, point.copy(low).project(camera).y > -1 ? Infinity : 0);
    };
    const object = new Group();
    object.name = 'queue rope';
    object.add(rope);
    return { object, dispose() {} };
  },

  goal: queuePicture,

  // The rope hangs low and near the child: its foot stays above the buttons.
  keep: (_level, layout) => [[0, layout.lawn, ROPE_Z]],
};

/** A flat round disc that faces the child. */
function disc(x, y, r, colour, z, detail) {
  return plate(roundRect(x - r, y - r, x + r, y + r, r, detail), { z0: z - 0.004, z1: z + 0.008, detail }, colour);
}
