/**
 * The stream and the autumn wood: they differ from the meadow and from each
 * other, read in grey, answer a finger, take turns, rest in calm motion and
 * nothing of them jumps.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { clearings } from '../../../src/render/places/anchors.js';
import { autumn } from '../../../src/render/places/autumn.js';
import { placeFor } from '../../../src/render/places/index.js';
import { meadow } from '../../../src/render/places/meadow.js';
import { stream } from '../../../src/render/places/stream.js';
import { ALL, BACK, SHAPES, cost, layoutFor, meshes } from './sample.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const DT = 1 / 30;
/** Some levels of different shapes. */
const SOME = SHAPES.filter((_, i) => i % 4 === 1);

function hill(name, level) {
  const layout = layoutFor(level);
  const front = placeFor(name).front(layout, 'high');
  const living = meshes(front.object).find((mesh) => mesh.name === 'living');
  const points = () => Array.from(living.geometry.attributes.position.array);
  /** Out of sight: what is not there lies under the grass, far back. */
  const hidden = (at, i) => at[i + 2] === -3 && Math.abs(at[i + 1] - (layout.lawn - 0.5)) < 1e-3;
  return { layout, front, points, hidden };
}

/** Runs it for a while and says how many pictures moved and how many rested. */
function watch(front, points, seconds) {
  let moving = 0;
  let still = 0;
  let before = points();
  for (let i = 0; i < seconds / DT; i += 1) {
    front.update(DT);
    const now = points();
    if (now.some((v, n) => v !== before[n])) moving += 1;
    else still += 1;
    before = now;
  }
  return { moving, still };
}

for (const name of ['stream', 'autumn']) {
  test(`${name}: something moves now and then, and it rests in between`, () => {
    const { front, points } = hill(name, SOME[0]);
    const { moving, still } = watch(front, points, 90);
    assert.ok(moving > 300, `it moves: ${moving} pictures`);
    assert.ok(still > 150, `and rests: ${still} pictures`);
    front.dispose();
  });

  test(`${name}: in calm motion everything rests`, () => {
    for (const level of casesOf(import.meta.url, SOME)) {
      const { front, points } = hill(name, level);
      for (let i = 0; i < 9 / DT; i += 1) front.update(DT);
      front.update(DT, true);
      const rest = points();
      for (let i = 0; i < 40 / DT; i += 1) front.update(DT, true);
      assert.deepEqual(points(), rest);
      front.dispose();
    }
  });

  test(`${name}: nothing jumps from one picture to the next`, () => {
    for (const level of casesOf(import.meta.url, SOME)) {
      const { front, points, hidden } = hill(name, level);
      let before = points();
      for (let i = 0; i < 90 / DT; i += 1) {
        front.update(DT);
        const now = points();
        for (let n = 0; n < now.length; n += 3) {
          if (hidden(now, n) || hidden(before, n)) continue;
          const moved = Math.hypot(now[n] - before[n], now[n + 1] - before[n + 1], now[n + 2] - before[n + 2]);
          // A dragonfly darts: the first picture of a dart is the longest step there is.
          assert.ok(moved < 0.6, `level ${level.id} after ${(i * DT).toFixed(1)} s: ${moved.toFixed(2)}`);
        }
        before = now;
      }
      front.dispose();
    }
  });
}

test('at the stream nothing flies across a tunnel, where somebody stands', () => {
  for (const level of casesOf(import.meta.url, SHAPES, 10)) {
    const { layout, front, points } = hill('stream', level);
    const tunnels = clearings(layout).slice(0, -1);
    const reeds = () => [0, layout.lawn + layout.size[1] + 0.4];
    for (let i = 0; i < 120 / DT; i += 1) {
      // A finger on a reed now and then, so that more dragonflies set off.
      if (i % 45 === 0) front.tap(reeds);
      front.update(DT);
      const now = points();
      for (let n = 0; n < now.length; n += 3) {
        const [x, y, z] = [now[n], now[n + 1], now[n + 2]];
        if (z < -1) continue; // put away
        const inside = tunnels.some((room) => x > room.x[0] && x < room.x[1] && y > room.y[0] && y < room.y[1]);
        assert.ok(!inside, `level ${level.id} after ${(i * DT).toFixed(1)} s at ${x.toFixed(2)}, ${y.toFixed(2)}`);
      }
    }
    front.dispose();
  }
});

/** What changes when a finger touches: run half a second after it and compare with a twin that was not touched. */
function answers(name, level, plane) {
  const one = hill(name, level);
  const other = hill(name, level);
  one.front.update(DT);
  other.front.update(DT);
  const said = one.front.tap(plane(one.layout));
  for (let i = 0; i < 0.5 / DT; i += 1) {
    one.front.update(DT);
    other.front.update(DT);
  }
  const changed = one.points().some((v, n) => v !== other.points()[n]);
  one.front.dispose();
  other.front.dispose();
  return said && changed;
}

/** A finger whose ray meets the ground at depth `z`. */
const onGround = (x, z) => (layout) => (at) => [x, layout.lawn + (z - at) * 0.15];

test('a finger on the brook makes the trout leap, one on a reed moves a dragonfly', () => {
  for (const level of SOME) {
    assert.ok(answers('stream', level, onGround(0.3, 4)), `the brook, level ${level.id}`);
    assert.ok(answers('stream', level, (layout) => () => [0, layout.lawn + layout.size[1] + 0.4]), `the reeds, level ${level.id}`);
    const { layout, front } = hill('stream', level);
    const tunnel = Object.values(layout.spots)[0];
    assert.equal(front.tap(() => [tunnel[0], tunnel[1] + 0.3]), false, 'a tunnel is for the game');
    front.dispose();
  }
});

test('a finger pops the chestnut open and rustles the heap', () => {
  for (const level of SOME) {
    // Find the two by touching along the ground in front, one on each side.
    const { front, layout } = hill('autumn', level);
    const found = [-1, 1].map((side) => Array.from({ length: 30 }, (_, i) => side * i * 0.1)
      .filter((x) => front.tap(() => [x, layout.lawn + 0.2])));
    front.dispose();
    for (const spots of found) {
      assert.ok(spots.length >= 4, `it takes some room for a finger, level ${level.id}`);
      const x = spots[Math.floor(spots.length / 2)];
      assert.ok(answers('autumn', level, (l) => () => [x, l.lawn + 0.2]), `it moves, level ${level.id} at ${x.toFixed(1)}`);
    }
  }
});

/** How light a colour is without its hue, as a ratio to compare (WCAG). */
const light = (colour) => {
  const { r, g, b } = new Color(colour);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
};
const contrast = (a, b) => Math.max(light(a), light(b)) / Math.min(light(a), light(b));

test('in grey, the back of a tunnel, its frame and a ledge are told apart at the stream and in the wood', () => {
  for (const { tints } of [stream, autumn]) {
    for (const { earth, grass } of tints) {
      assert.ok(contrast(earth.frame, earth.deep) >= 2.5, 'the frame round a tunnel against its back');
      assert.ok(contrast(earth.top.light, earth.deep) >= 1.2, 'a ledge against the back of a tunnel');
      assert.ok(contrast(earth.top.light, earth.face) >= 1.4, 'a ledge against the earth');
      assert.ok(contrast(earth.top.light, grass.mound) >= 1.2, `a ledge against the turf ${grass.mound}`);
    }
  }
});

test('the places are told apart at first sight: sky, grass and earth', () => {
  const far = (a, b) => {
    const [p, q] = [new Color(a), new Color(b)];
    return Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b);
  };
  const places = [meadow, stream, autumn];
  places.forEach((a, i) => places.slice(i + 1).forEach((b) => {
    assert.ok(far(a.lawn.near, b.lawn.near) > 0.08, `lawn of ${a.name} and ${b.name}`);
    for (const one of a.tints) {
      for (const other of b.tints) assert.ok(far(one.grass.mound, other.grass.mound) + far(one.earth.face, other.earth.face) > 0.15, `hill of ${a.name} and ${b.name}`);
    }
  }));
});

test('on Battery saver no hill of any level passes its budget at the stream or in the wood', () => {
  // places.test.js takes every shape; how a hill is dressed differs from level to level too.
  for (const name of ['stream', 'autumn']) {
    for (const level of ALL) {
      const front = placeFor(name).front(layoutFor(level), 'saver');
      const { calls, triangles } = cost(meshes(front.object).filter((mesh) => !BACK.has(mesh.name.replace(' ink', ''))), 'saver');
      assert.ok(calls <= 6 && triangles <= 6_000, `${name} level ${level.id}: ${calls} calls, ${triangles} triangles`);
      front.dispose();
    }
  }
});
