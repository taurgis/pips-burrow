/**
 * Makes the skins of the animals (`npm run skins`), from their shapes: each is
 * one soft skin instead of a stack of balls (pips-engine `skin/make.js`). Run it
 * after a change of an animal's shapes or colours; a test says when one is old.
 */
import { writeFileSync } from 'node:fs';
import { makeSkin, skinText } from 'pips-engine/skin/make.js';
import { SHAPED } from '../src/render/figures/shaped.js';

for (const [file, kind] of Object.entries(SHAPED)) {
  writeFileSync(new URL(`../src/render/figures/skins/${file}.js`, import.meta.url), skinText(makeSkin(kind)));
  console.log(`skins/${file}.js`);
}
