import test from 'node:test';
import assert from 'node:assert/strict';
import { exportSave, importSave, loadStore, resetProgress, saveStore, storageWorks } from '../../src/platform/store.js';

const KEY = 'pip-burrow.v1';
const BACKUP = 'pip-burrow.v1.backup';
/** What the other Pip games keep on the same origin. */
const OTHERS = {
  'pip-pocket-forts.v2': '{"version":2,"checksum":"x","data":{"beaten":[1,2]}}',
  'pip-pocket-forts.v2.backup': '{"beaten":[1]}',
  'towertactics.v1': '{"beaten":[3]}',
  'pip-wind-ups.v1': '{"version":1,"checksum":"580002d2","data":{"solved":[1,2,3,9]}}',
  'pip-wind-ups.v1.backup': '{"version":1,"checksum":"580002d2","data":{"solved":[1,2,3]}}',
  'pip-fireflies.v1': '{"game":"pips-fireflies","version":1,"checksum":"x","data":{"solved":[1,2]}}',
  'pip-fireflies.v1.backup': '{"game":"pips-fireflies","version":1,"checksum":"x","data":{"solved":[1]}}',
  'pip-starfish.v1': '{"game":"pips-starfish","version":1,"checksum":"x","data":{"solved":[1,2]}}',
  'pip-starfish.v1.backup': '{"game":"pips-starfish","version":1,"checksum":"x","data":{"solved":[1]}}',
  'pip-penguins.v1': '{"game":"pips-penguins","version":1,"checksum":"x","data":{"solved":[1,2]}}',
  'pip-penguins.v1.backup': '{"game":"pips-penguins","version":1,"checksum":"x","data":{"solved":[1]}}',
};

/** FNV-1a, the check that seals a copy of every Pip game. */
function fnv(text) {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** As Pip's Wind-Ups writes its copies: `{ version, checksum, data }`, no name of a game. */
const windUpsCopy = (data) => JSON.stringify({ version: 1, checksum: fnv(JSON.stringify(data)), data });

/** As Fireflies and Starfish write their copies: with the name, which is part of the check. */
const namedCopy = (game, data) => JSON.stringify({
  game, version: 1, checksum: fnv(`${game}:${JSON.stringify(data)}`), data,
});

/** An in-memory localStorage that records which keys are touched. */
function installStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  const storage = {
    map,
    touched: new Set(),
    failWrites: false,
    blocked: false,
    getItem(key) {
      if (storage.blocked) throw new Error('SecurityError');
      storage.touched.add(key);
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (storage.blocked || storage.failWrites) throw new Error('QuotaExceededError');
      storage.touched.add(key);
      map.set(key, String(value));
    },
    removeItem() {
      throw new Error('the store never removes a key');
    },
    clear() {
      throw new Error('the store never clears storage');
    },
  };
  globalThis.window = { localStorage: storage };
  return storage;
}

const withSolved = (solved) => ({ ...loadStore(), solved });

test('a missing save gives the defaults and writes nothing', () => {
  const storage = installStorage();
  assert.deepEqual(loadStore(), {
    solved: [],
    feats: [],
    newest: null,
    help: {},
    halfway: null,
    muted: true,
    soundChosen: false,
    mix: { master: 1, music: 1, sfx: 0.8 },
    locale: 'en',
    localeChosen: false,
    quality: 'auto',
    calm: false,
    extraClear: false,
    readAloud: true,
    leftHanded: false,
    parental: { limitMin: 0, breakEvery: 0 },
    playToday: { day: '', seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 },
    crashReports: false,
    crashPromptDismissed: false,
    hills: [null, null, null, null, null, null],
  });
  assert.equal(storage.map.size, 0);
});

test('every field survives saving and loading', () => {
  installStorage();
  const save = {
    halfway: { level: 6, moves: [0, -1, 5], at: 'rmmrp', who: 0, seen: { turns: 3, returned: true, step: 2, looks: ['0:1'] } },
    solved: [1, 2, 5],
    feats: ['shortest', 'own'],
    newest: { feat: 'own' },
    help: { together: 2, order: 0, glow: 9 },
    muted: false,
    soundChosen: true,
    mix: { master: 0.5, music: 0, sfx: 1 },
    locale: 'ar',
    localeChosen: true,
    quality: 'saver',
    calm: true,
    extraClear: true,
    readAloud: false,
    leftHanded: true,
    parental: { limitMin: 30, breakEvery: 5 },
    playToday: { day: '2026-12-21', seconds: 90, bonus: 15, levels: 4, sinceBreak: 2 },
    crashReports: true,
    crashPromptDismissed: true,
    hills: [null, { rows: ['.rr.', '.mm.'], place: 'stream', shakes: 2, changed: 7, mix: 'mrrmp' }, null, null, null, null],
  };
  assert.equal(saveStore(save), true);
  assert.deepEqual(loadStore(), save);
});

test('a half-written save loads the backup, and saving again keeps that backup', () => {
  const storage = installStorage();
  saveStore(withSolved([1]));
  saveStore(withSolved([1, 2]));
  const backup = storage.map.get(BACKUP);
  storage.map.set(KEY, storage.map.get(KEY).slice(0, 40));

  assert.deepEqual(loadStore().solved, [1]);
  assert.equal(storage.map.get(BACKUP), backup, 'loading writes nothing');
  saveStore(withSolved([1, 3]));
  assert.equal(storage.map.get(BACKUP), backup, 'the damaged save did not replace the backup');
  assert.deepEqual(loadStore().solved, [1, 3]);
});

test('a changed or foreign envelope is not trusted', () => {
  const storage = installStorage();
  saveStore(withSolved([1]));
  const envelope = JSON.parse(storage.map.get(KEY));
  for (const damaged of [
    { ...envelope, data: { ...envelope.data, solved: [1, 2, 3] } },
    { ...envelope, version: 2 },
    { ...envelope, game: 'pips-wind-ups' },
    { ...envelope, data: null },
  ]) {
    storage.map.set(KEY, JSON.stringify(damaged));
    assert.deepEqual(loadStore().solved, []);
  }
});

test('a missing save with a backup loads the backup', () => {
  const storage = installStorage();
  saveStore(withSolved([4]));
  saveStore(withSolved([4, 5]));
  storage.map.delete(KEY);
  assert.deepEqual(loadStore().solved, [4]);
});

test('asking whether storage works never hides a backup behind an empty save', () => {
  const storage = installStorage();
  saveStore(withSolved([4]));
  saveStore(withSolved([4, 5]));
  storage.map.delete(KEY);
  assert.equal(storageWorks(), true);
  assert.deepEqual(loadStore().solved, [4]);
  saveStore({ ...loadStore(), calm: true });
  assert.deepEqual(loadStore().solved, [4]);
  assert.deepEqual(JSON.parse(storage.map.get(BACKUP)).data.solved, [4], 'the next write keeps the progress');
});

test('junk in both places gives the defaults and never throws', () => {
  for (const junk of ['}{', 'null', '42', '"text"', '[1,2]', '{}', '']) {
    installStorage({ [KEY]: junk, [BACKUP]: junk });
    assert.deepEqual(loadStore().solved, [], junk);
  }
});

/** A save with a sound seal around whatever it holds, as a damaged game could write it. */
function stored(data) {
  installStorage();
  saveStore(withSolved([1]));
  const { game, version } = JSON.parse(window.localStorage.getItem(KEY));
  let hash = 0x811c9dc5;
  for (const char of `${game}:${JSON.stringify(data)}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  const checksum = (hash >>> 0).toString(16).padStart(8, '0');
  installStorage({ [KEY]: JSON.stringify({ game, version, checksum, data }) });
  return loadStore();
}

test('a bad field falls back on its own and the progress stays', () => {
  const save = stored({
    solved: [3, 1, 1, 2.5, -1, 0, '4', null, 1000],
    muted: false,
    mix: { master: 9, music: -1, sfx: 'loud' },
    locale: 'xx',
    localeChosen: true,
    quality: 'ultra',
    calm: 'yes',
    parental: { limitMin: 7, breakEvery: 3 },
    playToday: { day: 'today', seconds: -5, bonus: 1e9, levels: 2.7 },
    crashReports: 'true',
  });
  assert.deepEqual(save.solved, [1, 3]);
  assert.equal(save.muted, true, 'sound only plays when someone switched it on');
  assert.deepEqual(save.mix, { master: 1, music: 0, sfx: 0.8 });
  assert.equal(save.localeChosen, false);
  assert.equal(save.quality, 'auto');
  assert.equal(save.calm, false);
  assert.deepEqual(save.parental, { limitMin: 0, breakEvery: 3 });
  assert.deepEqual(save.playToday, { day: '', seconds: 0, bonus: 1440, levels: 2, sinceBreak: 0 });
  assert.equal(save.crashReports, false);
});

test('only known clever moments are kept, each once, in the order they came', () => {
  for (const [feats, kept] of [
    [['own', 'nothing', 'shortest', 'own', 7, null, '__proto__'], ['own', 'shortest']],
    ['shortest', []],
    [{ first: true }, []],
    [undefined, []],
  ]) {
    const save = stored({ solved: [3], feats });
    assert.deepEqual(save.feats, kept, JSON.stringify(feats));
    assert.deepEqual(save.solved, [3], 'the progress stays');
  }
});

test('the last thing earned is a part of ten or a clever moment, or nothing', () => {
  for (const [newest, expected] of [
    [{ part: 3 }, { part: 3 }], [{ feat: 'double' }, { feat: 'double' }], [{ part: 0 }, null], [{ part: 1.5 }, null],
    [{ part: 9999 }, null], [{ set: 1 }, null], [{ feat: '__proto__' }, null], [{}, null], ['double', null], [[], null],
  ]) {
    assert.deepEqual(stored({ newest }).newest, expected, JSON.stringify(newest));
  }
});

test('how well an idea went is a number from 0 to 9, by the name of the idea', () => {
  const help = JSON.parse('{"together":2,"later-idea":1,"order":99,"glow":-1,"on":1.7,"draw":"2","__proto__":3,"Bad Name":4}');
  assert.deepEqual(stored({ help }).help, { together: 2, 'later-idea': 1, order: 9, glow: 0, on: 1 });
  assert.equal(Object.getPrototypeOf(stored({ help }).help), Object.prototype);
  for (const junk of [null, 3, 'together', [1, 2]]) assert.deepEqual(stored({ help: junk }).help, {}, String(junk));
});

test('a browser that blocks storage still plays, and export holds this visit', () => {
  const storage = installStorage();
  storage.blocked = true;
  assert.deepEqual(loadStore().solved, []);
  assert.equal(saveStore(withSolved([1, 2])), false);
  const text = exportSave();
  installStorage();
  assert.deepEqual(importSave(text).save.solved, [1, 2]);
});

test('a full storage keeps the previous save', () => {
  const storage = installStorage();
  saveStore(withSolved([1]));
  storage.failWrites = true;
  assert.equal(saveStore(withSolved([1, 2])), false);
  assert.deepEqual(loadStore().solved, [1]);
  storage.failWrites = false;
  saveStore(withSolved([1]));
});

test('a copy that the browser will not store is not reported as restored', () => {
  installStorage();
  const copy = exportSave({ ...loadStore(), solved: [5, 6] });
  const storage = installStorage();
  saveStore(withSolved([1]));
  storage.failWrites = true;
  assert.deepEqual(importSave(copy), { status: 'storage_failed' });
  assert.deepEqual(loadStore().solved, [1]);
  assert.deepEqual(JSON.parse(exportSave()).data.solved, [1], 'the refused copy is not this visit’s progress');
});

test('the store says whether the browser keeps the progress', () => {
  const storage = installStorage();
  assert.equal(storageWorks(), true);
  saveStore(withSolved([1]));
  const kept = storage.map.get(KEY);
  assert.equal(storageWorks(), true);
  assert.equal(storage.map.get(KEY), kept, 'asking changes nothing');
  storage.failWrites = true;
  assert.equal(storageWorks(), false);
  saveStore(withSolved([1, 2]));
  storage.failWrites = false;
  assert.equal(storageWorks(), false, 'the last write failed');
  saveStore(withSolved([1, 2]));
  assert.equal(storageWorks(), true);
  storage.blocked = true;
  assert.equal(storageWorks(), false);
});

test('export and import make a round trip, and other text changes nothing', () => {
  installStorage();
  saveStore({ ...withSolved([1, 2]), feats: ['own', 'shortest'] });
  const text = exportSave();
  const storage = installStorage();
  for (const wrong of ['', 'not json', '{"solved":', '{"solved":[1,2]}', OTHERS['pip-pocket-forts.v2']]) {
    assert.deepEqual(importSave(wrong), { status: 'invalid' }, wrong);
  }
  assert.equal(storage.map.size, 0);
  assert.deepEqual(importSave(`  ${text}\n`).save.solved, [1, 2]);
  assert.deepEqual(loadStore().feats, ['own', 'shortest']);
  assert.deepEqual(loadStore().solved, [1, 2]);
});

test('a copy of another Pip game is refused, and a copy of this one is not theirs', () => {
  const storage = installStorage();
  assert.deepEqual(importSave(windUpsCopy({ solved: [1, 2, 3], crashReports: false })), { status: 'invalid' });
  assert.equal(storage.map.size, 0);
  for (const other of ['pips-fireflies', 'pips-starfish', 'pips-penguins']) {
    assert.deepEqual(importSave(namedCopy(other, { solved: [1, 2, 3] })), { status: 'invalid' }, other);
  }
  assert.equal(storage.map.size, 0);
  const ours = JSON.parse(exportSave(withSolved([1])));
  assert.equal(ours.game, 'pips-burrow');
  assert.notEqual(ours.checksum, JSON.parse(windUpsCopy(ours.data)).checksum, 'their check of the seal fails on ours');
  for (const other of ['pips-fireflies', 'pips-starfish', 'pips-penguins']) {
    assert.notEqual(ours.checksum, JSON.parse(namedCopy(other, ours.data)).checksum, other);
  }
});

test('an import never switches crash reports on', () => {
  installStorage();
  const yes = exportSave({ ...loadStore(), crashReports: true });
  installStorage();
  assert.equal(importSave(yes).save.crashReports, false);
  assert.equal(loadStore().crashReports, false);
  saveStore({ ...loadStore(), crashReports: true });
  assert.equal(importSave(yes).save.crashReports, true, 'a yes on this device stays');
});

test('reset takes the progress and leaves the choices and the play time', () => {
  installStorage();
  const save = {
    ...loadStore(),
    solved: [1, 2],
    feats: ['shortest'],
    newest: { part: 1 },
    help: { together: 3 },
    halfway: { level: 3, moves: [0], at: 'rmp', who: 0, seen: { turns: 1, returned: false, step: 0, looks: [] } },
    leftHanded: true,
    parental: { limitMin: 15, breakEvery: 0 },
    playToday: { day: '2026-12-21', seconds: 600, bonus: 0, levels: 3, sinceBreak: 3 },
    hills: [{ rows: ['.rr.', '.mm.'], place: 'meadow', shakes: 0, changed: 1 }, null, null, null, null, null],
  };
  const next = resetProgress(save);
  assert.deepEqual([next.solved, next.feats, next.newest, next.help], [[], [], null, {}]);
  assert.deepEqual(next.hills, [null, null, null, null, null, null]);
  assert.equal(next.halfway, null);
  assert.deepEqual(loadStore(), next);
  assert.equal(loadStore().playToday.seconds, 600);
  assert.equal(loadStore().leftHanded, true);
});

test('a save of the other Pip games is never read, changed or removed', () => {
  const storage = installStorage(OTHERS);
  loadStore();
  storageWorks();
  saveStore(withSolved([1]));
  saveStore(withSolved([1, 2]));
  importSave(exportSave());
  resetProgress(loadStore());
  storage.map.set(KEY, 'damaged');
  loadStore();
  assert.deepEqual([...storage.touched].sort(), [KEY, BACKUP]);
  for (const [key, value] of Object.entries(OTHERS)) assert.equal(storage.map.get(key), value, key);
});

test('a half-played level that cannot be trusted is dropped, and nothing else with it', () => {
  const sound = { level: 6, moves: [0, 2], at: 'rmp', who: 0, seen: {} };
  for (const halfway of [
    'junk', { ...sound, level: 0 }, { ...sound, level: 2.5 }, { ...sound, moves: [] }, { ...sound, moves: [64] },
    { ...sound, moves: [-2] }, { ...sound, moves: ['0'] }, { ...sound, moves: Array(1000).fill(0) },
    { ...sound, at: 7 }, { ...sound, at: '' },
  ]) {
    stored({ solved: [1], halfway });
    assert.equal(loadStore().halfway, null, JSON.stringify(halfway).slice(0, 80));
    assert.deepEqual(loadStore().solved, [1]);
  }
  stored({ solved: [1], halfway: sound });
  assert.deepEqual(loadStore().halfway.seen, { turns: 0, returned: false, step: 0, looks: [] });
});

test('a save from before half-played levels were kept loads as it was', () => {
  stored({ solved: [1, 2], muted: false, soundChosen: true });
  assert.deepEqual([loadStore().solved, loadStore().muted, loadStore().halfway], [[1, 2], false, null]);
});
