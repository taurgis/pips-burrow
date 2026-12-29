/** The settings open with the game's own words and reach the game; the dialog itself is pips-engine's. */
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '../../../src/ui/settings/messages.js';
import { setUp } from './harness.js';

test('a switch reaches the game, and starting again asks in the words of this game', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.press('calm');
  assert.equal(ui.app.save.calm, true);
  ui.enterCorner('saves');
  ui.press('reset');
  ui.answerRight();
  assert.ok(ui.text().includes(messages.en.resetQuestion));
});
