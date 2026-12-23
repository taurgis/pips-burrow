/**
 * @file A push, from going in until the next one stands outside
 * (docs/architecture.md, "Nobody passes through anybody"), for every way:
 *
 * - across the grass, up by a mushroom and in, or in at the gate of a shaft;
 * - everybody one place on, the one at the far end first;
 * - out, down by a mushroom or through the gate, and back to the grass.
 *
 * With two outside the other one stays where it is, and in a queue it moves up.
 */

import { gateIn, gateOut, down, GATE_Z, GATHER, sideOf, up, walkSeconds } from './grass.js';
import { arrive, GET_UP, getUp, leg, letGo, takeHold } from './legs.js';
import { restOf } from './rest.js';
import { createTrack } from './track.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {import('../../contracts.js').Cue} Cue */
/** @typedef {import('../../contracts.js').CueDetail} CueDetail */
/** @typedef {import('./legs.js').Stop} Stop */
/** @typedef {readonly import('../../contracts.js').Figure[]} Crew */
/**
 * What the parts of a push share. `shaft`: this push goes through one.
 * @typedef {{ layout: Layout, calm: boolean, shaft: boolean,
 *             track(id: number): import('./track.js').Track, animal(id: number): import('../../contracts.js').Animal,
 *             cue(at: number, cue: Cue, detail?: CueDetail): void,
 *             bounces: { side: number, from: number, to: number }[] }} Story
 */

/** The next in the row starts this much later, so that nobody is squeezed. */
const LAG = 0.11;

/** The stops of a way in the order of a push: the mouth in, the places, the mouth out. */
function stopsOf(/** @type {Layout} */ layout, /** @type {Turn} */ turn) {
  const { hill } = layout;
  const { push, line } = turn;
  const way = hill.ways[push.way];
  const mouth = (/** @type {0|1} */ side, /** @type {number} */ spot) => {
    const [x, y, z] = layout.mouths[push.way][side];
    // at the foot of a shaft the ladder is left under the lowest floor, not at the gate
    return /** @type {Stop} */ ({ at: way.kind === 'shaft' && side ? [x, y, GATE_Z] : [x, y, z], row: hill.at[spot][0] });
  };
  const far = /** @type {0|1} */ (push.side ? 0 : 1);
  return [
    mouth(push.side, line[0]),
    ...line.map((spot) => /** @type {Stop} */ ({ at: layout.spots[spot], row: hill.at[spot][0], bed: spot === hill.bed })),
    mouth(far, line[line.length - 1]),
  ];
}

/**
 * @param {Layout} layout @param {Turn} turn @param {{ crew: Crew, calm: boolean }} options
 */
export function pushStory(layout, turn, { crew, calm }) {
  const { push, came, popped, line, before, state } = turn;
  const start = restOf(layout, before, { crew });
  const tracks = new Map([...start].map(([id, pose]) => [id, createTrack(pose)]));
  /** @type {{ at: number, cue: Cue, detail?: CueDetail }[]} */
  const cues = [];
  const way = layout.hill.ways[push.way];
  /** @type {Story} */
  const story = {
    layout,
    calm,
    shaft: way.kind === 'shaft',
    bounces: [],
    track: (id) => /** @type {import('./track.js').Track} */ (tracks.get(id)),
    animal: (id) => crew[id]?.animal ?? 'pip',
    cue: (at, cue, detail) => cues.push({ at, cue, detail }),
  };

  const place = (/** @type {number} */ i) => layout.outside[i];
  const stops = stopsOf(layout, turn);
  const from = before.out.indexOf(came);
  const to = state.out.indexOf(popped);
  /** Who stays on the grass, where they stand before and after. */
  const others = before.out.filter((id) => id !== came);
  const stood = others.map((id) => place(before.out.indexOf(id))[0]);
  const stand = others.map((id) => place(state.out.indexOf(id))[0]);

  // ---- in ----
  const goer = story.track(came);
  const [mouth] = stops;
  const topShaft = story.shaft && !push.side;
  /** When the goer has left the grass. */
  let gone = 0;
  if (story.shaft && push.side) {
    gone = gateIn(story, came, mouth.at[0], stood);
  } else {
    gone = up(story, came, sideOf(topShaft ? mouth.at[0] : layout.mouths[push.way][push.side][0]), mouth.at, stood);
    goer.hold(GATHER, 'gather', (u) => Math.sin(u * Math.PI));
  }
  story.cue(goer.time - GATHER, 'in', { animal: story.animal(came) });

  // ---- a queue: the one behind moves up ----
  for (const id of others) {
    const next = place(state.out.indexOf(id));
    const track = story.track(id);
    if (Math.abs(next[0] - track.now.x) < 0.01) continue;
    track.until(gone);
    story.cue(track.time, 'queue', { animal: story.animal(id) });
    track.turn(next[0] > track.now.x ? Math.PI / 2 : -Math.PI / 2);
    track.walk(next, walkSeconds(story, id, Math.abs(next[0] - track.now.x)));
    track.turn(0);
  }

  // ---- along: everybody one place on, the one at the far end first ----
  const nudge = goer.time;
  story.cue(nudge, 'shove');
  if (story.shaft) story.cue(nudge, 'shaft');
  const movers = [came, ...line.map((spot) => before.spots[spot])];
  // Pip climbs out of bed first; the row waits for him, or somebody would walk into him.
  const waking = movers.some((id) => story.track(id).now.how === 'nest') ? GET_UP : 0;
  const lag = (/** @type {number} */ i) => LAG * (movers.length - 1 - i);
  movers.forEach((id) => {
    story.track(id).until(nudge);
    getUp(story, id);
  });
  // On a shaft everybody takes hold first, so that all set off up or down in the same rhythm.
  if (story.shaft) movers.forEach((id) => takeHold(story, id));
  const off = story.shaft ? Math.max(...movers.map((id) => story.track(id).time)) : nudge + waking;
  movers.forEach((id, i) => {
    story.track(id).until(off + lag(i));
    leg(story, id, stops[i], stops[i + 1]);
    if (id !== popped) arrive(story, id, stops[i + 1]);
  });

  // ---- out ----
  const comer = story.track(popped);
  const free = place(to);
  if (story.shaft && !push.side) {
    letGo(story, popped);
    gateOut(story, popped, free, stand);
  } else {
    if (story.shaft) letGo(story, popped);
    const at = stops[stops.length - 1].at;
    down(story, popped, sideOf(story.shaft ? at[0] : layout.mouths[push.way][1 - push.side][0]), free, stand);
  }
  cues.sort((a, b) => a.at - b.at);
  return { tracks, cues, bounces: story.bounces, column: story.shaft ? mouth.at[0] : null };
}
