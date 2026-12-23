import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSaves } from '../../src/app/merge-saves.js';

const today = (day, patch = {}) => ({ day, seconds: 0, bonus: 0, levels: 0, sinceBreak: 0, ...patch });
const save = (patch = {}) => ({ solved: [], feats: [], help: {}, muted: true, playToday: today('2026-12-22'), ...patch });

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
