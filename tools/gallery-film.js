/**
 * @file A little play for `gallery.html?view=film`: the three animals do all they
 * do, one scene after another, at the pace of the gaits. Not the ways of the
 * game, which are in render/travel/.
 */

import { gaitOf } from '../src/render/travel/gaits/index.js';

const SIDE = Math.PI / 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => clamp01(x) * clamp01(x) * (3 - 2 * clamp01(x));

/**
 * The life of one animal as a list of scenes, each `[seconds, pose(k)]`. It
 * waits, turns, goes to the right, leaps up to a ledge and down again, goes
 * back, does its own thing and cheers.
 */
function script(animal, floor) {
  const gait = gaitOf(animal);
  const speed = 0.55;
  const from = -1.3;
  const to = 0.5;
  const high = floor + 0.45;
  const at = (x, y, turn, how, k, more) => ({ x, y, z: 0, turn, how, k, ...more });
  const turning = (x, y, a, b, far) => (k) => at(x, y, a + (b - a) * ease(k), 'go', 1, { far: far + k * gait.stride * 0.75 });
  const walking = (a, b, turn) => (k) => at(a + (b - a) * k, floor, turn, 'go', clamp01(Math.min(k, 1 - k) * 8), { far: Math.abs(b - a) * k });
  const leaping = (ax, ay, bx, by, turn, twist) => (k) => at(
    ax + (bx - ax) * k, ay + (by - ay) * k + 4 * gait.hop * 1.6 * k * (1 - k), turn, 'leap', k, { twist },
  );
  const list = [
    [2.6, () => at(from, floor, 0, 'stand', 0)],
    [0.45, turning(from, floor, 0, SIDE, 0)],
    [(to - from) / speed, walking(from, to, SIDE)],
    [0.4, (k) => at(to, floor, SIDE, 'gather', Math.sin(Math.PI * Math.min(0.5, k)))],
    [0.8, leaping(to, floor, 1.45, high, SIDE, 0)],
    [0.45, turning(1.45, high, SIDE, 0, 0)],
    [1.4, (k) => at(1.45, high, 0, 'peek', Math.sin(Math.PI * k))],
  ];
  if (gait.tumbles) list.push([1.5, (k) => at(1.45, high, -SIDE * ease((k - 0.45) * 4), 'turn', k)]);
  else list.push([0.45, turning(1.45, high, 0, -SIDE, 0)]);
  if (gait.rolls) {
    list.push(
      [0.9, (k) => at(1.45, high, -SIDE, 'curl', k)],
      [0.8, (k) => at(1.45 - k * 1, high + (floor - high) * k * k + 0.4 * k * (1 - k), -SIDE, 'ball', 1, { far: k * 1.2 })],
      [1.1, (k) => at(0.45 - ease(k) * 0.7, floor, -SIDE, 'ball', 1, { far: 1.2 + ease(k) * 0.7 })],
      [0.8, (k) => at(-0.25, floor, -SIDE, 'curl', 1 - k)],
    );
  } else {
    list.push(
      [0.4, (k) => at(1.45, high, -SIDE, 'gather', Math.sin(Math.PI * Math.min(0.5, k)))],
      [0.9, leaping(1.45, high, 0.3, floor, -SIDE, animal === 'rabbit' ? 1 : 0)],
      [0.4, (k) => at(0.3, floor, -SIDE, 'gather', 1 - k)],
    );
  }
  const last = gait.rolls ? -0.25 : 0.3;
  list.push(
    [(last - from) / speed, walking(last, from, -SIDE)],
    [0.45, turning(from, floor, -SIDE, 0, 0)],
    [1.6, (k) => at(from, floor, 0, 'cheer', k)],
    [1, () => at(from, floor, 0, 'stand', 0)],
  );
  return list;
}

/** The pose at `t` seconds, round and round. */
function poseAt(list, t) {
  const long = list.reduce((sum, [s]) => sum + s, 0);
  let left = t % long;
  for (const [seconds, pose] of list) {
    if (left <= seconds) return pose(left / seconds);
    left -= seconds;
  }
  return list[0][1](0);
}

export function film(stage) {
  const names = ['rabbit', 'mole', 'hedgehog'];
  const floors = [1.55, 0, -1.55];
  stage.cast(names);
  floors.forEach((y) => {
    stage.ledge(3.3, -0.45, y);
    stage.ledge(0.9, 1.6, y + 0.45);
  });
  stage.look(4, 5.4, 0.15, 0.6);
  const scripts = names.map((animal, i) => script(animal, floors[i]));
  window.filmSeconds = Math.max(...scripts.map((list) => list.reduce((sum, [s]) => sum + s, 0)));
  return (t) => scripts.forEach((list, i) => stage.animals.set(i, poseAt(list, t)));
}
