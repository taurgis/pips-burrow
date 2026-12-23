/** Nothing of the game this one was copied from is left in what is shipped. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

const OLD = /penguin|pingu[iï]n|pinguïn|\bfloes?\b|ijsschots|\bswim|\bcolony\b|\bkolonie\b|starfish|zeester/i;
// "hat" is a word of German, so the texts are only held to the English plural.
const HATS = /\bhats\b|hatOf|\.hat\b|'hat'/;
/** The credit for the code, and the comment in the contract that says where types come from. */
const CREDIT = /Pip[’']s (Penguins|Starfish)|pips-(penguins|starfish)/;

const credited = (file) => file === 'src/contracts.js' || file.endsWith('THIRD_PARTY_NOTICES.txt');
const found = (file, line) => (OLD.test(line) || HATS.test(line)) && !(CREDIT.test(line) && credited(file));

test('no name or thing of the other game in src/, public/ or index.html', () => {
  const files = ['index.html', ...filesIn('src', ['.js', '.css', '.html']), ...filesIn('public', ['.js', '.txt', '.svg', '.html'])];
  const left = files.flatMap((file) => readFileSync(join(root, file), 'utf8').split('\n')
    .filter((line) => found(file, line))
    .map((line) => `${file}: ${line.trim()}`));
  assert.deepEqual(left, []);
});

test('the check itself notices a left-over, and not the words of this game', () => {
  for (const line of ['a penguin', 'two floes', 'they swim', 'the colony', 'const hats = []']) assert.ok(found('src/a.js', line), line);
  for (const line of ['that hat is hers in German: er hat', 'whatever', 'a hill, a tunnel, a shaft']) assert.ok(!found('src/a.js', line), line);
});
