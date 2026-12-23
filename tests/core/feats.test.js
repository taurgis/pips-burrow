import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../../docs/reference/rules/levels.mjs';
import { createVisit, earn, FEATS } from '../../src/core/feats.js';
import { createSession } from '../../src/core/session.js';

/** Plays pushes and tells the visit, as the game does. */
function visit(level, pushes, options = {}) {
  const session = createSession(level);
  const seen = createVisit(level, options);
  for (const push of options.looks ?? []) seen.looked(push);
  if (options.helped) seen.helped(options.helped);
  for (const push of pushes) {
    if (push === 'back') { session.undo(); seen.back(); continue; }
    if (push === 'again') { session.again(); seen.again(); continue; }
    const turn = session.play(push);
    assert.ok(turn, `level ${level.id}`);
    seen.turned(turn);
  }
  assert.equal(session.solved, !options.open);
  return seen.moments();
}

const [peak, think, easy] = [LEVELS[8], LEVELS[6], LEVELS[1]];
const to = (way, side) => ({ way, side });
/** A push and the one that takes it back. */
const idle = [to(0, 0), to(0, 1)];

test('the shortest way of a level with three dots', () => {
  assert.deepEqual(visit(peak, peak.plan), ['shortest', 'straight']);
  assert.ok(!visit(peak, [...idle, ...peak.plan]).includes('shortest'));
});

test('a way of one’s own, and solving after a long search', () => {
  const own = visit(think, [to(0, 0), to(0, 1), ...think.plan]);
  assert.ok(own.includes('own'));
  assert.ok(!own.includes('onward'));
  const long = visit(think, [...idle, ...idle, ...idle, ...idle, ...think.plan]);
  assert.ok(long.includes('onward'));
});

test('a home that was right is opened by a push, not by a step back', () => {
  // the upper tunnel is right from the start
  const level = { id: 900, place: 'meadow', rows: ['rrr', 'mmp'], out: 'm', plan: [to(1, 0)], role: 'think', dots: 2 };
  assert.ok(visit(level, [to(0, 0), to(0, 1), to(1, 0)]).includes('reopen'));
  assert.ok(!visit(level, [to(0, 0), 'back', to(1, 0)]).includes('reopen'));
  assert.ok(!visit(level, [to(1, 0)]).includes('reopen'));
});

test('two homes right with one push', () => {
  // down the shaft: the mole stays above, the rabbit moves below, and Pip comes out
  const level = { id: 901, place: 'meadow', rows: ['mr', 'rp'], out: 'm', shafts: [1], plan: [to(2, 0)], role: 'think', dots: 2 };
  assert.ok(visit(level, level.plan).includes('double'));
  assert.ok(!visit(think, think.plan).includes('double'));
});

test('looking at two ways in before the first push', () => {
  assert.ok(visit(think, think.plan, { looks: [to(0, 0), to(1, 0)] }).includes('look'));
  assert.ok(!visit(think, think.plan, { looks: [to(0, 0), to(0, 0)] }).includes('look'));
});

test('a crowd', () => {
  const level = { id: 902, place: 'meadow', rows: ['rrrm', 'hmmm', 'thhh', 'mttt'], out: 'r', plan: [to(0, 1)], role: 'think', dots: 2 };
  const seen = createVisit(level);
  seen.turned({ won: true, opened: [], closed: [], state: { spots: [], out: [] } });
  assert.ok(seen.moments().includes('crowd'));
});

test('without a step back or Again', () => {
  assert.ok(visit(think, think.plan).includes('straight'));
  assert.ok(!visit(think, [to(0, 0), 'back', ...think.plan]).includes('straight'));
  assert.ok(!visit(think, [to(0, 0), 'again', ...think.plan]).includes('straight'));
});

test('help, an easy level, a replay and a level that is not solved give nothing', () => {
  assert.deepEqual(visit(think, think.plan, { helped: 1 }), []);
  assert.deepEqual(visit(easy, easy.plan, { looks: [to(0, 0), to(1, 0)] }), []);
  assert.deepEqual(visit(peak, peak.plan, { replay: true }), []);
  assert.deepEqual(visit(peak, peak.plan.slice(0, 2), { open: true }), []);
});

test('one thing after a level: the part first, else the rarest moment that is new', () => {
  assert.equal(FEATS.length, 8);
  assert.deepEqual(earn({ part: 2, moments: ['own'], feats: [] }), { part: 2 });
  assert.deepEqual(earn({ part: null, moments: ['own', 'straight'], feats: [] }), { feat: 'own' });
  assert.deepEqual(earn({ part: null, moments: ['own', 'straight'], feats: ['own'] }), { feat: 'straight' });
  assert.equal(earn({ part: null, moments: ['straight'], feats: ['straight'] }), null);
});
