/** What `npm run images` draws is what the game ships. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BOXES, iconSvg, LAUNCH, withDrawings } from '../../tools/brand/art.mjs';
import { BOXES as ON_SCREENS } from '../../src/ui/base/brand.js';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const html = read('index.html');
const inPublic = (file) => existsSync(new URL(`../../public/${file}`, import.meta.url));

test('index.html and favicon.svg hold the drawings of tools/brand/art.mjs', () => {
  assert.equal(withDrawings(html), html, 'run `npm run images`');
  assert.equal(read('public/favicon.svg'), iconSvg({ rounded: true }), 'run `npm run images`');
});

test('the screens fill the same part of each drawing', () => {
  assert.deepEqual(ON_SCREENS, BOXES);
  for (const box of Object.values(BOXES)) assert.ok(html.includes(`viewBox="${box}"`), box);
});

test('the name is as wide on a screen as its drawing asks', () => {
  const [, , width, height] = BOXES.name.split(' ').map(Number);
  const rule = read('src/ui/base/brand.css').match(/\.wordmark \{[^}]*width: ([\d.]+)em;[^}]*height: ([\d.]+)em;/);
  assert.ok(Math.abs(Number(rule[1]) / Number(rule[2]) - width / height) < 0.02, rule[0]);
});

test('every launch image and icon is there', () => {
  for (const { file } of LAUNCH) assert.ok(inPublic(file), file);
  for (const name of ['icon-192', 'icon-512', 'icon-maskable-192', 'icon-maskable-512', 'apple-touch-icon']) {
    assert.ok(inPublic(`icons/${name}.png`), name);
  }
});
