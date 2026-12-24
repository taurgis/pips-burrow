/** Pip's words for the name signs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../docs/reference/rules/levels.mjs';
import { act, pushes, start } from '../../../src/core/rules.js';
import { createWords } from '../../../src/ui/play/coach-words.js';
import { signs } from '../../../src/ui/play/ideas/signs.js';
import { lettersOf, readLevel } from '../../../src/shared/hill.js';
import { lines } from './words.js';

const level = EXAMPLES.find((one) => one.id === 11);

/** A push after which the top tunnel is full of the family that the other sign shows. */
function elsewhere() {
  const hill = readLevel(level);
  const letters = lettersOf(level);
  const top = hill.homes[0].spots;
  const seen = new Set();
  let edge = [start(hill)];
  while (edge.length) {
    const next = [];
    for (const state of edge) {
      for (const push of pushes(hill, state)) {
        const turn = act(hill, state, push);
        if (top.every((spot) => letters[turn.state.spots[spot]] === 'r')) return turn;
        const key = turn.state.spots.map((id) => letters[id]).join('');
        if (!seen.has(key)) next.push(turn.state);
        seen.add(key);
      }
    }
    edge = next;
  }
  return null;
}

test('the words are short, in both languages', () => lines(signs));

test('the level that brings the signs says what they are for, at its start and on its card', () => {
  const words = createWords([signs]);
  assert.equal(words.lesson(level, 'say')?.key, 'pip-signs.say');
  assert.equal(words.lesson(level, 'win')?.key, 'pip-signs.win');
  assert.ok(signs.uses(level));
  assert.ok(!signs.uses(EXAMPLES.find((one) => one.id === 21)));
});

test('a family that comes together where the sign shows another gets a word about the sign', () => {
  const turn = elsewhere();
  assert.ok(turn);
  assert.equal(signs.turned?.(turn, level, [])?.key, 'other');
  assert.equal(signs.turned?.({ ...turn, before: turn.state }, level, []), null, 'only when it has just happened');
});
