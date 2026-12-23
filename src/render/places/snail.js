/**
 * @file The snail of the vegetable garden: how it is drawn and how it behaves.
 *
 * A land snail only goes forward: waves run along its foot from tail to head and
 * carry it, so that to go back it has to turn round. Its eyes sit on the tips of
 * the upper feelers, which it pushes out with the fluid inside and pulls in,
 * tip first, when it is touched; then head and foot go into the shell, and after
 * a while they come out again (sources in docs/progress/G2.md). Here it lives
 * behind a cabbage and shows its eyes over the leaves now and then.
 */

import { ease, flat, line, oval, outlined, put, putLine, putOutlined, toward } from './creature.js';

/** World units a second. A real one is slower still. */
export const SNAIL_SPEED = 0.09;
/** How far it creeps from its cabbage. */
export const SNAIL_REACH = 0.48;
const TURN_S = 1.8;
const STAYS_S = 6;
const HIDES_S = 2;

const BODY = '#d8c290';
const BODY_FAR = '#a8926a';
const SHELL = '#a8602f';
const SHELL_LIGHT = '#d29454';
const SHELL_DARK = '#5a2f17';
const EYE = '#2b1b20';

/** @param {{ add(outline: number[][], colour: string): any }} marks */
export function makeSnail(marks) {
  return {
    farStalk: line(marks, 3, BODY_FAR),
    farEye: flat(marks, 8, EYE),
    farFeeler: line(marks, 1, BODY_FAR),
    foot: outlined(marks, 10, BODY),
    ripples: [0, 1, 2].map(() => flat(marks, 6, BODY_FAR)),
    neck: line(marks, 3, BODY),
    head: outlined(marks, 10, BODY),
    shell: outlined(marks, 18, SHELL),
    whorl: flat(marks, 14, SHELL_LIGHT),
    spiral: line(marks, 22, SHELL_DARK),
    stalk: line(marks, 3, BODY),
    eye: flat(marks, 8, EYE),
    feeler: line(marks, 1, BODY),
  };
}

/** The outline of the foot: flat below, rounded above, from the tail to the neck. */
const FOOT = [[-0.25, 0.004], [-0.13, 0], [0, 0], [0.11, 0], [0.17, 0.012], [0.19, 0.048], [0.13, 0.078], [0.02, 0.08], [-0.1, 0.055], [-0.19, 0.028]];

/**
 * Writes the snail. `x`, `ground` and `z` say where it is; `facing` 1 looks to
 * the right, -1 to the left, and between the two it is turning. `out` 0 is all
 * in the shell, `stalks` how far the feelers are out, `lift` how high it raises
 * its head, `wave` how far the waves of the foot have run.
 */
export function paintSnail(array, parts, { x, ground, z, facing, out, stalks, lift, wave }) {
  const at = (px, py) => [x + px * facing, ground + py];
  const map = (points) => points.map(([px, py]) => at(px, py));
  const soft = ease(out);
  // What is out of the shell draws back to its mouth.
  const drawn = (px, py) => [-0.03 + (px + 0.03) * (0.25 + 0.75 * soft), py * (0.4 + 0.6 * soft)];
  putOutlined(array, parts.foot, map(FOOT.map(([px, py]) => drawn(px, py))), z);
  parts.ripples.forEach((ripple, i) => {
    const share = (wave + i / 3) % 1;
    const [px] = drawn(-0.17 + share * 0.3, 0);
    const size = Math.sin(share * Math.PI) * soft;
    put(array, ripple, map(oval(px, 0.012 * size + 0.002, 0.022 * size, 0.008 * size, 6)), z + 0.001);
  });
  const head = drawn(0.17 + 0.07 * lift, 0.1 + 0.09 * lift);
  const root = drawn(0.08, 0.052);
  const middle = [(root[0] + head[0]) / 2 + 0.02, (root[1] + head[1]) / 2 - 0.005];
  const neck = [root, [(root[0] + middle[0]) / 2 + 0.012, (root[1] + middle[1]) / 2], middle, head];
  putLine(array, parts.neck, map(neck), [0.078, 0.082, 0.078, 0.07].map((w) => w * (0.3 + 0.7 * soft)), z + 0.002);
  putOutlined(array, parts.head, map(oval(head[0], head[1], 0.05 * (0.2 + 0.8 * soft), 0.042 * (0.2 + 0.8 * soft), 10)), z + 0.003);

  // The feelers: the upper two carry the eyes on their tips, the lower two feel the ground.
  const long = 0.15 * stalks * soft;
  const stalk = (lean, dx) => {
    const from = [head[0] + dx, head[1] + 0.025];
    return [0, 1, 2, 3].map((i) => {
      const k = i / 3;
      return [from[0] + Math.sin(lean) * long * k + 0.012 * k * k * soft, from[1] + Math.cos(lean) * long * k];
    });
  };
  const near = stalk(0.55, 0.012);
  const far = stalk(0.12, -0.012);
  const eye = 0.021 * Math.min(1, stalks * 3) * soft;
  putLine(array, parts.stalk, map(near), [0.028, 0.022, 0.018, 0.016].map((w) => w * soft), z + 0.012);
  put(array, parts.eye, map(oval(near[3][0], near[3][1], eye, eye, 8)), z + 0.013);
  putLine(array, parts.farStalk, map(far), [0.026, 0.02, 0.016, 0.014].map((w) => w * soft), z - 0.008);
  put(array, parts.farEye, map(oval(far[3][0], far[3][1], eye * 0.9, eye * 0.9, 8)), z - 0.007);
  const feel = 0.06 * stalks * soft;
  putLine(array, parts.feeler, map([[head[0] + 0.035, head[1] - 0.012], [head[0] + 0.035 + feel, head[1] - 0.012 - feel * 0.6]]),
    [0.018 * soft, 0.012 * soft], z + 0.012);
  putLine(array, parts.farFeeler, map([[head[0] + 0.02, head[1] - 0.02], [head[0] + 0.02 + feel * 0.8, head[1] - 0.02 - feel * 0.7]]),
    [0.016 * soft, 0.01 * soft], z - 0.006);

  // The shell rides on the foot, and rests on the ground when all is in.
  const [sx, sy] = [-0.075 + 0.025 * (1 - soft), 0.155 + 0.035 * soft - 0.015 * (1 - soft)];
  putOutlined(array, parts.shell, map(oval(sx, sy, 0.15, 0.135, 18, 0.25)), z + 0.006);
  put(array, parts.whorl, map(oval(sx - 0.012, sy + 0.012, 0.095, 0.085, 14, 0.25)), z + 0.007);
  const turns = Array.from({ length: 23 }, (_, i) => {
    const k = i / 22;
    const angle = -1.3 - k * Math.PI * 3.4;
    const r = 0.128 * (1 - k * 0.86);
    return [sx - 0.012 * k + Math.cos(angle) * r, sy + 0.012 * k + Math.sin(angle) * r * 0.9];
  });
  putLine(array, parts.spiral, map(turns), turns.map((_, i) => 0.02 - 0.012 * (i / 22)), z + 0.008);
}

/**
 * The life of one snail. It starts hidden behind what stands at `home`, and
 * `way` (1 or -1) is the side it comes out on.
 */
export function createSnail(home, way) {
  const snail = {
    x: home, facing: way, out: 1, stalks: 0.3, lift: 0, wave: 0,
    /** hid, peek, coming, rest, turning, back, settling, shy */
    mode: 'hid',
    t: 0,
    /** What it was doing when it was touched. */
    was: 'rest',
  };
  const go = (mode) => {
    snail.mode = mode;
    snail.t = 0;
  };

  /** The head goes up over the leaves and down again. */
  function peek() {
    if (snail.mode === 'hid') go('peek');
  }

  /** A finger on the snail or on its cabbage. */
  function touch(calm) {
    if (calm) {
      // Nothing creeps: it is out, or it is home.
      const hidden = snail.mode === 'hid' || snail.mode === 'peek';
      Object.assign(snail, { x: hidden ? home + way * SNAIL_REACH : home, facing: way, out: 1, stalks: hidden ? 1 : 0.3, lift: hidden ? 0.4 : 0 });
      go(hidden ? 'rest' : 'hid');
      return;
    }
    if (snail.mode === 'hid' || snail.mode === 'peek') go('coming');
    else if (snail.mode !== 'shy') {
      snail.was = snail.mode;
      go('shy');
    }
  }

  /** @returns {boolean} whether anything moved */
  function creep(dt, to) {
    const before = snail.x;
    snail.x = toward(snail.x, to, SNAIL_SPEED * dt);
    snail.wave = (snail.wave + dt * 0.9) % 1;
    return before !== to;
  }

  /** Turns on the spot, its head held up. */
  function turn(from, then) {
    const k = ease(snail.t / TURN_S);
    snail.facing = from * (1 - 2 * k);
    snail.lift = Math.sin(k * Math.PI) * 0.6;
    if (snail.t >= TURN_S) {
      snail.facing = -from;
      go(then);
    }
  }

  const MODES = {
    hid() {
      return false;
    },
    peek(dt) {
      const up = snail.t < 3.2;
      snail.lift = toward(snail.lift, up ? 1 : 0, dt * 0.9);
      snail.stalks = toward(snail.stalks, up ? 1 : 0.3, dt * 0.9);
      if (!up && snail.lift === 0 && snail.stalks === 0.3) go('hid');
      return true;
    },
    coming(dt) {
      snail.stalks = toward(snail.stalks, 1, dt * 0.8);
      // It looks up and down as it goes.
      snail.lift = toward(snail.lift, 0.25 + Math.sin(snail.t * 1.3) * 0.15, dt);
      creep(dt, home + way * SNAIL_REACH);
      if (snail.x === home + way * SNAIL_REACH) go('rest');
      return true;
    },
    rest(dt) {
      snail.lift = toward(snail.lift, 0.55 + Math.sin(snail.t * 1.1) * 0.35, dt * 0.7);
      // One eye tries the air: a short dip of the feelers.
      snail.stalks = toward(snail.stalks, snail.t % 3.1 > 2.6 ? 0.55 : 1, dt * 1.6);
      if (snail.t >= STAYS_S) go('turning');
      return true;
    },
    turning() {
      turn(way, 'back');
      return true;
    },
    back(dt) {
      snail.stalks = toward(snail.stalks, 0.8, dt);
      snail.lift = toward(snail.lift, 0.15, dt * 0.6);
      creep(dt, home);
      if (snail.x === home) go('settling');
      return true;
    },
    settling(dt) {
      turn(-way, 'hid');
      snail.stalks = toward(snail.stalks, 0.3, dt * 0.5);
      return true;
    },
    shy(dt) {
      // Feelers first, then head and foot; after a while the other way round.
      if (snail.t < HIDES_S) {
        snail.stalks = toward(snail.stalks, 0, dt * 3.5);
        if (snail.t > 0.25) snail.out = toward(snail.out, 0, dt * 1.6);
        snail.lift = toward(snail.lift, 0, dt * 2);
      } else {
        snail.out = toward(snail.out, 1, dt * 0.7);
        if (snail.out === 1) snail.stalks = toward(snail.stalks, 1, dt * 0.6);
        if (snail.out === 1 && snail.stalks === 1) go(snail.was);
      }
      return true;
    },
  };

  /** Calm motion: whatever it was doing is done. @returns {boolean} whether the picture changed */
  function rest() {
    const moving = ['peek', 'coming', 'turning', 'back', 'settling', 'shy'].includes(snail.mode);
    if (!moving) return false;
    const was = snail.mode === 'shy' ? snail.was : snail.mode;
    const atHome = ['peek', 'back', 'settling'].includes(was);
    Object.assign(snail, { x: atHome ? home : home + way * SNAIL_REACH, facing: way, out: 1, stalks: atHome ? 0.3 : 1, lift: atHome ? 0 : 0.4 });
    go(atHome ? 'hid' : 'rest');
    return true;
  }

  return Object.assign(snail, {
    peek,
    touch,
    rest,
    /** @returns {boolean} whether the picture changed */
    step(dt) {
      snail.t += dt;
      return MODES[snail.mode](dt);
    },
  });
}
