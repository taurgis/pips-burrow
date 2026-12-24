/**
 * @file One place on, inside the hill: along a tunnel, round a bend, or up and
 * down the ladder of a shaft. Also getting into Pip's bed and out of it.
 */

import { CLIMB_Z } from '../../shared/layout.js';
import { crouch, touchDown, walkSeconds, toward } from './grass.js';
import { turnSeconds } from './track.js';

/** @typedef {import('../../contracts.js').Point} Point */
/** @typedef {import('./push.js').Story} Story */
/** A place on a way: where, in which row, and whether it is Pip's bed. */
/** @typedef {{ at: Point, row: number, bed?: boolean }} Stop */

/** Seconds: taking hold of a ladder or letting go, and lying down or getting up. */
const HANG = 0.34;
const LIE = 0.45;
export const GET_UP = 0.35;
/** Height of a ladder in a second. */
const CLIMB_SPEED = 1.5;
/** A drop behind the earth of a bend: how far beyond the last place it takes off, how high it hops. */
const TAKEOFF = 0.45;
const DROP_HOP = 0.1;

const climbSeconds = (/** @type {number} */ height) => Math.max(0.4, Math.abs(height) / CLIMB_SPEED);

/** Turned to the ladder and holding on. */
export function takeHold(/** @type {Story} */ story, /** @type {number} */ id) {
  const track = story.track(id);
  if (track.now.how === 'climb') return;
  track.turn(Math.PI);
  track.hang(1, CLIMB_Z, HANG);
}

/** Off the ladder, standing in the tunnel or on the hill. */
export function letGo(/** @type {Story} */ story, /** @type {number} */ id) {
  story.track(id).hang(0, 0, HANG);
}

/** Pip climbs out of bed before anything else. */
export function getUp(/** @type {Story} */ story, /** @type {number} */ id) {
  const track = story.track(id);
  if (track.now.how === 'nest') track.hold(GET_UP, 'nest', (u) => 1 - u);
}

/** Turning to the child at the end has all the time it wants: nobody waits for it, and a quicker hop reads as a snap. */
const SLOWLY = 1.8;

/** Arrived at a place: look at the child, and Pip in his bed lies down. */
export function arrive(/** @type {Story} */ story, /** @type {number} */ id, /** @type {Stop} */ stop) {
  const track = story.track(id);
  if (track.now.how === 'climb') letGo(story, id);
  track.turn(0, turnSeconds(track.now.turn, 0) * SLOWLY);
  if (stop.bed && story.animal(id) === 'pip') {
    story.cue(track.time, 'bed', { animal: 'pip' });
    track.hold(LIE, 'nest', (u) => u);
  }
}

/** Behind the round of earth: walk to the edge and hop down a row, or back up. */
function round(/** @type {Story} */ story, /** @type {number} */ id, /** @type {Stop} */ from, /** @type {Stop} */ to) {
  const track = story.track(id);
  const downwards = to.at[1] < from.at[1];
  const upper = downwards ? from : to;
  const lower = downwards ? to : from;
  const turn = /** @type {NonNullable<import('../../contracts.js').Layout['bends']>[number]} */ (
    story.layout.bends?.find((one) => one.rows[0] === upper.row));
  const out = turn.side * Math.PI / 2;
  const edge = /** @type {Point} */ ([upper.at[0] + turn.side * TAKEOFF, upper.at[1], 0]);
  const low = /** @type {Point} */ ([turn.x, lower.at[1], 0]);
  const fall = 0.3 + 0.17 * Math.sqrt(upper.at[1] - lower.at[1]);
  const walk = (/** @type {Point} */ point) => {
    track.turn(toward(track.now.x, point[0]));
    track.walk(point, walkSeconds(story, id, Math.abs(point[0] - track.now.x)));
  };
  walk(downwards ? edge : low);
  story.cue(track.time, 'bend', { animal: story.animal(id) });
  if (downwards) track.leap(low, fall, { hop: DROP_HOP, along: 'x' });
  else {
    track.turn(-out);
    crouch(story, id);
    track.leap(edge, fall, { hop: DROP_HOP, along: 'x' });
  }
  touchDown(story, id);
  track.turn(-out);
  walk(to.at);
}

/**
 * From one stop of a way to the next. On a shaft it takes hold of the ladder and keeps hold.
 * @param {Story} story @param {number} id @param {Stop} from @param {Stop} to
 */
export function leg(story, id, from, to) {
  const track = story.track(id);
  if (story.shaft) {
    track.climb(to.at[1], climbSeconds(to.at[1] - track.now.y));
  } else if (from.row !== to.row) round(story, id, from, to);
  else {
    const heading = toward(from.at[0], to.at[0]);
    track.turn(heading, turnSeconds(track.now.turn, heading));
    track.walk(to.at, walkSeconds(story, id, Math.abs(to.at[0] - track.now.x)));
  }
}
