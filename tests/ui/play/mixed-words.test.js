/** Pip's words for the sleepover. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, pushes, start } from '../../../src/core/rules.js';
import { createWords } from '../../../src/ui/play/coach-words.js';
import { mixed } from '../../../src/ui/play/ideas/mixed.js';
import { familyOfLetter, lettersOf, readLevel } from '../../../src/shared/hill.js';
import { lines } from './words.js';

const level = EXAMPLES.find((one) => one.id === 46);
const hill = readLevel(level);
const letters = lettersOf(level);

/** Whether two of one family are in this home. */
const twins = (state, spots) => new Set(spots.map((spot) => familyOfLetter(letters[state.spots[spot]]))).size < spots.length;

/** The first push from the start, near or far, that the test likes. */
function push(likes) {
  const seen = new Set();
  let edge = [start(hill)];
  while (edge.length) {
    const next = [];
    for (const state of edge) {
      for (const one of pushes(hill, state)) {
        const turn = act(hill, state, one);
        if (likes(turn)) return turn;
        const key = turn.state.spots.join();
        if (!seen.has(key)) next.push(turn.state);
        seen.add(key);
      }
    }
    edge = next;
  }
  return null;
}

test('the words are short, in both languages', () => lines(mixed));

test('the level that brings the sleepover says what it is, at its start and on its card', () => {
  const words = createWords([mixed]);
  assert.equal(words.lesson(level, 'say')?.key, 'pip-mixed.say');
  assert.equal(words.lesson(level, 'win')?.key, 'pip-mixed.win');
  assert.ok(mixed.uses(level));
  assert.ok(!mixed.uses(EXAMPLES.find((one) => one.id === 11)));
});

test('two of a family who meet get the word about seeing each other, once', () => {
  const met = push((turn) => !turn.closed.length
    && hill.homes.some(({ spots }) => twins(turn.state, spots) && !twins(turn.before, spots)));
  assert.ok(met);
  assert.equal(mixed.turned?.(met, level, [])?.key, 'same');
  assert.equal(mixed.turned?.({ ...met, before: met.state }, level, []), null, 'only when they have just met');
});

test('a tunnel full of different ones gets its own word, not that of a family together', () => {
  const turn = push((one) => one.closed.length > 0);
  assert.ok(turn);
  assert.equal(createWords([mixed]).remark(level, turn, () => true)?.key, 'pip-mixed.together');
});
