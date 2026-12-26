/**
 * @file The ways on the grass: round somebody who stands there, up to the hill by
 * a mushroom and down again, and through the gate at the foot of a shaft. With
 * two outside, whoever comes or goes walks round the other one, in front of it
 * (docs/design.md section 7).
 */

import { SPRING } from '../../shared/layout.js';
import { gaitOf } from './gaits/index.js';
import { TURN } from './track.js';

/** @typedef {import('../../contracts.js').Layout} Layout */
/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {import('./track.js').Track} Track */
/** @typedef {import('./push.js').Story} Story */

/** Seconds. */
export const GATHER = 0.14;
const HOP = 0.38;
const BOUNCE = 0.24;
const TUMBLE = 0.6;
const CURL = 0.3;
/** Who jumps onto a mushroom starts this far from its middle, and rises this far above the cap. */
const BEFORE_CAP = 1.05;
const ONTO = 0.28;
/** Nobody comes nearer to somebody who stands on the grass than this, in x, without going round in front. */
const CLEAR = 0.96;
/** The depth at which somebody walks round in front. */
export const FRONT = 2.2;
/** Under the lowest floor, where somebody takes hold of the ladder or lets go of it. */
export const GATE_Z = 0;
const QUARTER = Math.PI / 2;

/** A leap up or down the hill takes longer the further it goes, as a ball does. */
export const upSeconds = (/** @type {number} */ height) => 0.34 + 0.15 * Math.sqrt(Math.abs(height));
export const downSeconds = (/** @type {number} */ height) => 0.4 + 0.17 * Math.sqrt(Math.abs(height));

/** It bends its legs before a jump. Who has a `crouch` of its own goes down and stays down until it is off.
 *  Also used behind the earth of a bend (legs.js). */
export function crouch(/** @type {Story} */ story, /** @type {number} */ id) {
  const { crouch: own } = gaitOf(story.animal(id));
  const bend = own ? (/** @type {number} */ u) => Math.sin((Math.PI / 2) * Math.min(1, u * 1.4))
    : (/** @type {number} */ u) => Math.sin(u * Math.PI);
  story.track(id).hold(own ?? GATHER, 'gather', bend);
}

/** After a jump the legs take the weight: quickly down and slowly up again. */
export function touchDown(/** @type {Story} */ story, /** @type {number} */ id) {
  const { land } = gaitOf(story.animal(id));
  if (land) story.track(id).hold(land, 'gather', (u) => Math.sin(Math.PI * Math.sqrt(u)));
}

/** Left or right of the middle: the side of the hill, and the mushroom there. */
export const sideOf = (/** @type {number} */ x) => /** @type {0|1} */ (x > 0.01 ? 1 : 0);
/** The heading of somebody who goes towards `x` from `from`. */
export const toward = (/** @type {number} */ from, /** @type {number} */ x) => (x > from ? QUARTER : -QUARTER);

export const walkSeconds = (/** @type {Story} */ story, /** @type {number} */ id, /** @type {number} */ metres) => (
  Math.max(0.3, metres / gaitOf(story.animal(id)).speed));

/**
 * To a point of the grass. Where the straight way would come too near somebody who stands there, it
 * goes out to the front, past them, and back.
 * @param {Story} story @param {number} id @param {Track} track @param {[number, number]} to x and z
 * @param {number[]} others the x of everybody who stands on the grass meanwhile @param {'go'|'ball'} [how]
 */
export function stroll(story, id, track, [x, z], others, how = 'go') {
  const from = track.now;
  const way = x > from.x ? 1 : -1;
  const low = Math.min(from.x, x) - CLEAR;
  const high = Math.max(from.x, x) + CLEAR;
  const passed = others.filter((ox) => ox > low && ox < high && Math.abs(x - from.x) > 0.05
    // setting off away from somebody is no passing
    && !((ox - from.x) * way < 0 && Math.abs(ox - from.x) >= CLEAR));
  /** @type {[number, number][]} */
  const points = [[x, z]];
  if (passed.length) {
    const first = way > 0 ? Math.min(...passed) : Math.max(...passed);
    const last = way > 0 ? Math.max(...passed) : Math.min(...passed);
    const out = Math.abs(from.x - first) < CLEAR || (first - from.x) * way < 0 ? from.x : first - way * CLEAR;
    const back = Math.abs(x - last) < CLEAR || (x - last) * way < 0 ? x : last + way * CLEAR;
    points.unshift([out, FRONT], [back, FRONT]);
  }
  for (const [px, pz] of points) {
    const [dx, dz] = [px - track.now.x, pz - track.now.z];
    const length = Math.hypot(dx, dz);
    if (length < 0.02) continue;
    if (how === 'go') track.turn(Math.atan2(dx, dz));
    track.walk([px, track.now.y, pz], walkSeconds(story, id, length), how);
  }
}

/** A springy mushroom takes the weight and throws on. Nobody turns on it, which would drag its paws round. */
function bounce(/** @type {Story} */ story, /** @type {number} */ id, /** @type {0|1} */ side,
  /** @type {'gather'|'ball'} */ how) {
  const track = story.track(id);
  const from = track.time;
  const base = track.now;
  story.bounces.push({ side, from, to: from + BOUNCE });
  story.cue(from, 'bounce', { animal: story.animal(id), side });
  track.hold(BOUNCE, how, (u) => (how === 'ball' ? 1 : Math.sin(u * Math.PI)), (u) => ({
    y: base.y - SPRING.press * Math.sin(u * Math.PI),
  }));
}

/** The cap of a mushroom, and where somebody stands to jump onto it: beside it, or in front of it when
 *  somebody else stands there or when asked. */
function mushroom(/** @type {Layout} */ layout, /** @type {0|1} */ side, /** @type {number[]} */ others, front = false) {
  const [x, , z] = layout.springs[side];
  const beside = x + (side ? -BEFORE_CAP : BEFORE_CAP);
  const inFront = front || others.some((ox) => Math.abs(ox - beside) < CLEAR);
  return {
    cap: /** @type {Point} */ ([x, layout.lawn + SPRING.top, z]),
    foot: /** @type {[number, number]} */ (inFront ? [x, FRONT] : [beside, z]),
    inFront,
  };
}

/** From where it stands, by a mushroom, up to `mouth` on the hill. Answers when it left the grass.
 *  `front`: jump onto the mushroom from in front, as who comes from beyond it has to. */
export function up(/** @type {Story} */ story, /** @type {number} */ id, /** @type {0|1} */ side,
  /** @type {Point} */ mouth, /** @type {number[]} */ others, front = false) {
  const track = story.track(id);
  const { cap, foot, inFront } = mushroom(story.layout, side, others, front);
  stroll(story, id, track, foot, others);
  track.turn(inFront ? Math.PI : toward(track.now.x, cap[0]));
  crouch(story, id);
  track.leap(cap, HOP, { hop: ONTO });
  const gone = track.time;
  bounce(story, id, side, 'gather');
  // It lands looking into the hill. A mouth of the widest tunnel is a little further out than the cap.
  track.leap(mouth, upSeconds(mouth[1] - track.now.y), { hop: gaitOf(story.animal(id)).hop, face: toward(cap[0], 0) });
  touchDown(story, id);
  return gone;
}

/**
 * From a ledge or the top of the hill, by a mushroom, down to a place on the grass. A hedgehog rolls.
 * @param {Story} story @param {number} id @param {0|1} side which mushroom @param {Point} place
 * @param {number[]} others
 */
export function down(story, id, side, place, others) {
  const track = story.track(id);
  const gait = gaitOf(story.animal(id));
  const { cap, foot, inFront } = mushroom(story.layout, side, others);
  const rolls = !story.calm && gait.rolls === true;
  const home = toward(cap[0], place[0]);
  const landing = /** @type {Point} */ ([foot[0], story.layout.lawn, foot[1]]);
  const drop = downSeconds(story.layout.lawn - track.now.y);
  // It looks out of the hill before it jumps, and so never turns its back on the way down.
  track.turn(toward(0, cap[0]));
  if (rolls) {
    track.hold(CURL, 'curl', (u) => u);
    story.cue(track.time, 'pop', { animal: story.animal(id) });
    track.leap(cap, drop, { hop: gait.hop, how: 'ball', spin: 1.6 });
    bounce(story, id, side, 'ball');
    track.leap(landing, HOP, { hop: ONTO, how: 'ball', spin: 0.8, face: home });
    story.cue(track.time, 'land', { animal: story.animal(id) });
    story.cue(track.time, 'roll', { animal: story.animal(id) });
    stroll(story, id, track, [place[0], place[2]], others, 'ball');
    track.turn(0, TURN);
    track.hold(CURL, 'curl', (u) => 1 - u);
    return;
  }
  crouch(story, id);
  story.cue(track.time, 'pop', { animal: story.animal(id) });
  const twist = !story.calm && story.animal(id) === 'rabbit' ? (side ? 1 : -1) : 0;
  track.leap(cap, drop, { hop: gait.hop, twist });
  bounce(story, id, side, 'gather');
  track.leap(landing, HOP, { hop: ONTO, face: inFront ? 0 : home });
  story.cue(track.time, 'land', { animal: story.animal(id) });
  touchDown(story, id);
  stroll(story, id, track, [place[0], place[2]], others);
  settle(story, id);
}

/** Arrived outside: look at the child, a mole head over heels. */
export function settle(/** @type {Story} */ story, /** @type {number} */ id) {
  const track = story.track(id);
  if (!story.calm && gaitOf(story.animal(id)).tumbles) {
    const from = track.now.turn;
    const change = Math.atan2(Math.sin(-from), Math.cos(-from));
    story.cue(track.time, 'turn', { animal: story.animal(id) });
    track.hold(TUMBLE, 'turn', (u) => u, (u) => ({ turn: from + change * u }));
  } else track.turn(0);
}

/** A straight stretch on the grass, turned to where it goes. */
function stretch(/** @type {Story} */ story, /** @type {number} */ id, /** @type {number} */ x, /** @type {number} */ z) {
  const track = story.track(id);
  const [dx, dz] = [x - track.now.x, z - track.now.z];
  const length = Math.hypot(dx, dz);
  if (length < 0.02) return;
  track.turn(Math.atan2(dx, dz));
  track.walk([x, track.now.y, z], walkSeconds(story, id, length));
}

/** Somebody stands too near the gate to walk up to it from the front. */
const blocked = (/** @type {number} */ x, /** @type {number[]} */ others) => others.some((ox) => Math.abs(ox - x) < CLEAR);

/**
 * From the grass in at the gate of a shaft, up to the ladder. Where somebody stands before the gate, it
 * goes under the lowest floor first and along behind them. Answers when it left the grass.
 */
export function gateIn(/** @type {Story} */ story, /** @type {number} */ id, /** @type {number} */ x,
  /** @type {number[]} */ others) {
  const track = story.track(id);
  if (blocked(x, others)) {
    stretch(story, id, track.now.x, GATE_Z);
    stretch(story, id, x, GATE_Z);
  } else stroll(story, id, track, [x, story.layout.outside[0][2]], others);
  track.turn(Math.PI);
  stretch(story, id, x, GATE_Z);
  return track.time;
}

/** From the foot of the ladder out of the gate, and to its place. */
export function gateOut(/** @type {Story} */ story, /** @type {number} */ id, /** @type {Point} */ place,
  /** @type {number[]} */ others) {
  const track = story.track(id);
  const [x, , z] = [track.now.x, track.now.y, story.layout.outside[0][2]];
  story.cue(track.time, 'pop', { animal: story.animal(id) });
  if (blocked(x, others)) {
    stretch(story, id, place[0], GATE_Z);
    stretch(story, id, place[0], place[2]);
    story.cue(track.time, 'land', { animal: story.animal(id) });
  } else {
    stretch(story, id, x, z);
    story.cue(track.time, 'land', { animal: story.animal(id) });
    stroll(story, id, track, [place[0], place[2]], others);
  }
  settle(story, id);
}
