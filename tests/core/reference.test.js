import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXAMPLES, LEVELS } from '../../docs/reference/rules/levels.mjs';
import { readLevel } from '../../src/shared/hill.js';
import { act, isWon, start, whyNot } from '../../src/core/rules.js';
import { compare, everybodyThere } from './compare.mjs';
import { MIXES, randomLevel } from './hills.mjs';

const PLANNED = { levels: LEVELS, examples: EXAMPLES };

test('every plan of the reference levels wins, with everybody there after every push', () => {
  for (const [name, list] of Object.entries(PLANNED)) {
    for (const level of list) {
      const hill = readLevel(level);
      let state = start(hill);
      assert.ok(!isWon(hill, state), `${name} ${level.id} is not solved at the start`);
      for (const push of level.plan) {
        assert.equal(whyNot(hill, state, push), null, `${name} ${level.id}`);
        const turn = act(hill, state, push);
        everybodyThere(state, turn.state, `${name} ${level.id}`);
        state = turn.state;
      }
      assert.ok(isWon(hill, state), `${name} ${level.id} is solved`);
    }
  }
});

test('every position of the reference levels is played as the reference plays it', () => {
  for (const level of [...LEVELS, ...EXAMPLES]) compare(level);
});

// Every position takes some minutes: `HILLS=all node --test tests/core/reference.test.js`.
const MOST = process.env.HILLS === 'all' ? Infinity : 80;

test('5,000 random hills, with every idea and every pair, are played as the reference plays them', () => {
  let positions = 0;
  let whole = 0;
  for (let seed = 0; seed < 5000; seed += 1) {
    const result = compare(randomLevel(seed, MIXES[seed % MIXES.length]), MOST);
    positions += result.positions;
    whole += result.all ? 1 : 0;
  }
  assert.ok(positions > 100000, `${positions} positions`);
  assert.ok(whole > (MOST === Infinity ? 4999 : 1000), `${whole} hills looked at whole`);
});

test('larger hills, up to five tunnels, are played as the reference plays them', () => {
  for (let seed = 0; seed < 300; seed += 1) compare(randomLevel(seed, MIXES[seed % MIXES.length], true), 60);
});
