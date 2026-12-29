/**
 * @file What moves at the party on the hill: paper lanterns that swing, the small
 * birds who look on (`birds.js`), friends from Pip's hill (`feast-guests.js`), and a
 * bunch of balloons tied to each pole (pips-engine's `world/life/`), which "Extra clear" takes away.
 *
 * One thing at a time: a breath of wind sets a lantern swinging, a dunnock
 * shuffles along or flicks its wings, a robin bobs. A lantern swings as a weight
 * on a string does, to and fro in the same time and each swing a little less. A
 * finger on a lantern pushes it; on a bird, it waves (the dunnock) or bobs a
 * greeting (the robin). In calm motion nothing moves: a tapped lantern hangs
 * aside and a tapped friend holds its wing up for a while.
 */

import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import { balloons } from 'pips-engine/world/life/balloons.js';
import { makeBird, paintBird } from './birds.js';
import { partyFriends } from './feast-guests.js';
import { topAt } from './hill.js';
import { oval } from './owl.js';
import { createShine } from './shine.js';
import { between, sheet, write } from './shapes.js';

/** @typedef {[number, number, number]} At */

/** One swing to and fro, and how fast the swinging dies down. */
const SWING_S = 1.15;
const FADE_S = 1.3;
const WAVE_S = 1.9;
const CALM_S = 2;

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (k) => k * k * (3 - 2 * k);

/** The colours of the paper: one set for each level. */
const PAPER = [['#ff6a5c', '#ffd23e', '#3fb6e8'], ['#ff9a3c', '#f472b6', '#8ad45a'], ['#ffd23e', '#b08cff', '#ff6a5c']];

const STAR = Array.from({ length: 10 }, (_, i) => {
  const angle = Math.PI / 2 + (i / 10) * Math.PI * 2;
  const r = i % 2 ? 0.055 : 0.125;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
});

/** Round, tall or a star: the shape of a lantern, round a middle under its hook. */
const BODIES = [
  oval(0, 0, 0.105, 0.098, 14),
  [[-0.052, 0.12], [0.052, 0.12], [0.082, 0.07], [0.082, -0.07], [0.052, -0.12], [-0.052, -0.12], [-0.082, -0.07], [-0.082, 0.07]],
  STAR,
];

/** The measures of the party: where the two poles stand and where all hangs on them. */
export function frameOf(shape) {
  const reach = shape.half + 0.56;
  const floor = shape.sides[0].floor;
  return {
    poles: [-1, 1].map((side) => shape.middle + side * reach),
    /** The arm of a pole: a friend sits on it and a lantern hangs from its end. */
    arm: floor + 0.66,
    out: 0.34,
    /** The garland between the tops of the poles, and how far it sags. */
    top: shape.roof + 0.98,
    sag: 0.36,
  };
}

/** Where along the garland its lanterns hang. */
export const GARLAND = [0.2, 0.5, 0.8];

/** A point of the garland, from 0 at the left pole to 1 at the right one. */
export function garlandAt(frame, k) {
  const [a, b] = frame.poles;
  return /** @type {[number, number]} */ ([a + (b - a) * k, frame.top - Math.sin(k * Math.PI) * frame.sag]);
}

/** Where the lanterns hang: the hook and the length of the string. */
export function hooksOf(frame) {
  const arms = frame.poles.map((x, i) => ({ at: /** @type {At} */ ([x + (i ? frame.out : -frame.out), frame.arm - 0.02, -0.55]), long: 0.2 }));
  const hung = GARLAND.map((k) => {
    const [x, y] = garlandAt(frame, k);
    return { at: /** @type {At} */ ([x, y, -0.4]), long: 0.13 };
  });
  return [...arms, ...hung];
}

function makeLantern(marks, hook, body, colour) {
  return {
    ...hook,
    string: marks.add([[-0.007, -1], [0.007, -1], [0.007, 0], [-0.007, 0]], '#3b2a2f'),
    rim: marks.add(body.map(([x, y]) => [x * 1.14, y * 1.14]), '#3b2a2f'),
    paper: marks.add(body, colour),
    light: marks.add(oval(0, 0, 0.042, 0.052, 10), '#fff4c2'),
    cap: marks.add([[-0.042, 0.088], [0.042, 0.088], [0.03, 0.118], [-0.03, 0.118]], '#3b2a2f'),
    tassel: marks.add([[-0.012, -0.095], [0.012, -0.095], [0.022, -0.17], [-0.022, -0.17]], colour),
    colour,
    /** How far it is aside, in radians, how fast it goes, and how long it is held aside. */
    angle: 0, speed: 0, held: 0,
  };
}

function paintLantern(array, lantern) {
  const { at: [x, y, z], long, angle } = lantern;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const hang = long + 0.1;
  const place = (lift) => (u, v) => [x + u * c - (v - hang) * s, y + u * s + (v - hang) * c, z + lift];
  write(array, lantern.string, (u, v) => [x + u * c - v * long * s, y + u * s + v * long * c, z - 0.004]);
  write(array, lantern.rim, place(0));
  write(array, lantern.paper, place(0.001));
  write(array, lantern.light, place(0.002));
  write(array, lantern.cap, place(0.003));
  write(array, lantern.tassel, place(-0.001));
}

/** Who looks on, and where: on the arms of the poles and on the hill, between the lanterns. */
export function friendsOf(info, frame) {
  const { shape, line, layout, preset } = info;
  const level = layout.hill.level;
  const onArm = frame.poles.map((x, i) => /** @type {At} */ ([x + (i ? 0.17 : -0.17), frame.arm + 0.03, -0.54]));
  const between_ = (frame.poles[1] - shape.middle) * 0.3;
  const onTurf = [-between_, between_].map((off) => {
    const x = shape.middle + off;
    return /** @type {At} */ ([x, Math.max(topAt(line, x), shape.roof + 0.17) + 0.02, -0.34]);
  }).filter(([x]) => Math.abs(x - info.landmarkX) > 0.4);
  // More friends come as the party goes on; the last level of all has all of them.
  const count = preset === 'saver' ? 2 : level.id % 10 === 0 ? 4 : 2 + (level.id % 3 === 0 ? 1 : 0);
  const order = level.id % 2 ? [onArm[0], onTurf[0], onArm[1], onTurf[1]] : [onArm[1], onTurf[0], onArm[0], onTurf[1]];
  return order.filter(Boolean).slice(0, count).map((home, i) => ({
    home, kind: /** @type {'dunnock'|'robin'} */ ((i + Math.floor(level.id / 2)) % 3 === 1 ? 'robin' : 'dunnock'),
    facing: /** @type {1|-1} */ (home[0] < shape.middle ? 1 : -1),
  }));
}

/**
 * The recipe's `living`.
 * @param {any} info see kit.js
 */
export function feastLife(info) {
  const { layout, shape, rnd, preset } = info;
  const level = layout.hill.level;
  const frame = frameOf(shape);
  const marks = sheet();
  const paper = PAPER[level.id % PAPER.length];
  const body = BODIES[Math.floor(level.id / 2) % BODIES.length];
  const lanterns = hooksOf(frame).map((hook, i) => makeLantern(marks, hook, body, paper[i % paper.length]));
  const birds = friendsOf(info, frame).map((friend) => ({
    ...friend, parts: makeBird(marks, friend.kind), doing: null, t: 0, shift: 0,
  }));

  const geometry = marks.build();
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false });
  const life = new Mesh(geometry, material);
  life.name = 'living';
  const array = /** @type {Float32Array} */ (geometry.attributes.position.array);
  const shine = createShine(lanterns.length);
  const group = new Group();
  group.name = 'feast';
  const guests = partyFriends(info, shape);
  // One drawing more than Battery saver has room for.
  const bunches = preset === 'saver' ? null : balloons({
    bunches: frame.poles.map((x, i) => [x + (i ? frame.out : -frame.out), frame.arm + 0.02]), size: 0.85, seed: level.id,
  });
  let time = 0;
  group.add(life, shine.mesh, guests.object);
  if (bunches) {
    bunches.object.name = 'balloons';
    bunches.object.position.z = -0.6;
    group.add(bunches.object);
  }
  // Where the friends stand depends on the screen: asked before a picture is drawn.
  shine.mesh.onBeforeRender = (renderer, scene, camera) => guests.look(camera);

  let wait = 1.5;
  let turn = 0;
  let calmNow = false;
  let dirty = true;

  const PACE = (Math.PI * 2) / SWING_S;

  /** A lantern gets a push of `hard`: about how far aside it swings, in radians. */
  function push(lantern, hard, calm) {
    if (calm) {
      lantern.angle = hard * 0.7;
      lantern.held = CALM_S;
      return;
    }
    // A push adds to the swing it is in: it never jumps.
    lantern.speed = Math.max(-PACE * 0.7, Math.min(PACE * 0.7, lantern.speed + hard * PACE * 1.2));
  }

  function start(bird, doing) {
    if (bird.doing === doing) return;
    if (bird.doing === 'shuffle') bird.shift = poseOf(bird).shift;
    bird.doing = doing;
    bird.t = 0;
    bird.from = bird.shift;
    bird.to = doing === 'shuffle' ? (bird.shift > 0.02 ? -0.05 : 0.05) : bird.shift;
  }

  const LONG = { wave: WAVE_S, flick: 0.45, shuffle: 1, bob: 1.2, hop: 0.4 };

  function next() {
    turn += 1;
    if (turn % 3 === 0) {
      const lantern = lanterns[Math.floor(rnd() * lanterns.length)];
      push(lantern, between(rnd, 0.14, 0.24), false);
      return;
    }
    const resting = birds.filter((bird) => !bird.doing);
    if (!resting.length) return;
    const bird = resting[turn % resting.length];
    if (bird.kind === 'robin') start(bird, turn % 2 ? 'bob' : 'hop');
    else start(bird, turn % 2 ? 'shuffle' : 'flick');
  }

  function step(dt, calm) {
    for (const lantern of lanterns) {
      if (lantern.held > 0) {
        lantern.held -= dt;
        if (lantern.held <= 0 || !calm) {
          lantern.held = 0;
          lantern.angle = 0;
          dirty = true;
        }
      } else if (lantern.angle || lantern.speed) {
        // A weight on a string: it is pulled back and the air slows it.
        for (let left = dt; left > 0; left -= 1 / 60) {
          const h = Math.min(left, 1 / 60);
          lantern.speed -= (PACE * PACE * lantern.angle + (2 / FADE_S) * lantern.speed) * h;
          lantern.angle += lantern.speed * h;
        }
        if (calm || (Math.abs(lantern.angle) < 0.006 && Math.abs(lantern.speed) < 0.04)) {
          lantern.angle = 0;
          lantern.speed = 0;
        }
        dirty = true;
      }
    }
    for (const bird of birds) {
      if (!bird.doing) continue;
      bird.t += dt;
      dirty = true;
      const long = calm ? CALM_S : LONG[bird.doing];
      if (bird.t >= long || (calm && bird.doing !== 'wave')) {
        bird.shift = bird.to;
        bird.doing = null;
      }
    }
  }

  /** How a bird is, as it does what it does. */
  function poseOf(bird) {
    const pose = { wing: 0, tail: 0, bob: 0, step: /** @type {[number, number]} */ ([0, 0]), lift: 0, shift: bird.shift };
    const { doing, t } = bird;
    if (!doing) return pose;
    if (doing === 'wave') {
      // Up and held, down a little, up again.
      if (calmNow) pose.wing = 1;
      else if (t < 0.25) pose.wing = ease(t / 0.25);
      else if (t < 0.75) pose.wing = 1;
      else if (t < 1.2) pose.wing = 1 - Math.sin(((t - 0.75) / 0.45) * Math.PI) * 0.65;
      else pose.wing = 1 - ease(clamp((t - 1.55) / 0.3));
      pose.bob = calmNow ? 0 : Math.sin(clamp(t / 0.3) * Math.PI) * 0.4;
    } else if (doing === 'flick') {
      pose.wing = Math.abs(Math.sin((t / 0.45) * Math.PI * 2)) * 0.3;
      pose.tail = Math.abs(Math.sin((t / 0.45) * Math.PI * 3)) * 0.35;
    } else if (doing === 'shuffle') {
      // Two short steps, one foot after the other, the body low between them.
      const k = clamp(t);
      pose.shift = bird.from + (bird.to - bird.from) * ease(k);
      const way = Math.sign(bird.to - bird.from) * bird.facing;
      pose.step = [Math.sin(clamp(k * 2) * Math.PI) * 0.035 * way, Math.sin(clamp(k * 2 - 1) * Math.PI) * 0.035 * way];
      pose.bob = 0.45 * Math.sin(k * Math.PI);
    } else if (doing === 'bob') {
      pose.bob = Math.abs(Math.sin((t / 1.2) * Math.PI * 2));
      pose.tail = pose.bob * 0.3;
    } else {
      const k = clamp(t / 0.4);
      pose.lift = Math.sin(k * Math.PI) * 0.07;
      pose.bob = k < 0.15 || k > 0.85 ? 0.5 : 0;
      pose.wing = pose.lift * 2;
    }
    return pose;
  }

  function paint() {
    lanterns.forEach((lantern, i) => {
      paintLantern(array, lantern);
      const [x, y, z] = lantern.at;
      const hang = lantern.long + 0.1;
      shine.set(i, [x + Math.sin(lantern.angle) * hang, y - Math.cos(lantern.angle) * hang, z + 0.02], 0.27, 0.27, lantern.colour, 0.3);
    });
    shine.done();
    for (const bird of birds) {
      const pose = poseOf(bird);
      const [x, y, z] = bird.home;
      paintBird(array, bird.parts, { ...pose, at: [x + pose.shift, y, z], facing: bird.facing });
    }
    geometry.attributes.position.needsUpdate = true;
    dirty = false;
  }

  paint();
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 2;

  return {
    mesh: group,
    /** For a test. */
    lanterns,
    birds,
    guests,
    /** @param {number} dt seconds @param {boolean} [calm] */
    update(dt, calm = false) {
      if (calm !== calmNow) dirty = true;
      calmNow = calm;
      step(dt, calm);
      if (!calm) {
        const busy = birds.some((bird) => bird.doing) || lanterns.some((l) => Math.hypot(l.angle, l.speed / PACE) > 0.05);
        if (!busy) {
          wait -= dt;
          if (wait <= 0) {
            wait = between(rnd, 1.6, 3.4);
            next();
          }
        }
      }
      if (dirty) paint();
      guests.update(dt, calm);
      if (!calm) time += dt;
      bunches?.update(time, calm);
    },
    /** @param {boolean} on */
    setExtraClear(on) { if (bunches) bunches.object.visible = !on; },
    /**
     * @param {(z: number) => [number, number]} plane where the finger is, at depth z
     * @returns {boolean} whether something answers
     */
    tap(plane) {
      const [x, y] = plane(-0.42);
      const off = (bx, by) => Math.hypot(bx - x, by - y);
      const birdOff = (bird) => off(bird.home[0] + bird.shift, bird.home[1] + 0.14);
      const lanternOff = (lantern) => off(lantern.at[0], lantern.at[1] - lantern.long - 0.1);
      const bird = [...birds].sort((a, b) => birdOff(a) - birdOff(b))[0];
      const lantern = [...lanterns].sort((a, b) => lanternOff(a) - lanternOff(b))[0];
      // On one of them, or in the sky and on the top of the hill: the nearest answers.
      const beside = Math.abs(x - shape.middle) > shape.half + 0.45;
      const onOne = Math.min(birdOff(bird), lanternOff(lantern)) < 0.4;
      const open = y > info.top || (beside && y > info.lawn + 0.6);
      if (!onOne && !open) return false;
      if (Math.min(birdOff(bird), lanternOff(lantern)) > 2.5) return false;
      if (birdOff(bird) <= lanternOff(lantern)) {
        start(bird, bird.kind === 'robin' && !calmNow ? 'bob' : 'wave');
      } else {
        push(lantern, x > lantern.at[0] ? -0.55 : 0.55, calmNow);
      }
      dirty = true;
      return true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      shine.dispose();
      guests.dispose();
      bunches?.dispose();
    },
  };
}
