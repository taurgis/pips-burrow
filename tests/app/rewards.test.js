/**
 * Rewards only for a real achievement (docs/plan.md, R1; docs/design.md
 * section 8): an ordinary level gives nothing, and each
 * clever moment counts the first time only. That a replayed level brings no
 * moment at all is in tests/core/feats.test.js.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/app/state.js';
import { createVisit, FEATS } from '../../src/core/feats.js';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { loadStore } from '../../src/platform/store.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const openTab = () => createState({
  audio: { setVolumes() {}, setMuted() {} },
  board: { setCalm() {}, setExtraClear() {}, setQuality() {} },
}, { onApplied() {}, onCrash() {}, onTakenOver() {} });

/** Solve a level by its own plan, as the game would see it. */
function play(level, replay) {
  const session = createSession(level);
  const visit = createVisit(level, { replay });
  for (const push of level.plan) visit.turned(session.play(push));
  return visit.moments();
}

test('an easy level of the game gives nothing', () => {
  installBrowser();
  const state = openTab();
  for (const level of LEVELS.filter((one) => one.dots === 1 && one.id % 10 !== 0)) {
    assert.deepEqual(state.solved(level.id, play(level, false)), { isNew: true, earned: null }, `level ${level.id}`);
  }
  assert.deepEqual([loadStore().feats, loadStore().newest], [[], null]);
});

test('each clever moment is given once, and only once', () => {
  installBrowser();
  const state = openTab();
  for (const [i, feat] of FEATS.entries()) {
    assert.deepEqual(state.solved(i + 1, [feat]).earned, { feat }, feat);
    assert.equal(state.solved(i + 1, [feat]).earned, null, `${feat} again`);
  }
  assert.deepEqual(loadStore().feats, FEATS);
});

test('a level that was solved before brings no moment, whatever is done in it', () => {
  for (const level of LEVELS) assert.deepEqual(play(level, true), [], `level ${level.id}`);
  assert.ok(play({ ...LEVELS[1], dots: 2 }, false).length, 'the same play does count the first time, in a thinking level');
});

test('two tabs that each earn a treasure keep both', () => {
  installBrowser();
  const here = openTab();
  const there = openTab();
  here.solved(8, ['double']);
  there.solved(9, ['shortest']);
  here.change({ muted: false });
  assert.deepEqual([...loadStore().feats].sort(), ['double', 'shortest']);
  assert.deepEqual([...loadStore().solved].sort((a, b) => a - b), [8, 9]);
});
