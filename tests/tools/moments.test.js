/** @file The kinds of moments, and whether the comparison catches levels that ask the same. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyse } from '../../tools/levels/analyse.js';
import { compare, solutionShape } from '../../tools/levels/compare.js';
import { journeyFaults } from '../../tools/levels/journey.js';
import { loadDrafts } from '../../tools/levels/load.js';
import { dotsOf } from '../../tools/levels/roles.js';

/** The drafts with a shortest way as their plan. A rough player: the kinds do not need it. */
const drafts = loadDrafts().map(({ ideas: _ideas, moment: _moment, pushes: _pushes, sees1: _one, sees2: _two, ...level }) => analyse(
  /** @type {any} */ ({ ...level, plan: [], dots: dotsOf(level.id) }), { search: true, tries: 1 },
));
const seen = drafts.flatMap((result) => result.seen ?? []);

test('every draft is read and has a kind', () => {
  assert.equal(seen.length, drafts.length);
});

test('no single kind takes over, and pushing Pip in first is not parking', () => {
  const kinds = new Map();
  for (const one of seen) kinds.set(one.moment, (kinds.get(one.moment) ?? 0) + 1);
  assert.ok(kinds.size >= 5, [...kinds.keys()].join());
  assert.ok(Math.max(...kinds.values()) < seen.length / 2, JSON.stringify([...kinds]));
});

test('the comparison catches the parts of the drafts that ask the same kind of thinking', () => {
  const faults = journeyFaults(seen).filter((fault) => fault.rule === 'moment');
  assert.ok(faults.filter((fault) => /kind\(s\)/.test(fault.text)).length >= 4, 'parts with fewer than three kinds');
  assert.ok(faults.filter((fault) => /again/.test(fault.text)).length >= 15, 'the same kind twice in a row');
  const words = compare(drafts).join('\n');
  assert.match(words, /parts with fewer than 3 kinds in their thinking levels: \d/);
  assert.match(words, /longest run of one goal: \d+ times "together"/);
  assert.match(words, /the same moves .*A= B= Ax \d\d/);
});

test('levels that all ask one thing are refused in every part', () => {
  const same = seen.map((one) => ({ ...one, moment: 'park' }));
  const parts = new Set(journeyFaults(same).filter((fault) => /kind\(s\)/.test(fault.text)).map((fault) => Math.ceil(fault.id / 10)));
  // part 1 is as approved, and four parts miss a draft, so they are not whole
  assert.ok(parts.size >= 15, `${parts.size}`);
});

test('the moves are named without the names of the tunnels', () => {
  const there = [{ way: 2, side: 1 }, { way: 0, side: 0 }, { way: 2, side: 0 }];
  assert.equal(solutionShape(/** @type {any} */ (there)), 'A= B= Ax');
});
