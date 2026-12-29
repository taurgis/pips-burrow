/** `createAudio()`: nothing before the first tap, quiet when muted or hidden. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../../src/audio/index.js';
import { createReader } from 'pips-engine/audio/read-aloud.js';
import { fakeWindow } from 'pips-engine/testing/fake-audio.js';

function setup(options) {
  const win = fakeWindow(options);
  const doc = { hidden: false };
  const audio = createAudio({ window: win, document: doc, seed: 1 });
  const sounding = () => win.contexts[0]?.state === 'running' && win.intervals.size === 1;
  const sources = () => win.contexts[0]?.nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise').length ?? 0;
  return { win, doc, audio, sounding, sources };
}

test('the first tap starts the music once, with the theme of the scene', () => {
  const { win, audio, sounding, sources } = setup();
  audio.scene('evening');
  audio.unlock();
  audio.unlock();
  assert.equal(win.contexts.length, 1);
  assert.ok(sounding());
  assert.ok(sources() > 0, 'the first notes are scheduled');
});

test('effects play; the same one twice at once plays once, two homes and two animals both', () => {
  const { audio, sources } = setup();
  audio.unlock();
  const added = (name, detail) => {
    const before = sources();
    audio.sfx(name, detail);
    return sources() - before;
  };
  assert.ok(added('shove') > 0);
  assert.equal(added('shove'), 0);
  assert.ok(added('home', { count: 1 }) > 0);
  assert.ok(added('home', { count: 2 }) > 0);
  assert.equal(added('home', { count: 2 }), 0);
  assert.ok(added('pop', { animal: 'mole' }) > 0);
  assert.ok(added('pop', { animal: 'pip' }) > 0);
  assert.equal(added('pop', { animal: 'pip' }), 0);
  assert.equal(added('nope'), 0);
  assert.equal(added('toString'), 0);
});

test('a finger on iOS: the context wakes on the end of a tap', () => {
  const { win, audio } = setup({ state: 'suspended' });
  audio.unlock(); // from pointerdown, which iOS does not accept
  const ctx = win.contexts[0];
  assert.equal(ctx.state, 'suspended');
  ctx.allowResume = true;
  win.fire('pointerup');
  assert.equal(ctx.state, 'running');
});

test('hiding the game stops a line that is being read', () => {
  const spoken = [];
  const synth = { getVoices: () => [{ name: 'Xander', lang: 'nl-NL', localService: true }], speak: (u) => spoken.push(u), cancel: () => spoken.push('cancel') };
  const reader = createReader({ getLocale: () => 'nl', isEnabled: () => true }, {
    synth, Utterance: class { constructor(text) { this.text = text; } }, setTimer: () => 1, clearTimer() {},
  });
  const { audio } = setup();
  audio.unlock();
  reader.speak('Links of rechts? Dat maakt uit.');
  spoken.length = 0;
  audio.suspend();
  assert.deepEqual(spoken, ['cancel']);
});

test('muting stops a line that is being read', () => {
  let cancelled = 0;
  const synth = { getVoices: () => [{ name: 'Xander', lang: 'nl-NL', localService: true }], speak() {}, cancel: () => { cancelled += 1; } };
  const reader = createReader({ getLocale: () => 'nl', isEnabled: () => true }, {
    synth, Utterance: class { constructor(text) { this.text = text; } }, setTimer: () => 1, clearTimer() {},
  });
  const { audio } = setup();
  audio.unlock();
  reader.speak('Links of rechts? Dat maakt uit.');
  cancelled = 0;
  audio.setMuted(true);
  assert.ok(cancelled > 0);
});

test('a finger that slides to and fro does not rattle the creak', () => {
  const { win, audio, sources } = setup();
  audio.setVolumes({ music: 0 });
  audio.unlock();
  const added = () => {
    const before = sources();
    audio.sfx('lean');
    return sources() - before;
  };
  assert.ok(added() > 0, 'the first creak');
  win.contexts[0].currentTime = 0.2;
  assert.equal(added(), 0);
  win.contexts[0].currentTime = 0.4;
  assert.ok(added() > 0, 'a new hold creaks again');
});
