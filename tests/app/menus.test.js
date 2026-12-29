/** The screens around a level, with screens that only note what they are asked. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMenus } from '../../src/app/menus.js';
import { today } from '../../src/shared/play-time.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function setUp(save = {}, extra = {}, deps = {}) {
  installBrowser();
  const seen = { played: [], tired: 0, opened: [], forgot: 0, home: [], sounds: [], crash: null };
  let home = null;
  let settings = null;
  const hills = [];
  let data = { solved: [], feats: [], newest: null, muted: true, soundChosen: false, parental: {}, crashReports: false, ...save };
  const state = {
    get save() { return data; },
    change: (patch) => { data = { ...data, ...patch }; },
    keep: (patch) => { data = { ...data, ...patch }; },
    store() {},
    replace: (next) => { data = next; },
  };
  const menus = createMenus({
    root: null,
    back: { push: () => () => {} },
    reader: { speak() {}, canSpeak: () => false, hasVoice: () => false, onVoices() {} },
    install: {},
    levels: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, place: 'meadow', dots: 1 })),
    state: () => state,
    onPlay: (id) => seen.played.push(id),
    playing: () => false,
    onUpdate() {},
    onSettled() {},
    onForget: () => { seen.forgot += 1; },
    sfx: (name) => seen.sounds.push(name),
    createStage: () => null,
    ...deps,
    screens: {
      createHome: (_root, callbacks) => {
        home = callbacks;
        const picture = (_parent, setup) => {
          setup({ showHill: (hill) => hills.push(hill) });
          return () => {};
        };
        return { open: (name) => seen.home.push(name), close() {}, refresh() {}, picture, ...extra };
      },
      createSettings: (_root, callbacks) => {
        settings = callbacks;
        return { open: (name) => seen.opened.push(name), close() {} };
      },
      createPrompts: () => ({
        askGrownUp: (onPass) => onPass(),
        tired: () => { seen.tired += 1; },
        added() {},
        crash: (answers) => { seen.crash = answers; },
      }),
    },
  });
  return { menus, seen, state, hills, home: () => home, settings: () => settings };
}

test('Play without an answer about sound is a no, and it is asked once', () => {
  const { home, state, seen } = setUp();
  home().onPlay(1);
  assert.deepEqual([state.save.muted, state.save.soundChosen], [true, true]);
  assert.deepEqual(seen.played, [1]);
});

test('a used-up day gives the card about resting instead of the level', () => {
  const playToday = { ...today({}, new Date()), seconds: 20 * 60 };
  const { home, seen } = setUp({ parental: { limitMin: 15 }, playToday, soundChosen: true });
  home().onPlay(1);
  assert.equal(seen.tired, 1);
  assert.deepEqual(seen.played, []);
});

test('starting again in the settings forgets the levels that were half way', () => {
  const { settings, seen } = setUp();
  settings().onReset();
  assert.equal(seen.forgot, 1);
});

test('the map lies over the start screen', () => {
  const { menus, seen } = setUp();
  menus.showHome('map');
  assert.deepEqual(seen.home, ['start', 'map']);
});

test('after a crash a grown-up is asked once, and a no is kept', () => {
  const { menus, seen, state } = setUp();
  menus.crashed();
  seen.crash.onNo();
  assert.equal(state.save.crashPromptDismissed, true);
  seen.crash = null;
  menus.showHome();
  assert.equal(seen.crash, null);
});

test('the card of a part shows its guest; at the end of the journey it shows the whole hill', () => {
  const { menus, hills } = setUp({ solved: Array.from({ length: 20 }, (_, i) => i + 1), feats: ['shortest'] });
  menus.showPart(null, 2);
  menus.showPart(null, 2, true);
  assert.deepEqual(hills[0], { guests: ['kingfisher'], treasures: [], arriving: 'kingfisher' });
  assert.deepEqual(hills[1], { guests: ['bumblebee', 'kingfisher'], treasures: ['shortest'] });
});

/** A level that takes a while to make ready, and the means to finish it. */
function slow() {
  const waiting = [];
  const prepare = () => new Promise((done) => waiting.push(done));
  const finish = async () => {
    waiting.splice(0).forEach((done) => done());
    await new Promise((done) => setImmediate(done));
  };
  return { prepare, finish, waiting };
}

test('a level that is not ready opens once it is, and a second tap on the way changes nothing', async () => {
  const { prepare, finish, waiting } = slow();
  let closed = 0;
  const { home, seen } = setUp({ soundChosen: true }, { close: () => { closed += 1; } }, { prepare });
  home().onPlay(1);
  home().onPlay(2);
  // The start screen or the map stays until the level is there.
  assert.deepEqual([waiting.length, closed, seen.played], [1, 0, []]);
  await finish();
  assert.deepEqual([closed, seen.played], [1, [1]]);
});

test('a level on its way is let go when the map, the settings or the back button come in between', async () => {
  const { prepare, finish } = slow();
  let onBack = null;
  const back = { push: (_name, then) => { onBack = then; return () => {}; } };
  const { home, seen } = setUp({ soundChosen: true }, {}, { prepare, back });
  home().onPlay(1);
  home().onSettings();
  await finish();
  assert.deepEqual(seen.played, []);
  home().onLayer('map', () => {});
  home().onPlay(2);
  onBack();
  await finish();
  assert.deepEqual(seen.played, []);
  home().onPlay(3);
  await finish();
  assert.deepEqual(seen.played, [3]);
});

test('the figures of the start screen wait while a level is made ready', async () => {
  const { prepare, finish } = slow();
  const made = [];
  const createStage = () => ({ update: (dt) => made.push(dt) });
  const { home } = setUp({ soundChosen: true }, {}, { prepare, createStage });
  const view = home().createStage(null);
  view.update(1);
  home().onPlay(1);
  view.update(2);
  await finish();
  view.update(3);
  assert.deepEqual(made, [1, 3]);
});
