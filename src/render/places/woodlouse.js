/**
 * @file The pill woodlouse of the tree roots: how it is drawn, how it walks and
 * how it rolls up.
 *
 * It has seven plates with a pair of legs under each. Walking, the legs of one
 * side lift one after another from the back to the front, the other side half a
 * step later, and a foot that stands stays where it stands. Only the pill
 * woodlouse can roll into a ball, head to tail, with legs and feelers inside;
 * after a while it opens again (sources in docs/progress/G2.md).
 */

import { ease, line, oval, outlined, put, putLine, putOutlined, toward } from './creature.js';

/** Steps of one leg a second, and how far one step takes the body. */
const BEAT = 1.6;
export const STEP = 0.066;
/** The share of a step for which a foot stands. */
export const STANCE = 0.68;
/** Each leg starts this share of a step after the one behind it. */
const WAVE = 0.14;
export const LEGS = 7;
/** Plates from head to tail. */
const PLATES = 9;
const LONG = 0.4;
/** The bend of the back: walking, and as a ball. */
const FLAT = 1.15;
const BALL = Math.PI * 2 * 0.97;
const LEG_HIGH = 0.045;
const UNDER = 0.022;
const ROLL_S = 0.8;
const BALL_S = 3.5;
const TURN_S = 1.4;

const PLATE = '#6f7486';
const PLATE_LIGHT = '#8c92a6';
const SIDE = '#5d6173';
const LEG = '#4c4650';
const LEG_FAR = '#38333c';

/** @param {{ add(outline: number[][], colour: string): any }} marks */
export function makeWoodlouse(marks) {
  const legs = (colour) => Array.from({ length: LEGS }, () => line(marks, 2, colour));
  return {
    farLegs: legs(LEG_FAR),
    farFeeler: line(marks, 2, LEG_FAR),
    inside: outlined(marks, 16, SIDE),
    plates: Array.from({ length: PLATES }, (_, i) => outlined(marks, 9, i % 2 ? PLATE : PLATE_LIGHT)),
    eye: outlined(marks, 8, '#17131c', '#d8d5e0'),
    legs: legs(LEG),
    feeler: line(marks, 2, LEG),
  };
}

/** How high a plate stands over the line of the body, at a share from head to tail. */
const high = (s) => 0.03 + 0.062 * Math.sin(Math.PI * (0.12 + 0.76 * s));

/** The line of the body, around [0, 0]: a place on it and the way outward. */
function spine(curl) {
  const bend = FLAT + (BALL - FLAT) * ease(curl);
  const radius = LONG / bend;
  return (s) => {
    const angle = Math.PI / 2 - bend * (0.5 - s);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return { at: [cos * radius, sin * radius], out: [cos, sin] };
  };
}

/** A place on the body, `off` outward of its line. */
const out = (point, off) => [point.at[0] + point.out[0] * off, point.at[1] + point.out[1] * off];

/** The hip of leg `i`, counted from the back, in the body as it walks. */
const hipAt = (body, i) => out(body(0.9 - (i / (LEGS - 1)) * 0.7), -UNDER * 0.5);

/**
 * Where the foot of a leg stands, x forward of where the walk began, `u` steps
 * into the walk. `side` 0 is the near side, 1 the far one.
 * @returns {{ x: number, lift: number, down: boolean }}
 */
export function footAt(u, i, side) {
  const phase = u - i * WAVE - side * 0.5;
  const k = phase - Math.floor(phase);
  const reach = STEP * STANCE;
  const hip = hipAt(spine(0), i)[0] - side * 0.012;
  const travelled = u * STEP;
  if (k < STANCE) return { x: hip + travelled + reach / 2 - k * STEP, lift: 0, down: true };
  const swing = (k - STANCE) / (1 - STANCE);
  // From where it stood to where it will stand next.
  const from = hip + travelled - k * STEP + reach / 2;
  return { x: from + STEP * ease(swing), lift: Math.sin(swing * Math.PI) * 0.028, down: false };
}

/**
 * Writes the woodlouse. `x`, `ground` and `z` say where it is, `facing` as for
 * the snail, `curl` 0 walking and 1 a ball, `u` how many steps it has walked
 * from `start`, `feel` the sway of its feelers, `lean` how far a ball rocks.
 */
export function paintWoodlouse(array, parts, { start, ground, z, facing, curl, u, feel, lean, lift: raised }) {
  const body = spine(curl);
  const open = 1 - ease(curl);
  const x = start + u * STEP * facing;
  const [c, sin] = [Math.cos(lean), Math.sin(lean)];
  const middle = body(0.5).at[1] * (1 - ease(curl)) + 0.002;
  // How far it reaches down, also while a ball rocks.
  let low = Infinity;
  for (let i = 0; i <= 24; i += 1) {
    const s = i / 24;
    for (const [px, py] of [out(body(s), high(s)), out(body(s), -UNDER * 1.15)]) {
      low = Math.min(low, middle + px * sin + (py - middle) * c);
    }
  }
  const lift = LEG_HIGH * open - low + 0.004;
  // Turned about the middle of the ball, then put on the ground.
  const at = ([px, py]) => {
    const dy = py - middle;
    return [x + facing * (px * c - dy * sin), ground + lift + middle + px * sin + dy * c];
  };
  const map = (points) => points.map(at);

  const rx = (LONG / (FLAT + (BALL - FLAT) * ease(curl))) * ease(curl);
  // The dark inside of a ball, never wider than it is high above the ground.
  const inner = Math.max(0, -lift);
  const wide = inner ? 0 : Math.min(rx + 0.004, lift);
  putOutlined(array, parts.inside, map(oval(0, inner, wide, wide, 16)), z);
  parts.plates.forEach((plate, i) => {
    // The head plate last but one layer up: each plate laps over the one behind.
    const [a, b] = [i / PLATES - 0.012, (i + 1) / PLATES + 0.02];
    const [s0, s2] = [Math.max(0, a), Math.min(1, b)];
    const s1 = (s0 + s2) / 2;
    const [p, q, r] = [body(s0), body(s1), body(s2)];
    // The back edge of each plate is round.
    const back = [[s0, 0.86], [(s0 + s1) / 2, 0.97], [s1, 1], [(s1 + s2) / 2, 0.98], [s2, 0.9]].map(([s, k]) => out(body(s), high(s) * k));
    putOutlined(array, plate, map([out(p, -UNDER), ...back, out(r, -UNDER), out(q, -UNDER * 1.15), out(q, -UNDER * 1.15)]),
      z + 0.001 + (PLATES - i) * 0.0009);
  });
  const head = body(0.06);
  const eyeAt = out(head, high(0.06) * 0.25);
  put(array, parts.eye.edge, map(oval(eyeAt[0], eyeAt[1], 0.017 * open, 0.017 * open, 8)), z + 0.012);
  put(array, parts.eye.fill, map(oval(eyeAt[0], eyeAt[1], 0.011 * open, 0.011 * open, 8)), z + 0.0122);

  const feeler = (dy, sway) => {
    const from = out(body(0), 0.01);
    const bend = [from[0] + 0.055 * open, from[1] + (0.026 + dy + sway) * open];
    return [from, bend, [bend[0] + 0.045 * open, bend[1] - (0.05 - sway) * open]];
  };
  putLine(array, parts.feeler, map(feeler(0, feel)), [0.016, 0.012, 0.008].map((w) => w * open), z + 0.013);
  putLine(array, parts.farFeeler, map(feeler(0.014, -feel)), [0.014, 0.01, 0.007].map((w) => w * open), z - 0.006);

  for (const [side, legs] of [[0, parts.legs], [1, parts.farLegs]]) {
    legs.forEach((leg, i) => {
      const hip = at(hipAt(body, i));
      hip[0] -= facing * side * 0.012;
      const foot = footAt(u, i, side);
      // A rolled-up one draws its legs in.
      const there = [start + facing * foot.x, ground + foot.lift * raised + side * 0.006];
      const end = [hip[0] + (there[0] - hip[0]) * open, hip[1] + (there[1] - hip[1]) * open];
      const knee = [(hip[0] + end[0]) / 2 + facing * 0.012 * open, (hip[1] + end[1]) / 2 + 0.014 * open];
      putLine(array, leg, [hip, knee, end], [0.017, 0.014, 0.011].map((w) => w * open), z + (side ? -0.004 : 0.011));
    });
  }
}

/**
 * The life of one woodlouse, which walks to and fro between `home` and `steps`
 * steps to the side `way` of it.
 */
export function createWoodlouse(home, way, steps) {
  const bug = {
    start: home, facing: way, curl: 0, u: 0, feel: 0, lean: 0,
    /** How high a leg that swings is lifted, 0 when it stands about. */
    lift: 0,
    /** still, walking, turning, rolling, ball, opening */
    mode: 'still',
    t: 0,
  };
  const go = (mode) => {
    bug.mode = mode;
    bug.t = 0;
  };
  let goal = steps;
  /** The side it looked to when it began to turn. */
  let from = 1;

  /** The next stroll: on to the end, or round and back. */
  function stroll() {
    if (bug.mode !== 'still') return;
    if (bug.u >= steps) {
      // It comes round where it stands, and the walk starts anew from there.
      Object.assign(bug, { start: bug.start + Math.sign(bug.facing) * bug.u * STEP, u: 0 });
      from = Math.sign(bug.facing);
      go('turning');
    } else {
      goal = Math.min(steps, bug.u + Math.ceil(steps / 2));
      go('walking');
    }
  }

  /** A finger on it: it rolls up. @returns {boolean} */
  function touch(calm) {
    if (calm) {
      const open = bug.mode === 'ball';
      Object.assign(bug, { curl: open ? 0 : 1, lean: 0, feel: 0 });
      go(open ? 'still' : 'ball');
      bug.facing = Math.sign(bug.facing) || 1;
      return true;
    }
    if (bug.mode !== 'ball' && bug.mode !== 'rolling') {
      bug.facing = Math.sign(bug.facing) || 1;
      bug.lift = 0;
      go('rolling');
    }
    return true;
  }

  const MODES = {
    still() {
      return false;
    },
    walking(dt) {
      bug.u = toward(bug.u, goal, BEAT * dt);
      bug.feel = Math.sin(bug.t * 9) * 0.014;
      bug.lift = Math.min(1, bug.t * 4, (goal - bug.u) * 3);
      if (bug.u === goal) {
        bug.feel = 0;
        bug.lift = 0;
        go('still');
      }
      return true;
    },
    turning() {
      bug.facing = from * (1 - 2 * ease(bug.t / TURN_S));
      if (bug.t >= TURN_S) {
        bug.facing = -from;
        goal = Math.ceil(steps / 2);
        go('walking');
      }
      return true;
    },
    rolling(dt) {
      bug.curl = toward(bug.curl, 1, dt / ROLL_S);
      if (bug.curl === 1) go('ball');
      return true;
    },
    ball() {
      // It rocks a little, and comes to rest.
      bug.lean = Math.sin(bug.t * 7) * 0.35 * Math.max(0, 1 - bug.t / 1.6);
      if (bug.t >= BALL_S) {
        bug.lean = 0;
        go('opening');
      }
      return true;
    },
    opening(dt) {
      bug.curl = toward(bug.curl, 0, dt / (ROLL_S * 1.8));
      bug.feel = bug.curl < 0.3 ? Math.sin(bug.t * 8) * 0.02 : 0;
      if (bug.curl === 0) {
        bug.feel = 0;
        go('still');
      }
      return true;
    },
  };

  /** Calm motion: whatever it was doing is done. @returns {boolean} whether the picture changed */
  function rest() {
    if (bug.mode === 'still' || (bug.mode === 'ball' && bug.lean === 0)) return false;
    const rolled = bug.mode === 'rolling' || bug.mode === 'ball';
    if (bug.mode === 'walking') bug.u = goal;
    if (bug.mode === 'turning') bug.facing = from;
    Object.assign(bug, { curl: rolled ? 1 : 0, lean: 0, feel: 0, lift: 0 });
    go(rolled ? 'ball' : 'still');
    return true;
  }

  return Object.assign(bug, {
    stroll,
    touch,
    rest,
    /** Where it is along the ground. */
    where: () => bug.start + bug.u * STEP * Math.sign(bug.facing || 1),
    /** @returns {boolean} whether the picture changed */
    step(dt) {
      bug.t += dt;
      return MODES[bug.mode](dt);
    },
  });
}
