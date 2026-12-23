/** The shape of the journey (docs/level-plan.md, design.md section 9). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isOpen, levelAt, nextLevel, otherLevel, partOf, placeOf, PARTS } from '../../src/shared/campaign.js';
import { GUESTS, guestOfPart } from '../../src/shared/guests.js';

const upTo = (last) => Array.from({ length: last }, (_, i) => i + 1);

test('twenty parts of ten, in seven places in the order of the journey', () => {
  assert.equal(PARTS.length, 20);
  assert.deepEqual([...new Set(PARTS)], ['meadow', 'patch', 'roots', 'stream', 'autumn', 'evening', 'feast']);
  assert.deepEqual([partOf(1), partOf(10), partOf(11), partOf(200)], [1, 1, 2, 20]);
  assert.deepEqual([placeOf(1), placeOf(21), placeOf(200), placeOf(201)], ['meadow', 'patch', 'feast', undefined]);
  assert.equal(levelAt(3, 2), 22);
});

test('levels 1 to 4 open one at a time', () => {
  for (let id = 1; id <= 4; id++) {
    const solved = upTo(id - 1);
    assert.equal(isOpen(id, solved), true);
    assert.equal(isOpen(id + 1, solved), false, `level ${id + 1} after ${id - 1} solved`);
    assert.equal(nextLevel(solved, 10), id);
    assert.equal(otherLevel(solved, 10), null);
  }
});

test('within a part, at most two unsolved levels lie before an open one', () => {
  assert.equal(isOpen(5, upTo(4)), true);
  assert.equal(isOpen(7, upTo(4)), true);
  assert.equal(isOpen(8, upTo(4)), false);
  assert.equal(nextLevel(upTo(4), 10), 5);
  assert.equal(otherLevel(upTo(4), 10), 6);
});

test('a part opens with eight of the ten before it, its first level first', () => {
  assert.equal(isOpen(11, upTo(7)), false);
  assert.equal(isOpen(11, upTo(8)), true);
  assert.equal(isOpen(12, upTo(8)), false);
  assert.equal(isOpen(12, [...upTo(8), 11]), true);
});

test('a solved level stays open', () => {
  assert.equal(isOpen(15, [15]), true);
});

test('Next goes on after the highest solved level, and comes back for what was left', () => {
  const skipped = [1, 2, 3, 4, 6];
  assert.equal(nextLevel(skipped, 10), 7);
  assert.equal(otherLevel(skipped, 10), 8);
  assert.equal(nextLevel([1, 2, 3, 4, 6, 7, 8, 9, 10], 10), 5);
  assert.equal(nextLevel(upTo(10), 10), 1);
  assert.equal(otherLevel(upTo(10), 10), null);
});

test('every part brings one guest, each only once', () => {
  assert.equal(GUESTS.length, PARTS.length);
  assert.equal(new Set(GUESTS.map((guest) => guest.name)).size, GUESTS.length);
  PARTS.forEach((_, index) => assert.equal(guestOfPart(index + 1).part, index + 1));
  assert.equal(guestOfPart(21), null);
});
