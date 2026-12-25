import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSaves } from '../../src/app/merge-saves.js';

const today = (day, patch = {}) => ({ day, seconds: 0, bonus: 0, levels: 0, sinceBreak: 0, ...patch });
const save = (patch = {}) => ({ solved: [], feats: [], help: {}, hills: [], muted: true, playToday: today('2026-12-22'), ...patch });

test('nothing changed here: the other tab’s save comes over whole', () => {
  const base = save({ solved: [1, 2], help: { together: 1 } });
  const theirs = save({ solved: [], muted: false });
  assert.deepEqual(mergeSaves(base, base, theirs), theirs);
});

test('a later day wins over an earlier one', () => {
  const base = save({ playToday: today('2026-12-21', { seconds: 500 }) });
  const later = today('2026-12-22', { seconds: 9 });
  const older = today('2026-12-21', { seconds: 700 });
  assert.deepEqual(mergeSaves(base, save({ playToday: later }), save({ playToday: older })).playToday, later);
  assert.deepEqual(mergeSaves(base, save({ playToday: older }), save({ playToday: later })).playToday, later);
});

test('a break reminder given here starts the count again', () => {
  const at = (sinceBreak, levels) => save({ playToday: today('2026-12-22', { sinceBreak, levels }) });
  assert.equal(mergeSaves(at(4, 4), at(0, 5), at(4, 6)).playToday.sinceBreak, 0);
  assert.equal(mergeSaves(at(4, 4), at(0, 5), at(4, 6)).playToday.levels, 7);
});

test('clever moments of both tabs stay, what this one added on top', () => {
  const base = save({ feats: ['shortest'] });
  const ours = save({ feats: ['shortest', 'chain', 'own'] });
  const theirs = save({ feats: ['shortest', 'own', 'crowd'] });
  assert.deepEqual(mergeSaves(base, ours, theirs).feats, ['shortest', 'own', 'crowd', 'chain']);
  assert.deepEqual(mergeSaves(base, base, save({ feats: [] })).feats, [], 'starting again there is not undone');
});

test('each idea keeps the number that was counted last: here what changed here, there the rest', () => {
  const base = save({ help: { together: 1, order: 2 } });
  const ours = save({ help: { together: 2, order: 2, glow: 1 } });
  const theirs = save({ help: { together: 1, order: 1, sleeper: 3 } });
  assert.deepEqual(mergeSaves(base, ours, theirs).help, { together: 2, order: 1, sleeper: 3, glow: 1 });
  assert.deepEqual(mergeSaves(base, base, save({ help: {} })).help, {}, 'starting again there is not undone');
});

test('own hills are merged place by place: the one that changed, and of two the later one', () => {
  const hill = (changed) => ({ rows: ['.rr.', '.mm.'], place: 'meadow', shakes: 0, changed });
  const none = [null, null, null, null, null, null];
  const at = (...hills) => save({ hills: [...hills, ...none].slice(0, 6) });
  const base = at(hill(1), hill(2), hill(3), null);
  // here: the first changed, the second emptied; there: the third emptied, a fourth made
  const ours = at(hill(10), null, hill(3), null);
  const theirs = at(hill(1), hill(2), null, hill(11));
  assert.deepEqual(mergeSaves(base, ours, theirs).hills, at(hill(10), null, null, hill(11)).hills);
  // both changed the same place
  assert.deepEqual(mergeSaves(base, at(hill(20)), at(hill(21))).hills[0], hill(21));
  assert.deepEqual(mergeSaves(base, at(hill(22)), at(hill(21))).hills[0], hill(22));
  // a hill that was worked on wins over an emptied place
  assert.deepEqual(mergeSaves(base, at(null), at(hill(30))).hills[0], hill(30));
  assert.deepEqual(mergeSaves(base, at(hill(30)), at(null)).hills[0], hill(30));
});

test('the half-played level: what this tab left, if it changed it, else the other tab’s', () => {
  const mine = { level: 3 };
  const other = { level: 7 };
  const base = save({ halfway: null });
  assert.equal(mergeSaves(base, base, save({ halfway: other })).halfway, other);
  assert.equal(mergeSaves(base, save({ halfway: mine }), save({ halfway: other })).halfway, mine);
  // Solved here after it was stored: it does not come back from the other tab.
  assert.equal(mergeSaves(save({ halfway: mine }), base, save({ halfway: mine })).halfway, null);
});
