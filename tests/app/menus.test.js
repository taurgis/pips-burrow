/** The screens around a level, with screens that only note what they are asked. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMenus } from '../../src/app/menus.js';
import { today } from '../../src/shared/play-time.js';
import { installBrowser } from './fake-browser.js';

function setUp(save = {}, extra = {}) {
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

test('while there is no hill, the card of a finished part shows the newcomer beside Pip', () => {
  const shown = [];
  const gone = () => {};
  const { menus, hills } = setUp({}, { beside: (_parent, ...what) => (shown.push(what), gone) });
  assert.equal(menus.showPart(/** @type {any} */ ({}), 1), gone);
  assert.deepEqual(shown, [['meadow', ['bumblebee'], undefined]]);
  assert.deepEqual(hills, []);
});
