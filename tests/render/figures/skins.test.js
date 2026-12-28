/**
 * Every animal is drawn of one piece (pips-engine `creatures/skin.js`): its skin
 * is that of its shapes as they are now.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { hedgehog } from 'pips-engine/creatures/animals/hedgehog.js';
import hedgehogSkin from 'pips-engine/creatures/animals/hedgehog-skin.js';
import { stampOf } from 'pips-engine/creatures/skin.js';
import { SHAPED } from '../../../src/render/figures/shaped.js';

test('every skin is that of the shapes as they are now (npm run skins)', async () => {
  assert.equal(hedgehogSkin.of, stampOf(hedgehog), 'the hedgehog: update pips-engine');
  for (const [name, kind] of Object.entries(SHAPED)) {
    const { default: skin } = await import(`../../../src/render/figures/skins/${name}.js`);
    assert.equal(skin.of, stampOf(kind), name);
  }
});
