/** @file `levels check` accepts the reference and refuses one made-up bad level for each rule. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../../docs/reference/rules/levels.mjs';
import { analyse } from '../../tools/levels/analyse.js';
import { check, failed, report } from '../../tools/levels/check.js';
import { journeyFaults } from '../../tools/levels/journey.js';
import { JUST_WHY } from '../../tools/levels/roles.js';

/** A think level of part 4 that passes, as the finder made it. */
const GOOD = Object.freeze({
  id: 37, place: 'patch', rows: ['hhr.', 'rrhr'],
  plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'think', dots: 2,
});
const bad = (/** @type {object} */ change) => /** @type {any} */ ({ ...GOOD, ...change });
const rules = (/** @type {any} */ level) => new Set(analyse(level).failures.map((fault) => fault.rule));
const refused = (/** @type {any} */ level, /** @type {string} */ rule, /** @type {RegExp} */ words) => {
  const faults = analyse(level).failures.filter((fault) => fault.rule === rule);
  assert.ok(faults.some((fault) => words.test(fault.text)), `rule ${rule} ${words}: ${analyse(level).failures.map((f) => `${f.rule} ${f.text}`).join(' | ')}`);
};

test('levels 1 to 10 of the reference pass', () => {
  const results = check(LEVELS.slice(0, 10));
  assert.deepEqual(failed(results).flatMap(report), []);
});

test('the level that the bad ones are made from passes', () => {
  assert.deepEqual(report(analyse(/** @type {any} */ (GOOD))), []);
});

test('rule 0: the data fits its number', () => {
  refused(bad({ place: 'meadow' }), 'data', /place/);
  refused(bad({ role: 'peak', dots: 3 }), 'data', /is a think/);
  refused(bad({ dots: 1 }), 'data', /dot/);
  refused(bad({ rows: ['ttr.', 'rrtr'] }), 'data', /comes at level 41/);
  refused(bad({ id: 7, place: 'meadow', signs: 'h.', role: 'think' }), 'data', /signs comes at level 11/);
  refused(bad({ id: 31, rows: ['hhr.', 'rrhr'], role: 'show', dots: 1 }), 'data', /brings shaft/);
  refused(bad({ rows: ['hhz.', 'rrhr'] }), 'data', /nobody/);
});

test('rule 1: it is not solved at the start', () => {
  refused(bad({ rows: ['hhh.', 'rrrr'], plan: [] }), 'start', /solved/);
});

test('rule 2: the plan wins and is a shortest way', () => {
  refused(bad({ plan: GOOD.plan.slice(0, 3) }), 'plan', /does not win/);
  const there = { way: 0, side: 0 };
  const back = { way: 0, side: 1 };
  refused(bad({ plan: [there, back, ...GOOD.plan] }), 'plan', /shortest way has 4 pushes, the plan 6/);
});

test('rule 3: a badger with a tunnel of one way in can be lost', () => {
  refused(bad({ id: 87, place: 'stream', rows: ['rrrm', 'mm#r'], ends: ['>', '<'] }), 'lost', /badger/);
});

test('rule 4: an idea that changes nothing', () => {
  // a shaft that the shortest way never needs
  refused(bad({ shafts: [0] }), 'idea', /without shaft/);
});

test('rule 5: the level fits its role, or says why it is just outside', () => {
  const easy = LEVELS[1];
  refused(bad({ rows: easy.rows, out: easy.out, plan: easy.plan }), 'role', /pushes/);
  // one push short is just outside: with a reason it stays, the wins of an easy hill do not
  const excused = analyse(bad({ excuse: 'a first taste', rows: easy.rows, out: easy.out, plan: easy.plan }));
  assert.ok(!excused.failures.some((fault) => /pushes/.test(fault.text)));
  assert.ok(excused.notes.some((note) => /just outside/.test(note)));
  assert.ok(excused.failures.some((fault) => /wins/.test(fault.text)));
  const [result] = check([bad({ excuse: JUST_WHY })]);
  assert.ok(result.failures.some((fault) => /finder/.test(fault.text)), 'the words of the finder are no reason');
});

test('rules 6 and 7: two that are too alike', () => {
  const far = check([/** @type {any} */ (GOOD), bad({ id: 57, place: 'roots' })]);
  assert.ok(far[1].failures.some((fault) => fault.rule === 'alike'));
  // mirrored, and with other families, it is the same hill
  const turned = check([/** @type {any} */ (GOOD), bad({
    id: 77, place: 'roots', rows: ['.mhh', 'mhmm'],
    plan: GOOD.plan.map((push) => ({ way: push.way, side: 1 - push.side })),
  })]);
  assert.ok(turned[1].failures.some((fault) => /mirrored/.test(fault.text)), turned[1].failures.map((f) => f.text).join(' | '));
  const beside = check([/** @type {any} */ (GOOD), bad({ id: 38 })]);
  assert.ok(beside[1].failures.some((fault) => fault.rule === 'neighbour'));
});

test('rule 8: it fits on the screen', () => {
  refused(bad({ rows: ['hhrrh', 'rrhrr'] }), 'fits', /four columns/);
  refused(bad({ rows: ['hhrr'] }), 'fits', /two to five/);
});

test('rule 9: only ideas that go together', () => {
  refused(bad({ id: 137, place: 'autumn', rows: ['hhr', 'rrh', 'hrm'], bends: ['right'], shafts: [0] }), 'ideas', /shaft and bend never/);
  refused(bad({ id: 132, place: 'autumn', role: 'easy', dots: 1, rows: ['hr.', 'rh.', 'mmm'], bends: ['left'] }), 'ideas', /think or peak/);
});

/** What the journey rules read of a level. */
const seen = (/** @type {number} */ id, /** @type {string} */ role, /** @type {string} */ moment, goal = 'together') => /** @type {any} */ ({ id, role, moment, goal });
const ROLES = ['show', 'easy', 'think', 'small', 'think', 'easy', 'think', 'easy', 'peak', 'feast'];
/** A part with these kinds at its thinking places. */
const part = (/** @type {number} */ n, /** @type {string[]} */ kinds, goals = 0) => ROLES.map((role, i) => {
  const at = [2, 4, 6, 8].indexOf(i);
  return seen((n - 1) * 10 + i + 1, role, at < 0 ? 'chain' : kinds[at], i < goals ? 'mixed' : 'together');
});

test('rule 10: the goals come often enough', () => {
  const faults = journeyFaults(part(6, ['side', 'park', 'reopen', 'park'], 1));
  assert.ok(faults.some((fault) => fault.rule === 'goals' && /part 6 needs 2/.test(fault.text)));
  assert.ok(faults.some((fault) => fault.rule === 'goals' && /more than 7/.test(fault.text)));
  assert.deepEqual(journeyFaults(part(6, ['side', 'park', 'reopen', 'park'], 3)), []);
});

test('rule 11: a part asks for three kinds of thinking, and never one twice in a row', () => {
  const two = journeyFaults(part(3, ['side', 'park', 'side', 'park']));
  assert.ok(two.some((fault) => fault.rule === 'moment' && /2 kind/.test(fault.text)));
  const twice = journeyFaults(part(3, ['side', 'side', 'park', 'chain']));
  assert.deepEqual(twice.map((fault) => fault.id), [25]);
  // part 1 keeps the approved levels
  assert.deepEqual(journeyFaults(part(1, ['park', 'park', 'park', 'park'])), []);
  assert.ok(rules(/** @type {any} */ (GOOD)).size === 0);
});
