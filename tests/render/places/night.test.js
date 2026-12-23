/**
 * The evening and the party: what moves takes turns, stays clear of the tunnels,
 * rests in calm motion and answers a finger once, and in the dark an empty
 * place, a ledge and a lit lamp are still told apart in grey.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { clearings } from '../../../src/render/places/anchors.js';
import { evening } from '../../../src/render/places/evening.js';
import { feast } from '../../../src/render/places/feast.js';
import { frameOf, friendsOf, hooksOf } from '../../../src/render/places/feast-life.js';
import { lookOf } from '../../../src/render/places/dress.js';
import { moundOf } from '../../../src/render/places/hill.js';
import { placeFor } from '../../../src/render/places/index.js';
import { SHAPES, layoutFor, meshes } from './sample.js';

const RECIPES = { evening, feast };

function hill(name, level, preset = 'high') {
  const layout = layoutFor(level);
  const front = placeFor(name).front(layout, preset);
  const moving = meshes(front.object).filter((mesh) => mesh.name === 'living' || mesh.name === 'shine');
  const points = () => moving.flatMap((mesh) => Array.from(mesh.geometry.attributes.position.array));
  return { layout, front, points };
}

/** Where one of the corners that move lies over a tunnel, or null. */
function inTheWay(layout, points) {
  const tunnels = clearings(layout).slice(0, -1);
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
    if (tunnels.some((room) => x > room.x[0] && x < room.x[1] && y > room.y[0] && y < room.y[1] && z > -0.5)) {
      return [x, y, z].map((v) => v.toFixed(2)).join(' ');
    }
  }
  return null;
}

/** Fingers all over the sky and the top of the hill. */
function tapAround(front) {
  const answered = [];
  for (let x = -3; x <= 3; x += 0.6) {
    for (let y = 0; y <= 5; y += 0.5) if (front.tap(() => [x, y])) answered.push([x, y]);
  }
  return answered;
}

for (const name of Object.keys(RECIPES)) {
  test(`${name}: what moves never comes in front of a tunnel, fingers or not`, () => {
    for (const level of SHAPES.filter((_, i) => i % 3 === 0)) {
      const { layout, front, points } = hill(name, level);
      for (let i = 0; i < 60 * 30; i += 1) {
        front.update(1 / 30);
        if (i % 45 === 10) tapAround(front);
        if (i % 3 === 0) assert.equal(inTheWay(layout, points()), null, `level ${level.id} after ${(i / 30).toFixed(1)} s`);
      }
      front.dispose();
    }
  });

  test(`${name}: something moves now and then, and there is rest between`, () => {
    const { front, points } = hill(name, SHAPES[3]);
    let still = 0;
    let moving = 0;
    let before = points();
    for (let i = 0; i < 90 * 30; i += 1) {
      front.update(1 / 30);
      const now = points();
      if (now.some((v, n) => v !== before[n])) moving += 1;
      else still += 1;
      before = now;
    }
    assert.ok(moving > 300, `it moves: ${moving} pictures`);
    assert.ok(still > 300, `and rests: ${still} pictures`);
    front.dispose();
  });

  test(`${name}: in calm motion everything rests, and a finger is still answered`, () => {
    const { front, points } = hill(name, SHAPES[3]);
    for (let i = 0; i < 8 * 30; i += 1) front.update(1 / 30);
    for (let i = 0; i < 5 * 30; i += 1) front.update(1 / 30, true);
    const rest = points();
    for (let i = 0; i < 40 * 30; i += 1) front.update(1 / 30, true);
    assert.deepEqual(points(), rest);
    assert.ok(tapAround(front).length > 0);
    for (let i = 0; i < 15; i += 1) front.update(1 / 30, true);
    assert.notDeepEqual(points(), rest);
    for (let i = 0; i < 10 * 30; i += 1) front.update(1 / 30, true);
    front.dispose();
  });

  test(`${name}: a finger on the top is answered, and one on a tunnel or the grass is not`, () => {
    const { layout, front } = hill(name, SHAPES[3]);
    front.update(0.01);
    const [spot] = Object.values(layout.spots);
    assert.equal(front.tap(() => [spot[0], spot[1] + 0.4]), false, 'a tunnel is for the game');
    assert.equal(front.tap(() => [0, -0.6]), false, 'the grass is for the game');
    assert.equal(tapAround(front).some(([, y]) => y > 3), true);
    front.dispose();
  });

  test(`${name}: in grey, an empty place, a ledge, the grass and a lamp that is on are told apart`, () => {
    const light = (colour) => {
      const { r, g, b } = new Color(colour);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    };
    const contrast = (a, b) => Math.max(light(a), light(b)) / Math.min(light(a), light(b));
    const recipe = RECIPES[name];
    for (const { earth, grass } of recipe.tints) {
      assert.ok(contrast(earth.top.light, earth.deep) >= 4, 'a ledge against an empty place');
      assert.ok(contrast(earth.face, earth.deep) >= 2, 'the earth round an empty place');
      assert.ok(contrast(recipe.lawn.walk, earth.deep) >= 2.3, 'the grass against an empty place');
      assert.ok(contrast(earth.top.light, earth.face) >= 1.3, 'a ledge against the earth');
      assert.ok(contrast(earth.top.light, grass.mound) >= 1.2, 'a ledge against the turf');
    }
    const { layout, front } = hill(name, SHAPES.find((level) => level.rows.length === 3));
    const lamps = meshes(front.object).find((mesh) => mesh.name === 'lamps');
    const { color } = lamps.geometry.attributes;
    const off = color.array.slice();
    front.lamps(layout.hill.homes.map(() => 1));
    const changed = [];
    for (let i = 0; i < color.array.length; i += 3) if (color.array[i] !== off[i]) changed.push(i);
    const lum = (colours) => changed.reduce((sum, i) => sum + 0.2126 * colours[i] + 0.7152 * colours[i + 1] + 0.0722 * colours[i + 2], 0) / changed.length;
    assert.ok((lum(color.array) + 0.05) / (lum(off) + 0.05) >= 2.5, 'the wall turns light');
    front.dispose();
  });

  test(`${name}: ten hills side by side are not ten times the same hill`, () => {
    for (const first of [141, 171]) {
      const looks = Array.from({ length: 10 }, (_, i) => lookOf({ id: first + i, place: name }, RECIPES[name]));
      const kinds = (key) => new Set(looks.map((look) => look[key])).size;
      assert.equal(kinds('crown'), 5);
      assert.ok(kinds('landmark') >= 8);
      assert.ok(kinds('bloom') >= 4);
      assert.equal(kinds('far'), 5);
    }
  });
}

test('the lanterns and the friends at the party keep clear of each other', () => {
  for (const level of SHAPES) {
    for (const id of [level.id, level.id + 1, level.id + 2, 10 * level.id]) {
      const layout = layoutFor({ ...level, id });
      const look = lookOf({ id, place: 'feast' }, feast);
      const shape = moundOf(layout, look);
      const info = { layout, look, shape, line: shape.knots, preset: 'high', landmarkX: shape.middle + 9 };
      const frame = frameOf(shape);
      const hung = hooksOf(frame).map(({ at: [x, y], long }) => [x, y - long - 0.1]);
      const friends = friendsOf(info, frame).map(({ home: [x, y] }) => [x, y + 0.18]);
      for (const [fx, fy] of friends) {
        for (const [lx, ly] of hung) assert.ok(Math.hypot(fx - lx, fy - ly) > 0.34, `level ${id}: ${(fx - lx).toFixed(2)} ${(fy - ly).toFixed(2)}`);
      }
    }
  }
});
