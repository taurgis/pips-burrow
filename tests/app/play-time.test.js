/** Play time in this game's save. How it is counted is pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelLimits } from 'pips-engine/platform/play-limits.js';
import { createPlayTime } from 'pips-engine/app/play-time.js';
import { createState } from '../../src/app/state.js';
import { loadStore, saveStore } from '../../src/platform/store.js';
import { EXTRA_MINUTES, limitReached } from '../../src/shared/play-time.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const parts = {
  audio: { setVolumes() {}, setMuted() {} },
  board: { setCalm() {}, setExtraClear() {}, setQuality() {} },
};

function setUp(parental = { limitMin: 0, breakEvery: 0 }) {
  const browser = installBrowser();
  saveStore({ ...loadStore(), parental });
  const before = browser.storage.writes.length;
  const state = createState(parts, { onApplied() {}, onCrash() {} });
  const playTime = createPlayTime(() => state);
  const stored = () => browser.storage.writes.slice(before).filter((key) => key === 'pip-burrow.v1').length;
  return { browser, state, playTime, stored };
}

test('a finished level is counted and stored, and says when it is time to rest', () => {
  const { playTime, stored } = setUp({ limitMin: 0, breakEvery: 3 });
  assert.equal(playTime.done(), null);
  assert.equal(playTime.done(), null);
  assert.equal(playTime.done(), 'break');
  assert.equal(playTime.done(), null);
  assert.equal(stored(), 4);
  assert.deepEqual([loadStore().playToday.levels, loadStore().playToday.sinceBreak], [4, 1]);
});

test('play time survives a choice made in between', () => {
  const { state, playTime } = setUp();
  playTime.add(4);
  state.change({ calm: true });
  assert.equal(loadStore().playToday.seconds, 4);
});

test('more time from a grown-up is what the card promises, also after a long level', () => {
  const { state, playTime } = setUp({ limitMin: 15, breakEvery: 0 });
  for (let second = 0; second < 40 * 60; second++) playTime.add(1);
  // As `app/menus.js` gives it, after the sum.
  state.keep({ playToday: levelLimits.more(state.save) });
  state.store();
  assert.equal(limitReached(loadStore()), false, 'stored at once');
  let passed = 0;
  for (let second = 0; second < EXTRA_MINUTES * 60 - 1; second++) if (playTime.add(1)) passed += 1;
  assert.equal(passed, 0, 'the whole quarter of an hour can be played');
  assert.equal(playTime.add(1), true);
});
