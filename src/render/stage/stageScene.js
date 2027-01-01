/**
 * @file What the canvas of the start screen shows: Pip in front of a small hill
 * in the light of the place of the next level, with up to three guests, and now
 * and then somebody who goes through the hill (visitors.js). Only Three.js
 * objects, so that tests can count them; StageView.js draws them.
 *
 * Everything is made one mesh an update (making.js). Pip comes first, then the
 * hill with its animals, then the guests, all of them together.
 */

import { Group, PerspectiveCamera, Scene } from 'three';
import { contactShade } from 'pips-engine/look/contact.js';
import { levelAt, PARTS } from '../../shared/campaign.js';
import { crewOf, readLevel } from '../../shared/hill.js';
import { layoutOf } from '../../shared/layout.js';
import { addLights } from '../engine/lights.js';
import { actorInk, installFreshShade, installToonShading, sceneInk } from '../engine/materials.js';
import { createAnimals } from '../figures/index.js';
import { createPip, pipSteps } from '../pip/Pip.js';
import { freeScenery, placeFor } from '../places/index.js';
import { createBackdrop } from './backdrop.js';
import { createCompany } from './beside.js';
import { fitCamera, pointAt } from './camera.js';
import { createDressing } from './dressing.js';
import { LEVEL, WATCHER, sceneBox } from './layout.js';
import { ARRIVE_S, arrive, oneByOne, pop } from './making.js';
import { createVisitors } from './visitors.js';

installToonShading();
// The same colours and lines as on the board (engine `look/Engine.js`, `fresh`), from the first picture.
installFreshShade();
for (const line of [actorInk, sceneInk]) line.uniforms.uOwn.value = 1;

const JUMP_S = 1.3;
/** Updates with nothing to do, so that the screen is up before the first figure is made. */
const WAIT = 2;

/**
 * @param {Object} [options] a test passes its own dice and figures
 * @param {() => number} [options.random]
 * @param {typeof import('../guests/index.js').createGuest} [options.guest]
 * @param {boolean} [options.old] an old tablet has no grass and no dust, only the shades
 */
export function createStageScene({ random = Math.random, guest, old = false } = {}) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 1, 200);
  const sun = addLights(scene);
  const sky = /** @type {any} */ (scene.children.find((node) => /** @type {any} */ (node).isHemisphereLight));
  const backdrop = createBackdrop();
  scene.add(backdrop.object);

  const hill = readLevel(LEVEL);
  const layout = layoutOf(hill);
  const crew = crewOf(LEVEL);

  let preset = /** @type {import('../../contracts.js').QualityPreset} */ ('balanced');
  let size = { width: 300, height: 300 };
  let room = { x: 0, y: 0, ...size };
  let placeName = /** @type {import('../../contracts.js').PlaceName} */ ('meadow');
  let calm = false;
  let dirty = true;
  let jumping = 0;
  /** Seconds the dust has drifted. */
  let drifted = 0;
  let watching = false;
  /** @type {[number, number]|null} where a finger was last asked about */
  let touched = null;
  /** @type {(() => unknown)[]} what is still to be made */
  const queue = [];
  /** The hill of each place that was shown. @type {Map<string, any>} */
  const sets = new Map();
  /** @type {any} */
  let pip = null;
  /** @type {any} the animals of the small hill and who of them passes */
  let cast = null;

  /** A soft shade on the grass, under somebody who only watches. */
  function shadow(x, z, wide) {
    const mesh = contactShade({ lean: [0.18, -0.05], dark: 0.8, around: 20 });
    mesh.position.set(x, layout.lawn + 0.008, z);
    mesh.scale.set(wide * 0.62, 1, wide * 0.46);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }

  /** Something that is in the scene, drawn mesh by mesh before it is shown. */
  function thing(object) {
    const holder = new Group();
    holder.add(object);
    scene.add(holder);
    return { holder, ready: false, since: /** @type {number|null} */ (null) };
  }

  function ready(item) {
    oneByOne(queue, item.holder, () => { item.ready = true; });
  }

  const company = createCompany({ queue, thing, ready, shadow, lawn: layout.lawn, guest });

  function makePip() {
    const figure = createPip({ preset: 'high' });
    figure.setCalm(calm);
    const stand = new Group();
    stand.position.set(WATCHER.x, layout.lawn, WATCHER.z);
    stand.rotation.y = WATCHER.turn;
    stand.scale.setScalar(WATCHER.size);
    stand.add(figure.group);
    Object.assign(pip, thing(stand), { figure, stand, shade: shadow(WATCHER.x, WATCHER.z, 1.4 * WATCHER.size) });
    ready(pip);
  }

  /** The small hill as a place dresses it: as it does the first level it has. */
  function dressed(name) {
    const level = { ...hill.level, place: name, id: levelAt(PARTS.indexOf(name) + 1, 1) };
    return { ...layout, hill: { ...hill, level } };
  }

  function makeSet(name, set, small, quality) {
    const place = placeFor(name);
    const object = new Group();
    const scenery = place.build(quality);
    const front = place.front(small, quality);
    front.lamps(hill.homes.map(() => 0));
    object.add(scenery, front.object);
    // Made also on Battery saver, and then not shown: the choice can be changed again.
    const dressing = old ? null : createDressing(place, layout.lawn, quality === 'saver' ? 'balanced' : quality);
    if (dressing) object.add(dressing.object);
    Object.assign(set, thing(object), { place, scenery, front, dressing });
    ready(set);
  }

  function makeCast(item) {
    const animals = createAnimals(crew, { preset });
    const visitors = createVisitors({
      hill, layout, crew, animals, random,
      press: (side, k) => sets.get(placeName)?.front?.press(side, k),
    });
    animals.update(0, true);
    Object.assign(item, thing(animals.object), { animals, visitors });
    ready(item);
  }

  /** Queue what is missing of this picture: Pip, the hill, its animals, the guests. */
  function prepare() {
    if (!pip) {
      pip = {};
      queue.push(...Array.from({ length: WAIT }, () => () => {}), ...pipSteps('high'), makePip);
    }
    if (!sets.has(placeName)) {
      const name = placeName;
      const set = {};
      sets.set(name, set);
      const place = placeFor(name);
      const small = dressed(name);
      const quality = preset;
      queue.push(...(place.steps?.(quality) ?? []), ...(place.frontSteps?.(small, quality) ?? []),
        () => makeSet(name, set, small, quality));
    }
    if (!cast) {
      cast = {};
      queue.push(() => makeCast(cast));
    }
    company.prepare(preset);
  }

  const current = () => sets.get(placeName);
  const hillReady = () => Boolean(current()?.ready && cast?.ready);

  /** Everybody where they belong, as they stand now. */
  function write() {
    const withPip = Boolean(pip?.ready);
    const withHill = withPip && hillReady();
    if (pip?.holder) {
      arrive(pip, withPip, calm);
      // While it is made it is drawn far away; ready and not to be seen it is not drawn at all.
      pip.holder.visible = !pip.ready || pip.since !== null;
      if (pip.since !== null) pip.holder.position.x = 0;
      pip.stand.scale.setScalar(WATCHER.size * pop(pip.since ?? 0));
      pip.shade.visible = pip.since !== null;
    }
    for (const [name, set] of sets) {
      if (!set.holder) continue;
      arrive(set, withHill && name === placeName, calm);
      if (set.dressing) set.dressing.object.visible = preset !== 'saver';
      set.holder.visible = !set.ready || set.since !== null;
      if (set.since !== null) set.holder.position.x = 0;
    }
    if (cast?.holder) {
      arrive(cast, withHill, calm);
      cast.holder.visible = !cast.ready || cast.since !== null;
      if (cast.since !== null) cast.holder.position.x = 0;
    }
    company.write(withHill && company.ready, calm);
    dirty = true;
  }

  function aim() {
    fitCamera(camera, sceneBox(layout, company.count), room, size);
  }

  const items = () => [pip, ...company.items()];
  const arriving = () => items().some((item) => item && item.since !== null && item.since < ARRIVE_S);
  const settled = () => queue.length === 0 && !arriving() && pip?.since != null && cast?.since != null
    && company.items().every((item) => item?.since != null);

  /** Pip follows with his eyes whoever passes, and now and then waves after them. */
  function watch() {
    const at = cast.visitors.watched;
    if (at) {
      if (!watching) pip.figure.perk();
      watching = true;
      pip.figure.look(at);
    } else if (watching) {
      watching = false;
      pip.figure.look(null);
      if (random() < 0.4 && !jumping) pip.figure.setPose('wave');
    }
  }

  function live(dt) {
    if (pip?.since != null) pip.figure.update(dt);
    company.live(dt);
    // What moves on the hill itself, such as a butterfly, and the dust in the light.
    if (hillReady()) {
      current().front.update?.(dt, false);
      current().dressing?.update(drifted += dt, false);
    }
    if (cast?.since != null) {
      // Only when everybody is there: nobody passes while something is still made.
      if (settled()) cast.visitors.update(dt);
      cast.animals.update(dt, false);
      watch();
    }
    dirty = true;
  }

  return {
    scene,
    camera,
    /** Something is being made, comes in, jumps or passes: every frame counts. */
    get lively() {
      return queue.length > 0 || arriving() || jumping > 0 || company.acting
        || Boolean(cast?.visitors?.moving) || Boolean(pip?.figure?.busy);
    },
    /** Everything that should be there has come in. */
    get settled() { return settled(); },
    /** For tests: the animals of the small hill and who passes. */
    get visitors() { return cast?.visitors ?? null; },
    /**
     * @param {number} width @param {number} height of the canvas, in CSS pixels
     * @param {{ x: number, y: number, width: number, height: number }|null} [part] where Pip's
     *   part of it lies; without it the whole canvas is his
     */
    resize(width, height, part = null) {
      size = { width: Math.max(1, width), height: Math.max(1, height) };
      const own = part ?? { x: 0, y: 0, ...size };
      room = { x: own.x, y: own.y, width: Math.max(1, own.width), height: Math.max(1, own.height) };
      aim();
      write();
    },
    /** @param {import('../../contracts.js').PlaceName} [place] @param {string[]} [beside] */
    showPip(place = 'meadow', beside = []) {
      company.want(beside);
      placeName = place;
      const look = placeFor(place);
      backdrop.look(look, layout.lawn);
      sky.color.set(look.light.sky);
      sky.groundColor.set(look.light.ground);
      sun.color.set(look.light.sun);
      jumping = 0;
      pip?.figure?.setPose(null);
      prepare();
      aim();
      cast?.visitors?.rest();
      write();
    },
    /** The guest under a finger. @param {number} x @param {number} y in the canvas */
    at(x, y) {
      touched = [x, y];
      return company.at(camera, size, x, y);
    },
    /** A guest does its own thing. Without a key: something on the hill answers the
     *  finger that asked `at` last, else Pip jumps. Nothing moves in calm motion. */
    act(key) {
      const finger = touched;
      touched = null;
      if (calm) return;
      if (key) company.act(key);
      else if (finger && hillReady() && current().front.tap?.(pointAt(camera, size, ...finger))) {
        // The hill answered.
      } else if (pip?.since != null) {
        jumping = JUMP_S;
        pip.figure.setPose('cheer');
      }
      write();
    },
    /** @param {import('../../contracts.js').QualityPreset} next used for what is made from now on */
    setQuality(next) {
      preset = next;
    },
    setCalm(next) {
      calm = Boolean(next);
      pip?.figure?.setCalm(calm);
      if (calm) {
        jumping = 0;
        cast?.visitors?.stop();
        cast?.animals?.update(0, true);
        company.still();
        current()?.front?.update?.(0, true);
        for (const set of sets.values()) set.dressing?.update(0, true);
        if (watching) pip.figure.look(null);
        watching = false;
        for (const item of items()) if (item?.since != null) item.since = ARRIVE_S;
      }
      write();
    },
    /** @returns {boolean} whether the picture changed */
    update(dt) {
      if (dt > 0 && queue.length) {
        queue.shift()();
        write();
      } else if (dt > 0) {
        let grew = false;
        for (const item of items()) {
          if (item && item.since !== null && item.since < ARRIVE_S) {
            item.since = Math.min(ARRIVE_S, item.since + dt);
            grew = true;
          }
        }
        if (jumping > 0) {
          jumping = Math.max(0, jumping - dt);
          if (!jumping) pip?.figure?.setPose(null);
        }
        if (!calm) live(dt);
        if (grew) write();
      }
      const changed = dirty;
      dirty = false;
      return changed;
    },
    dispose() {
      pip?.figure?.dispose();
      cast?.animals?.dispose();
      company.dispose();
      for (const set of sets.values()) {
        set.front?.dispose();
        set.dressing?.dispose();
        freeScenery(set.scenery);
      }
      sets.clear();
      pip = null;
      cast = null;
      queue.length = 0;
      backdrop.dispose();
    },
  };
}
