/** What the tests of the garden and the roots share: what every place with things of its own has to do. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { clearings } from '../../../src/render/places/anchors.js';
import { lookOf } from '../../../src/render/places/dress.js';
import { freeScenery, placeFor } from '../../../src/render/places/index.js';
import { sheet } from '../../../src/render/places/shapes.js';
import { PARTS } from '../../../src/shared/campaign.js';
import { ALL, BACK, PRESETS, SHAPES, cost, layoutFor, meshes } from './sample.js';

export const FRAME = 1 / 30;

export function hill(name, level, preset = 'high') {
  const layout = layoutFor(level);
  const front = placeFor(name).front(layout, preset);
  const living = meshes(front.object).find((mesh) => mesh.name === 'living');
  const points = () => Array.from(living.geometry.attributes.position.array);
  return { layout, front, living, points };
}

export function run(front, seconds, each, calm = false) {
  for (let i = 0; i < seconds / FRAME; i += 1) {
    front.update(FRAME, calm);
    each?.(i);
  }
}

/** Draws one animal by itself and gives its corners, as [x, y, z]. */
export function drawn(make, paint, state) {
  const marks = sheet();
  const parts = make(marks);
  const geometry = marks.build();
  const array = geometry.attributes.position.array;
  paint(array, parts, state);
  const corners = [];
  for (let i = 0; i < array.length; i += 3) corners.push([array[i], array[i + 1], array[i + 2]]);
  geometry.dispose();
  return corners;
}

const light = (colour) => {
  const { r, g, b } = new Color(colour);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
};
export const contrast = (a, b) => Math.max(light(a), light(b)) / Math.min(light(a), light(b));

/** The levels of the drafts that are played in a place. */
const levelsOf = (name) => ALL.filter((level) => level.id <= 200 && PARTS[Math.ceil(level.id / 10) - 1] === name);

/**
 * What the place has to do beside what every place does (places.test.js).
 * @param {import('../../../src/render/places/kit.js').Recipe} recipe
 * @param {(front: any, layout: any) => [number, number][]} spots where a finger is answered
 */
export function sharedTests(recipe, spots) {
  const { name } = recipe;

  test(`every corner of every hill of the ${name} is a number`, () => {
    const place = placeFor(name);
    for (const preset of PRESETS) {
      for (const level of [...levelsOf(name), ...SHAPES, ...ALL.filter((one) => one.id === 30)]) {
        const front = place.front(layoutFor(level), preset);
        for (const mesh of meshes(front.object)) {
          assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite), `${mesh.name} of level ${level.id} (${level.rows.join(' ')}) on ${preset}`);
        }
        front.dispose();
      }
    }
  });

  test(`ten hills of the ${name} side by side are not ten times the same hill`, () => {
    const parts = PARTS.flatMap((place, i) => (place === name ? [i * 10 + 1] : []));
    for (const first of parts) {
      const looks = Array.from({ length: 10 }, (_, i) => lookOf({ id: first + i, place: name }, recipe));
      const kinds = (key) => new Set(looks.map((look) => look[key])).size;
      assert.equal(kinds('crown'), 5, 'every shape of the top');
      assert.ok(kinds('landmark') >= 8, 'another thing on top');
      assert.equal(kinds('bloom'), 5, 'everything that grows');
      assert.equal(kinds('tint'), 3, 'every colour of the hill');
      assert.equal(kinds('far'), 5, 'every mark far off');
      looks.slice(1).forEach((look, i) => {
        for (const key of ['crown', 'landmark', 'bloom', 'far']) assert.notEqual(look[key], looks[i][key], `${key} of level ${first + i + 1}`);
      });
    }
  });

  test(`every level of the ${name} keeps to the budgets`, () => {
    const place = placeFor(name);
    const scenery = place.build('high');
    for (const level of levelsOf(name)) {
      const front = place.front(layoutFor(level), 'high');
      const list = meshes(scenery, front.object);
      const behind = cost(list.filter((mesh) => BACK.has(mesh.name.replace(' ink', ''))), 'high');
      const on = cost(list.filter((mesh) => !BACK.has(mesh.name.replace(' ink', ''))), 'high');
      assert.ok(behind.calls <= 14 && behind.triangles <= 40_000, `level ${level.id}: place ${behind.calls}/${behind.triangles}`);
      assert.ok(on.calls <= 12 && on.triangles <= 30_000, `level ${level.id}: hill ${on.calls}/${on.triangles}`);
      front.dispose();
    }
    freeScenery(scenery);
  });

  test(`in grey, the ${name} keeps an empty place, a ledge and the grass apart`, () => {
    for (const { earth, grass } of recipe.tints) {
      assert.ok(contrast(earth.top.light, earth.deep) >= 4, 'a ledge against an empty place');
      assert.ok(contrast(earth.face, earth.deep) >= 2.5, 'the earth round an empty place');
      assert.ok(contrast(recipe.lawn.walk, earth.deep) >= 3, 'the grass against an empty place');
      assert.ok(contrast(earth.top.light, earth.face) >= 1.4, 'a ledge against the earth');
      assert.ok(contrast(earth.top.light, grass.mound) >= 1.2, 'a ledge against the turf');
    }
  });

  test(`in grey, a lamp of the ${name} that is on is told apart from one that is off`, () => {
    for (const level of levelsOf(name).filter((_, i) => i % 7 === 0)) {
      const { layout, front } = hill(name, level);
      const lamps = meshes(front.object).find((mesh) => mesh.name === 'lamps');
      const { color } = lamps.geometry.attributes;
      const off = color.array.slice();
      front.lamps(layout.hill.homes.map(() => 1));
      const changed = [];
      for (let i = 0; i < color.array.length; i += 3) if (color.array[i] !== off[i]) changed.push(i);
      const lum = (colours) => changed.reduce((sum, i) => sum + 0.2126 * colours[i] + 0.7152 * colours[i + 1] + 0.0722 * colours[i + 2], 0) / changed.length;
      assert.ok((lum(color.array) + 0.05) / (lum(off) + 0.05) >= 2.5, `level ${level.id}`);
      front.dispose();
    }
  });

  test(`the ${name} is made in pieces that together make what is made at once`, () => {
    const place = placeFor(name);
    for (const preset of PRESETS) {
      const whole = place.build(preset);
      for (const step of place.steps(preset)) step();
      const scenery = place.build(preset);
      assert.deepEqual(cost(meshes(scenery), preset), cost(meshes(whole), preset));
      freeScenery(whole);
      freeScenery(scenery);
    }
    const layout = layoutFor(SHAPES[5]);
    const whole = place.front(layout, 'high');
    for (const step of place.frontSteps(layout, 'high')) step();
    const made = place.front(layout, 'high');
    assert.deepEqual(cost(meshes(made.object), 'high'), cost(meshes(whole.object), 'high'));
    whole.dispose();
    made.dispose();
  });

  test(`nothing that moves in the ${name} comes in front of a tunnel`, () => {
    for (const level of SHAPES.filter((_, i) => i % 3 === 0)) {
      const { layout, front, points } = hill(name, level);
      const tunnels = clearings(layout).slice(0, -1);
      let touched = 0;
      run(front, 60, (i) => {
        // A finger on each thing now and then, so that every movement is seen.
        if (i % 210 === 100) {
          const at = spots(front, layout);
          front.tap(() => at[touched % at.length]);
          touched += 1;
        }
        if (i % 3) return;
        const now = points();
        for (let n = 0; n < now.length; n += 3) {
          const [x, y, z] = [now[n], now[n + 1], now[n + 2]];
          assert.ok(!tunnels.some((room) => x > room.x[0] && x < room.x[1] && y > room.y[0] && y < room.y[1] && z > -0.5),
            `level ${level.id} after ${(i * FRAME).toFixed(1)} s`);
        }
      });
      front.dispose();
    }
  });

  test(`in the ${name} something moves now and then, and in calm motion everything rests`, () => {
    const { front, points } = hill(name, SHAPES[3]);
    let still = 0;
    let moving = 0;
    let before = points();
    run(front, 90, () => {
      const now = points();
      if (now.some((v, n) => v !== before[n])) moving += 1;
      else still += 1;
      before = now;
    });
    assert.ok(moving > 300, `it moves: ${moving} pictures`);
    assert.ok(still > 300, `and rests: ${still} pictures`);
    front.update(FRAME, true);
    const rest = points();
    run(front, 60, null, true);
    assert.deepEqual(points(), rest);
    front.dispose();
  });

  test(`in the ${name} at least two things answer a finger, also in calm motion`, () => {
    for (const calm of [false, true]) {
      for (const n of [0, 1]) {
        const { layout, front, points } = hill(name, SHAPES[3]);
        front.update(FRAME, calm);
        const before = points();
        const at = spots(front, layout)[n];
        assert.equal(front.tap(() => at), true, `thing ${n}, calm ${calm}`);
        run(front, 1, null, calm);
        assert.notDeepEqual(points(), before, `thing ${n} shows it, calm ${calm}`);
        front.dispose();
      }
    }
  });

  test(`in the ${name} a finger on a tunnel is for the game`, () => {
    for (const level of SHAPES) {
      const { layout, front } = hill(name, level);
      for (const [x, y] of Object.values(layout.spots)) assert.equal(front.tap(() => [x, y + 0.4]), false, `level ${level.id}`);
      front.dispose();
    }
  });
}
