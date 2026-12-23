/**
 * @file A push into a tunnel, from going in until the next one stands outside
 * (docs/architecture.md, "Nobody passes through anybody"): across the grass to a
 * mushroom, up, in; everybody one place on, the one at the far end first; out,
 * down by the other mushroom, and back to the free place on the grass.
 */

import { SPRING } from '../../shared/layout.js';
import { gaitOf } from './gaits/index.js';
import { restOf } from './rest.js';
import { createTrack } from './track.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {import('../../contracts.js').Cue} Cue */
/** @typedef {import('../../contracts.js').CueDetail} CueDetail */
/** @typedef {readonly import('../../contracts.js').Figure[]} Crew */

/** Seconds. `LAG`: the next in the row starts this much later, so that nobody is squeezed. */
const TURN = 0.14;
const GATHER = 0.14;
const HOP = 0.38;
const BOUNCE = 0.24;
const LAG = 0.11;
const TUMBLE = 0.6;
const CURL = 0.3;
/** Who jumps onto a mushroom starts this far from its middle, and rises this far above the cap. */
const BEFORE_CAP = 1.05;
const ONTO = 0.28;
const QUARTER = Math.PI / 2;

/** A leap up or down the hill takes longer the further it goes, as a ball does. */
const up = (/** @type {number} */ height) => 0.34 + 0.15 * Math.sqrt(Math.abs(height));
const down = (/** @type {number} */ height) => 0.4 + 0.17 * Math.sqrt(Math.abs(height));

/**
 * @param {Layout} layout @param {Turn} turn @param {{ crew: Crew, calm: boolean }} options
 * @returns {{ tracks: Map<number, ReturnType<typeof createTrack>>, cues: { at: number, cue: Cue, detail?: CueDetail }[],
 *             bounces: { side: number, from: number, to: number }[] }}
 */
export function tunnelPush(layout, turn, { crew, calm }) {
  const { push, came, popped, line } = turn;
  const near = push.side;
  const far = 1 - near;
  const start = restOf(layout, turn.before);
  const tracks = new Map([...start].map(([id, pose]) => [id, createTrack(pose)]));
  const track = (/** @type {number} */ id) => /** @type {ReturnType<typeof createTrack>} */ (tracks.get(id));
  /** @type {{ at: number, cue: Cue, detail?: CueDetail }[]} */
  const cues = [];
  /** @type {{ side: number, from: number, to: number }[]} */
  const bounces = [];
  const animal = (/** @type {number} */ id) => crew[id]?.animal ?? 'pip';
  const heading = (/** @type {number} */ side) => (side ? QUARTER : -QUARTER);
  const walkSeconds = (/** @type {number} */ id, /** @type {number} */ metres) => Math.max(0.3, metres / gaitOf(animal(id)).speed);

  const cap = (/** @type {number} */ side) => /** @type {Point} */ ([layout.springs[side][0], layout.lawn + SPRING.top, layout.springs[side][2]]);
  const foot = (/** @type {number} */ side) => /** @type {Point} */ (
    [layout.springs[side][0] + (side ? -BEFORE_CAP : BEFORE_CAP), layout.lawn, layout.springs[side][2]]);
  /** A springy mushroom takes the weight and throws on. */
  const bounce = (/** @type {number} */ id, /** @type {number} */ side, /** @type {number} */ turnTo, /** @type {'gather'|'ball'} */ how) => {
    const from = track(id).time;
    const base = track(id).now;
    bounces.push({ side, from, to: from + BOUNCE });
    cues.push({ at: from, cue: 'bounce', detail: { animal: animal(id), side: /** @type {0|1} */ (side) } });
    const change = Math.atan2(Math.sin(turnTo - base.turn), Math.cos(turnTo - base.turn));
    track(id).hold(BOUNCE, how, (u) => (how === 'ball' ? 1 : Math.sin(u * Math.PI)), (u) => ({
      y: base.y - SPRING.press * Math.sin(u * Math.PI), turn: base.turn + change * u,
    }));
  };

  // ---- in: across the grass, up by the near mushroom, into the tunnel ----
  const goer = track(came);
  const mouth = layout.mouths[push.way][near];
  const toNear = foot(near);
  goer.turn(heading(near), TURN);
  goer.walk(toNear, walkSeconds(came, Math.abs(toNear[0] - goer.now.x)));
  goer.hold(GATHER, 'gather', (u) => Math.sin(u * Math.PI));
  goer.leap(cap(near), HOP, { hop: ONTO });
  bounce(came, near, heading(far), 'gather');
  goer.leap(mouth, up(mouth[1] - goer.now.y), { hop: gaitOf(animal(came)).hop });
  goer.hold(GATHER, 'gather', (u) => Math.sin(u * Math.PI));
  cues.push({ at: goer.time - GATHER, cue: 'in', detail: { animal: animal(came) } });

  // ---- along: everybody one place on, the one at the far end first ----
  const nudge = goer.time;
  cues.push({ at: nudge, cue: 'shove' });
  const row = line.map((spot) => turn.before.spots[spot]);
  const places = [...line.slice(1).map((spot) => layout.spots[spot]), layout.mouths[push.way][far]];
  const moves = [[came, layout.spots[line[0]]], ...row.map((id, i) => [id, places[i]])];
  moves.forEach(([id, to], i) => {
    const one = track(/** @type {number} */ (id));
    const go = nudge + LAG * (moves.length - 1 - i);
    one.until(go);
    one.turn(heading(far), TURN);
    const [x] = /** @type {Point} */ (to);
    one.walk(/** @type {Point} */ (to), walkSeconds(/** @type {number} */ (id), Math.abs(x - one.now.x)));
    if (id !== popped) one.turn(0, TURN);
  });

  // ---- out: down by the far mushroom to the free place ----
  const comer = track(popped);
  const gait = gaitOf(animal(popped));
  const free = layout.outside[push.who ?? 0];
  const home = heading(near);
  const rolls = !calm && gait.rolls === true;
  const landing = foot(far);
  if (rolls) {
    comer.hold(CURL, 'curl', (u) => u);
    cues.push({ at: comer.time, cue: 'pop', detail: { animal: animal(popped) } });
    comer.leap(cap(far), down(layout.lawn - comer.now.y), { hop: gait.hop, how: 'ball', spin: 1.6 });
    bounce(popped, far, heading(near), 'ball');
    comer.leap(landing, HOP, { hop: ONTO, how: 'ball', spin: 0.8 });
    cues.push({ at: comer.time, cue: 'land', detail: { animal: animal(popped) } });
    cues.push({ at: comer.time, cue: 'roll', detail: { animal: animal(popped) } });
    comer.walk(free, walkSeconds(popped, Math.abs(free[0] - landing[0])), 'ball');
    comer.turn(0, TURN);
    comer.hold(CURL, 'curl', (u) => 1 - u);
    return { tracks, cues, bounces };
  }
  comer.hold(GATHER, 'gather', (u) => Math.sin(u * Math.PI));
  cues.push({ at: comer.time, cue: 'pop', detail: { animal: animal(popped) } });
  const twist = !calm && animal(popped) === 'rabbit' ? (far ? 1 : -1) : 0;
  comer.leap(cap(far), down(layout.lawn - comer.now.y), { hop: gait.hop, twist });
  bounce(popped, far, home, 'gather');
  comer.leap(landing, HOP, { hop: ONTO });
  cues.push({ at: comer.time, cue: 'land', detail: { animal: animal(popped) } });
  comer.walk(free, walkSeconds(popped, Math.abs(free[0] - landing[0])));
  if (!calm && gait.tumbles) {
    const from = comer.now.turn;
    const change = Math.atan2(Math.sin(-from), Math.cos(-from));
    cues.push({ at: comer.time, cue: 'turn', detail: { animal: animal(popped) } });
    comer.hold(TUMBLE, 'turn', (u) => u, (u) => ({ turn: from + change * u }));
  } else comer.turn(0, TURN);
  return { tracks, cues, bounces };
}
