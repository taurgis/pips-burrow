/** Pip on the help button is the fox of the loading screen, and of every Pip game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PIP_FACE, pipFace } from 'pips-engine/ui/pip-face/pip-face.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const emblem = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')
  .split('<g id="pip-emblem">')[1].split('</g>\n      <g id="pip-name">')[0];

test('every shape of the face is a shape of the emblem', () => {
  for (const [tag, attributes] of PIP_FACE) {
    for (const [name, value] of Object.entries(attributes)) {
      assert.ok(emblem.includes(`${name}="${value}"`), `${tag} ${name}="${value}"`);
    }
  }
});

test('the face is a drawing that is not read aloud', () => {
  installBrowser();
  const face = pipFace({ className: 'play-face' });
  assert.equal(face.getAttribute('aria-hidden'), 'true');
  assert.equal(face.getAttribute('class'), 'play-face');
  assert.equal(face.children.length, PIP_FACE.length);
});
