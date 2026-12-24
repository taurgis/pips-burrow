/**
 * @file Making room, in the maker of an own hill (docs/design.md section 9): whoever is in the way of
 * another hops out of the front of its tunnel, down to the grass, and hurries away off the picture,
 * to the side that is nearer. They go in front of those who walk in and behind the water of the
 * stream. On each side the outermost goes first, so nobody has to pass anybody. `turn.moveOut` says
 * who goes; where they stood is `turn.before`.
 */

import { crouch, downSeconds, sideOf, touchDown } from './grass.js';
import { gaitOf } from './gaits/index.js';
import { restOf } from './rest.js';
import { createTrack, turnSeconds } from './track.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('./push.js').Story} Story */

/** The strip of grass on which they leave: in front of those who walk in, before the stream. */
const LANE = 3;
/** Off the picture, on a wide screen too. The first of a side goes furthest, so that the next one
 *  stops this far before it and nobody ends on anybody. */
const AWAY = 7.5;
const APART = 1.2;
/** They hurry. Their legs go by the ground covered, so none of their paws slide. */
const HURRY = 1.7;
/** The next of a side sets off this long after the one before it; the other side starts a little later. */
const AFTER = 0.18;
const SECOND = 0.08;
/** One who is right above another in another tunnel waits this long more. */
const SAME = 0.85;

/**
 * @param {Layout} layout @param {Turn} turn
 * @param {{ crew: readonly import('../../contracts.js').Figure[], calm: boolean }} options
 */
export function moveOutStory(layout, turn, { crew, calm }) {
  const going = /** @type {number[]} */ (turn.moveOut);
  const rest = restOf(layout, turn.before, { crew });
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

  const order = going.map((id) => ({ id, at: /** @type {import('../../contracts.js').Pose} */ (rest.get(id)) }))
    .sort((a, b) => Math.abs(b.at.x) - Math.abs(a.at.x) || a.at.y - b.at.y);
  const next = [0, SECOND];
  /** How many of each side are still to set off after the one at hand. */
  const behind = [0, 1].map((side) => order.filter((one) => sideOf(one.at.x) === side).length);
  /** How many have left from each column, by its x. @type {Map<number, number>} */
  const columns = new Map();
  for (const { id, at } of order) {
    const side = sideOf(at.x);
    behind[side] -= 1;
    const column = Math.round(at.x * 10);
    const above = columns.get(column) ?? 0;
    columns.set(column, above + 1);
    const track = createTrack(at);
    tracks.set(id, track);
    track.until(next[side] + above * SAME);
    next[side] += AFTER;

    crouch(story, id);
    story.cue(track.time, 'pop', { animal: story.animal(id) });
    const gait = gaitOf(story.animal(id));
    track.leap([at.x, layout.lawn, LANE], downSeconds(layout.lawn - at.y), { hop: gait.hop });
    story.cue(track.time, 'land', { animal: story.animal(id) });
    touchDown(story, id);
    const heading = side ? Math.PI / 2 : -Math.PI / 2;
    track.turn(heading, turnSeconds(track.now.turn, heading));
    const x = (side ? 1 : -1) * (AWAY + APART * behind[side]);
    track.walk([x, layout.lawn, LANE], Math.abs(x - at.x) / (gait.speed * HURRY));
  }
  cues.sort((a, b) => a.at - b.at);
  return { tracks, cues, bounces: story.bounces, column: null };
}
