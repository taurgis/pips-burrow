/** The grass and the dust of the start screen (render/stage/dressing.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { isOld } from 'pips-engine/look/quality.js';
import { placeFor } from '../../../src/render/places/index.js';
import { lawnColour } from '../../../src/render/places/yard.js';
import { createDressing, grassGeometry } from '../../../src/render/stage/dressing.js';
import { createStageScene } from '../../../src/render/stage/stageScene.js';

const PLACES = /** @type {const} */ (['meadow', 'patch', 'roots', 'stream', 'autumn', 'evening', 'feast']);

/** The feet and the colour of every blade. */
function blades(geometry) {
  const { position, color } = geometry.attributes;
  const found = [];
  for (let i = 0; i < position.count; i += 3) {
    found.push({
      x: (position.getX(i) + position.getX(i + 1)) / 2, y: position.getY(i), z: position.getZ(i),
      root: [color.getX(i), color.getY(i), color.getZ(i)],
    });
  }
  return found;
}

test('every tuft stands on the lawn in the colour of the ground there, never on the path or in the water', () => {
  for (const name of PLACES) {
    const place = placeFor(name);
    const all = blades(grassGeometry(place, 0.5, 2000));
    assert.ok(all.length > 500, `${name}: ${all.length}`);
    // The three blades of a tuft stand a little apart, round the spot that was asked about.
    for (const { x, y, z, root } of all.filter((_, i) => i % 3 === 1)) {
      assert.ok(Math.abs(y - 0.5) < 1e-6);
      const ground = lawnColour(place.lawn, x, z, new Color());
      // The ground's own colour, a little in shade so that the tuft shows.
      for (const [k, part] of [ground.r, ground.g, ground.b].entries()) assert.ok(Math.abs(root[k] - part * 0.84) < 0.02, `${name} ${x} ${z}`);
      assert.ok(Math.abs(z - 1.25) >= 0.54 || Math.abs(x) >= 5.4, `${name}: on the path ${x} ${z}`);
      for (const band of place.yard.water?.(x) ?? []) {
        assert.ok(z < Math.min(...band) - 0.25 || z > Math.max(...band) + 0.25, `${name}: in the water ${x} ${z}`);
      }
    }
  }
});

test('Balanced has about a third less grass than High', () => {
  const count = (preset) => {
    const dressing = createDressing(placeFor('meadow'), 0.5, preset);
    const found = /** @type {any} */ (dressing.object.children[0]).geometry.attributes.position.count;
    dressing.dispose();
    return found;
  };
  const share = count('balanced') / count('high');
  assert.ok(share > 0.6 && share < 0.75, `${share}`);
});

const grown = (scene) => {
  const found = [];
  scene.traverse((node) => {
    if (node.name !== 'grass' && node.name !== 'motes') return;
    let seen = true;
    for (let at = node; at; at = at.parent) seen &&= at.visible;
    if (seen) found.push(node.name);
  });
  return found.sort();
};

const guest = () => { throw new Error('no guest was asked for'); };

function settled(options) {
  const view = createStageScene({ random: () => 0.5, guest, ...options });
  view.resize(1024, 768);
  view.showPip('meadow', []);
  for (let i = 0; i < 2000 && !view.settled; i++) view.update(1 / 30);
  assert.ok(view.settled);
  return view;
}

/** What StageView asks the renderer and the browser, as an iPad Air 2 answers, also when it says it is a Mac. */
const AIR_2 = {
  platform: 'MacIntel', maxTouchPoints: 5, maxTextureSize: 16384, screenWidth: 768, screenHeight: 1024, modern: false,
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15',
};

test('Battery saver and an old tablet, such as an iPad Air 2, have neither grass nor dust', () => {
  assert.equal(isOld(AIR_2), true);
  assert.equal(isOld({ ...AIR_2, userAgent: AIR_2.userAgent.replace('15.6', '18.2'), modern: true }), false);
  const view = settled({});
  assert.deepEqual(grown(view.scene), ['grass', 'motes']);
  // A change of the setting sizes the canvas anew (StageView.js).
  view.setQuality('saver');
  view.resize(1024, 768);
  assert.deepEqual(grown(view.scene), []);
  view.dispose();
  const old = settled({ old: isOld(AIR_2) });
  assert.deepEqual(grown(old.scene), []);
  old.dispose();
});

test('in calm motion the dust hangs still', () => {
  const view = settled({});
  const motes = view.scene.getObjectByName('motes');
  const where = () => JSON.stringify(Object.values(/** @type {any} */ (motes).material.uniforms).map((uniform) => uniform.value));
  view.setCalm(true);
  const before = where();
  for (let i = 0; i < 60; i++) view.update(1 / 30);
  assert.equal(where(), before);
  view.dispose();
});
