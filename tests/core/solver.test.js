import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { EXAMPLES, LEVELS } from '../../docs/reference/rules/levels.mjs';
import { readLevel } from '../../src/shared/hill.js';
import { graph } from '../../src/core/graph.js';
import { act, isWon, start } from '../../src/core/rules.js';
import { createStudy } from '../../src/core/solver.js';
import { MIXES, random, randomLevel } from './hills.mjs';

const drafts = (name) => JSON.parse(readFileSync(new URL(`../../docs/reference/level-variety/data/${name}.json`, import.meta.url), 'utf8'));
const finish = (study) => { while (!study.run(100)); return study.plan(); };

/** The plan wins from here. */
function wins(hill, from, plan, say) {
  let state = from;
  for (const push of plan) state = act(hill, state, push).state;
  assert.ok(isWon(hill, state), say);
}

test('the plans of the reference levels and drafts are found, win and are shortest', () => {
  // the drafts come without a plan, with the number of pushes of a shortest one
  const all = [...LEVELS, ...EXAMPLES, ...drafts('levels200'), ...drafts('families200')];
  for (const level of all) {
    const hill = readLevel(level);
    const study = createStudy(hill);
    study.from(start(hill));
    const plan = finish(study);
    assert.equal(plan?.length, level.plan?.length ?? level.pushes, `level ${level.id} ${level.role}`);
    wins(hill, start(hill), plan, `level ${level.id}`);
  }
});

test('from every position of random hills the way is as short as the whole graph says', () => {
  const r = random(5);
  let looked = 0;
  for (let seed = 0; seed < 600; seed += 1) {
    const level = randomLevel(seed, MIXES[seed % MIXES.length]);
    const hill = readLevel(level);
    const all = graph(hill, start(hill), 1500);
    if (!all) continue;
    const study = createStudy(hill);
    // the same study goes from position to position, as it does while a child plays
    for (let n = 0; n < 6; n += 1) {
      const i = r.below(all.positions.length);
      study.from(all.positions[i]);
      const plan = finish(study);
      assert.equal(plan?.length ?? -1, all.dist[i], `seed ${seed} position ${i}: ${JSON.stringify(level)}`);
      if (plan) wins(hill, all.positions[i], plan, `seed ${seed} position ${i}`);
      looked += 1;
    }
  }
  assert.ok(looked > 2000, `${looked}`);
});

test('a search goes on where it stopped, and gives up when there are too many positions', () => {
  const level = drafts('levels200').find((draft) => draft.id === 200);
  const hill = readLevel(level);
  let clock = 0;
  const slow = createStudy(hill, { now: () => (clock += 1) });
  slow.from(start(hill));
  assert.equal(slow.run(2), false);
  assert.equal(slow.plan(), null);
  let calls = 1;
  while (!slow.run(2)) calls += 1;
  assert.ok(calls > 1);
  assert.equal(slow.plan().length, level.pushes);

  const small = createStudy(hill, { cap: 20, goalCap: 5 });
  small.from(start(hill));
  while (!small.run(100));
  assert.equal(small.far, true);
  assert.equal(small.plan(), null);
});

test('with too many solved hills the search only walks forward', () => {
  for (const level of [...LEVELS, ...EXAMPLES]) {
    const hill = readLevel(level);
    const study = createStudy(hill, { goalCap: 0, cap: 300000 });
    study.from(start(hill));
    assert.equal(finish(study)?.length, level.plan.length, `level ${level.id}`);
  }
});

test('the graph says which positions are lost: a badger in a tunnel with one way in', () => {
  const hill = readLevel({ id: 1, place: 'meadow', rows: ['rrrr', 'mmm#'], ends: ['>', '<'], plan: [], role: 'show', dots: 1 });
  assert.ok(graph(hill).lost > 0);
  assert.equal(graph(hill, start(hill), 10), null);
});
