/** Music, effects and Pip each have their turn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeWindow } from 'pips-engine/testing/fake-audio.js';
import { turnRules } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';
import { effectPlan } from '../../src/audio/effects.js';
import { THEMES } from '../../src/audio/music/themes.js';

turnRules({
  createAudio, effectPlan, themes: THEMES, effects: ['home', 'solved', 'hill', 'treasure'], quiet: ['in'],
  lines: { short: 'Alle mollen samen!', long: 'Hallo daar, kijk eens goed wie er zo meteen naar buiten komt!', read: 'Duw maar door.' },
});

test('the win waits until the last landing has been heard', () => {
  const win = fakeWindow();
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1 });
  audio.setVolumes({ music: 0 });
  audio.unlock();
  const sources = () => win.contexts[0].nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise');
  const startOf = (effect, detail) => {
    const before = sources().length;
    audio.sfx(effect, detail);
    return Math.min(...sources().slice(before).map((node) => node.startTime));
  };
  const landing = startOf('land', { animal: 'pip' });
  assert.ok(startOf('solved') - landing >= 0.3);
});
