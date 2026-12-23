/**
 * @file A little play for `gallery.html?view=film`: the three animals do all they
 * do, one scene after another. They turn and walk as in the game
 * (render/travel/track.js); where they go is made up here.
 */

import { gaitOf } from '../src/render/travel/gaits/index.js';
import { createTrack } from '../src/render/travel/track.js';

const SIDE = Math.PI / 2;

/**
 * The life of one animal as a track. It waits, turns, goes to the right, leaps
 * up to a ledge and down again, goes back, does its own thing and cheers.
 */
function script(animal, floor) {
  const gait = gaitOf(animal);
  const speed = 0.55;
  const from = -1.3;
  const to = 0.5;
  const high = floor + 0.45;
  const track = createTrack({
    x: from, y: floor, z: 0, turn: 0, how: 'stand', k: 0,
  });
  const walk = (x) => track.walk([x, floor, 0], Math.abs(x - track.now.x) / speed);
  const gather = () => track.hold(0.4, 'gather', (u) => Math.sin(Math.PI * Math.min(0.5, u)));
  const leap = (x, y, twist) => track.leap([x, y, 0], 0.8, { hop: gait.hop * 1.6, twist, along: 'x' });

  track.hold(2.6, 'stand');
  track.turn(SIDE);
  walk(to);
  gather();
  leap(1.45, high, 0);
  track.turn(0);
  track.hold(1.4, 'peek', (u) => Math.sin(Math.PI * u));
  if (gait.tumbles) track.hold(1.5, 'turn', (u) => u, (u) => ({ turn: -SIDE * Math.min(1, Math.max(0, (u - 0.45) * 4)) }));
  else track.turn(-SIDE);
  if (gait.rolls) {
    const far = track.now.far ?? 0;
    track.hold(0.9, 'curl', (u) => u);
    track.hold(0.8, 'ball', () => 1, (u) => ({ x: 1.45 - u, y: high + (floor - high) * u * u + 0.4 * u * (1 - u), far: far + u * 1.2 }));
    track.hold(1.1, 'ball', () => 1, (u) => ({ x: 0.45 - u * (2 - u) * 0.7, far: far + 1.2 + u * (2 - u) * 0.7 }));
    track.hold(0.8, 'curl', (u) => 1 - u);
  } else {
    gather();
    leap(0.3, floor, animal === 'rabbit' ? 1 : 0);
    track.hold(0.4, 'gather', (u) => 1 - u);
  }
  walk(from);
  track.turn(0);
  track.hold(1, 'cheer', (u) => u);
  track.hold(1.2, 'stand');
  return track;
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
  const tracks = names.map((animal, i) => script(animal, floors[i]));
  window.filmSeconds = Math.max(...tracks.map((track) => track.time));
  return (t) => tracks.forEach((track, i) => stage.animals.set(i, track.sample(t % track.time)));
}
