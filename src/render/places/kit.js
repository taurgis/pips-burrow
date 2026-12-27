/**
 * @file How every place is built. A place is a recipe; the kit makes of it what
 * stays from level to level (the lawn and the land far off) and, for one level,
 * the sky, the hill with what grows on it, the lamps, the mushrooms and what
 * moves. meadow.js shows a recipe:
 *
 *   name, sky, light, earth   as `Place` in contracts.js
 *   hours     the light of the day, from the first level of the place to its
 *             last: { top, low (the sky), from, sun, sky, ground (the lights) }
 *   tints     the colours of hill and grass, one of them for a level (`TINTS`)
 *   blooms    kinds of flower, { name, shapes([x, y, z], size, rnd, detail) }
 *   landmarks the one big thing on top, { name, shapes(at, rnd, detail, colours) },
 *             at most 0.62 tall
 *   far       [(detail, rnd) => shapes]: what stands behind, each built in a step
 *   farMarks  [(side, x, detail) => shapes]: one more thing far off, at side * x.
 *             Or { still: shapes, turning: { at, parts } }: parts that go round `at`
 *   cloud     (at, size, detail) => shapes, drawn unlit with the sky
 *   sunFrom   optional: the height above which `cloud` draws the sun; what is
 *             above it stays still (-Infinity: all of it)
 *   shrub     optional, with relief: what grows behind a side of the hill (`shrubs.js`)
 *   lawn      { far, near, walk }: the colours of the grass
 *   grows     optional: (info) => { parts, solid }, what else stands on and
 *             around the hill. `parts` join the small growth, `solid` the hill
 *             with its ink line, so neither costs a drawing.
 *   living    optional: (info) => { mesh, update, tap, dispose }, what moves and
 *             answers a finger here, instead of the butterflies of `living.js`.
 *             `mesh` may be a group. In a level with a goal, its meshes named
 *             'living' and 'shine' draw nothing in front of the board
 *             (`behind.js`), so their materials are their own; the kit cuts
 *             what never moves away there.
 *
 *   relief    optional: true for a place with depth painted in close by
 *             (`relief.js`, `yard.js`, `back.js` and `shrubs.js`): a hill lit from one side
 *             with shade and hanging grass, a leafy bush, shadows on the lawn,
 *             clumps in it, flowers near the camera and a glow in the sky
 *   painted   optional: { air, ridges } the land far off (`vista.js`), in place
 *             of `far`
 *
 * `info`: `layout`, `look`, `preset`, the mound (`shape`) and its top (`line`,
 * for `topAt`), `lawn`, `landmarkX`, `buds`, `perches`, `top` (a finger above it
 * is on the top of the hill) and `rnd`, numbers of this level. `living` also
 * gets `grass` and `blade`, as `createLiving` does.
 *
 * What a level of a place gives (`front`) has `update(dt, calm)` for what moves
 * and `tap(plane)` for a finger on something that answers. `frontSteps` makes a
 * front ahead, in pieces; the next `front` of that level takes it.
 */

import {
  BufferAttribute, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import { DETAIL, merge } from '../engine/geo.js';
import { actorInk, plainMaterial, sceneInk, sceneryMaterial, tintedMaterial, withMist } from '../engine/materials.js';
import { HEADROOM } from './anchors.js';
import { behindBoard, boardRoom, hideBehind } from './behind.js';
import { cloudSpots, driftingClouds } from './drift.js';
import { dressParts, lookOf } from './dress.js';
import { hillParts, mushrooms, rowsOf, solidMesh, topAt } from './hill.js';
import { createLamps } from './lamps.js';
import { createLiving } from './living.js';
import { mistOf } from './mist.js';
import { hillRelief } from './relief.js';
import { glue, plate, random } from './shapes.js';
import { paintedMesh, ridgeParts } from './vista.js';
import { contactShadows, footShadow, frontYard, lawnColour } from './yard.js';

const SHARED = new Set([plainMaterial, sceneryMaterial, tintedMaterial, actorInk, sceneInk]);

/** How high the grass of every hill lies (shared/layout.js), for what is painted on it. */
const LAWN = -1.42;
/** How far the grass reaches to the front: on a tall screen, and behind the maker's buttons, the
 *  camera looks past the last thing that grows there. */
const LAWN_FRONT = 40;
const WHITE = new Color(1, 1, 1);

/**
 * Frees everything that `build` or `front` made. The shared materials stay.
 * @param {any} object
 */
export function freeScenery(object) {
  if (!object) return;
  const geometries = new Set();
  const materials = new Set();
  object.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.material && !SHARED.has(node.material)) materials.add(node.material);
    if (node.isInstancedMesh) node.dispose();
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  object.removeFromParent();
}

/** Sets the lights of the scene (engine/lights.js made them). */
function lightScene(scene, hour) {
  // What is painted and unlit takes the colour of the hour too.
  (scene.userData.hourTint ??= new Color()).copy(WHITE).lerp(hour.sun, 0.4);
  const sun = scene.children.find((child) => child.isDirectionalLight && child.userData.sky);
  if (!sun) return;
  sun.color.copy(hour.sun);
  sun.position.set(...hour.from);
  sun.userData.sky.color.copy(hour.sky);
  sun.userData.sky.groundColor.copy(hour.ground);
}

/** The light at a share of the way through the day of a place. */
function hourAt(hours, share) {
  const at = share * (hours.length - 1);
  const i = Math.min(hours.length - 2, Math.floor(at));
  const k = at - i;
  const [a, b] = [hours[i], hours[i + 1]];
  const mix = (key) => new Color(a[key]).lerp(new Color(b[key]), k);
  return {
    top: mix('top'), low: mix('low'), sun: mix('sun'), sky: mix('sky'), ground: mix('ground'),
    from: a.from.map((v, n) => v + (b.from[n] - v) * k),
  };
}

/** A wall of sky far behind everything, light below and deeper above, with the clouds of this level. */
function skyOf(recipe, look, hour, detail) {
  const across = recipe.relief ? [16, 36, 48][detail.level] : 1;
  const wall = new PlaneGeometry(120, 60, across, 24);
  wall.translate(0, 4, -16);
  wall.deleteAttribute('uv');
  const at = wall.attributes.position;
  const colours = new Float32Array(at.count * 3);
  const mixed = new Color();
  for (let i = 0; i < at.count; i += 1) {
    mixed.copy(hour.low).lerp(hour.top, Math.max(0, Math.min(1, (at.getY(i) - 0.5) / 7)));
    if (recipe.relief) {
      // A glow round the sun, which stands on the side the light comes from. It fades upwards,
      // where the warm light would turn the blue of the sky grey.
      const away = Math.hypot((at.getX(i) - Math.sign(hour.from[0]) * 5) / 1.3, at.getY(i) - 4);
      const high = Math.max(0, Math.min(1, (at.getY(i) - 3) / 5));
      mixed.lerp(hour.sun, Math.exp(-((away / 4.5) ** 2)) * 0.7 * (1 - high));
    }
    colours.set([mixed.r, mixed.g, mixed.b], i * 3);
  }
  wall.setAttribute('color', new BufferAttribute(colours, 3));
  wall.setAttribute('tint', new BufferAttribute(new Float32Array(at.count), 1));
  // With relief the clouds sail by, as a drawing of their own (drift.js).
  const { still, sailing } = cloudSpots(recipe, look);
  const clouds = (recipe.relief ? still : [...still, ...sailing]).flatMap(([x, y, size]) => recipe.cloud([x, y, -13], size, detail));
  const geometry = glue([wall, ...clouds]);
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  mesh.name = 'sky';
  return mesh;
}

/**
 * A far mark that would hang in the air over the painted land gets a knoll of
 * that land's grass under it, so that it stands.
 */
function onKnoll(recipe, parts, detail) {
  const mark = glue(parts);
  mark.computeBoundingBox();
  const { min, max } = mark.boundingBox;
  if (min.y <= LAWN + 0.05) return mark;
  const [from, to] = [min.x - 0.7, max.x + 0.7];
  // A round back, a little up over the foot of what stands on it.
  const back = Array.from({ length: 13 }, (_, i) => /** @type {[number, number]} */ (
    [from + ((to - from) * i) / 12, LAWN + (min.y + 0.14 - LAWN) * Math.sin((i / 12) * Math.PI) ** 0.4]));
  const [dark, light] = recipe.painted.ridges[0].fields;
  const knoll = plate(back, { z0: max.z + 0.02, z1: max.z + 0.06, detail }, { dark, light });
  return glue([mark, knoll]);
}

/** The one thing far off of this level, beside the hill, and what of it turns round. */
function farOf(recipe, look, half, detail) {
  // It stands far behind, so it needs more room than the hill takes to be seen beside it.
  const made = recipe.farMarks[look.far](look.flip, (half + 0.9) * 1.2, detail);
  const still = made.still ?? made;
  const mesh = new Mesh(recipe.painted ? onKnoll(recipe, still, detail) : glue(still), sceneryMaterial);
  mesh.name = 'far mark';
  if (!made.turning) return { mesh, turn: null };
  const { at, parts } = made.turning;
  const wheel = new Mesh(glue(parts), sceneryMaterial);
  wheel.name = 'far mark';
  wheel.position.set(...at);
  mesh.add(wheel);
  /** @param {number} dt seconds */
  const turn = (dt) => { wheel.rotation.z += dt * 0.4; };
  return { mesh, turn };
}

/**
 * The lawn: flat, with the grass lighter far off and a worn strip to walk on.
 * With relief the flowers near the camera (`yard`) become part of it.
 */
function lawnOf(recipe, detail, yard) {
  const geometry = new PlaneGeometry(60, 28, detail.level ? 48 : 24, detail.level ? 56 : 28);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, LAWN, 2);
  geometry.deleteAttribute('uv');
  const at = geometry.attributes.position;
  // The front row alone is drawn out, so that the longer lawn costs no triangle.
  for (let i = 0; i < at.count; i += 1) if (at.getZ(i) > 15.9) at.setZ(i, LAWN_FRONT);
  const colours = new Float32Array(at.count * 3);
  const { far, near, walk } = recipe.lawn;
  const mixed = new Color();
  const rnd = random(41);
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i);
    const z = at.getZ(i);
    if (recipe.relief) {
      lawnColour(recipe.lawn, x, z, mixed);
    } else {
      mixed.set(near).lerp(new Color(far), Math.max(0, Math.min(1, -z / 10)));
      const strip = Math.max(0, 1 - Math.abs(z - 1.25) / 0.8) * Math.max(0, Math.min(1, (6 - Math.abs(x)) / 2));
      mixed.lerp(new Color(walk), strip * 0.85);
      mixed.multiplyScalar(1 + (rnd() - 0.5) * 0.07);
    }
    colours.set([mixed.r, mixed.g, mixed.b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(at.count), 1));
  const mesh = new Mesh(yard?.length ? glue([geometry, ...yard]) : geometry, sceneryMaterial);
  mesh.name = 'lawn';
  mesh.receiveShadow = true;
  return mesh;
}

/** Where butterflies may sit: the buds, the landmark and places along the turf, all above the tunnels. */
function perchesOf(layout, dressed, shape, line) {
  const floor = rowsOf(layout)[0].floor;
  const low = floor + HEADROOM + 0.3;
  const spread = [-0.8, -0.5, -0.15, 0.2, 0.55, 0.85].map((share) => {
    const x = shape.middle + share * shape.half;
    return /** @type {[number, number, number]} */ ([x, topAt(line, x) + 0.12, -0.45]);
  });
  const x = dressed.landmarkX;
  const room = boardRoom(layout);
  /** With a board in the way one sits on top of it. */
  const clear = ([px, py, pz]) => /** @type {[number, number, number]} */ (
    [px, room && px > room.x0 - 0.15 && px < room.x1 + 0.15 && py > room.y0 - 0.2 ? Math.max(py, room.y1 + 0.1) : py, pz]);
  return /** @type {[number, number, number][]} */ ([[x, topAt(line, x) + 0.55, -0.55], ...spread]).filter(([, y]) => y > low).map(clear);
}

/** In how many pieces a front is made: it stops after each, so that none takes long on a slow device. */
const PIECES = 9;

/**
 * The front of a level, made piece by piece.
 * @yields {void} between two pieces
 */
function* making(recipe, layout, preset) {
  const detail = DETAIL[preset];
  const look = lookOf(layout.hill.level, recipe);
  look.relief = recipe.relief ?? false;
  look.shrub = recipe.shrub;
  const hour = hourAt(recipe.hours, look.hour);
  const object = new Group();
  object.name = 'front';
  const hill = yield* hillParts(layout, look, preset);
  yield;
  const dressed = dressParts(layout, recipe, look, hill, preset);
  yield;
  const { shape, line } = hill;
  const info = {
    layout, look, preset, shape, line, lawn: layout.lawn, landmarkX: dressed.landmarkX, buds: dressed.buds,
    perches: perchesOf(layout, dressed, shape, line), top: rowsOf(layout)[0].floor + HEADROOM + 0.2,
  };
  const own = recipe.grows?.({ ...info, rnd: look.random(29) });
  yield;
  // It paints the hill's shapes too, so it comes before they are glued.
  const relief = recipe.relief ? [
    ...hillRelief(layout, look, hill, detail), footShadow(layout, shape, recipe.lawn, detail),
    ...contactShadows(layout, dressed.stones, recipe.lawn, detail),
  ] : [];
  yield;
  const ink = preset === 'high';
  const room = boardRoom(layout);
  const solid = solidMesh(behindBoard([...hill.parts, ...dressed.solid, ...(own?.solid ?? [])], room), 'hill', ink);
  yield;
  const growth = solidMesh(behindBoard([...hill.small, ...dressed.parts, ...(own?.parts ?? []), ...relief], room), 'growth', false, sceneryMaterial);
  yield;
  const lamps = createLamps(layout, look, preset);
  const caps = mushrooms(layout, look, preset);
  yield;
  const rnd = look.random(23);
  const beside = layout.springs[1][0] + 0.95;
  const living = (recipe.living ?? createLiving)({
    ...info,
    grass: /** @type {[number, number, number][]} */ ([
      ...[-0.6, 0.35].map((share) => {
        const x = shape.middle + share * shape.half;
        return /** @type {[number, number, number]} */ ([x, topAt(line, x) - 0.05, -0.75]);
      }),
      [-beside - 0.5, layout.lawn, 0.3], [beside + 0.3, layout.lawn, 0.9],
    ]),
    blade: look.colours.grass.blade.light,
    rnd,
  });
  const far = farOf(recipe, look, shape.half, detail);
  const clouds = recipe.relief ? driftingClouds(recipe, look, detail) : null;
  object.add(skyOf(recipe, look, hour, detail), far.mesh, solid, growth, lamps.mesh, caps.mesh, living.mesh);
  if (clouds) object.add(clouds.mesh);
  // What moves passes behind the board too.
  hideBehind(living.mesh, room);
  // The place lights the scene it is drawn in, so that no one has to be told.
  solid.onBeforeRender = (_renderer, scene) => lightScene(scene, hour);
  return {
    object,
    mist: mistOf(recipe, hour, layout, shape, line),
    lamps: lamps.set,
    press: caps.press,
    update(dt, calm = false) {
      living.update(dt, calm);
      if (calm) return;
      clouds?.update(dt);
      far.turn?.(dt);
    },
    tap: living.tap,
    dispose() {
      lamps.dispose();
      living.dispose();
      freeScenery(object);
    },
  };
}

/** @returns {import('../../contracts.js').Place} */
export function createPlace(recipe) {
  /** Scenery being made, per quality: what is still to do and what came out. */
  const jobs = new Map();
  /** A front that is being made ahead: `{ key, make, done }`. */
  let ahead = null;

  const keyOf = (layout, preset) => `${layout.hill.level.id} ${preset} ${JSON.stringify(layout.spots)}`;

  /** Does the next piece of a front. */
  const advance = (job) => {
    if (job.done) return;
    const { done, value } = job.make.next();
    if (done) job.done = value;
  };

  function jobFor(preset) {
    let job = jobs.get(preset);
    if (job) return job;
    const detail = DETAIL[preset];
    const parts = [];
    job = { todo: [] };
    job.todo.push(
      ...recipe.far.map((part, n) => () => { parts.push(...part(detail, random(5 + n))); }),
      () => { job.far = parts.length ? merge(parts) : null; },
    );
    let yard = [];
    if (recipe.relief) job.todo.push(() => { yard = frontYard({ floor: LAWN, ...recipe.yard }, detail); });
    job.todo.push(() => { job.lawn = lawnOf(recipe, detail, yard); });
    if (recipe.painted) {
      const { ridges, air } = recipe.painted;
      const land = [];
      job.todo.push(
        ...ridges.map((ridge, n) => () => { land.push(...ridgeParts(ridge, n, { floor: LAWN - 0.05, air, detail })); }),
        () => { job.painted = glue(land); },
      );
    }
    jobs.set(preset, job);
    return job;
  }

  return {
    name: recipe.name,
    sky: recipe.sky,
    light: recipe.light,
    earth: recipe.earth,
    *steps(preset) {
      const job = jobFor(preset);
      for (let left = job.todo.length; left > 0; left -= 1) yield () => job.todo.shift()?.();
    },
    build(preset) {
      const job = jobFor(preset);
      while (job.todo.length) job.todo.shift()();
      jobs.delete(preset);
      const group = new Group();
      group.name = 'place';
      group.add(job.lawn);
      if (job.far) {
        const far = new Mesh(job.far, sceneryMaterial);
        far.name = 'far';
        group.add(far);
      }
      if (job.painted) group.add(paintedMesh(job.painted));
      return group;
    },
    *frontSteps(layout, preset) {
      const job = { key: keyOf(layout, preset), make: making(recipe, layout, preset), done: null };
      ahead = job;
      for (let i = 0; i < PIECES; i += 1) yield () => advance(job);
    },
    front(layout, preset) {
      const key = keyOf(layout, preset);
      const job = ahead?.key === key ? ahead : { key, make: making(recipe, layout, preset), done: null };
      if (job === ahead) ahead = null;
      while (!job.done) advance(job);
      return job.done;
    },
  };
}
