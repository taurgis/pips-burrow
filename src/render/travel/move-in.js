/**
 * @file Moving in, in the maker of an own hill (docs/design.md section 9): those who are new come
 * along the grass, one after the other, up by a mushroom and along their tunnel to their places, by
 * the same ways as in a push. From each side the one who goes furthest goes first, so nobody has to
 * pass anybody. Who has somebody in the way at both ends jumps from the mushroom straight into its
 * place, in front of them all. `turn.moveIn` says who comes, from which side, in that order.
 */

import { FRONT, toward, up, walkSeconds } from './grass.js';
import { arrive } from './legs.js';
import { restOf } from './rest.js';
import { createTrack, turnSeconds } from './track.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('./push.js').Story} Story */

/** They come along the front of the grass, past the mushroom. The first one waits this far beyond it,
 *  and the next ones this far behind each other. */
const FIRST = 0.9;
const BEHIND = 1.05;
/** The next one of a side sets off this long after the one before it has left the grass. */
const AFTER = 0.34;
/** The other side starts a little later, so that the two are heard apart. */
const SECOND = 0.16;

/**
 * @param {Layout} layout @param {Turn} turn
 * @param {{ crew: readonly import('../../contracts.js').Figure[], calm: boolean }} options
 */
export function moveInStory(layout, turn, { crew, calm }) {
  const walkers = /** @type {NonNullable<Turn['moveIn']>} */ (turn.moveIn);
  const rest = restOf(layout, turn.state, { crew });
  const comes = new Set(walkers.map((one) => one.id));
  /** Those on the grass who stay there: walkers go round them. */
  const others = turn.state.out.filter((id) => !comes.has(id)).map((id) => layout.outside[turn.state.out.indexOf(id)][0]);
  /** @type {Map<number, import('./track.js').Track>} */
  const tracks = new Map();
  /** @type {{ at: number, cue: import('../../contracts.js').Cue, detail?: import('../../contracts.js').CueDetail }[]} */
  const cues = [];
  /** @type {Story} */
  const story = {
    layout,
    calm,
    shaft: false,
    bounces: [],
    track: (id) => /** @type {import('./track.js').Track} */ (tracks.get(id)),
    animal: (id) => crew[id]?.animal ?? 'pip',
    cue: (at, cue, detail) => cues.push({ at, cue, detail }),
  };

  const waiting = [0, 0];
  const goneAt = [0, SECOND];
  for (const { id, side, front } of walkers) {
    const spot = turn.state.spots.indexOf(id);
    const [row] = layout.hill.at[spot];
    const way = layout.hill.ways.findIndex((one) => one.kind !== 'shaft' && row >= one.rows[0] && row <= one.rows[1]);
    const at = /** @type {import('../../contracts.js').Pose} */ (rest.get(id));
    const mouth = front ? layout.spots[spot] : layout.mouths[way][side];
    const [springX] = layout.springs[side];
    const x = springX + (side ? 1 : -1) * (FIRST + BEHIND * waiting[side]);
    waiting[side] += 1;
    const track = createTrack({ x, y: layout.lawn, z: FRONT, turn: toward(x, springX), how: 'stand', k: 0 });
    tracks.set(id, track);

    track.until(goneAt[side]);
    goneAt[side] = up(story, id, side, mouth, others, true) + AFTER;
    story.cue(track.time, 'land', { animal: story.animal(id) });

    if (!front) {
      const heading = toward(track.now.x, at.x);
      track.turn(heading, turnSeconds(track.now.turn, heading));
      track.walk([at.x, at.y, at.z], walkSeconds(story, id, Math.abs(at.x - track.now.x)));
    }
    arrive(story, id, { at: [at.x, at.y, at.z], row, bed: false });
  }
  cues.sort((a, b) => a.at - b.at);
  return { tracks, cues, bounces: story.bounces, column: null };
}
