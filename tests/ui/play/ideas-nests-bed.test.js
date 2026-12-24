/** Pip's words for the little ones and for his bed (`src/ui/play/ideas/{nests,bed}.js`), on a real
 *  session through the coach. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { bed as bedWords } from '../../../src/ui/play/ideas/bed.js';
import { nests as nestsWords } from '../../../src/ui/play/ideas/nests.js';
import { visit } from './coach-harness.js';
import { lines } from './words.js';

/** A small level with little ones, as `docs/level-plan.md` draws the first one. */
const nests = (rows, out = 'r') => /** @type {any} */ ({
  id: 111, place: 'autumn', rows, out, nests: true, role: 'show', dots: 1, lesson: { idea: 'nests' }, plan: [],
});
const bed = (rows, out = 'p') => /** @type {any} */ ({
  id: 141, place: 'evening', rows, out, bed: [1, 1], role: 'show', dots: 1, lesson: { idea: 'bed' }, plan: [],
});

test('the lines of both are short, kind and in both languages', () => {
  lines(nestsWords);
  lines(bedWords);
});

test('the little ones: the lines at the start and on the card', () => {
  const at = visit(nests(['Rrr', 'Rrp']));
  assert.equal(at.words(), 'The little one sleeps in the nest.');
});

test('a finger sees that the little one would come out', () => {
  const at = visit(nests(['Rrr', 'Rrp']));
  at.hold([0, 1], 1);
  assert.equal(at.words(), 'Then the little one comes out.');
});

test('the little one comes to its nest', () => {
  const at = visit(nests(['Rrp', 'Mmm'], 'm'));
  at.push([0, 0]);
  assert.equal(at.words(), 'The little one is in the nest!');
});

test('a family with a grown-up in the nest: the little one belongs there', () => {
  const at = visit(nests(['Rrr', 'pRr']));
  at.push([1, 1]);
  assert.equal(at.words(), 'The little one belongs in the middle.');
});

test('the bed: Pip asks for it, lies down, wakes, and is asked in again', () => {
  const at = visit(bed(['rrm', 'rmm']));
  assert.equal(at.words(), 'I’m tired. Push me to bed!');
  at.push([1, 1]);
  assert.notEqual(at.words(), 'So cosy! Now the others.');
  at.push([1, 1]);
  assert.equal(at.words(), 'So cosy! Now the others.');
  at.push([1, 1]);
  assert.equal(at.words(), 'Oh, I’m awake again.');
  at.push([1, 1]);
  assert.equal(at.words(), 'Push me back inside.');
});

test('everybody at home and Pip still up: now him', () => {
  const at = visit(bed(['rrr', 'pmm'], 'm'));
  at.push([1, 1]);
  assert.equal(at.words(), 'And now me, into bed!');
});

test('the examples of both are won with their last line', () => {
  for (const id of [111, 141]) {
    const at = visit(EXAMPLES.find((level) => level.id === id));
    assert.match(at.words(), /little one|bed/);
    const { line } = at.solve();
    assert.match(line.key, /^pip-(nests|bed)\.win$/);
  }
});
