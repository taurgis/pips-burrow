/** `createAudio()`: nothing before the first tap, quiet when muted or hidden. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../../src/audio/index.js';
import { createReader } from '../../src/audio/read-aloud.js';
import { speechBus } from '../../src/audio/speech-bus.js';
import { fakeWindow } from './fake-audio.js';

function setup(options) {
  const win = fakeWindow(options);
  const doc = { hidden: false };
  const audio = createAudio({ window: win, document: doc, seed: 1 });
  const sounding = () => win.contexts[0]?.state === 'running' && win.intervals.size === 1;
  const sources = () => win.contexts[0]?.nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise').length ?? 0;
  return { win, doc, audio, sounding, sources };
}

test('no audio is created before the first tap', () => {
  const { win, audio } = setup();
  audio.setVolumes({ master: 1, music: 0.6, sfx: 0.8 });
  audio.setMuted(false);
  audio.scene('feast');
  audio.sfx('solved');
  audio.pipSay('Hallo daar!');
  audio.suspend();
  audio.resume();
  assert.equal(win.contexts.length, 0);
  assert.equal(win.intervals.size, 0);
  audio.unlock();
  assert.equal(win.contexts.length, 1);
});

test('the first tap starts the music once, with the theme of the scene', () => {
  const { win, audio, sounding, sources } = setup();
  audio.scene('evening');
  audio.unlock();
  audio.unlock();
  assert.equal(win.contexts.length, 1);
  assert.ok(sounding());
  assert.ok(sources() > 0, 'the first notes are scheduled');
});

test('muted: a tap creates nothing; turning sound on later does', () => {
  const { win, audio, sounding } = setup();
  audio.setMuted(true);
  audio.unlock();
  audio.sfx('button');
  assert.equal(win.contexts.length, 0);
  audio.setMuted(false);
  assert.ok(sounding());
});

test('muting stops the music and puts the context to sleep', () => {
  const { win, audio, sounding, sources } = setup();
  audio.unlock();
  audio.setMuted(true);
  assert.equal(win.intervals.size, 0);
  const before = sources();
  audio.sfx('solved');
  audio.pipSay('Hoera!', 'cheer');
  assert.equal(sources(), before);
  for (const fn of win.timeouts) fn();
  assert.equal(win.contexts[0].state, 'suspended');
  audio.setMuted(false);
  assert.ok(sounding());
});

test('suspended or hidden: quiet, and back afterwards', () => {
  const { win, doc, audio, sounding, sources } = setup();
  audio.unlock();
  audio.suspend();
  assert.equal(win.contexts[0].state, 'suspended');
  assert.equal(win.intervals.size, 0);
  const before = sources();
  audio.sfx('shove');
  assert.equal(sources(), before);
  audio.resume();
  assert.ok(sounding());
  doc.hidden = true;
  const hidden = sources();
  audio.sfx('in');
  assert.equal(sources(), hidden);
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

test('Pip chirps, but not while the device voice reads; the music steps back then', () => {
  const { win, audio, sources } = setup();
  audio.unlock();
  const music = () => win.contexts[0].nodes.filter((n) => n.kind === 'gain').flatMap((n) => n.gain.events);
  const changes = music().length;
  speechBus.set(true);
  assert.ok(music().length > changes, 'gains move when speech starts');
  const before = sources();
  audio.pipSay('Elke familie wil een eigen tunnel.');
  assert.equal(sources(), before);
  speechBus.set(false);
  audio.pipSay('Elke familie wil een eigen tunnel.');
  win.runTimeouts();
  assert.ok(sources() > before);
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

test('an effect can be answered by Pip, who waits until it is done', () => {
  const { win, audio } = setup();
  audio.setVolumes({ music: 0 });
  audio.unlock();
  const ctx = win.contexts[0];
  const sources = () => ctx.nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise');
  audio.sfx('button');
  const effect = sources().length;
  ctx.currentTime = 2;
  audio.sfx('button', { then: { text: 'Geluid aan', mood: 'cheer' } });
  const chirps = sources().slice(2 * effect);
  assert.ok(chirps.length > 0, 'Pip is heard');
  assert.ok(chirps.every((node) => node.startTime > 2.4), `after the effect: ${chirps[0].startTime}`);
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
