/** A hill and its place keep to the budgets, differ from level to level, read in grey and can be freed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { freeScenery, placeFor } from '../../../src/render/places/index.js';
import { lookOf } from '../../../src/render/places/dress.js';
import { moundOf, topAt } from '../../../src/render/places/hill.js';
import { meadow } from '../../../src/render/places/meadow.js';
import { PARTS } from '../../../src/shared/campaign.js';
import { ALL, BACK, PRESETS, SHAPES, cost, layoutFor, meshes } from './sample.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const NAMES = [...new Set(PARTS)];

/** docs/architecture.md section 5: High, half of the triangles on Balanced, a fifth on Battery saver. */
const BUDGET = {
  place: { calls: [14, 10, 7], triangles: [40_000, 20_000, 8_000] },
  hill: { calls: [12, 9, 6], triangles: [30_000, 15_000, 6_000] },
};

test('the references hold hills of two to five tunnels with two to four places', () => {
  const rows = new Set(SHAPES.map((level) => level.rows.length));
  const places = new Set(SHAPES.flatMap((level) => level.rows.map((row) => row.length)));
  for (const n of [2, 3, 4, 5]) assert.ok(rows.has(n), `${n} tunnels`);
  for (const n of [2, 3, 4]) assert.ok(places.has(n), `${n} places`);
});

for (const [p, preset] of PRESETS.entries()) {
  test(`hill and place keep to their budgets on ${preset}`, () => {
    const worst = { place: { calls: 0, triangles: 0 }, hill: { calls: 0, triangles: 0 } };
    for (const name of NAMES) {
      const place = placeFor(name);
      const scenery = place.build(preset);
      // Every level of the references on High, where there is most to draw; every shape on the others.
      for (const level of casesOf(import.meta.url, preset === 'high' && name === 'meadow' ? ALL : SHAPES, 6)) {
        const front = place.front(layoutFor(level), preset);
        const list = meshes(scenery, front.object);
        const share = {
          place: cost(list.filter((mesh) => BACK.has(mesh.name.replace(' ink', ''))), preset),
          hill: cost(list.filter((mesh) => !BACK.has(mesh.name.replace(' ink', ''))), preset),
        };
        for (const part of ['place', 'hill']) {
          for (const key of ['calls', 'triangles']) {
            worst[part][key] = Math.max(worst[part][key], share[part][key]);
            assert.ok(share[part][key] <= BUDGET[part][key][p],
              `${name} level ${level.id} (${level.rows.join(' ')}): ${part} ${key} ${share[part][key]}`);
          }
        }
        front.dispose();
      }
      freeScenery(scenery);
    }
    console.log(`  ${preset}: most calls and triangles, place ${worst.place.calls}/${worst.place.triangles}, hill ${worst.hill.calls}/${worst.hill.triangles}`);
  });
}

test('a level looks the same every time', () => {
  const place = placeFor('meadow');
  const picture = () => {
    const front = place.front(layoutFor(ALL[8]), 'high');
    const sum = meshes(front.object).map((mesh) => (
      `${mesh.name} ${mesh.geometry.attributes.position.array.reduce((a, v) => a + v, 0).toFixed(3)}`));
    front.dispose();
    return sum;
  };
  assert.deepEqual(picture(), picture());
});

test('ten hills of the meadow side by side are not ten times the same hill', () => {
  for (const first of [1, 11]) {
    const looks = Array.from({ length: 10 }, (_, i) => lookOf({ id: first + i, place: 'meadow' }, meadow));
    const kinds = (key) => new Set(looks.map((look) => look[key])).size;
    assert.equal(kinds('crown'), 5, 'every shape of the top');
    assert.ok(kinds('landmark') >= 8, 'another thing on top');
    assert.equal(kinds('bloom'), 5, 'every flower');
    assert.equal(kinds('tint'), 3, 'every green');
    assert.equal(kinds('far'), 5, 'every mark far off');
    looks.slice(1).forEach((look, i) => {
      for (const key of ['crown', 'landmark', 'bloom', 'far']) assert.notEqual(look[key], looks[i][key], `${key} of level ${first + i + 1}`);
    });
  }
});

test('the shape of the top shows in the outline, on the very same tunnels', () => {
  const layout = layoutFor(ALL.find((level) => level.rows.length === 3));
  const outlines = [0, 1, 2, 3, 4].map((n) => {
    const look = lookOf({ id: 1 + n, place: 'meadow' }, meadow);
    const { knots, middle, half } = moundOf(layout, { ...look, flip: 1 });
    return [-0.8, -0.4, 0, 0.4, 0.8].map((share) => topAt(knots, middle + share * half));
  });
  outlines.forEach((a, i) => outlines.slice(i + 1).forEach((b, j) => {
    const most = Math.max(...a.map((y, n) => Math.abs(y - b[n])));
    assert.ok(most > 0.2, `shapes ${i} and ${i + 1 + j} differ by ${most.toFixed(2)}`);
  }));
});

/** How light a colour is without its hue, as a ratio to compare (WCAG). */
const light = (colour) => {
  const { r, g, b } = new Color(colour);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
};
const contrast = (a, b) => Math.max(light(a), light(b)) / Math.min(light(a), light(b));

test('in grey, the back of a tunnel, its frame and a ledge are told apart', () => {
  for (const { earth, grass } of meadow.tints) {
    assert.ok(contrast(earth.frame, earth.deep) >= 2.5, 'the frame round a tunnel against its back');
    assert.ok(contrast(earth.top.light, earth.deep) >= 1.2, 'a ledge against the back of a tunnel');
    assert.ok(contrast(earth.top.light, earth.face) >= 1.4, 'a ledge against the earth');
    assert.ok(contrast(earth.top.light, grass.mound) >= 1.2, 'a ledge against the turf');
  }
});

test('in grey, a lamp that is on is told apart from one that is off', () => {
  const layout = layoutFor(ALL.find((level) => level.rows.length === 3));
  const front = placeFor('meadow').front(layout, 'high');
  const lamps = meshes(front.object).find((mesh) => mesh.name === 'lamps');
  const { color, position } = lamps.geometry.attributes;
  const off = { colours: color.array.slice(), positions: position.array.slice() };
  front.lamps(layout.hill.homes.map(() => 1));
  const changed = [];
  for (let i = 0; i < color.array.length; i += 3) {
    if (color.array[i] !== off.colours[i]) changed.push(i);
  }
  const lum = (colours) => changed.reduce((sum, i) => sum + 0.2126 * colours[i] + 0.7152 * colours[i + 1] + 0.0722 * colours[i + 2], 0) / changed.length;
  const ratio = (lum(color.array) + 0.05) / (lum(off.colours) + 0.05);
  assert.ok(ratio >= 2.5, `the wall and the glass turn light: ${ratio.toFixed(1)} times`);
  assert.notDeepEqual(position.array, off.positions, 'and rays stand round the lantern');
  front.dispose();
});

test('everything is freed after ten changes of place', () => {
  const alive = new Set();
  const watch = (root) => {
    root.traverse((node) => {
      for (const thing of [node.geometry, node.material, node.isInstancedMesh && node]) {
        if (!thing || thing.userData?.watched) continue;
        if (thing.isMaterial && thing.userData.shared) continue;
        alive.add(thing);
        thing.addEventListener('dispose', () => alive.delete(thing));
      }
    });
  };
  const shared = new Set();
  for (let i = 0; i < 10; i += 1) {
    const place = placeFor(NAMES[i % NAMES.length]);
    const scenery = place.build('high');
    const front = place.front(layoutFor(SHAPES[i]), 'high');
    for (const root of [scenery, front.object]) {
      watch(root);
      root.traverse((node) => {
        if (node.material?.type === 'MeshToonMaterial' || node.material?.userData.ink) shared.add(node.material);
      });
    }
    freeScenery(scenery);
    front.dispose();
    assert.equal(scenery.parent, null);
  }
  const left = [...alive].filter((thing) => !thing.isMaterial || thing.type === 'MeshBasicMaterial');
  assert.deepEqual(left.map((thing) => thing.type), []);
});

test('a place is made in steps that together make what build makes', () => {
  const place = placeFor('meadow');
  for (const preset of PRESETS) {
    const whole = place.build(preset);
    const steps = [...place.steps(preset)];
    for (const step of steps) step();
    const made = place.build(preset);
    assert.ok(steps.length >= 4, `${steps.length} steps`);
    assert.deepEqual(cost(meshes(made), preset), cost(meshes(whole), preset));
    freeScenery(whole);
    freeScenery(made);
  }
});

test('the front of a level can be made ahead in pieces, and is the same', () => {
  const place = placeFor('meadow');
  const layout = layoutFor(SHAPES[5]);
  const whole = place.front(layout, 'high');
  let count = 0;
  for (const step of place.frontSteps(layout, 'high')) {
    step();
    count += 1;
  }
  const made = place.front(layout, 'high');
  assert.ok(count >= 5, `${count} pieces`);
  assert.deepEqual(cost(meshes(made.object), 'high'), cost(meshes(whole.object), 'high'));
  const again = place.front(layout, 'high');
  assert.notEqual(again, made, 'a front is handed out once');
  for (const front of [whole, made, again]) front.dispose();
});
