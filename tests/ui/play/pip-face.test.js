/** Pip on the help button is the fox of the loading screen, and of every Pip game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACE, pipFace } from '../../../src/ui/play/pip-face.js';
import { installBrowser } from '../../app/fake-browser.js';

const emblem = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')
  .split('<g id="pip-emblem">')[1].split('</g>')[0];

test('every shape of the face is a shape of the emblem', () => {
  for (const [tag, attributes] of FACE) {
    for (const [name, value] of Object.entries(attributes)) {
      assert.ok(emblem.includes(`${name}="${value}"`), `${tag} ${name}="${value}"`);
    }
  }
});

test('the face is a drawing that is not read aloud', () => {
  installBrowser();
  const face = pipFace();
  assert.equal(face.getAttribute('aria-hidden'), 'true');
  assert.equal(face.children.length, FACE.length);
});
