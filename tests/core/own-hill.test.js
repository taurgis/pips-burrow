import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APART, lookFor } from '../../src/app/own-board.js';
import {
  arrivals, builtCode, columnsOf, departures, emptyHill, endOf, extraOf, familiesIn, HILLS, levelOf, moveIn,
  putExtra, ready, resize, sanitizeHill, sanitizeHills, tunnels,
} from '../../src/core/own-hill.js';
import { AIM, createShake, planFor } from '../../src/core/own-shake.js';
import { act, isWon, start } from '../../src/core/rules.js';
import { lookOf } from '../../src/render/places/dress.js';
import { PARTS } from '../../src/shared/campaign.js';
import { PIP, readLevel } from '../../src/shared/hill.js';
import { madeUp, seeded, shaken } from './own-hills.mjs';

const sorted = (text) => [...text].sort().join('');

/** Two tunnels of two places, rabbits in the upper and moles in the lower one. */
const two = () => moveIn(moveIn(emptyHill('meadow'), 0, 'rabbit'), 1, 'mole');

test('a new hill is two short empty tunnels, and nothing to shake', () => {
  const hill = emptyHill('stream');
  assert.deepEqual(hill.rows, ['.__.', '.__.']);
  assert.equal(hill.place, 'stream');
  assert.equal(ready(hill), false);
  assert.equal(ready(moveIn(hill, 0, 'rabbit')), false, 'one tunnel is still empty');
  assert.equal(ready(moveIn(moveIn(hill, 0, 'rabbit'), 1, 'rabbit')), false, 'one family only');
  assert.equal(ready(two()), true);
});

test('a tap on an end makes a tunnel longer while there is room, and shorter after that', () => {
  let hill = two();
  assert.equal(endOf(hill, 0, 0), 'grow');
  hill = resize(hill, 0, 0);
  assert.equal(hill.rows[0], 'rrr.');
  assert.equal(endOf(hill, 0, 0), 'shrink');
  hill = resize(hill, 0, 1);
  assert.equal(hill.rows[0], 'rrrr');
  hill = resize(resize(hill, 0, 1), 0, 0);
  assert.equal(hill.rows[0], '.rr.');
  assert.equal(columnsOf(hill.rows[0]).length, 2);
  // two places are the least
  const least = { ...hill, rows: ['rr..', '.mm.'] };
  assert.equal(endOf(least, 0, 0), null);
  assert.equal(resize(least, 0, 0), least);
});

test('there are two to four tunnels', () => {
  const hill = two();
  assert.equal(tunnels(hill, -1), hill);
  const four = tunnels(tunnels(hill, 1), 1);
  assert.equal(four.rows.length, 4);
  assert.equal(tunnels(four, 1), four);
  assert.equal(four.rows[3], '.__.');
});

test('one extra at most, and putting it elsewhere takes it from where it was', () => {
  let hill = putExtra(two(), 'mouse', 0, 1);
  assert.equal(extraOf(hill), 'mouse');
  assert.equal(hill.rows[0], '.*r.');
  hill = moveIn(hill, 0, 'otter');
  assert.equal(hill.rows[0], '.*o.', 'the mouse stays when a family moves in');
  hill = putExtra(hill, 'badger', 1, 2);
  assert.deepEqual(hill.rows, ['.oo.', '.m#.']);
  hill = putExtra(hill, 'shaft', 0, 3);
  assert.equal(extraOf(hill), 'shaft');
  assert.equal(hill.shaft, 2, 'the nearest column that two tunnels share');
  assert.deepEqual(hill.rows, ['.oo.', '.mm.']);
  assert.equal(extraOf(putExtra(hill, null)), null);
});

test('the number of an own hill has the mound that its place is drawn with', () => {
  const meadow = { tints: [1, 2, 3, 4], blooms: [1, 2, 3], landmarks: [1, 2, 3, 4, 5], farMarks: [1, 2, 3] };
  for (const place of new Set(PARTS)) {
    const shown = lookOf({ id: lookFor(place), place }, meadow);
    for (const made of [1, 2, 3, 1000]) {
      const look = lookOf({ id: lookFor(place) + made * APART, place }, meadow);
      for (const key of ['crown', 'flip', 'hump', 'landmark', 'bloom', 'tint', 'far']) {
        assert.equal(look[key], shown[key], `${place} ${made} ${key}`);
      }
    }
  }
});

test('3000 made-up hills: shaken, not solved, Pip outside, and the plan solves each', () => {
  const random = seeded(7);
  let near = 0;
  for (let n = 0; n < 3000; n += 1) {
    const hill = madeUp(random);
    assert.ok(familiesIn(hill).length >= 2);
    const mix = shaken(createShake, hill, 1 + (n % 3), n + 1);
    const say = `hill ${n} ${hill.rows.join('/')} ${hill.shaft ?? ''}`;
    assert.equal(sorted(mix.code), sorted(builtCode(hill)), say);
    assert.ok(mix.code.endsWith(PIP), say);
    const level = readLevel(levelOf(hill, 1, mix));
    let state = start(level);
    assert.equal(isWon(level, state), false, say);
    assert.ok(mix.plan.length > 0, say);
    for (const push of mix.plan) state = act(level, state, push).state;
    assert.ok(isWon(level, state), say);
    if (mix.far < AIM[n % 3][0]) near += 1;
  }
  // small hills have no position that far: they get the farthest that there is
  assert.ok(near < 3000 / 4, `${near} nearer than asked for`);
});

test('a shake is the same for the same seed, and the plan of a kept mix is found again', () => {
  const hill = tunnels(two(), 1);
  const filled = moveIn(hill, 2, 'toad');
  const mix = shaken(createShake, filled, 2, 11);
  assert.deepEqual(shaken(createShake, filled, 2, 11), mix);
  const plan = planFor(levelOf(filled, 1, { code: mix.code }));
  assert.equal(plan.length, mix.plan.length);
});

test('those who are new come walking in, and nobody has to pass anybody', () => {
  const empty = emptyHill('meadow');
  const one = moveIn(empty, 0, 'rabbit');
  assert.deepEqual(arrivals(empty, one), [{ spot: 0, side: 0 }, { spot: 1, side: 1 }]);
  const longer = resize(one, 0, 1);
  assert.deepEqual(arrivals(one, longer), [{ spot: 2, side: 1 }]);
  assert.deepEqual(arrivals(longer, resize(longer, 0, 0)), [{ spot: 0, side: 0 }]);
  assert.deepEqual(arrivals(one, one), []);
  assert.deepEqual(departures(one, one), []);
  assert.deepEqual(arrivals(longer, resize(longer, 0, 1)), [], 'a tunnel that shrinks');
  // another family: all of the tunnel again, the farthest of each side first
  const full = resize(longer, 0, 0);
  const others = moveIn(full, 0, 'bat');
  assert.deepEqual(arrivals(full, others).map((walker) => [walker.spot, walker.side]), [[1, 0], [0, 0], [2, 1], [3, 1]]);
  assert.deepEqual(arrivals(null, two()).map((walker) => walker.spot), [0, 1, 2, 3]);
});

test('who stays does not move: only places with somebody new are left and walked to', () => {
  const full = resize(resize(moveIn(emptyHill('meadow'), 0, 'rabbit'), 0, 0), 0, 1);
  // a mouse in the middle: one rabbit makes room, and the mouse jumps in from the front
  const mouse = putExtra(full, 'mouse', 0, 1);
  assert.equal(mouse.rows[0], 'r*rr');
  assert.deepEqual(departures(full, mouse), [1]);
  assert.deepEqual(arrivals(full, mouse), [{ spot: 1, side: 0, front: true }]);
  assert.deepEqual(departures(mouse, full), [1]);
  assert.deepEqual(arrivals(mouse, full), [{ spot: 1, side: 0, front: true }]);
  // another family, and the mouse stays where it sits
  const toads = moveIn(mouse, 0, 'toad');
  assert.deepEqual(departures(mouse, toads), [0, 2, 3]);
  assert.deepEqual(arrivals(mouse, toads), [{ spot: 0, side: 0 }, { spot: 2, side: 1 }, { spot: 3, side: 1 }]);
  assert.deepEqual(departures(full, resize(full, 0, 1)), [3], 'a full tunnel shrinks, and who lived at that end goes');
  assert.deepEqual(departures(full, tunnels(full, 1)), []);
  assert.deepEqual(departures(tunnels(full, 1), full), [], 'empty places have nobody to go');
});

test('what is kept of a hill comes back, and nonsense does not', () => {
  const hill = putExtra(two(), 'mouse', 1, 1);
  const mix = shaken(createShake, hill, 1, 3);
  const kept = { ...hill, mix: mix.code, shakes: 2, changed: 5 };
  assert.deepEqual(sanitizeHill(JSON.parse(JSON.stringify(kept))), kept);
  assert.equal(sanitizeHill({ ...kept, mix: builtCode(hill) }).mix, undefined, 'a solved mix is no mix');
  assert.equal(sanitizeHill({ ...kept, mix: 'rrrrp' }).mix, undefined, 'other animals');
  assert.equal(sanitizeHill({ ...kept, place: 'moon' }).place, 'meadow');
  for (const raw of [null, 3, {}, { rows: ['.rr.'] }, { rows: ['.rr.', '.r.m'] }, { rows: ['.rm.', '.tt.'] },
    { rows: ['.r*.', '.#m.'] }, { rows: ['rr..', '..mm'], shaft: 0 }]) {
    assert.equal(sanitizeHill(raw), null, JSON.stringify(raw));
  }
  const six = sanitizeHills([kept, 'no', null, kept]);
  assert.equal(six.length, HILLS);
  assert.deepEqual(six.map(Boolean), [true, false, false, true, false, false]);
  assert.equal(sanitizeHills('no').length, HILLS);
});
