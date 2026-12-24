/**
 * @file Pip's own hill in the canvas of the start screen (docs/design.md
 * sections 8 and 9): Pip with every guest and treasure that was earned, or one
 * guest close up as it moves in. StageView.js draws it. Only Three.js objects.
 *
 * Who stands where follows from the boxes of home-hill-rooms.js and
 * home-hill-layout.js, so that nobody is in front of or reaches into anybody.
 * The figures are made one small step at a time and come as they are ready. One
 * guest acts at a time; the others go about their day. A guest whose package is
 * not done holds nothing up: it is left out.
 */

import { CircleGeometry, InstancedMesh, MeshBasicMaterial, OrthographicCamera, Scene } from 'three';
import { INK } from '../../shared/colors.js';
import { DETAIL } from '../engine/geo.js';
import { addLights } from '../engine/lights.js';
import { installToonShading } from '../engine/materials.js';
import { createGuest, guestSteps, KINDS } from '../guests/index.js';
import { createRigged, shaping } from '../guests/rig.js';
import { createPip, pipSteps } from '../pip/Pip.js';
import { createArrival } from './home-hill-arrival.js';
import { createHillCamera } from './home-hill-camera.js';
import { arrangeNewcomer, company, drawShades } from './home-hill-company.js';
import { between, hillLayout, under } from './home-hill-layout.js';
import { createLand } from './home-hill-land.js';
import { POKE_S, treasureKind } from './home-hill-treasures.js';

installToonShading();

/** Pip's size on the hill, and how far he turns towards it. */
export const PIP_SIZE = 0.8;
const PIP_TURN = 0.25;
/** The milliseconds of a frame that go to making figures. */
const BUILD_MS = 8;
/** More than this many are built no finer than Balanced: they are small on the screen. */
const FEW = 8;
/** How long a figure takes to come in, and the picture to come nearer to a newcomer. */
const POP_S = 0.4;
const NEARER_S = 1.2;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** Past its size and back, for something that pops up. */
const pop = (x) => {
  const k = clamp01(x) - 1;
  return 1 + 2.7 * k * k * k + 1.7 * k * k;
};

/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */
/** @typedef {import('./home-hill-company.js').Item} Item */

/**
 * A picture of Pip's hill, in the form StageView draws: a scene and a camera,
 * `resize(width, height)`, `update(dt)` that says whether the picture changed,
 * and what StageView passes on.
 * @typedef {{ scene: any, camera: any, show(home: { guests: string[], treasures: string[], arriving?: string },
 *     sound?: (name: import('../../contracts.js').GuestSound) => void): void,
 *   resize(width: number, height: number): void, update(dt: number): boolean, at(x: number, y: number): string|null,
 *   act(key?: string): void, setQuality(preset: QualityPreset): void, setCalm(calm: boolean): void, dispose(): void,
 *   readonly lively: boolean, readonly settled: boolean, readonly placed: Item[],
 *   readonly view: { width: number, height: number }, readonly middle: { u: number, v: number } }} HomeHill
 */

/**
 * @param {Object} [options] a test passes its own clock and figures
 * @param {() => number} [options.now] milliseconds
 * @param {typeof createGuest} [options.guest]
 * @returns {HomeHill}
 */
export function createHomeHill({ now = () => window.performance.now(), guest: makeGuest = createGuest } = {}) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  addLights(scene);
  const eye = createHillCamera(camera);

  const flat = new CircleGeometry(1, 16).rotateX(-Math.PI / 2);
  const shadeInk = new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false });
  const way = createArrival(scene, (name) => onSound(name));

  let preset = /** @type {QualityPreset} */ ('balanced');
  let size = { width: 300, height: 300 };
  let calm = false;
  let dirty = true;
  let time = 0;
  let frames = 0;
  let shown = { guests: /** @type {string[]} */ ([]), treasures: /** @type {string[]} */ ([]), arriving: /** @type {string|undefined} */ (undefined) };
  let onSound = /** @type {(name: import('../../contracts.js').GuestSound) => void} */ (() => {});
  /** @type {Item[]} */
  let items = [];
  /** @type {(() => unknown)[]} what is still to be made */
  let queue = [];
  let land = null;
  let shade = null;
  /** The close picture of a newcomer: from all of its way in to where it lives. */
  let close = /** @type {{ far: any, near: any, k: number }|null} */ (null);
  /** The guest that does its own thing. */
  let acting = /** @type {{ item: Item, at: number }|null} */ (null);
  /** Treasure -> seconds since its tap. */
  const poked = new Map();

  const detail = () => (items.length > FEW && preset === 'high' ? 'balanced' : preset);
  const pipItem = () => items.find((item) => item.kind === 'pip');

  function hideInk(object) {
    object.traverse((node) => {
      if (node.userData.ink) node.visible = preset !== 'saver';
    });
  }

  function clear() {
    queue = [];
    acting = null;
    poked.clear();
    way.stop();
    // All treasures are one figure.
    for (const figure of new Set(items.map((item) => item.figure).filter(Boolean))) {
      (figure.group ?? figure.object).removeFromParent();
      figure.dispose();
    }
    items = [];
    shade?.removeFromParent();
    shade?.dispose();
    shade = null;
  }

  /** The camera, the places and the ground for the canvas as it is. */
  function arrange() {
    const aspect = size.width / size.height;
    land?.dispose();
    let ground;
    if (shown.arriving) {
      const newcomer = arrangeNewcomer(items, aspect);
      close = { far: newcomer.far, near: newcomer.near, k: close?.k ?? (calm ? 1 : 0) };
      eye.set(between(close.far, close.near, close.k));
      ({ ground } = newcomer);
    } else {
      close = null;
      const layout = hillLayout(items, aspect);
      for (const item of items) item.spot = layout.spots.get(item.key);
      eye.set(layout);
      ground = layout;
    }
    land = createLand({ terraces: ground.terraces, horizon: ground.horizon, halfView: eye.view.width / 2, detail: DETAIL[preset] });
    scene.add(land.group);
    for (const item of items) place(item);
    shades();
    dirty = true;
  }

  /** Puts a figure that stands on its own where it belongs. */
  function place(item) {
    if (item.kind === 'treasure' || !item.figure) return;
    (item.figure.group ?? item.figure.object).position.set(item.spot.x, item.spot.y, item.spot.z);
  }

  const shades = () => {
    if (shade) drawShades(shade, items, way.figure);
  };

  function makeGuestItem(item) {
    const figure = makeGuest(/** @type {any} */ (item.name), { preset: detail() });
    item.figure = figure;
    hideInk(figure.object);
    scene.add(figure.object);
    place(item);
    if (shown.arriving && !calm && figure.arrive) {
      const [u0, u1] = item.box;
      way.start(figure, item.spot, (u1 - u0) / 2, KINDS[item.name]?.living);
      pipItem()?.figure?.setPose('wave');
    } else figure.pose('live', time, calm);
    item.since = calm || shown.arriving ? POP_S : 0;
    shades();
  }

  function makePip(item) {
    const figure = createPip({ preset: detail() });
    item.figure = figure;
    figure.setCalm(calm);
    figure.group.scale.setScalar(PIP_SIZE);
    figure.group.rotation.y = PIP_TURN;
    figure.update(0);
    scene.add(figure.group);
    place(item);
    item.since = calm ? POP_S : 0;
    shades();
  }

  const treasureState = {
    spot: (feat) => items.find((item) => item.key === `treasure:${feat}`).spot,
    poked: (feat) => poked.get(feat) ?? null,
    calm: () => calm,
  };

  /** The steps that make all treasures. @param {Item[]} gold */
  function treasureWork(gold) {
    const kind = treasureKind(gold.map((item) => item.name), treasureState);
    const look = preset === 'saver' ? 'saver' : 'balanced';
    let shape;
    return [...shaping(kind, DETAIL[look], look, (made) => { shape = made; }), () => {
      const figure = createRigged(kind, shape);
      figure.pose('live', time, calm);
      hideInk(figure.object);
      scene.add(figure.object);
      for (const item of gold) {
        item.figure = figure;
        item.since = POP_S;
      }
      shades();
    }];
  }

  function build() {
    clear();
    items = company(shown);
    arrange();
    shade = new InstancedMesh(flat, shadeInk, items.length);
    shade.frustumCulled = false;
    scene.add(shade);
    shades();
    const look = detail();
    const pip = pipItem();
    queue.push(...pipSteps(look), () => makePip(pip));
    for (const item of items.filter((each) => each.kind === 'guest')) {
      queue.push(...guestSteps(/** @type {any} */ (item.name), look), () => makeGuestItem(item));
    }
    const gold = items.filter((each) => each.kind === 'treasure');
    if (gold.length) queue.push(...treasureWork(gold));
  }

  /** The newcomer on its way, and Pip who watches it and waves. */
  function arrive(dt) {
    const pip = pipItem()?.figure;
    const item = items.find((each) => each.figure === way.figure);
    pip?.look?.([item.spot.x + 0.3, 0.3, item.spot.z]);
    if (way.update(dt)) {
      pip?.look?.(null);
      pip?.setPose('wave');
      shades();
    }
  }

  function live(dt) {
    time += dt;
    frames += 1;
    for (const [feat, at] of poked) {
      if (at >= POKE_S) poked.delete(feat);
      else poked.set(feat, at + dt);
    }
    items.forEach((item, i) => {
      const { figure, since, kind } = item;
      if (!figure || since === null) return;
      if (kind === 'pip') figure.update(dt);
      else if (kind === 'treasure') return;
      else if (way.figure === figure) arrive(dt);
      else if (acting?.item === item) {
        const from = acting.at;
        acting.at += dt;
        for (const [at, name] of figure.sounds) if (at >= from && at < acting.at) onSound(name);
        figure.pose('act', Math.min(acting.at, figure.long));
        if (acting.at >= figure.long) acting = null;
      } else if (calm) figure.pose('live', time, true);
      // A full hill: half of them move each time, which nobody sees.
      else if (items.length <= FEW || (frames + i) % 2 === 0) figure.pose('live', time);
    });
    items.find((item) => item.kind === 'treasure')?.figure?.pose('live', time, calm);
    // Once the newcomer is there, nearer to it.
    if (close && !way.figure && items.every((item) => item.since !== null) && close.k < 1) {
      close.k = Math.min(1, close.k + dt / NEARER_S);
      eye.set(between(close.far, close.near, close.k));
    }
    eye.update(dt, Boolean(acting) || poked.size > 0);
    dirty = true;
  }

  /** Make what can be made in the time of one frame. */
  function make() {
    const until = now() + BUILD_MS;
    do {
      queue.shift()();
    } while (queue.length && now() < until);
    dirty = true;
  }

  function popping(dt) {
    let any = false;
    for (const item of items) {
      if (item.kind === 'treasure' || item.since === null || item.since >= POP_S) continue;
      item.since = Math.min(POP_S, item.since + dt);
      const size_ = item.kind === 'pip' ? PIP_SIZE : 1;
      (item.figure.group ?? item.figure.object).scale.setScalar(size_ * pop(item.since / POP_S));
      any = true;
    }
    return any;
  }

  const coming = () => queue.length > 0 || Boolean(way.figure) || (close !== null && close.k < 1);

  return {
    scene,
    camera,
    /** Something is still being made, comes in, or does its own thing. */
    get lively() {
      return coming() || Boolean(acting) || poked.size > 0 || eye.away || Boolean(pipItem()?.figure?.busy)
        || items.some((item) => item.since !== null && item.since < POP_S);
    },
    /** Everything that should be there is there. */
    get settled() { return queue.length === 0 && !way.figure; },
    /** For tests: who stands where, and what the camera shows. */
    get placed() { return items; },
    get view() { return eye.view; },
    get middle() { return eye.middle; },
    show(home, sound = () => {}) {
      shown = { guests: [...home.guests], treasures: [...home.treasures], arriving: home.arriving };
      onSound = sound;
      time = 0;
      close = null;
      build();
    },
    resize(width, height) {
      const next = { width: Math.max(1, width), height: Math.max(1, height) };
      if (next.width === size.width && next.height === size.height) return;
      size = next;
      if (items.length) arrange();
    },
    at(x, y) {
      const unit = size.width / eye.view.width;
      const u = eye.middle.u + (x - size.width / 2) / unit;
      const v = eye.middle.v + (size.height / 2 - y) / unit;
      return under(items.filter((item) => item.since !== null), u, v, 22 / unit);
    },
    act(key) {
      const item = items.find((one) => one.key === key) ?? pipItem();
      if (!item?.figure || way.figure) return;
      if (item.kind === 'pip') {
        if (!calm) item.figure.setPose('cheer');
      } else if (item.kind === 'treasure') {
        if (calm) return;
        poked.set(item.name, 0);
        if (!close) eye.lookAt(item, size);
      } else if (calm) {
        // With calm motion it is only heard.
        const first = item.figure.sounds[0];
        if (first) onSound(first[1]);
      } else {
        acting = { item, at: 0 };
        if (!close) eye.lookAt(item, size);
      }
      dirty = true;
    },
    setQuality(next) {
      if (next === preset) return;
      preset = next;
      if (items.length) build();
    },
    setCalm(next) {
      calm = Boolean(next);
      pipItem()?.figure?.setCalm(calm);
      if (calm) {
        acting = null;
        poked.clear();
        if (way.figure) {
          way.figure.pose('live', 0, true);
          way.stop();
          shades();
        }
        if (close) close.k = 1;
        for (const item of items) if (item.figure && item.kind === 'guest') item.figure.pose('live', 0, true);
        if (close) eye.set(between(close.far, close.near, 1));
        else eye.back();
      }
      dirty = true;
    },
    update(dt) {
      if (dt > 0) {
        if (queue.length) make();
        if (popping(dt)) dirty = true;
        live(dt);
      }
      const changed = dirty;
      dirty = false;
      return changed;
    },
    dispose() {
      clear();
      land?.dispose();
      land = null;
      way.dispose();
      flat.dispose();
      shadeInk.dispose();
    },
  };
}
