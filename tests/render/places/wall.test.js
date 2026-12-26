/**
 * The back of the tunnels: light enough for the darkest animal to show on it, in every place, at
 * every tint, where a home is right and where it is not. It is the same on all three qualities: the
 * back is painted as it stands, without light or shadow (lamps.js), and every quality draws the
 * animals in the same light.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { mole } from '../../../src/render/figures/mole.js';
import { HEADROOM } from '../../../src/render/places/anchors.js';
import { autumn } from '../../../src/render/places/autumn.js';
import { evening } from '../../../src/render/places/evening.js';
import { feast } from '../../../src/render/places/feast.js';
import { meadow } from '../../../src/render/places/meadow.js';
import { patch } from '../../../src/render/places/patch.js';
import { roots } from '../../../src/render/places/roots.js';
import { stream } from '../../../src/render/places/stream.js';
import { QUALITY } from '../../../src/render/engine/quality.js';
import { WOOD } from '../../../src/render/scene/ideas/shaft.js';
import { faced, shown, luminance } from './shown.js';

const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const RECIPES = [meadow, patch, roots, stream, autumn, evening, feast];
/** As high up a wall as the head of a mole reaches, as a share of the tunnel. */
const HEAD = 0.5 / HEADROOM;

/** How light the mole is seen: the middle one of all the points of it that a child sees from the front. */
function moleSeen() {
  const made = mole.parts('high');
  const list = [];
  for (const some of Array.isArray(made) ? [made] : made) list.push(...some);
  return shown(list.map(({ shape }) => shape));
}

test('the back of every tunnel stands 3 to 1 against the darkest animal', () => {
  const dark = moleSeen();
  for (const { name, tints } of RECIPES) {
    for (const { earth } of tints) {
      const behind = new Color(earth.deep).lerp(new Color(earth.deepTop), HEAD);
      const k = contrast(luminance(behind), dark);
      assert.ok(k >= 3, `${name}, earth ${earth.face}: ${k.toFixed(2)} to 1`);
    }
  }
});

test('the ladder of a shaft stands against the back of every tunnel, its foot and its top', () => {
  const wood = faced(WOOD);
  for (const { name, tints } of RECIPES) {
    for (const { earth } of tints) {
      for (const behind of [earth.deep, earth.deepTop]) {
        const k = contrast(luminance(new Color(behind)), wood);
        assert.ok(k >= 2, `${name} ${behind}: ${k.toFixed(2)} to 1`);
      }
    }
  }
});

test('every quality draws the line round the animals', () => {
  for (const [name, settings] of Object.entries(QUALITY)) assert.ok(settings.actorInk, name);
});
