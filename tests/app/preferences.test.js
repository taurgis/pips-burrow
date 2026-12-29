/** What this game adds to the engine's preferences. */
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../src/ui/home/index.js';
import { applyPreferences } from '../../src/app/preferences.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

test('what the page says about itself is in the language of the game', () => {
  installBrowser();
  const audio = { setVolumes() {}, setMuted() {} };
  const save = { localeChosen: true, calm: true, leftHanded: false, muted: true, quality: 'saver' };
  const meta = { content: '', setAttribute: (_, value) => { meta.content = value; } };
  document.querySelector = () => meta;
  applyPreferences({ ...save, locale: 'nl' }, null, { audio, board: null });
  assert.match(meta.content, /zonder internet/);
  applyPreferences({ ...save, locale: 'de' }, null, { audio, board: null });
  assert.match(meta.content, /ohne Internet/);
});
