/** The qualities are pips-engine's; here is what this game asks of them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY } from '../../../src/render/engine/quality.js';
import { QUALITY_CHOICES } from '../../../src/shared/settings.js';

test('every quality the settings offer exists, and no other', () => {
  assert.deepEqual(Object.keys(QUALITY).sort(), QUALITY_CHOICES.filter((choice) => choice !== 'auto').sort());
});

test('every quality draws the ink line around the animals', () => {
  assert.ok(Object.values(QUALITY).every((quality) => quality.actorInk));
});
